// Investigates one failed test from the latest run, and logs the result.
// Usage: node scripts/investigate.js --test "Part page shows the correct mass" [--from dry] [--dry-run]
//   --from     which run the failure comes from: real (default) or dry
//   --dry-run  no Claude API call: a fixed list of steps, clearly marked as scripted
// The result is added to investigations.json and decisions.jsonl, in the project
// folder, or in dry-run/ for a dry run. No real file is changed.
const fs = require('fs');
const path = require('path');
const { parseArgs } = require('util');
const { ROOT, MODEL } = require('../lib/env'); // also reads .env
const { getUsage } = require('../lib/claude');
const { readResults } = require('../lib/results');
const { loadHistory, pastResults } = require('../lib/history');
const { fileName } = require('../lib/names');
const { investigate } = require('../lib/investigate');

const FOLDERS = { real: ROOT, dry: path.join(ROOT, 'dry-run') };
const HISTORY_FILE = process.env.HISTORY_FILE || path.join(ROOT, 'history.json');

// Tells the control panel about each step. Does nothing in a terminal.
function sendProgress(message) {
  if (!process.send) return Promise.resolve();
  return new Promise((resolve) => process.send(message, resolve));
}

// The newest entry for this test in a decisions.jsonl file.
function lastDecision(folder, test) {
  const file = path.join(folder, 'decisions.jsonl');
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)
    .map((line) => { try { return JSON.parse(line); } catch { return null; } })
    .filter((entry) => entry?.type === 'failure' && entry.test === test)
    .at(-1) || null;
}

function readJson(file) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

// Collects what the investigation starts with.
function loadFailure(test, from) {
  const folder = FOLDERS[from];
  const decision = lastDecision(folder, test);
  if (!decision) throw new Error(`"${test}" is not a failure of the latest ${from} run.`);
  if (decision.isSetup) throw new Error('A failed setup step cannot be investigated.');

  // Older logs do not keep the error and the file. The test report still has
  // them if it belongs to the same run.
  const resultsFile = path.join(ROOT, 'reports', 'results.xml');
  const report = fs.existsSync(resultsFile) ? readResults(resultsFile) : { tests: [] };
  const fromReport = report.runId === decision.runId ? report.tests.find((t) => t.name === test) : null;

  // Only a test file inside tests/ may be read or copied.
  const file = path.resolve(ROOT, decision.file || fromReport?.file || 'tests/part-page.test.js');
  const inTests = path.relative(path.join(ROOT, 'tests'), file); // also right if the drive letter case differs
  if (!inTests || inTests.startsWith('..') || path.isAbsolute(inTests)) throw new Error('Unexpected test file.');

  return {
    test,
    title: decision.title,
    file,
    error: decision.error || fromReport?.error || '',
    label: decision.label,
    reason: decision.reason,
    runId: decision.runId,
    screenshot: path.join(folder, 'screenshots', `${fileName(test)}.png`),
    exchange: readJson(path.join(folder, 'api-exchanges', `${fileName(test)}.json`)), // API tests only
    recentChanges: JSON.parse(fs.readFileSync(path.join(ROOT, 'recent-changes.json'), 'utf8')),
    pastResults: pastResults(loadHistory(HISTORY_FILE), test).slice(-10),
  };
}

async function main() {
  const { values } = parseArgs({
    options: {
      test: { type: 'string' },
      from: { type: 'string', default: 'real' },
      'dry-run': { type: 'boolean', default: false },
    },
  });
  if (!values.test) throw new Error('Say which test: --test "<full test name>".');
  if (!Object.hasOwn(FOLDERS, values.from)) throw new Error('--from must be real or dry.');
  const dryRun = values['dry-run'];
  const started = Date.now();

  const failure = loadFailure(values.test, values.from);
  console.log(`Investigating "${failure.test}"${dryRun ? ' (dry run, scripted)' : ''}`);

  const { steps, conclusion, proposedFix } = await investigate({
    failure,
    model: MODEL,
    dryRun,
    onStep: (step) => {
      if (step.status !== 'running') console.log(`  ${step.number}. ${step.tool}: ${step.why} -> ${step.outcome}`);
      return sendProgress({ type: 'step', step });
    },
  });

  const record = {
    time: new Date().toISOString(),
    type: 'investigation',
    test: failure.test,
    runId: failure.runId,
    from: values.from,
    dryRun,
    steps,
    conclusion,
    proposedFix, // tried in a temporary copy only, never applied
    seconds: Math.round((Date.now() - started) / 1000),
    api: getUsage(),
  };

  const outputDir = dryRun ? FOLDERS.dry : ROOT;
  fs.mkdirSync(outputDir, { recursive: true });
  fs.appendFileSync(path.join(outputDir, 'decisions.jsonl'), JSON.stringify(record) + '\n');
  // The latest investigation of each test, for the panel.
  const savedFile = path.join(outputDir, 'investigations.json');
  const saved = fs.existsSync(savedFile) ? JSON.parse(fs.readFileSync(savedFile, 'utf8')) : {};
  saved[failure.test] = record;
  fs.writeFileSync(savedFile, JSON.stringify(saved, null, 2) + '\n');

  const sure = conclusion.confidence === null ? 'scripted' : `confidence ${conclusion.confidence}`;
  console.log(`Conclusion: ${conclusion.label} (${sure}). ${conclusion.conclusion}`);
  console.log(`API: ${record.api.calls} calls, $${(record.api.costUsd ?? 0).toFixed(4)}`);
}

main().catch((error) => {
  console.error(`Stopped: ${error.message}`);
  process.exitCode = 1;
});
