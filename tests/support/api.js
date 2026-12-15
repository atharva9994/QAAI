// Shared setup for the API tests: sends requests and keeps the request and response
// of every failed test, like the screenshots of the browser tests.
//
// The agent copies this folder along when it runs a test file from a temporary
// copy (lib/sandbox.js), so keep these helpers free of other project files.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { fileName, BASE_URL } = require('./browser');

// Call inside describe(). Returns call(method, route, { headers, body }), which
// sends one request and remembers it. Tokens are never written down.
function useApi() {
  let exchange; // the last request and response, for the bug report

  async function call(method, route, { headers = {}, body } = {}) {
    const url = `${BASE_URL}${route}`;
    const sentHeaders = body === undefined ? headers : { 'Content-Type': 'application/json', ...headers };
    const response = await fetch(url, {
      method,
      headers: sentHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let responseBody = text;
    try {
      responseBody = JSON.parse(text);
    } catch {
      // not JSON, keep the text
    }
    const shown = { ...sentHeaders };
    if (shown.Authorization) shown.Authorization = 'Bearer [hidden]';
    const shownBody = body && body.password ? { ...body, password: '[hidden]' } : body;
    exchange = {
      request: { method, url, headers: shown, ...(body === undefined ? {} : { body: shownBody }) },
      response: {
        status: response.status,
        statusText: response.statusText,
        contentType: response.headers.get('content-type'),
        body: responseBody,
      },
    };
    return exchange.response;
  }

  beforeEach(function () {
    exchange = null;
  });

  afterEach(function () {
    if (this.currentTest.state !== 'failed' || !exchange) return;
    const folder = process.env.API_EXCHANGE_DIR || path.join(process.cwd(), 'reports', 'api-exchanges');
    try {
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(
        path.join(folder, `${fileName(this.currentTest.fullTitle())}.json`),
        JSON.stringify(exchange, null, 2)
      );
    } catch (error) {
      console.log(`Request and response not saved for "${this.currentTest.title}": ${error.message}`);
    }
  });

  return call;
}

// GET a URL and return only its status code. For services outside this app.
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

// Waits until check() returns true, checking every 100 ms, for at most "ms".
async function waitFor(check, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
}

module.exports = { useApi, getStatusCode, waitFor };
