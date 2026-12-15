// "Part page saves the part" -> "part-page-saves-the-part"
// tests/support/browser.js has its own copy, because test files cannot load this
// file when they run in a temporary folder. Keep both the same.
function fileName(testName) {
  return testName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

module.exports = { fileName };
