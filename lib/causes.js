// Puts failures that probably share one cause into a group BEFORE Claude is asked,
// so Claude gets one question per group instead of one per test. No AI is used here.
//
// Two failures are in one group when they share any of these signals:
//   - the same wrong value of the same field, for example "mass ... but got 0" on
//     the page and "massKg ... but got 0" in the API
//   - the same endpoint with the same status code
//   - the same page element that could not be found
//   - the same error message, once numbers and ids are taken out

// "totalMassKg" -> "mass", "massKg" -> "mass", "Scale" -> "scale"
function fieldStem(field) {
  return field.toLowerCase().replace(/(kg|mm3|mm|m3|ms)$/, '').replace(/^total/, '');
}

// The first line of the error, without numbers, ids and timings that change between runs.
function normalise(error) {
  return String(error || '')
    .split('\n')[0]
    .replace(/\(Session info:.*$/, '')
    .replace(/\b[a-z]+-\d+\b/gi, '#id')
    .replace(/\d+(\.\d+)?/g, '#')
    .trim();
}

const GENERIC =
  /^(AssertionError|Error)?:?\s*(Expected values to be|Expected value to be|The expression evaluated|Timeout of|stale element reference|socket hang up|JavascriptError)|:$/i;

// The signals of one failure, as strings. Failures that share one are grouped.
function signals(failure) {
  const text = String(failure.error || '').split('\n')[0];
  const keys = [];
  const value = text.match(/Expected (\w+) \S+ but got (\S+)/i);
  if (value) keys.push(`value:${fieldStem(value[1])}=${value[2]}`);
  const endpoint = text.match(/\b(GET|POST|PUT|PATCH|DELETE) (\/\S+) returned (\d{3})/);
  if (endpoint) keys.push(`endpoint:${endpoint[1]} ${endpoint[2]} ${endpoint[3]}`);
  const element = text.match(/"selector":"([^"]+)"/) || text.match(/located (By\(.+\))/);
  if (element) keys.push(`element:${element[1]}`);
  // Generic messages, such as "Expected values to be strictly equal:", say nothing
  // about the cause, so they do not group failures.
  const plain = normalise(text);
  if (plain.length >= 12 && !GENERIC.test(plain)) keys.push(`error:${plain}`);
  return keys;
}

// failures: [{ name, error }]. Returns groups as lists of indexes into "failures",
// in the order of their first failure, with the signal that joined them:
// [{ members: [0, 3], signal: 'value:mass=0' }]
function groupByCause(failures) {
  const parent = failures.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const firstWith = new Map(); // signal -> first failure that has it
  const joinedBy = new Map(); // group root -> the signal that joined it
  failures.forEach((failure, i) => {
    for (const key of signals(failure)) {
      if (!firstWith.has(key)) {
        firstWith.set(key, i);
        continue;
      }
      const a = find(firstWith.get(key));
      const b = find(i);
      if (a !== b) {
        parent[b] = a;
        joinedBy.set(a, joinedBy.get(a) || joinedBy.get(b) || key);
      }
    }
  });
  const groups = new Map();
  failures.forEach((_, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, { members: [], signal: undefined });
    groups.get(root).members.push(i);
  });
  for (const [root, group] of groups) group.signal = joinedBy.get(root);
  return [...groups.values()];
}

// 'value:mass=0' -> 'the same wrong value (mass = 0)', for people.
function describeSignal(signal) {
  if (!signal) return '';
  const [kind, rest] = [signal.slice(0, signal.indexOf(':')), signal.slice(signal.indexOf(':') + 1)];
  if (kind === 'value') return `the same wrong value (${rest.replace('=', ' = ')})`;
  if (kind === 'endpoint') return `the same endpoint and status (${rest})`;
  if (kind === 'element') return 'the same missing page element';
  return 'the same error';
}

module.exports = { groupByCause, signals, normalise, describeSignal };
