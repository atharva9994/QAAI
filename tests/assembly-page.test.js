// Browser tests for the assembly page. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: the app and everything in it is made up.
const assert = require('assert');
const { By, until } = require('selenium-webdriver');
const { useBrowser } = require('./support/browser');

describe('Assembly page', function () {
  let driver;
  useBrowser('/assembly.html', (d) => { driver = d; });

  // The rows appear after the data has loaded.
  async function rows() {
    await driver.wait(until.elementLocated(By.css('.part-row')), 3000);
    return driver.findElements(By.css('.part-row'));
  }

  it('shows the assembly name', async function () {
    const name = await driver.findElement(By.id('assembly-name'));
    await driver.wait(until.elementTextIs(name, 'Demo Hinge Assembly'), 3000);
  });

  it('lists the parts of the assembly', async function () {
    assert.strictEqual((await rows()).length, 3);
  });

  it('shows the quantity of each part', async function () {
    const [first] = await rows();
    assert.strictEqual(await first.findElement(By.css('.part-name')).getText(), 'Demo Bracket');
    assert.strictEqual(await first.findElement(By.css('.quantity')).getText(), '2');
  });

  it('shows the number of parts in total', async function () {
    const count = await driver.findElement(By.id('part-count'));
    await driver.wait(until.elementTextIs(count, '4'), 3000);
  });

  it('highlights a part when it is clicked', async function () {
    const [, second] = await rows();
    await second.click();
    assert.match(await second.getAttribute('class'), /\bselected\b/);
  });
});
