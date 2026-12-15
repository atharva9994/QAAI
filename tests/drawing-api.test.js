// API tests for the drawing API. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: everything here is made up.
const assert = require('assert');
const { useApi } = require('./support/api');

describe('Drawing API', function () {
  const call = useApi();

  it('returns the drawing number', async function () {
    const response = await call('GET', '/api/drawings/DRW-1001');
    assert.strictEqual(response.status, 200, `GET /api/drawings/DRW-1001 returned ${response.status}`);
    assert.strictEqual(response.body.number, 'DRW-1001');
  });

  it('returns the sheet size', async function () {
    const response = await call('GET', '/api/drawings/DRW-1001');
    assert.strictEqual(response.body.sheetSize, 'A3');
  });

  it('returns the drawing views', async function () {
    const response = await call('GET', '/api/drawings/DRW-1001');
    assert.deepStrictEqual(response.body.views, ['Front', 'Top', 'Right']);
  });

  it('renders the drawing as PDF', async function () {
    const response = await call('GET', '/api/drawings/DRW-1001/pdf');
    assert.strictEqual(
      response.status, 200,
      `GET /api/drawings/DRW-1001/pdf returned ${response.status} ${response.statusText}: ${response.body.error || ''}`.trim()
    );
  });

  it('returns 404 for an unknown drawing', async function () {
    const response = await call('GET', '/api/drawings/DRW-0000');
    assert.strictEqual(response.status, 404);
  });
});
