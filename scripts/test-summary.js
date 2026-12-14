// Prints the test results as a Markdown table, for the GitHub Actions run page.
// Usage: node scripts/test-summary.js
const fs = require('fs');
const path = require('path');
const { readResults } = require('../lib/results');

const file = path.join(__dirname, '..', 'reports', 'results.xml');

if (!fs.existsSync(file)) {
  console.log('## Test results\n\nNo test report was produced.');
} else {
  const { tests } = readResults(file);
  const failed = tests.filter((test) => !test.passed).length;
  // Keep each error on one line, so it fits in a table cell.
  const cell = (text) => text.replace(/\s+/g, ' ').replaceAll('|', '\\|').slice(0, 150);

  console.log(`## Test results: ${tests.length - failed} passed, ${failed} failed\n`);
  console.log('| Test | First result | Error |\n|---|---|---|');
  for (const test of tests) {
    console.log(`| ${cell(test.name)} | ${test.passed ? '✅ passed' : '❌ failed'} | ${cell(test.error)} |`);
  }
}
