// Runs Mocha for the agent: lists the tests, and reruns one test by name.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { readResults } = require('./results');

const ROOT = path.join(__dirname, '..');
// A separate report file, so a rerun never overwrites reports/results.xml.
const RERUN_REPORT = path.join(ROOT, 'reports', 'rerun.xml');

// How many reruns each label may get. Other labels are never rerun.
const MAX_RERUNS = { environment: 3, flaky: 3, real_bug: 1 };

// "options" can change the folder and the environment, for runs outside the project.
function runMocha(args, options = {}) {
  const mocha = path.join(ROOT, 'node_modules', 'mocha', 'bin', 'mocha.js');
  return spawnSync(process.execPath, [mocha, ...args], {
    cwd: ROOT,
    timeout: 180000,
    encoding: 'utf8',
    windowsHide: true,
    ...options,
  });
}

// --grep takes a pattern, so escape special characters and match the whole name.
function exactName(testName) {
  return `^${testName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
}

// Returns the names of all tests without running them (Mocha's own --dry-run).
// Comparing this with the report shows whether the run was complete.
function listTests() {
  const { stdout } = runMocha(['--dry-run', '--reporter', 'json']);
  try {
    return JSON.parse(stdout).tests.map((test) => test.fullTitle);
  } catch {
    throw new Error('Could not list the tests. Run "npx mocha --dry-run" to see why.');
  }
}

// Runs one test once. Returns { outcome, error }, where outcome is
// "passed", "failed" or "could not run" (for example because the app is down).
function runOnce(testName) {
  fs.rmSync(RERUN_REPORT, { force: true });

  runMocha([
    '--grep', exactName(testName),
    '--reporter', 'mocha-junit-reporter',
    '--reporter-option', `mochaFile=${RERUN_REPORT}`,
  ]);

  // Trust the report, not the exit code: Mocha also exits with 0 when no test matched.
  const tests = fs.existsSync(RERUN_REPORT) ? readResults(RERUN_REPORT).tests : [];
  fs.rmSync(RERUN_REPORT, { force: true });
  const test = tests.find((t) => t.name === testName);
  if (test) return { outcome: test.passed ? 'passed' : 'failed', error: test.error };
  return { outcome: 'could not run', error: tests[0]?.error || 'No report was produced.' };
}

// Reruns a test as often as its label allows and stops at the first pass.
// Calls onAttempt(number, outcome) when each rerun starts ("running") and ends.
async function rerun(testName, label, onAttempt) {
  const attempts = [];
  while (attempts.length < (MAX_RERUNS[label] || 0)) {
    const number = attempts.length + 1;
    await onAttempt(number, 'running');
    attempts.push(runOnce(testName));
    await onAttempt(number, attempts.at(-1).outcome);
    if (attempts.at(-1).outcome === 'passed') break;
  }
  return attempts;
}

module.exports = { listTests, rerun, runOnce, runMocha, exactName };
