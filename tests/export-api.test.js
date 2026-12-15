// API tests for the export API. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: everything here is made up.
const assert = require('assert');
const { useApi, waitFor } = require('./support/api');

describe('Export API', function () {
  const call = useApi();

  it('starts an export job', async function () {
    const response = await call('POST', '/api/export', { body: { format: 'obj' } });
    assert.strictEqual(response.status, 202, `POST /api/export returned ${response.status}`);
    assert.ok(response.body.jobId, 'No jobId was returned');
  });

  it('returns the file type of an export', async function () {
    const response = await call('POST', '/api/export', { body: { format: 'stl' } });
    assert.strictEqual(response.status, 202, `POST /api/export returned ${response.status}`);
    assert.strictEqual(response.body.fileType, 'stl', `Expected fileType 'stl' but got ${response.body.fileType}`);
  });

  it('returns the export file name', async function () {
    const response = await call('POST', '/api/export', { body: { format: 'pdf' } });
    assert.strictEqual(response.body.fileName, 'demo-bracket.pdf');
  });

  it('finishes a STEP export', async function () {
    const started = await call('POST', '/api/export', { body: { format: 'step' } });
    assert.strictEqual(started.status, 202, `POST /api/export returned ${started.status}`);
    const route = `/api/export/jobs/${started.body.jobId}`;
    const done = await waitFor(async () => (await call('GET', route)).body.state === 'done', 1000);
    assert.ok(done, `Export job ${started.body.jobId} was still running after 1000 ms`);
  });

  it('refuses an unknown export format', async function () {
    const response = await call('POST', '/api/export', { body: { format: 'xyz' } });
    assert.strictEqual(response.status, 400);
  });
});
