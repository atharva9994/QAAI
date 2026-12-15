// Runs a changed or new test file in a temporary folder, so the real files are
// never touched. The folder is always deleted afterwards.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkDiskSpace } = require('./disk');
const { readResults } = require('./results');
const { runMocha, exactName } = require('./rerun');

const NODE_MODULES = path.join(__dirname, '..', 'node_modules');
// The tests' shared helpers (one Chrome per suite, saving the API requests).
// They are copied along, because the test files load them.
const SUPPORT = path.join(__dirname, '..', 'tests', 'support');

// Code written by Claude runs on this computer, so it may only drive the browser.
// These words give access to files, programs, settings or the network. This is a
// simple safety net, not a full sandbox.
const NOT_ALLOWED =
  /\b(require|import|process|global|globalThis|module|eval|Function|constructor|fetch|fs|os|http|child_process)\b(?!:\/\/)/;

// Returns the first word that is not allowed, or null.
function findUnsafeWord(code) {
  return code.match(NOT_ALLOWED)?.[1] || null;
}

// Runs the file and returns its tests, like readResults. With a test name, runs only that test.
function runCopy(fileName, source, testName) {
  checkDiskSpace();
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'test-copy-'));
  try {
    const file = path.join(folder, fileName);
    const report = path.join(folder, 'results.xml');
    fs.writeFileSync(file, source);
    if (fs.existsSync(SUPPORT)) fs.cpSync(SUPPORT, path.join(folder, 'support'), { recursive: true });

    const env = {
      ...process.env,
      NODE_PATH: NODE_MODULES, // the copy is outside the project, so say where the packages are
      // Chrome's own temporary files also go in this folder, so they are deleted with it.
      TMP: folder, TEMP: folder, TMPDIR: folder,
    };
    delete env.ANTHROPIC_API_KEY; // the tests do not need it

    const args = [
      '--no-config',
      '--timeout', '15000',
      '--reporter', require.resolve('mocha-junit-reporter'),
      '--reporter-option', `mochaFile=${report}`,
      ...(testName ? ['--grep', exactName(testName)] : []),
      file,
    ];
    runMocha(args, { cwd: folder, env });
    return fs.existsSync(report) ? readResults(report).tests : [];
  } finally {
    // Chrome may hold on to its files for a moment after closing, so try a few times.
    fs.rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

module.exports = { findUnsafeWord, runCopy };
