// Settings shared by the agent and the scripts.
const path = require('path');

const ROOT = path.join(__dirname, '..');

// Read .env from the project folder into process.env. Variables that are already set
// (for example by Jenkins) are kept. "quiet" turns off dotenv's log line.
require('dotenv').config({ path: path.join(ROOT, '.env'), quiet: true });

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

module.exports = { ROOT, MODEL };
