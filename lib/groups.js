// Groups failures that probably have the same cause: the same label and the same
// error message, ignoring timings. No AI is used here.

// The first line of the error, without details that change from run to run.
function errorKey(error) {
  return String(error || '')
    .split('\n')[0]
    .replace(/\(Session info:.*$/, '')
    .replace(/\d+(\.\d+)?\s?ms\b/g, '#ms')
    .trim();
}

// items: [{ test, label, error, cause, sameAs }]. Returns the groups, the largest first:
// [{ label, cause, tests }]. Items with the same "sameAs" (for example one bug report)
// are one group even when their errors differ.
function groupFailures(items) {
  const groups = new Map();
  for (const { test, label, error, cause, sameAs } of items) {
    const key = sameAs ? `same|${sameAs}` : `${label}|${errorKey(error)}`;
    if (!groups.has(key)) groups.set(key, { label, cause: cause || errorKey(error), tests: [] });
    groups.get(key).tests.push(test);
  }
  return [...groups.values()].sort((a, b) => b.tests.length - a.tests.length);
}

module.exports = { groupFailures };
