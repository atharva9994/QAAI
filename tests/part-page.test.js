// Selenium tests for the part page. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const MATERIAL_SERVICE_URL =
  process.env.MATERIAL_SERVICE_URL || 'http://127.0.0.1:5999/materials';

// Small helper: GET a URL and return its status code.
function getStatusCode(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (response) => {
        response.resume(); // we only need the status code, so discard the body
        resolve(response.statusCode);
      })
      .on('error', reject);
  });
}

describe('Part page', function () {
  let driver;
  let chromeFolder;

  // Open one headless Chrome for all tests. The longer timeout allows for
  // Selenium downloading a matching chromedriver on the first run.
  before(async function () {
    this.timeout(120000);
    // Use our own temporary folder for Chrome's data, so we can delete it afterwards.
    // Otherwise Chrome leaves several megabytes behind after every run.
    chromeFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'part-page-chrome-'));

    // The pipe option hides Chrome's "DevTools listening" line: Chrome then talks
    // to chromedriver through a pipe instead of opening a debugging port.
    const options = new chrome.Options().addArguments(
      '--headless=new',
      '--remote-debugging-pipe',
      `--user-data-dir=${chromeFolder}`
    );
    // In a normal Docker container, Chrome's own sandbox does not work and shared
    // memory is small. Jenkins and GitLab CI set this variable to allow for that.
    // The tests only open our own local page.
    if (process.env.CHROME_NO_SANDBOX) {
      options.addArguments('--no-sandbox', '--disable-dev-shm-usage');
    }
    driver = await new Builder()
      .forBrowser('chrome')
      .setChromeOptions(options)
      .build();
  });

  after(async function () {
    if (driver) await driver.quit();
    // Chrome may hold on to its files for a moment after closing, so try a few times.
    if (chromeFolder) {
      fs.rmSync(chromeFolder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    }
  });

  // Keep a screenshot of every failed test, so people can see what Chrome showed.
  // The agent adds it to its results. The file name is made like fileName in
  // lib/names.js. This file cannot load that one, because it is also run from a
  // temporary copy when the agent checks a proposed fix.
  afterEach(async function () {
    if (this.currentTest.state !== 'failed' || !driver) return;
    const name = this.currentTest.fullTitle().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const folder = process.env.SCREENSHOT_DIR || path.join(process.cwd(), 'reports', 'screenshots');
    try {
      const image = await driver.takeScreenshot();
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, `${name}.png`), image, 'base64');
    } catch (error) {
      // A missing screenshot must not turn into a test failure.
      console.log(`No screenshot for "${this.currentTest.title}": ${error.message}`);
    }
  });

  // Reload the page before every test so tests do not affect each other.
  beforeEach(async function () {
    await driver.get(BASE_URL);
  });

  it('shows the page title', async function () {
    assert.strictEqual(await driver.getTitle(), 'CAD Part Viewer');
  });

  it('shows the part name', async function () {
    const name = await driver.findElement(By.id('part-name'));
    await driver.wait(until.elementTextIs(name, 'Demo Bracket'), 3000);
  });

  it('starts with status Ready', async function () {
    const status = await driver.findElement(By.id('status')).getText();
    assert.strictEqual(status, 'Ready');
  });

  it('exports the part', async function () {
    await driver.findElement(By.id('export')).click();
    const status = await driver.findElement(By.id('status')).getText();
    assert.strictEqual(status, 'Exported');
  });

  it('saves the part', async function () {
    await driver.findElement(By.xpath("//button[text()='Save']")).click();
    const status = await driver.findElement(By.id('status')).getText();
    assert.strictEqual(status, 'Saved');
  });

  it('shows the correct mass', async function () {
    const mass = await driver.findElement(By.id('mass'));
    await driver.wait(until.elementTextMatches(mass, /\S/), 3000); // wait for data
    const text = await mass.getText();
    assert.strictEqual(text, '7.85', `Expected mass 7.85 but got ${text}`);
  });

  it('shows the preview', async function () {
    const preview = await driver.wait(until.elementLocated(By.id('preview')), 1500);
    assert.strictEqual(await preview.getText(), 'Preview ready');
  });

  it('reaches the material service', async function () {
    assert.strictEqual(await getStatusCode(MATERIAL_SERVICE_URL), 200);
  });
});
