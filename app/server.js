// A small fake "CAD" app with parts, assemblies, drawings, export and login.
// SAMPLE DATA: every name, number and account here is made up for the demo.
//
// Some problems are planted on purpose, so the agent has realistic failures to
// review. Each one is marked "PLANTED" below:
//   - a real bug (the mass is 0), seen on two pages and in two APIs
//   - three intended changes that make old tests out of date
//   - two flaky timings
//   - three environment problems (a service that is down, an expired session,
//     a render service that times out)
//   - one change where it is not clear whether it is a bug or intended
const path = require('path');
const express = require('express');
const { createPanel } = require('./panel');

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.json());

const PARTS = {
  bracket: { name: 'Demo Bracket', material: 'Steel', densityKgPerM3: 7850, volumeMm3: 1000000, revision: 'B' },
  pin: { name: 'Demo Pin', material: 'Steel', densityKgPerM3: 7850, volumeMm3: 20000, revision: 'A' },
  plate: { name: 'Demo Plate', material: 'Aluminium', densityKgPerM3: 2700, volumeMm3: 500000, revision: 'C' },
};

const ASSEMBLIES = {
  hinge: { name: 'Demo Hinge Assembly', parts: [['bracket', 2], ['pin', 1], ['plate', 1]] },
};

const DRAWINGS = {
  'DRW-1001': {
    number: 'DRW-1001',
    title: 'Demo Bracket',
    sheetSize: 'A3',
    // PLANTED intended change (made-up commit d4e88f0): the default scale for A3
    // sheets is now 1:2. It used to be 1:1, and one test still expects that.
    defaultScale: '1:2',
    views: ['Front', 'Top', 'Right'],
    revision: 'B',
  },
};

// PLANTED real bug (made-up commit b72e4d1, "move unit conversion into a helper"):
// Math.floor rounds the volume in m3 down to a whole number, so every part smaller
// than 1 m3 gets volume 0 and mass 0. The correct line is: return volumeMm3 / 1e9;
function mm3ToM3(volumeMm3) {
  return Math.floor(volumeMm3 / 1e9);
}

const round = (value, places) => Math.round(value * 10 ** places) / 10 ** places;

// The correct mass of the bracket is 0.001 m3 * 7850 kg/m3 = 7.85 kg.
function massKg(part) {
  return round(mm3ToM3(part.volumeMm3) * part.densityKgPerM3, 3);
}

// Serves the pages (index.html is the part page) and their style sheet.
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Parts ----------

function partJson(id) {
  const part = PARTS[id];
  return { id, name: part.name, material: part.material, revision: part.revision, massKg: massKg(part) };
}

// The part page shows the bracket.
app.get('/api/part', (req, res) => res.json(partJson('bracket')));

app.get('/api/parts/:id', (req, res) => {
  if (!Object.hasOwn(PARTS, req.params.id)) return res.status(404).json({ error: 'Part not found' });
  res.json(partJson(req.params.id));
});

// The part's revisions. This needs a session token.
// PLANTED environment problem: the token that the API tests use belongs to a
// made-up CI test account whose session ran out on 15 December 2026. The app is
// right to refuse it; the test account needs a new session.
const SESSIONS = { 'ci-demo-token': '2026-12-15T00:00:00Z' }; // token -> expiry time
const REVISIONS = [
  { revision: 'B', date: '2026-12-10', note: 'Hole moved 2 mm' },
  { revision: 'A', date: '2026-11-02', note: 'First release' },
];

app.get('/api/part/revisions', (req, res) => {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  const expiresAt = SESSIONS[token];
  if (!expiresAt) return res.status(401).json({ error: 'Not signed in' });
  if (Date.parse(expiresAt) < Date.now()) {
    return res.status(401).json({ error: 'Session expired', expiredAt: expiresAt });
  }
  res.json({ name: PARTS.bracket.name, revisions: REVISIONS });
});

// PLANTED flakiness: the 3D preview takes 2.5 seconds every other time and
// 0.2 seconds otherwise, but its test waits only 1.5 seconds. So the test fails
// about half the time, and a rerun passes. (It alternates instead of being random,
// so the demo gives the same picture every time.)
let previewCount = 0;
app.get('/api/part/preview', (req, res) => {
  previewCount += 1;
  setTimeout(() => res.json({ ready: true }), previewCount % 2 === 1 ? 2500 : 200);
});

// ---------- Assemblies ----------

app.get('/api/assemblies/:id', (req, res) => {
  if (!Object.hasOwn(ASSEMBLIES, req.params.id)) return res.status(404).json({ error: 'Assembly not found' });
  const assembly = ASSEMBLIES[req.params.id];
  const parts = assembly.parts.map(([id, quantity]) => ({ ...partJson(id), quantity }));
  res.json({
    id: req.params.id,
    name: assembly.name,
    parts,
    partCount: parts.reduce((sum, part) => sum + part.quantity, 0),
    totalMassKg: round(parts.reduce((sum, part) => sum + part.massKg * part.quantity, 0), 2),
  });
});

// ---------- Drawings ----------

app.get('/api/drawings/:number', (req, res) => {
  if (!Object.hasOwn(DRAWINGS, req.params.number)) return res.status(404).json({ error: 'Drawing not found' });
  res.json(DRAWINGS[req.params.number]);
});

// PLANTED environment problem: the (made-up) render service that makes the PDF
// does not answer, so after waiting 1 second this app gives up with 504.
app.get('/api/drawings/:number/pdf', (req, res) => {
  setTimeout(() => {
    res.status(504).json({ error: 'Render service did not answer within 1000 ms' });
  }, 1000);
});

// ---------- Export ----------

// PLANTED unclear change (made-up commit e7c21aa): the list now comes from a
// settings service instead of a fixed list, and IGES is missing. Another commit
// (f2b6a90) calls IGES "legacy, removal planned for a later release". Whether
// the missing IGES is a bug, intended, or a settings problem is not clear.
const EXPORT_FORMATS = ['STEP', 'STL', 'OBJ', 'PDF'];
app.get('/api/export/formats', (req, res) => res.json({ formats: EXPORT_FORMATS }));

const jobs = new Map();
let stepJobs = 0;
app.post('/api/export', (req, res) => {
  const format = String(req.body?.format || '').toLowerCase();
  if (!EXPORT_FORMATS.some((f) => f.toLowerCase() === format)) {
    return res.status(400).json({ error: `Unknown format: ${format || '(none)'}` });
  }
  // PLANTED flakiness: every other STEP export takes 1.5 seconds instead of 0.2,
  // but its test waits only 1 second for it to finish.
  if (format === 'step') stepJobs += 1;
  const takesMs = format === 'step' && stepJobs % 2 === 1 ? 1500 : 200;
  const jobId = `job-${jobs.size + 1}`;
  jobs.set(jobId, Date.now() + takesMs);
  // PLANTED intended change (made-up commit e19b7c3): the field "fileType" was
  // renamed to "format". One test still reads "fileType".
  res.status(202).json({ jobId, format, fileName: `demo-bracket.${format}` });
});

app.get('/api/export/jobs/:id', (req, res) => {
  if (!jobs.has(req.params.id)) return res.status(404).json({ error: 'Job not found' });
  res.json({ jobId: req.params.id, state: Date.now() >= jobs.get(req.params.id) ? 'done' : 'running' });
});

// ---------- Login ----------

// A made-up test account. It is not a real password anywhere.
const USERS = { 'qa-user': 'sample-pass' };

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username) return res.status(400).json({ error: 'User name is required' });
  if (USERS[username] !== password) return res.status(401).json({ error: 'Wrong user name or password' });
  res.json({ user: username, token: 'sample-session-token' });
});

app.post('/api/logout', (req, res) => res.status(204).end());

// The local control panel, which runs the tests and the agent.
app.use('/panel', createPanel(PORT));

// 127.0.0.1 means only this computer can connect, not others on the network.
app.listen(PORT, '127.0.0.1', (error) => {
  if (error) throw error; // for example, the port is already in use
  console.log(`CAD sample app running at http://localhost:${PORT}`);
  console.log(`Control panel at http://localhost:${PORT}/panel`);
});
