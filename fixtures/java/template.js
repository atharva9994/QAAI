// DEMO: converted from a sample Java test. Check it before you use it.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

describe('Part page (converted from Java)', function () {
  let driver;
  let chromeFolder;

  before(async function () {
    this.timeout(120000);
    chromeFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'part-page-chrome-'));
    const options = new chrome.Options().addArguments(
      '--headless=new',
      '--remote-debugging-pipe',
      `--user-data-dir=${chromeFolder}`
    );
    if (process.env.CHROME_NO_SANDBOX) {
      options.addArguments('--no-sandbox', '--disable-dev-shm-usage');
    }
    driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  });

  after(async function () {
    if (driver) await driver.quit();
    if (chromeFolder) {
      fs.rmSync(chromeFolder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    }
  });

  beforeEach(async function () {
    await driver.get(BASE_URL);
  });

// CONVERTED TESTS
});
