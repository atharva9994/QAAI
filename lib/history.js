// Keeps past runs in history.json, so the agent can check
// whether a test has failed before.
const fs = require('fs');

function loadHistory(file) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
}

// Returns one test's past results, oldest first.
function pastResults(history, testName) {
  return history
    .filter((run) => run.results[testName])
    .map((run) => ({ date: run.date, build: run.build, commit: run.commit, ...run.results[testName] }));
}

function saveHistory(file, history) {
  fs.writeFileSync(file, JSON.stringify(history, null, 2) + '\n');
}

module.exports = { loadHistory, pastResults, saveHistory };
