// Runs the triage on made-up failures with known correct labels and counts the matches.
const fs = require('fs');
const path = require('path');
const { classifyAll } = require('./classify');
const { ROOT } = require('./env');

const CASES_FILE = path.join(ROOT, 'fixtures', 'triage-cases.json');

// Returns { matched, checked, total, causes, cases: [{ name, expected, got, decidedBy,
// confidence, reason, flakyEvidence, causeGroup }] }. "causes" is the number of
// questions Claude got, after failures with the same signals were grouped.
async function checkAccuracy({ model, dryRun }) {
  const { recentChanges, cases, commits = [] } = JSON.parse(fs.readFileSync(CASES_FILE, 'utf8'));

  // Turn each case's list of past results into the same form as history.json.
  const longest = Math.max(...cases.map((c) => c.pastResults.length));
  const history = Array.from({ length: longest }, (_, i) => ({
    date: `2026-12-${String(i + 1).padStart(2, '0')}`,
    build: String(i + 1),
    commit: commits[i],
    results: Object.fromEntries(
      cases.filter((c) => c.pastResults[i]).map((c) => [c.name, { status: c.pastResults[i] }])
    ),
  }));
  const failures = cases.map(({ name, error, testCode }) => ({
    name, title: name, error, details: error, testCode,
  }));

  const decisions = await classifyAll(failures, { history, recentChanges, model, dryRun });
  const results = cases.map(({ name, expected }, i) => {
    const { label, decidedBy, confidence, reason, flakyEvidence, causeGroup } = decisions[i];
    // Without an answer the label is "unsure" by default. That is not a triage
    // result, so it counts as "not checked", even if the correct label is "unsure".
    const answered = !decidedBy.startsWith('fallback');
    return {
      name, expected, got: answered ? label : null, decidedBy, confidence,
      reason: answered ? reason : undefined, flakyEvidence, causeGroup,
    };
  });
  const checked = results.filter((r) => r.got !== null);
  // When nothing but the rule answered in a real check, show why.
  const error = !dryRun && checked.length < results.length
    ? decisions.find((d) => d.decidedBy.startsWith('fallback')).reason
    : undefined;
  return {
    matched: checked.filter((r) => r.got === r.expected).length,
    checked: checked.length,
    total: results.length,
    // Each group of failures was one question; rule answers were free.
    causes: new Set(results.map((r, i) => (r.causeGroup ? r.causeGroup[0] : cases[i].name))).size,
    cases: results,
    error,
  };
}

module.exports = { checkAccuracy };
