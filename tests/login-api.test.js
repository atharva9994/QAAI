// API tests for signing in and out. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: the test account is made up.
const assert = require('assert');
const { useApi } = require('./support/api');

describe('Login API', function () {
  const call = useApi();

  it('returns a session for a valid account', async function () {
    const response = await call('POST', '/api/login', { body: { username: 'qa-user', password: 'sample-pass' } });
    assert.strictEqual(response.status, 200, `POST /api/login returned ${response.status}`);
    assert.ok(response.body.token, 'No token was returned');
  });

  it('refuses a wrong password', async function () {
    const response = await call('POST', '/api/login', { body: { username: 'qa-user', password: 'wrong' } });
    assert.strictEqual(response.status, 401);
  });

  it('refuses an empty user name', async function () {
    const response = await call('POST', '/api/login', { body: { username: '', password: 'x' } });
    assert.strictEqual(response.status, 400);
  });

  it('signs out', async function () {
    const response = await call('POST', '/api/logout');
    assert.strictEqual(response.status, 204);
  });
});
