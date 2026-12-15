// Shared setup for the browser tests: one headless Chrome per suite, a fresh page
// before every test, and a screenshot of every failed test.
//
// The agent also runs a test file from a temporary copy when it checks a proposed
// fix (lib/sandbox.js). It copies this folder along, so keep these helpers free of
// other project files.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Builder } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// "Part page saves the part" -> "part-page-saves-the-part". The same as fileName
// in lib/names.js, which this file cannot load. Keep both the same.
function fileName(testName) {
  return testName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Call inside describe(). Opens "page" before every test and gives the driver to
// setDriver once Chrome has started.
function useBrowser(page, setDriver) {
  let driver;
  let chromeFolder;

  // The longer timeout allows for Selenium downloading a matching chromedriver on the first run.
  before(async function () {
    this.timeout(120000);
    // Our own temporary folder for Chrome's data, so it can be deleted afterwards.
    chromeFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'sample-chrome-'));
    // The pipe option hides Chrome's "DevTools listening" line.
    const options = new chrome.Options().addArguments(
      '--headless=new',
      '--remote-debugging-pipe',
      `--user-data-dir=${chromeFolder}`
    );
    // In a normal Docker container, Chrome's own sandbox does not work and shared
    // memory is small. Jenkins and GitLab CI set this variable to allow for that.
    // The tests only open our own local pages.
    if (process.env.CHROME_NO_SANDBOX) {
      options.addArguments('--no-sandbox', '--disable-dev-shm-usage');
    }
    driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
    setDriver(driver);
  });

  after(async function () {
    if (driver) await driver.quit();
    // Chrome may hold on to its files for a moment after closing, so try a few times.
    if (chromeFolder) {
      fs.rmSync(chromeFolder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    }
  });

  // Reload the page before every test so tests do not affect each other.
  beforeEach(async function () {
    await driver.get(`${BASE_URL}${page}`);
  });

  // Keep a screenshot of every failed test, so people can see what Chrome showed.
  afterEach(async function () {
    if (this.currentTest.state !== 'failed' || !driver) return;
    const folder = process.env.SCREENSHOT_DIR || path.join(process.cwd(), 'reports', 'screenshots');
    try {
      const image = await driver.takeScreenshot();
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, `${fileName(this.currentTest.fullTitle())}.png`), image, 'base64');
    } catch (error) {
      // A missing screenshot must not turn into a test failure.
      console.log(`No screenshot for "${this.currentTest.title}": ${error.message}`);
    }
  });
}

module.exports = { useBrowser, fileName, BASE_URL };
