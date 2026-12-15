// Finds tests that keep changing between pass and fail, and suggests how to make
// them more stable. Uses only the history and simple code rules. No AI is used here.
const fs = require('fs');
const path = require('path');
const { pastResults } = require('./history');
const { findTestCode } = require('./testcode');

const TESTS_FOLDER = path.join(__dirname, '..', 'tests');

// A test that breaks once and stays broken changes only once, so it is not flaky.
const MIN_CHANGES = 2;
const MIN_SCORE = 0.3;

// A wait that gives up sooner than this is probably too short for a slow computer.
const SHORT_WAIT_MS = 5000;
const LONGER_WAIT_MS = 10000;

// How often the first result of a run differs from the run before, from 0 to 1.
// "Passed on rerun" counts as a fail, because the first try failed.
function flakiness(results) {
  const passed = results.map((result) => result.status === 'passed');
  const changes = passed.filter((value, i) => i > 0 && value !== passed[i - 1]).length;
  const score = passed.length > 1 ? changes / (passed.length - 1) : 0;
  return { runs: passed.length, changes, score, flaky: changes >= MIN_CHANGES && score >= MIN_SCORE };
}

// The stricter flaky rule: a test only counts as flaky when it both passed and failed
// on the same commit, so no code change can explain the difference. "Passed on rerun"
// is such a case too: it failed and then passed in one build. Returns
// { commit, text } for the latest such commit, or null.
function sameCommitEvidence(results) {
  const byCommit = new Map();
  for (const result of results) {
    if (!result.commit) continue;
    if (!byCommit.has(result.commit)) byCommit.set(result.commit, []);
    byCommit.get(result.commit).push(result);
  }
  for (const [commit, runs] of [...byCommit].reverse()) {
    const passed = runs.filter((r) => r.status === 'passed');
    const failed = runs.filter((r) => r.status === 'failed');
    if (passed.length > 0 && failed.length > 0) {
      const builds = [failed[0], passed[0]].map((r) => r.build).sort().join(' and ');
      return { commit, text: `Passed and failed on commit ${commit} (builds ${builds})` };
    }
    const rerun = runs.find((r) => r.status === 'passed_on_rerun');
    if (rerun) {
      return { commit, text: `Failed, then passed on rerun, on commit ${commit} (build ${rerun.build})` };
    }
  }
  return null;
}

// "Part page saves the part" -> the code of it('saves the part', ...)
function codeOf(testName) {
  for (const name of fs.readdirSync(TESTS_FOLDER).filter((n) => n.endsWith('.test.js'))) {
    const file = path.join(TESTS_FOLDER, name);
    const titles = [...fs.readFileSync(file, 'utf8').matchAll(/^\s*it\('(.+?)',/gm)];
    const title = titles.map((match) => match[1]).find((t) => testName.endsWith(` ${t}`));
    if (title) return findTestCode(file, title);
  }
  return null;
}

// Looks for common causes of flaky UI tests. Returns { text, before, after }.
function suggestFix(code) {
  const lines = (code || '').split('\n').map((line) => line.trim());
  const seconds = (ms) => `${Number(ms) / 1000} s`;

  const sleep = lines.find((line) => /\bsleep\(\d+\)/.test(line));
  if (sleep) {
    return {
      text: 'Replace the fixed pause with waiting for the element to appear.',
      before: sleep,
      after: "await driver.wait(until.elementLocated(By.id('...')), 10000);",
    };
  }

  const wait = lines.find((line) => Number(line.match(/\.wait\(.*, (\d+)\)/)?.[1]) < SHORT_WAIT_MS);
  if (wait) {
    const ms = wait.match(/, (\d+)\)[^,]*$/)[1];
    return {
      text:
        `Replace the ${seconds(ms)} limit with a longer one, such as ${seconds(LONGER_WAIT_MS)}. ` +
        'The wait still ends as soon as the element appears, so a passing test is not slower.',
      before: wait,
      after: wait.replace(`, ${ms})`, `, ${LONGER_WAIT_MS})`),
    };
  }

  const find = lines.find((line) => line.includes('driver.findElement('));
  if (find) {
    return {
      text: 'Wait for the element to appear before using it.',
      before: find,
      after: find.replace(/driver\.findElement\((By\.\w+\((['"]).*?\2\))\)/, 'driver.wait(until.elementLocated($1), 10000)'),
    };
  }
  return { text: 'No common cause was found in the code. Check this test by hand.' };
}

// One entry per test, the most flaky first.
function flakyReport(history) {
  const names = [...new Set(history.flatMap((run) => Object.keys(run.results)))];
  return names
    .map((test) => {
      const past = pastResults(history, test);
      const result = flakiness(past);
      // Only with same-commit evidence (see sameCommitEvidence).
      const evidence = sameCommitEvidence(past);
      result.flaky = result.flaky && Boolean(evidence);
      return {
        test, ...result,
        evidence: evidence?.text,
        suggestion: result.flaky ? suggestFix(codeOf(test)) : undefined,
      };
    })
    .sort((a, b) => b.score - a.score);
}

module.exports = { flakyReport, flakiness, suggestFix, sameCommitEvidence };
