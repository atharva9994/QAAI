// API tests for the part API. They need no browser. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// The suite name contains "API", which is how the agent and the panel tell
// API tests from browser tests. SAMPLE DATA: everything here is made up.
const assert = require('assert');
const { useApi } = require('./support/api');

// The made-up CI test account's session token.
const API_TOKEN = process.env.API_TOKEN || 'ci-demo-token';

describe('Part API', function () {
  const call = useApi();

  it('returns the part name', async function () {
    const response = await call('GET', '/api/part');
    assert.strictEqual(response.status, 200, `GET /api/part returned ${response.status}`);
    assert.strictEqual(response.body.name, 'Demo Bracket');
  });

  it('returns the part material', async function () {
    const response = await call('GET', '/api/parts/bracket');
    assert.strictEqual(response.status, 200, `GET /api/parts/bracket returned ${response.status}`);
    assert.strictEqual(response.body.material, 'Steel');
  });

  it('returns the part mass in kg', async function () {
    const response = await call('GET', '/api/part');
    assert.strictEqual(response.status, 200, `GET /api/part returned ${response.status}`);
    assert.strictEqual(response.body.massKg, 7.85, `Expected massKg 7.85 but got ${response.body.massKg}`);
  });

  it('lists the part revisions', async function () {
    const response = await call('GET', '/api/part/revisions', { headers: { Authorization: `Bearer ${API_TOKEN}` } });
    assert.strictEqual(
      response.status, 200,
      `GET /api/part/revisions returned ${response.status} ${response.statusText}: ${response.body.error || ''}`.trim()
    );
    assert.ok(response.body.revisions.length > 0, 'No revisions were returned');
  });

  it('returns 404 for an unknown part', async function () {
    const response = await call('GET', '/api/parts/no-such-part');
    assert.strictEqual(response.status, 404);
  });
});
