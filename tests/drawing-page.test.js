// Browser tests for the drawing page. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: the app and everything in it is made up.
const assert = require('assert');
const { By, until } = require('selenium-webdriver');
const { useBrowser } = require('./support/browser');

describe('Drawing page', function () {
  let driver;
  useBrowser('/drawing.html', (d) => { driver = d; });

  // Waits until the field has text, then returns it.
  async function textOf(id) {
    const element = await driver.findElement(By.id(id));
    await driver.wait(until.elementTextMatches(element, /\S/), 3000);
    return element.getText();
  }

  it('shows the drawing number', async function () {
    assert.strictEqual(await textOf('drawing-number'), 'DRW-1001');
  });

  it('shows the sheet size', async function () {
    assert.strictEqual(await textOf('sheet-size'), 'A3');
  });

  it('shows the default scale', async function () {
    const scale = await textOf('scale');
    assert.strictEqual(scale, '1:1', `Expected scale 1:1 but got ${scale}`);
  });

  it('shows the drawing revision', async function () {
    assert.strictEqual(await textOf('revision'), 'B');
  });

  it('lists the drawing views', async function () {
    await driver.wait(until.elementLocated(By.css('#views li')), 3000);
    const views = await driver.findElements(By.css('#views li'));
    const names = await Promise.all(views.map((view) => view.getText()));
    assert.deepStrictEqual(names, ['Front', 'Top', 'Right']);
  });
});
