// Finds the source code of one test.
const fs = require('fs');

// Returns the block from the "it('title'" line to the matching "});" line,
// or null if it cannot be found (for example, for a failed setup step).
function findTestCode(file, title) {
  if (!file || !fs.existsSync(file)) return null;
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex((line) => line.trim().startsWith(`it('${title}'`));
  if (start === -1) return null;
  const indent = lines[start].match(/^\s*/)[0];
  const end = lines.findIndex((line, i) => i > start && line.trimEnd() === `${indent}});`);
  return end === -1 ? null : lines.slice(start, end + 1).join('\n');
}

module.exports = { findTestCode };
