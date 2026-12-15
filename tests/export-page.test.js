// Browser tests for the export page. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: the app and everything in it is made up.
const assert = require('assert');
const { By, until } = require('selenium-webdriver');
const { useBrowser } = require('./support/browser');

describe('Export page', function () {
  let driver;
  useBrowser('/export.html', (d) => { driver = d; });

  // The format list appears after the data has loaded.
  async function formatList() {
    await driver.wait(until.elementLocated(By.css('#format option')), 3000);
    return driver.findElement(By.id('format'));
  }

  it('lists the export formats', async function () {
    await formatList();
    const options = await driver.findElements(By.css('#format option'));
    const formats = await Promise.all(options.map((option) => option.getText()));
    assert.deepStrictEqual(
      formats, ['STEP', 'IGES', 'STL', 'OBJ', 'PDF'],
      `Expected formats STEP, IGES, STL, OBJ, PDF but got ${formats.join(', ')}`
    );
  });

  it('selects STEP by default', async function () {
    const list = await formatList();
    assert.strictEqual(await list.getAttribute('value'), 'STEP');
  });

  it('shows the export file name', async function () {
    await formatList();
    const name = await driver.findElement(By.id('file-name'));
    await driver.wait(until.elementTextIs(name, 'demo-bracket.step'), 3000);
  });

  it('changes the file name with the format', async function () {
    const list = await formatList();
    await list.findElement(By.xpath("//option[text()='STL']")).click();
    const name = await driver.findElement(By.id('file-name'));
    await driver.wait(until.elementTextIs(name, 'demo-bracket.stl'), 3000);
  });

  it('starts an export', async function () {
    await driver.findElement(By.id('start-export')).click();
    const status = await driver.findElement(By.id('export-status')).getText();
    assert.strictEqual(status, 'Export started');
  });
});
