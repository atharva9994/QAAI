// Browser tests for the part page. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: the app and everything in it is made up.
const assert = require('assert');
const { By, until } = require('selenium-webdriver');
const { useBrowser } = require('./support/browser');
const { getStatusCode } = require('./support/api');

const MATERIAL_SERVICE_URL =
  process.env.MATERIAL_SERVICE_URL || 'http://127.0.0.1:5999/materials';

describe('Part page', function () {
  let driver;
  useBrowser('/', (d) => { driver = d; });

  it('shows the page title', async function () {
    assert.strictEqual(await driver.getTitle(), 'CAD Part Viewer');
  });

  it('shows the part name', async function () {
    const name = await driver.findElement(By.id('part-name'));
    await driver.wait(until.elementTextIs(name, 'Demo Bracket'), 3000);
  });

  it('shows the material', async function () {
    const material = await driver.findElement(By.id('material'));
    await driver.wait(until.elementTextIs(material, 'Steel'), 3000);
  });

  it('shows the revision letter', async function () {
    const revision = await driver.findElement(By.id('revision'));
    await driver.wait(until.elementTextIs(revision, 'B'), 3000);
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
    await driver.findElement(By.id('show-preview')).click();
    const preview = await driver.wait(until.elementLocated(By.id('preview')), 1500);
    assert.strictEqual(await preview.getText(), 'Preview ready');
  });

  it('reaches the material service', async function () {
    assert.strictEqual(await getStatusCode(MATERIAL_SERVICE_URL), 200);
  });
});
