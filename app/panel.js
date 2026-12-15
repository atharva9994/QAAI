// The local control panel: starts the tests and the agent, and reports progress.
//
// The API key never comes near this file. agent.js reads it from .env in its own
// process, and the page only receives the fields of the "run" object below.
const fs = require('fs');
const path = require('path');
const { spawn, fork } = require('child_process');
const express = require('express');
const { checkDiskSpace } = require('../lib/disk');
const { loadHistory } = require('../lib/history');
const { flakyReport } = require('../lib/flaky');
const { groupFailures } = require('../lib/groups');
const { openMergeRequest, configured: gitlabReady } = require('../lib/merge-request');

const ROOT = path.join(__dirname, '..');
const RESULTS_FILE = path.join(ROOT, 'reports', 'results.xml');
const SCREENSHOT_DIR = path.join(ROOT, 'reports', 'screenshots');
const EXCHANGE_DIR = path.join(ROOT, 'reports', 'api-exchanges');
const REPORTS = {
  real: path.join(ROOT, 'report.html'),
  dry: path.join(ROOT, 'dry-run', 'report.html'),
};
const HISTORY_FILE = process.env.HISTORY_FILE || path.join(ROOT, 'history.json');

// The result files that the page may read, in the project folder or in dry-run.
const DATA_FILES = {
  run: 'run.json',
  accuracy: 'accuracy.json',
  investigations: 'investigations.json',
};
const FOLDERS = { real: ROOT, dry: path.join(ROOT, 'dry-run') };
const TASKS = ['accuracy']; // see scripts/task.js

// The current or latest run. There is only one, so two runs can never overlap.
let run = { state: 'idle' }; // state: idle, running, done or failed
let task = ''; // the extra task that is running now, if any
// The current or latest investigation of one failure (see scripts/investigate.js).
let investigation = null;

// Step 1: run all tests (the same as "npm test") and note each result as it appears.
function runTests(env) {
  return new Promise((resolve, reject) => {
    // Remove the old report and screenshots, so they cannot be mistaken for new ones.
    fs.rmSync(RESULTS_FILE, { force: true });
    fs.rmSync(SCREENSHOT_DIR, { recursive: true, force: true });
    fs.rmSync(EXCHANGE_DIR, { recursive: true, force: true });

    const mocha = path.join(ROOT, 'node_modules', 'mocha', 'bin', 'mocha.js');
    const child = spawn(process.execPath, [mocha], {
      cwd: ROOT, env, timeout: 5 * 60 * 1000, windowsHide: true,
    });

    let output = '';
    let rest = ''; // the last line may not be complete yet
    let finished = false;
    let suite = ''; // Mocha prints the suite name, indented by 2 spaces, before its tests
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (text) => {
      output += text;
      const lines = (rest + text).split('\n');
      rest = lines.pop();
      for (const line of lines) {
        // Mocha prints "✔ name (50ms)" for a pass and "1) name" for a failure.
        // After "5 passing" it repeats the failures in detail, so stop there.
        if (/^\s*\d+ passing/.test(line)) finished = true;
        if (!finished && /^ {2}\S/.test(line)) suite = line.trim();
        const match = !finished && line.match(/^\s+(✔|\d+\)) (.+?)(?: \(\d+ms\))?\s*$/);
        // API tests are the ones in a suite with "API" in its name (see agent.js).
        if (match) run.tests.push({ name: match[2], passed: match[1] === '✔', api: /\bAPI\b/.test(suite) });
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
      if (message.type === 'fix') failure.fix = message.fix;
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

// Runs an extra task and returns its saved result.
function runTask(name, dryRun, appUrl) {
  checkDiskSpace();
  return new Promise((resolve, reject) => {
    const script = path.join(ROOT, 'scripts', 'task.js');
    const child = fork(script, dryRun ? [name, '--dry-run'] : [name], {
      cwd: ROOT, env: { ...process.env, BASE_URL: appUrl }, silent: true, timeout: 5 * 60 * 1000,
    });
    let errors = '';
    child.stderr.on('data', (text) => (errors += text));
    child.stdout.resume();
    child.on('error', reject);
    child.on('close', (code) => {
      const file = path.join(FOLDERS[dryRun ? 'dry' : 'real'], DATA_FILES[name]);
      if (code === 0) resolve(JSON.parse(fs.readFileSync(file, 'utf8')));
      else reject(new Error(errors.trim().split('\n').pop() || 'The task stopped early.'));
    });
  });
}

// Investigates one failure, and notes each step that Claude (or the script) takes.
function startInvestigation(test, from, dryRun, appUrl) {
  investigation = { state: 'running', test, from, dryRun, steps: [], started: Date.now() };
  task = 'investigate';
  const finish = (state, error) => {
    investigation.state = state;
    if (error) investigation.error = error;
    task = '';
  };
  try {
    checkDiskSpace();
  } catch (error) {
    return finish('failed', error.message);
  }
  const args = ['--test', test, '--from', from, ...(dryRun ? ['--dry-run'] : [])];
  const child = fork(path.join(ROOT, 'scripts', 'investigate.js'), args, {
    cwd: ROOT, env: { ...process.env, BASE_URL: appUrl }, silent: true, timeout: 10 * 60 * 1000,
  });
  child.on('message', ({ type, step }) => {
    if (type === 'step') investigation.steps[step.number - 1] = step;
  });
  let errors = '';
  child.stderr.on('data', (text) => (errors += text));
  child.stdout.resume();
  child.on('error', (error) => finish('failed', error.message));
  child.on('close', (code) => {
    if (code !== 0) return finish('failed', errors.trim().split('\n').pop() || 'The investigation stopped early.');
    const file = path.join(FOLDERS[dryRun ? 'dry' : 'real'], DATA_FILES.investigations);
    investigation.result = JSON.parse(fs.readFileSync(file, 'utf8'))[test];
    finish('done');
  });
}

async function startRun(dryRun, appUrl) {
  run = { state: 'running', dryRun, step: 'Running the tests', tests: [], failures: [], verdict: '' };
  investigation = null; // it belonged to the previous run's cards and feed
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
    res.json({ ...run, hasLastReport: fs.existsSync(REPORTS.real), investigation });
  });

  panel.get('/report/:kind', (req, res) => {
    const file = Object.hasOwn(REPORTS, req.params.kind) && REPORTS[req.params.kind];
    if (!file || !fs.existsSync(file)) return res.status(404).send('No report yet');
    res.type('html').send(fs.readFileSync(file, 'utf8'));
  });

  panel.get('/data/:name/:kind', (req, res) => {
    const { name, kind } = req.params;
    const known = Object.hasOwn(DATA_FILES, name) && Object.hasOwn(FOLDERS, kind);
    const file = known && path.join(FOLDERS[kind], DATA_FILES[name]);
    res.json(file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null);
  });

  panel.get('/flaky', (req, res) => res.json(flakyReport(loadHistory(HISTORY_FILE))));

  // A made-up large run. The page replays it, so no tests and no agent are started.
  panel.get('/simulation', (req, res) => {
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'fixtures', 'simulated-run.json'), 'utf8'));
    res.json({ ...data, groups: groupFailures(data.failures) });
  });

  // A screenshot of a failed test, from the agent's results.
  panel.get('/screenshot/:kind/:name', (req, res) => {
    const { kind, name } = req.params;
    if (!Object.hasOwn(FOLDERS, kind) || !/^[a-z0-9-]+\.png$/.test(name)) {
      return res.status(404).send('Not found');
    }
    const file = path.join(FOLDERS[kind], 'screenshots', name);
    if (!fs.existsSync(file)) return res.status(404).send('Not found');
    res.sendFile(file);
  });

  // Checks for everything that starts work.
  function checkStart(req, res, next) {
    // Browsers always say which site a POST comes from. Only accept our own page.
    if (req.headers.origin !== `http://${req.headers.host}`) {
      return res.status(403).json({ error: 'Not allowed' });
    }
    if (typeof req.body?.dryRun !== 'boolean') {
      return res.status(400).json({ error: 'dryRun must be true or false' });
    }
    if (run.state === 'running' || task) {
      return res.status(409).json({ error: 'A run is already in progress' });
    }
    next();
  }

  // Answers when the task is finished.
  panel.post('/task/:name', express.json(), checkStart, async (req, res) => {
    if (!TASKS.includes(req.params.name)) return res.status(404).json({ error: 'Unknown task' });
    task = req.params.name;
    try {
      res.json(await runTask(task, req.body.dryRun, appUrl));
    } catch (error) {
      res.status(500).json({ error: error.message });
    } finally {
      task = '';
    }
  });

  // Starts an investigation of one failure. The page follows it with /status.
  panel.post('/investigate', express.json(), checkStart, (req, res) => {
    const { test, from } = req.body;
    if (typeof test !== 'string' || test.length > 300 || !Object.hasOwn(FOLDERS, from)) {
      return res.status(400).json({ error: 'Say which failure to investigate' });
    }
    startInvestigation(test, from, req.body.dryRun, appUrl);
    res.status(202).json({ started: true });
  });

  // Merge requests for verified test fixes (see lib/merge-request.js). The agent opens
  // a draft in GitLab; a person reviews and merges it there.
  const MR_FILE = path.join(ROOT, 'merge-requests.json');
  const openedMergeRequests = () => (fs.existsSync(MR_FILE) ? JSON.parse(fs.readFileSync(MR_FILE, 'utf8')) : []);
  let opening = false;

  panel.get('/merge-requests', (req, res) => {
    res.json({ configured: gitlabReady(), opened: openedMergeRequests() });
  });

  panel.post('/merge-request', express.json(), checkStart, async (req, res) => {
    const { test, kind, dryRun } = req.body;
    if (typeof test !== 'string' || test.length > 300 || !Object.hasOwn(FOLDERS, kind)) {
      return res.status(400).json({ error: 'Say which fix to send' });
    }
    if (opening) return res.status(409).json({ error: 'A merge request is being opened' });
    const folder = FOLDERS[kind];
    const runFile = path.join(folder, 'run.json');
    if (!fs.existsSync(runFile)) return res.status(404).json({ error: 'Run the agent first' });
    const runId = JSON.parse(fs.readFileSync(runFile, 'utf8')).runId;
    // One merge request per fix and run, so a second click shows the first one.
    const earlier = openedMergeRequests().find((mr) => mr.runId === runId && mr.test === test);
    if (earlier && !dryRun) return res.json({ ...earlier, alreadyOpen: true });

    opening = true;
    try {
      const result = await openMergeRequest({ folder, test, dryRun: dryRun || kind !== 'real' });
      if (!result.preview) {
        const record = { time: new Date().toISOString(), runId, test, url: result.url, iid: result.iid, branch: result.branch };
        fs.writeFileSync(MR_FILE, JSON.stringify([...openedMergeRequests(), record], null, 2) + '\n');
        fs.appendFileSync(path.join(folder, 'decisions.jsonl'), JSON.stringify({ ...record, type: 'merge_request' }) + '\n');
      }
      res.json(result);
    } catch (error) {
      res.status(502).json({ error: error.message });
    } finally {
      opening = false;
    }
  });

  panel.post('/run', express.json(), checkStart, (req, res) => {
    startRun(req.body.dryRun, appUrl); // carries on in the background
    res.status(202).json({ started: true });
  });

  return panel;
}

module.exports = { createPanel };
