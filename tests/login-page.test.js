// Browser tests for the sign-in page. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: the app and the test account are made up.
const assert = require('assert');
const { By, until } = require('selenium-webdriver');
const { useBrowser } = require('./support/browser');

describe('Login page', function () {
  let driver;
  useBrowser('/login.html', (d) => { driver = d; });

  async function signIn(username, password) {
    await driver.findElement(By.id('username')).sendKeys(username);
    await driver.findElement(By.id('password')).sendKeys(password);
    await driver.findElement(By.id('sign-in')).click();
    const message = await driver.findElement(By.id('message'));
    await driver.wait(until.elementTextMatches(message, /\S/), 3000);
    return message.getText();
  }

  it('shows the sign-in form', async function () {
    assert.ok(await driver.findElement(By.id('username')).isDisplayed());
    assert.ok(await driver.findElement(By.id('password')).isDisplayed());
  });

  it('signs in with a valid account', async function () {
    assert.strictEqual(await signIn('qa-user', 'sample-pass'), 'Signed in as qa-user');
  });

  it('shows an error for a wrong password', async function () {
    assert.strictEqual(await signIn('qa-user', 'wrong'), 'Wrong user name or password');
  });

  it('hides the password while typing', async function () {
    assert.strictEqual(await driver.findElement(By.id('password')).getAttribute('type'), 'password');
  });

  it('links to password help', async function () {
    assert.strictEqual(await driver.findElement(By.id('password-help')).getText(), 'Forgot password?');
  });
});
