// Reads a JUnit XML report and turns it into a simple list of tests.
const fs = require('fs');
const { XMLParser } = require('fast-xml-parser');

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  parseAttributeValue: false, // keep names and messages as text
  isArray: (name) => name === 'testsuite' || name === 'testcase',
});

// Returns { runId, tests: [{ name, title, file, passed, error, details }] }.
function readResults(file) {
  const report = parser.parse(fs.readFileSync(file, 'utf8'));
  const suites = report.testsuites?.testsuite || [];

  const tests = suites
    .flatMap((suite) =>
      (suite.testcase || []).map((testcase) => ({ ...testcase, file: suite.file }))
    )
    .filter((testcase) => testcase.skipped === undefined) // a skipped test did not run
    .map((testcase) => {
      const failure = testcase.failure;
      return {
        name: testcase.name, // full name, for example "Part page saves the part"
        title: testcase.classname, // just the test's own title: "saves the part"
        file: testcase.file, // the test file it is in
        passed: failure === undefined,
        error: failure?.message || '', // short error message
        details: failure?.['#text'] || '', // error plus stack trace
      };
    });

  // The start time identifies this run in history.json.
  return { runId: suites[0]?.timestamp, tests };
}

module.exports = { readResults };
