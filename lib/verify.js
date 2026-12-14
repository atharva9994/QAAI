// Checks whether a proposed test update works, without applying it to the real file.
const fs = require('fs');
const path = require('path');
const { applyPatch } = require('diff');
const { findUnsafeWord, runCopy } = require('./sandbox');

// Returns { verified, note }.
function verifyFix(failure, diff) {
  const source = fs.readFileSync(failure.file, 'utf8');
  const updated = applyPatch(source, diff);
  if (updated === false) {
    return { verified: false, note: 'The change does not fit the current test file.' };
  }

  const addedLines = diff.split('\n').filter((line) => /^\+(?!\+\+ )/.test(line)).join('\n');
  const word = findUnsafeWord(addedLines);
  if (word) {
    return { verified: false, note: `Not run, because the change uses "${word}". Check it by hand.` };
  }

  const tests = runCopy(path.basename(failure.file), updated, failure.name);
  const test = tests.find((t) => t.name === failure.name);
  if (!test) {
    const error = tests[0]?.error || 'No report was produced.';
    return { verified: false, note: `The test could not run. ${error}` };
  }
  return test.passed
    ? { verified: true, note: 'The test passed once with this change, in a temporary copy.' }
    : { verified: false, note: `The test still fails with this change: ${test.error}` };
}

module.exports = { verifyFix };
