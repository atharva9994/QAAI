// Writes SAMPLE DATA to history.json: 18 made-up past builds of the sample suite,
// with made-up commits and authors. It fits the failures planted in app/server.js:
//   - the two flaky tests go on and off, and pass and fail on the same commit
//     (nightly rebuilds run the same commit again)
//   - the material service and the render service were each down once before
//   - one old assembly bug failed in one build and was fixed in the next
//   - everything planted by the newest commits (recent-changes.json) passed so far
// Usage: node scripts/sample-history.js   (it replaces history.json)
const path = require('path');
const { listTests } = require('../lib/rerun');
const { saveHistory } = require('../lib/history');

const HISTORY_FILE = process.env.HISTORY_FILE || path.join(__dirname, '..', 'history.json');

// [build, date, commit, author, message]. A commit used twice is a nightly rebuild.
const BUILDS = [
  [101, '2026-11-24', '3c1d9e0', 'dev-one', 'Add the list of views to the drawing page'],
  [102, '2026-11-25', '7a2f4b1', 'dev-three', 'Update the export page styles'],
  [103, '2026-11-26', '7a2f4b1', 'dev-three', 'Update the export page styles'],
  [104, '2026-11-27', 'e5b03c7', 'dev-two', 'Load the assembly parts in one request'],
  [105, '2026-11-28', '91d6a2f', 'dev-two', 'Fix the missing pin row in the assembly table'],
  [106, '2026-11-30', '91d6a2f', 'dev-two', 'Fix the missing pin row in the assembly table'],
  [107, '2026-12-01', '4f8e1b3', 'dev-five', 'Add a password help link to the sign-in page'],
  [108, '2026-12-02', 'c02a9d5', 'dev-four', 'Tidy the export job queue'],
  [109, '2026-12-03', 'c02a9d5', 'dev-four', 'Tidy the export job queue'],
  [110, '2026-12-04', '6b7c3e8', 'dev-one', 'Show the revision letter on the part page'],
  [111, '2026-12-05', 'd93f1a4', 'dev-three', 'Add the sheet size to the drawing API'],
  [112, '2026-12-07', '2e6a8c9', 'dev-five', 'Clearer error message on the sign-in page'],
  [113, '2026-12-08', '8f4d2b6', 'dev-four', 'Load the part preview in the background'],
  [114, '2026-12-09', '8f4d2b6', 'dev-four', 'Load the part preview in the background'],
  [115, '2026-12-10', 'a07e5d1', 'dev-two', 'Answer 404 for unknown assemblies'],
  [116, '2026-12-11', '5c9b4f2', 'dev-one', 'Update the text on the export page'],
  [117, '2026-12-12', '5c9b4f2', 'dev-one', 'Update the text on the export page'],
  [118, '2026-12-13', 'f1e6c80', 'dev-three', 'Show the export file name'],
];

const PREVIEW_ERROR = 'Waiting for element to be located By(css selector, *[id="preview"])\nWait timed out after 1502ms';
const STEP_ERROR = 'Export job job-4 was still running after 1000 ms';

// Results that were not "passed", by test and build.
// F = failed (also on every rerun), R = failed, then passed on rerun.
const NOT_PASSED = {
  'Part page shows the preview': { error: PREVIEW_ERROR, builds: { 103: 'F', 105: 'R', 108: 'R', 111: 'R', 113: 'F', 116: 'F' } },
  'Export API finishes a STEP export': { error: STEP_ERROR, builds: { 104: 'R', 107: 'F', 109: 'F', 112: 'R', 114: 'F', 117: 'R' } },
  'Part page reaches the material service': { error: 'connect ECONNREFUSED 127.0.0.1:5999', builds: { 110: 'F' } },
  'Drawing API renders the drawing as PDF': {
    error: 'GET /api/drawings/DRW-1001/pdf returned 504 Gateway Timeout: Render service did not answer within 1000 ms',
    builds: { 111: 'F' },
  },
  'Assembly page lists the parts of the assembly': {
    error: 'Expected values to be strictly equal:\n\n2 !== 3\n',
    builds: { 104: 'F' },
  },
};

function main() {
  const tests = listTests();
  const missing = Object.keys(NOT_PASSED).filter((name) => !tests.includes(name));
  if (missing.length > 0) throw new Error(`These tests no longer exist: ${missing.join(', ')}`);

  const history = BUILDS.map(([build, date, commit, author, message]) => {
    const results = {};
    for (const test of tests) {
      const mark = NOT_PASSED[test]?.builds[build];
      if (!mark) results[test] = { status: 'passed' };
      else results[test] = { status: mark === 'R' ? 'passed_on_rerun' : 'failed', error: NOT_PASSED[test].error };
    }
    return { runId: `${date}T02:00:00`, date, build: String(build), commit, author, message, sample: true, results };
  });
  saveHistory(HISTORY_FILE, history);
  console.log(`Wrote ${history.length} sample builds of ${tests.length} tests to ${HISTORY_FILE}`);
}

main();
