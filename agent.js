// The run-and-review agent:
//   1. read the test report
//   2. label each failure
//   3. rerun the failures that may be glitches
//   4. write the summary, draft bug reports, proposed test updates and decision log
//   5. save the results to history.json
//   6. write report.html, one page with all of the above, and run.json with the
//      times and API cost for the control panel
// Run the tests first ("npm test") and keep the app running for the reruns.
//
// Option: --dry-run makes no Claude API calls, writes its output to the
// dry-run folder and does not change history.json.
const fs = require('fs');
const path = require('path');
const { parseArgs } = require('util');

const { MODEL } = require('./lib/env'); // also reads .env
const { getUsage } = require('./lib/claude');
const { readResults } = require('./lib/results');
const { loadHistory, pastResults, saveHistory } = require('./lib/history');
const { classifyAll } = require('./lib/classify');
const { listTests, rerun } = require('./lib/rerun');
const { proposeUpdate } = require('./lib/propose');
const { verifyFix } = require('./lib/verify');
const { groupFailures } = require('./lib/groups');
const { fileName } = require('./lib/names');
const { suggest, fixWords, buildSummary, buildBugReport } = require('./lib/reports');
const { buildDashboard } = require('./lib/dashboard');

const RESULTS_FILE = path.join(__dirname, 'reports', 'results.xml');
// The tests save a screenshot of each failure here (see tests/support/browser.js).
const SCREENSHOT_DIR =
  process.env.SCREENSHOT_DIR || path.join(__dirname, 'reports', 'screenshots');
// The API tests save the request and response of each failure here (see tests/support/api.js).
const EXCHANGE_DIR =
  process.env.API_EXCHANGE_DIR || path.join(__dirname, 'reports', 'api-exchanges');
const CHANGES_FILE = path.join(__dirname, 'recent-changes.json');
// Jenkins sets HISTORY_FILE to a place that is kept between builds.
const HISTORY_FILE = process.env.HISTORY_FILE || path.join(__dirname, 'history.json');

// Tells the control panel what is happening. Does nothing when the agent
// is started from a terminal, because then there is no one to send to.
function sendProgress(message) {
  if (!process.send) return Promise.resolve();
  // Wait until it is sent, because a rerun blocks this process.
  return new Promise((resolve) => process.send(message, resolve));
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
  const startedAt = Date.now();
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
  const testsEndedAt = fs.statSync(RESULTS_FILE).mtimeMs; // Mocha writes the report at the end
  if (tests.length === 0) {
    throw new Error(
      'The test report is empty. Chrome may not have started, or the disk may be full. ' +
        'Run "npm test" to see why.'
    );
  }
  const recentChanges = JSON.parse(fs.readFileSync(CHANGES_FILE, 'utf8'));
  const suite = listTests();
  const notRun = suite.filter((name) => !tests.some((test) => test.name === name));

  // If the agent already reviewed this same report, replace that history entry.
  const history = loadHistory(HISTORY_FILE).filter((run) => run.runId !== runId);

  // 2. Label the failures.
  const failures = tests.filter((test) => !test.passed);

  // Keep the screenshots of this run's failures. A file older than the run
  // belongs to an earlier run, so it is left out.
  emptyFolder(path.join(outputDir, 'screenshots'), '.png');
  const runStartedAt = Date.parse(`${runId}Z`) - 1000; // runId is in UTC
  const screenshots = {};
  for (const failure of failures) {
    const name = `${fileName(failure.name)}.png`;
    const file = path.join(SCREENSHOT_DIR, name);
    if (fs.existsSync(file) && fs.statSync(file).mtimeMs >= runStartedAt) {
      fs.copyFileSync(file, path.join(outputDir, 'screenshots', name));
      screenshots[failure.name] = name;
    }
  }
  // The same for the request and response of failed API tests.
  emptyFolder(path.join(outputDir, 'api-exchanges'), '.json');
  const exchanges = {};
  for (const failure of failures) {
    const file = path.join(EXCHANGE_DIR, `${fileName(failure.name)}.json`);
    if (fs.existsSync(file) && fs.statSync(file).mtimeMs >= runStartedAt) {
      fs.copyFileSync(file, path.join(outputDir, 'api-exchanges', path.basename(file)));
      exchanges[failure.name] = JSON.parse(fs.readFileSync(file, 'utf8'));
      failure.exchange = exchanges[failure.name];
    }
  }
  // API tests are the ones in a suite with "API" in its name, for example "Part API".
  const apiTests = tests
    .filter((test) => /\bAPI\b/.test(test.name.slice(0, test.name.length - test.title.length)))
    .map((test) => test.name);
  console.log(`Read ${tests.length} results: ${failures.length} failed.`);
  await sendProgress({ type: 'step', text: 'Labelling the failures' });
  const decisions = await classifyAll(failures, {
    history, recentChanges, model: MODEL, dryRun,
  });

  for (const [i, { label, decidedBy, confidence }] of decisions.entries()) {
    await sendProgress({ type: 'label', test: failures[i].name, label, decidedBy, confidence });
  }

  // 3. Rerun where the label allows it.
  await sendProgress({ type: 'step', text: 'Rerunning possible glitches' });
  const reviews = [];
  for (const [i, failure] of failures.entries()) {
    // A failed setup step is reported under its own name and cannot be rerun.
    const isTest = suite.includes(failure.name);
    console.log(`Reviewing "${failure.name}": ${decisions[i].label}`);
    const onAttempt = (attempt, outcome) =>
      sendProgress({ type: 'rerun', test: failure.name, attempt, outcome });
    const attempts = isTest ? await rerun(failure.name, decisions[i].label, onAttempt) : [];
    if (attempts.length > 0) {
      console.log(`  reruns: ${attempts.map((attempt) => attempt.outcome).join(', ')}`);
    }
    reviews.push({
      test: failure.name,
      title: failure.title,
      file: failure.file && path.relative(__dirname, failure.file),
      error: failure.error,
      isSetup: !isTest,
      ...decisions[i],
      reruns: attempts.map((attempt) => attempt.outcome),
      ...decideResult(decisions[i].label, attempts),
    });
    await sendProgress({ type: 'result', test: failure.name, result: reviews[i].result });
  }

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
    apiTests,
    // The past builds were made by scripts/sample-history.js.
    sampleData: history.some((past) => past.sample),
  };

  // 4. Write the outputs.
  await sendProgress({ type: 'step', text: 'Writing the reports' });
  emptyFolder(path.join(outputDir, 'bugs'), '.md');
  emptyFolder(path.join(outputDir, 'proposals'), '.diff');
  const bugs = []; // the same texts, kept for report.html
  const diffs = [];
  let bugsReadyAt = null;
  // Confirmed bugs with the same cause (the triage's causeId) get one report
  // together, for example the same wrong mass on the page and in the API.
  const bugGroups = new Map();
  for (const [i, review] of reviews.entries()) {
    if (review.result !== 'bug confirmed') continue;
    const key = review.causeId || (review.causeGroup && `group:${review.causeGroup[0]}`) || `test:${review.test}`;
    if (!bugGroups.has(key)) bugGroups.set(key, []);
    bugGroups.get(key).push({
      review,
      failure: failures[i],
      past: pastResults(history, failures[i].name).slice(-10),
    });
  }
  for (const items of bugGroups.values()) {
    // Browser tests first: they are the easiest to follow by hand, and the
    // report is named after the first test.
    items.sort((a, b) => Boolean(a.failure.exchange) - Boolean(b.failure.exchange));
    const output = `bugs/${fileName(items[0].failure.name)}.md`;
    for (const { review } of items) review.output = output;
    const commitId = items.map(({ review }) => review.suspectedCommit).find(Boolean);
    const commit = recentChanges.find((change) => change.id === commitId);
    const text = buildBugReport(items, run, commit);
    fs.writeFileSync(path.join(outputDir, output), text);
    bugs.push({ tests: items.map(({ failure }) => failure.name), text });
    bugsReadyAt = Date.now();
  }

  // Test updates come after the bug reports, because they take longer.
  for (const [i, review] of reviews.entries()) {
    const failure = failures[i];
    if (review.group === 'test_update') {
      const { diff, error } = await proposeUpdate(failure, review.reason, {
        recentChanges, model: MODEL,
      });
      if (diff) {
        review.output = `proposals/${fileName(failure.name)}.diff`;
        fs.writeFileSync(path.join(outputDir, review.output), diff);

        // Try the update in a temporary copy. The real test file is not changed.
        await sendProgress({ type: 'fix', test: failure.name, fix: 'checking' });
        console.log(`Checking the proposed update for "${failure.title}"...`);
        review.fix = verifyFix(failure, diff);
        console.log(`  ${fixWords(review.fix)}. ${review.fix.note}`);
        await sendProgress({ type: 'fix', test: failure.name, fix: fixWords(review.fix) });
        diffs.push({ test: failure.name, text: diff, fix: review.fix });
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

  // A failure with the label "unsure" still needs a person to find the cause.
  const toPerson = reviews.filter((review) => review.label === 'unsure').length;
  const facts = {
    runId,
    dryRun,
    triaged: reviews.length - toPerson,
    toPerson,
    agentMs: Date.now() - startedAt,
    bugsReadyMs: bugsReadyAt && Math.round(bugsReadyAt - testsEndedAt), // null without a bug report
    api: getUsage(),
    fixes: reviews.filter((r) => r.fix).map((r) => ({ test: r.test, ...r.fix })),
    screenshots,
    apiTests,
    exchanges,
    // The stricter flaky rule's evidence: a pass and a fail on the same commit.
    flakyEvidence: Object.fromEntries(
      reviews.filter((r) => r.flakyEvidence).map((r) => [r.test, r.flakyEvidence])
    ),
    groups: groupFailures(reviews.map((review, i) => ({
      test: review.test,
      label: review.label,
      error: failures[i].error,
      cause: review.shortCause,
      why: review.groupedBy,
      // Tests in one bug report are one problem, and so are the tests that were
      // grouped before Claude was asked, or that Claude gave the same cause.
      sameAs: review.output?.startsWith('bugs/')
        ? review.output
        : (review.causeGroup && `group:${review.causeGroup[0]}`) || (review.causeId && `cause:${review.causeId}`),
    }))),
  };
  fs.writeFileSync(path.join(outputDir, 'run.json'), JSON.stringify(facts, null, 2) + '\n');

  await sendProgress({ type: 'verdict', verdict: suggest(run).verdict });
  console.log(`\n${summary}`);
  console.log(`Saved in: ${outputDir}`);
  console.log(`Dashboard: ${dashboardFile}`);
}

main().catch((error) => {
  console.error(`Agent stopped: ${error.message}`);
  process.exitCode = 1;
});
