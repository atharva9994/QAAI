// The local control panel: starts the tests and the agent, and reports progress.
//
// The API key never comes near this file. agent.js reads it from .env in its own
// process, and the page only receives the fields of the "run" object below.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, fork } = require('child_process');
const express = require('express');

const ROOT = path.join(__dirname, '..');
const RESULTS_FILE = path.join(ROOT, 'reports', 'results.xml');
const REPORTS = {
  real: path.join(ROOT, 'report.html'),
  dry: path.join(ROOT, 'dry-run', 'report.html'),
};

// A full disk stops Chrome from starting and can damage the saved files.
const MIN_FREE_MB = 300;

function checkDiskSpace() {
  for (const folder of [ROOT, os.tmpdir()]) {
    const { bavail, bsize } = fs.statfsSync(folder);
    const freeMb = Math.floor((bavail * bsize) / (1024 * 1024));
    if (freeMb < MIN_FREE_MB) {
      throw new Error(
        `Not enough disk space: only ${freeMb} MB free for ${folder}. Free at least ${MIN_FREE_MB} MB and try again.`
      );
    }
  }
}

// The current or latest run. There is only one, so two runs can never overlap.
let run = { state: 'idle' }; // state: idle, running, done or failed

// Step 1: run all tests (the same as "npm test") and note each result as it appears.
function runTests(env) {
  return new Promise((resolve, reject) => {
    // Remove the old report, so it cannot be mistaken for the new one.
    fs.rmSync(RESULTS_FILE, { force: true });

    const mocha = path.join(ROOT, 'node_modules', 'mocha', 'bin', 'mocha.js');
    const child = spawn(process.execPath, [mocha], {
      cwd: ROOT, env, timeout: 5 * 60 * 1000, windowsHide: true,
    });

    let output = '';
    let rest = ''; // the last line may not be complete yet
    let finished = false;
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (text) => {
      output += text;
      const lines = (rest + text).split('\n');
      rest = lines.pop();
      for (const line of lines) {
        // Mocha prints "✔ name (50ms)" for a pass and "1) name" for a failure.
        // After "5 passing" it repeats the failures in detail, so stop there.
        if (/^\s*\d+ passing/.test(line)) finished = true;
        const match = !finished && line.match(/^\s+(✔|\d+\)) (.+?)(?: \(\d+ms\))?\s*$/);
        if (match) run.tests.push({ name: match[2], passed: match[1] === '✔' });
      }
    });
    child.stderr.resume(); // not needed, but must be read

    child.on('error', reject);
    child.on('close', () => {
      // If the first setup step fails, Chrome did not start and no test could run.
      // Stop here and show Mocha's reason, instead of paying for a review of nothing.
      const setupError = output.match(/"before all" hook.*:\s*\n\s*(.+)/)?.[1];
      if (setupError) {
        reject(new Error(`Chrome could not start, so no tests ran. ${setupError.trim()}`));
      } else if (!fs.existsSync(RESULTS_FILE) || fs.statSync(RESULTS_FILE).size === 0) {
        reject(new Error('The tests did not produce a report. Run "npm test" to see why.'));
      } else {
        resolve(); // failing tests are normal here
      }
    });
  });
}

// Step 2: run the agent. It sends progress messages (see sendProgress in agent.js).
function runAgent(env, dryRun) {
  return new Promise((resolve, reject) => {
    const child = fork(path.join(ROOT, 'agent.js'), dryRun ? ['--dry-run'] : [], {
      cwd: ROOT, env, silent: true, timeout: 20 * 60 * 1000,
    });

    child.on('message', (message) => {
      const failure = run.failures.find((f) => f.test === message.test);
      if (message.type === 'step') run.step = message.text;
      if (message.type === 'label') {
        const { test, label, decidedBy, confidence } = message;
        run.failures.push({ test, label, decidedBy, confidence, reruns: [], result: '' });
      }
      if (message.type === 'rerun') failure.reruns[message.attempt - 1] = message.outcome;
      if (message.type === 'result') failure.result = message.result;
      if (message.type === 'verdict') run.verdict = message.verdict;
    });

    let errors = '';
    child.stderr.on('data', (text) => (errors += text));
    child.stdout.resume();

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(errors.trim().split('\n').pop() || 'The agent stopped early.'));
    });
  });
}

async function startRun(dryRun, appUrl) {
  run = { state: 'running', dryRun, step: 'Running the tests', tests: [], failures: [], verdict: '' };
  const env = { ...process.env, BASE_URL: appUrl }; // test this copy of the app
  try {
    checkDiskSpace();
    await runTests(env);
    run.step = 'Starting the agent';
    await runAgent(env, dryRun);
    run.state = 'done';
    run.step = 'Finished';
  } catch (error) {
    run.state = 'failed';
    run.step = error.message;
  }
}

function createPanel(port) {
  const appUrl = `http://localhost:${port}`;
  const allowedHosts = [`localhost:${port}`, `127.0.0.1:${port}`];
  const panel = express.Router();

  // The server only listens on this computer, but a website open in your browser
  // could still try to use the panel. These checks stop that:
  // - the address must be localhost, not another name that points to this computer
  // - other sites cannot show the panel inside their own page
  panel.use((req, res, next) => {
    if (!allowedHosts.includes(req.headers.host)) return res.status(403).send('Not allowed');
    res.set('X-Frame-Options', 'SAMEORIGIN');
    res.set('Cache-Control', 'no-store');
    next();
  });

  panel.get('/', (req, res) => res.sendFile(path.join(__dirname, 'panel.html')));

  panel.get('/status', (req, res) => {
    res.json({ ...run, hasLastReport: fs.existsSync(REPORTS.real) });
  });

  panel.get('/report/:kind', (req, res) => {
    const file = Object.hasOwn(REPORTS, req.params.kind) && REPORTS[req.params.kind];
    if (!file || !fs.existsSync(file)) return res.status(404).send('No report yet');
    res.type('html').send(fs.readFileSync(file, 'utf8'));
  });

  panel.post('/run', express.json(), (req, res) => {
    // Browsers always say which site a POST comes from. Only accept our own page.
    if (req.headers.origin !== `http://${req.headers.host}`) {
      return res.status(403).json({ error: 'Not allowed' });
    }
    if (typeof req.body?.dryRun !== 'boolean') {
      return res.status(400).json({ error: 'dryRun must be true or false' });
    }
    if (run.state === 'running') {
      return res.status(409).json({ error: 'A run is already in progress' });
    }
    startRun(req.body.dryRun, appUrl); // carries on in the background
    res.status(202).json({ started: true });
  });

  return panel;
}

module.exports = { createPanel };
