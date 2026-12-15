// API tests for the part API. They need no browser. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// The suite name contains "API", which is how the agent and the panel tell
// API tests from browser tests.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
// The made-up CI test account's session token.
const API_TOKEN = process.env.API_TOKEN || 'ci-demo-token';

describe('Part API', function () {
  let exchange; // the last request and response, for the bug report

  // Sends one request and remembers it. The token is never written down.
  async function call(method, route, headers = {}) {
    const url = `${BASE_URL}${route}`;
    const response = await fetch(url, { method, headers });
    const text = await response.text();
    let body = text;
    try {
      body = JSON.parse(text);
    } catch {
      // not JSON, keep the text
    }
    const shown = { ...headers };
    if (shown.Authorization) shown.Authorization = 'Bearer [hidden]';
    exchange = {
      request: { method, url, headers: shown },
      response: {
        status: response.status,
        statusText: response.statusText,
        contentType: response.headers.get('content-type'),
        body,
      },
    };
    return exchange.response;
  }

  beforeEach(function () {
    exchange = null;
  });

  // Keep the request and response of every failed test, like the screenshots of
  // the browser tests. The file name is made like fileName in lib/names.js.
  afterEach(function () {
    if (this.currentTest.state !== 'failed' || !exchange) return;
    const name = this.currentTest.fullTitle().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const folder = process.env.API_EXCHANGE_DIR || path.join(process.cwd(), 'reports', 'api-exchanges');
    try {
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, `${name}.json`), JSON.stringify(exchange, null, 2));
    } catch (error) {
      console.log(`Request and response not saved for "${this.currentTest.title}": ${error.message}`);
    }
  });

  it('returns the part name', async function () {
    const response = await call('GET', '/api/part');
    assert.strictEqual(response.status, 200, `GET /api/part returned ${response.status}`);
    assert.strictEqual(response.body.name, 'Demo Bracket');
  });

  it('returns the part mass in kg', async function () {
    const response = await call('GET', '/api/part');
    assert.strictEqual(response.status, 200, `GET /api/part returned ${response.status}`);
    assert.strictEqual(response.body.massKg, 7.85, `Expected massKg 7.85 but got ${response.body.massKg}`);
  });

  it('lists the part revisions', async function () {
    const response = await call('GET', '/api/part/revisions', { Authorization: `Bearer ${API_TOKEN}` });
    assert.strictEqual(
      response.status, 200,
      `GET /api/part/revisions returned ${response.status} ${response.statusText}: ${response.body.error || ''}`.trim()
    );
    assert.ok(response.body.revisions.length > 0, 'No revisions were returned');
  });
});
