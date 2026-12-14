// A tiny fake "CAD part" app. All data is made up.
const path = require('path');
const express = require('express');
const { createPanel } = require('./panel');

const PORT = process.env.PORT || 3000;
const app = express();

const part = {
  name: 'Demo Bracket',
  volumeMm3: 1000000, // 1,000,000 mm3 = 0.001 m3
  densityKgPerM3: 7850,
};

// The correct mass is 0.001 m3 * 7850 kg/m3 = 7.85 kg.
// DELIBERATE BUG: Math.floor rounds 0.001 m3 down to 0, so the mass is always 0.
// To fix it, remove the Math.floor.
function calculateMassKg({ volumeMm3, densityKgPerM3 }) {
  const volumeM3 = Math.floor(volumeMm3 / 1e9);
  return volumeM3 * densityKgPerM3;
}

// Serves index.html at "/".
app.use(express.static(path.join(__dirname, 'public')));

// The page calls this to get the part name and mass.
app.get('/api/part', (req, res) => {
  res.json({ name: part.name, massKg: calculateMassKg(part) });
});

// The local control panel, which runs the tests and the agent.
app.use('/panel', createPanel(PORT));

// 127.0.0.1 means only this computer can connect, not others on the network.
app.listen(PORT, '127.0.0.1', (error) => {
  if (error) throw error; // for example, the port is already in use
  console.log(`CAD part app running at http://localhost:${PORT}`);
  console.log(`Control panel at http://localhost:${PORT}/panel`);
});
