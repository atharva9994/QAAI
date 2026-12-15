// API tests for the assembly API. Start the app first with "npm start".
// Keep test names unique: a single test can be rerun by name with --grep.
// SAMPLE DATA: everything here is made up.
const assert = require('assert');
const { useApi } = require('./support/api');

describe('Assembly API', function () {
  const call = useApi();

  it('returns the assembly name', async function () {
    const response = await call('GET', '/api/assemblies/hinge');
    assert.strictEqual(response.status, 200, `GET /api/assemblies/hinge returned ${response.status}`);
    assert.strictEqual(response.body.name, 'Demo Hinge Assembly');
  });

  it('lists the assembly parts', async function () {
    const response = await call('GET', '/api/assemblies/hinge');
    const names = response.body.parts.map((part) => part.name);
    assert.deepStrictEqual(names, ['Demo Bracket', 'Demo Pin', 'Demo Plate']);
  });

  it('returns the total part count', async function () {
    const response = await call('GET', '/api/assemblies/hinge');
    assert.strictEqual(response.body.partCount, 4);
  });

  it('returns the total mass of the assembly', async function () {
    const response = await call('GET', '/api/assemblies/hinge');
    assert.strictEqual(response.status, 200, `GET /api/assemblies/hinge returned ${response.status}`);
    // 2 x 7.85 (bracket) + 0.157 (pin) + 1.35 (plate) = 17.207 kg
    assert.strictEqual(
      response.body.totalMassKg, 17.21,
      `Expected totalMassKg 17.21 but got ${response.body.totalMassKg}`
    );
  });

  it('returns 404 for an unknown assembly', async function () {
    const response = await call('GET', '/api/assemblies/no-such-assembly');
    assert.strictEqual(response.status, 404);
  });
});
