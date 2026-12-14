// Runs one of the extra tasks and saves its result as JSON.
// Usage: node scripts/task.js accuracy|conversion [--dry-run]
// With --dry-run it makes no Claude API calls and writes to the dry-run folder.
const fs = require('fs');
const path = require('path');
const { parseArgs } = require('util');
const { ROOT, MODEL } = require('../lib/env'); // also reads .env
const { getUsage } = require('../lib/claude');
const { checkAccuracy } = require('../lib/accuracy');
const { convert } = require('../lib/convert');

const TASKS = { accuracy: checkAccuracy, conversion: convert };

async function main() {
  const { values, positionals } = parseArgs({
    options: { 'dry-run': { type: 'boolean', default: false } },
    allowPositionals: true,
  });
  const [name] = positionals;
  if (!Object.hasOwn(TASKS, name)) {
    throw new Error(`Choose a task: ${Object.keys(TASKS).join(' or ')}.`);
  }

  const dryRun = values['dry-run'];
  const outputDir = dryRun ? path.join(ROOT, 'dry-run') : ROOT;
  fs.mkdirSync(outputDir, { recursive: true });

  const result = await TASKS[name]({ model: MODEL, dryRun, outputDir });
  const saved = { time: new Date().toISOString(), dryRun, ...result, api: getUsage() };
  const file = path.join(outputDir, `${name}.json`);
  fs.writeFileSync(file, JSON.stringify(saved, null, 2) + '\n');

  if (name === 'accuracy') {
    console.log(`${result.matched} of ${result.checked} matched (${result.total} cases)`);
  } else {
    for (const test of result.tests) console.log(`${test.passed ? 'passed' : 'FAILED'}: ${test.title}`);
  }
  if (result.error) console.log(result.error);
  console.log(`Saved in: ${file}`);
}

main().catch((error) => {
  console.error(`Stopped: ${error.message}`);
  process.exitCode = 1;
});
