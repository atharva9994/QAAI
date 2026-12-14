// The run-and-review agent:
//   1. read the test report
//   2. label each failure
//   3. rerun the failures that may be glitches
//   4. write the summary, draft bug reports, proposed test updates and decision log
//   5. save the results to history.json
//   6. write report.html, one page with all of the above
// Run the tests first ("npm test") and keep the app running for the reruns.
//
// Option: --dry-run makes no Claude API calls, writes its output to the
// dry-run folder and does not change history.json.
const fs = require('fs');
const path = require('path');
const { parseArgs } = require('util');

// Read .env from this folder into process.env. Variables that are already set
// (for example by Jenkins) are kept. "quiet" turns off dotenv's log line.
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const { readResults } = require('./lib/results');
const { loadHistory, pastResults, saveHistory } = require('./lib/history');
const { classifyAll } = require('./lib/classify');
const { listTests, rerun } = require('./lib/rerun');
const { proposeUpdate } = require('./lib/propose');
const { suggest, buildSummary, buildBugReport } = require('./lib/reports');
const { buildDashboard } = require('./lib/dashboard');

const RESULTS_FILE = path.join(__dirname, 'reports', 'results.xml');
const CHANGES_FILE = path.join(__dirname, 'recent-changes.json');
// Jenkins sets HISTORY_FILE to a place that is kept between builds.
const HISTORY_FILE = process.env.HISTORY_FILE || path.join(__dirname, 'history.json');
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

// "Part page saves the part" -> "part-page-saves-the-part"
function fileName(testName) {
  return testName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Turns a label and its reruns into a group (for the totals) and a clear result.
function decideResult(label, attempts) {
  if (attempts.at(-1)?.outcome === 'passed') {
    const result = label === 'real_bug' ? 'passed on rerun, bug not confirmed' : 'passed on rerun';
    return { group: 'passed_on_rerun', result };
  }
  if (label === 'expected_change') {
    return { group: 'test_update', result: 'needs a test update' };
  }
  // A rerun that could not start (for example, the app is down) confirms nothing.
  const reran = attempts.at(-1)?.outcome === 'failed';
  const results = {
    real_bug: reran ? 'bug confirmed' : 'possible bug, rerun could not run',
    environment: 'environment problem, still failing',
    flaky: reran ? 'looked flaky, but still failing' : 'possibly flaky, rerun could not run',
    unsure: 'needs a person to check',
  };
  return { group: 'needs_person', result: results[label] };
}

// Removes the previous run's files from an output folder, so old drafts
// are not mistaken for new ones.
function emptyFolder(folder, extension) {
  fs.mkdirSync(folder, { recursive: true });
  for (const name of fs.readdirSync(folder)) {
    if (name.endsWith(extension)) fs.rmSync(path.join(folder, name));
  }
}

async function main() {
  // parseArgs rejects unknown options, so a typo like --dryrun stops the agent
  // instead of making real API calls.
  const { values } = parseArgs({
    options: { 'dry-run': { type: 'boolean', default: false } },
  });
  const dryRun = values['dry-run'];
  const outputDir = dryRun ? path.join(__dirname, 'dry-run') : __dirname;

  // 1. Read the report, and compare it with the full list of tests.
  if (!fs.existsSync(RESULTS_FILE)) {
    throw new Error('reports/results.xml not found. Run "npm test" first.');
  }
  const { runId, tests } = readResults(RESULTS_FILE);
  if (tests.length === 0) throw new Error('The test report contains no tests.');
  const recentChanges = JSON.parse(fs.readFileSync(CHANGES_FILE, 'utf8'));
  const suite = listTests();
  const notRun = suite.filter((name) => !tests.some((test) => test.name === name));

  // If the agent already reviewed this same report, replace that history entry.
  const history = loadHistory(HISTORY_FILE).filter((run) => run.runId !== runId);

  // 2. Label the failures.
  const failures = tests.filter((test) => !test.passed);
  console.log(`Read ${tests.length} results: ${failures.length} failed.`);
  const decisions = await classifyAll(failures, {
    history, recentChanges, model: MODEL, dryRun,
  });

  // 3. Rerun where the label allows it.
  const reviews = failures.map((failure, i) => {
    // A failed setup step is reported under its own name and cannot be rerun.
    const isTest = suite.includes(failure.name);
    console.log(`Reviewing "${failure.name}": ${decisions[i].label}`);
    const attempts = isTest ? rerun(failure.name, decisions[i].label) : [];
    if (attempts.length > 0) {
      console.log(`  reruns: ${attempts.map((attempt) => attempt.outcome).join(', ')}`);
    }
    return {
      test: failure.name,
      ...decisions[i],
      reruns: attempts.map((attempt) => attempt.outcome),
      ...decideResult(decisions[i].label, attempts),
    };
  });

  const run = {
    runId,
    dryRun,
    build: process.env.BUILD_NUMBER || 'local', // Jenkins sets BUILD_NUMBER
    appUrl: process.env.BASE_URL || 'http://localhost:3000',
    suiteSize: suite.length,
    passedFirstTime: tests.length - failures.length,
    notRun,
    recentChanges,
    reviews,
  };

  // 4. Write the outputs.
  emptyFolder(path.join(outputDir, 'bugs'), '.md');
  emptyFolder(path.join(outputDir, 'proposals'), '.diff');
  const bugs = []; // the same texts, kept for report.html
  const diffs = [];
  for (const [i, review] of reviews.entries()) {
    const failure = failures[i];

    if (review.result === 'bug confirmed') {
      review.output = `bugs/${fileName(failure.name)}.md`;
      const past = pastResults(history, failure.name).slice(-10);
      const commit = recentChanges.find((change) => change.id === review.suspectedCommit);
      const text = buildBugReport(review, failure, past, run, commit);
      fs.writeFileSync(path.join(outputDir, review.output), text);
      bugs.push({ test: failure.name, text });
    }

    if (review.group === 'test_update') {
      const { diff, error } = await proposeUpdate(failure, review.reason, {
        recentChanges, model: MODEL,
      });
      if (diff) {
        review.output = `proposals/${fileName(failure.name)}.diff`;
        fs.writeFileSync(path.join(outputDir, review.output), diff);
        diffs.push({ test: failure.name, text: diff });
      } else {
        // Without a proposal, a person has to update the test.
        review.group = 'needs_person';
        review.note = `No update could be proposed: ${error}`;
      }
    }
  }

  const summary = buildSummary(run);
  fs.writeFileSync(path.join(outputDir, 'summary.md'), summary);

  // One line per failure, plus one line for the final suggestion.
  const time = new Date().toISOString();
  const log = [
    ...reviews.map((review) => ({ type: 'failure', ...review })),
    { type: 'suggestion', ...suggest(run), notRun },
  ].map((entry) => JSON.stringify({ time, runId, build: run.build, dryRun, ...entry }) + '\n');
  fs.appendFileSync(path.join(outputDir, 'decisions.jsonl'), log.join(''));

  // 5. Save the history. A dry run does not rerun flaky tests, so its
  // results are incomplete and would give misleading history.
  if (!dryRun) {
    const results = {};
    for (const test of tests) {
      const review = reviews.find((r) => r.test === test.name);
      if (!review) results[test.name] = { status: 'passed' };
      else {
        const status = review.group === 'passed_on_rerun' ? 'passed_on_rerun' : 'failed';
        results[test.name] = { status, error: test.error };
      }
    }
    history.push({ runId, date: runId.slice(0, 10), build: run.build, results });
    saveHistory(HISTORY_FILE, history);
  }

  // 6. Write the dashboard.
  const dashboardFile = path.join(outputDir, 'report.html');
  fs.writeFileSync(
    dashboardFile,
    buildDashboard({ run, tests, suite, bugs, diffs, pastRuns: history })
  );

  console.log(`\n${summary}`);
  console.log(`Saved in: ${outputDir}`);
  console.log(`Dashboard: ${dashboardFile}`);
}

main().catch((error) => {
  console.error(`Agent stopped: ${error.message}`);
  process.exitCode = 1;
});
