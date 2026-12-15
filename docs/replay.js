// The static replay page. It replays the recorded data in replay-data.js
// (built by docs/build-replay.js from a real run). No server, no API calls.

const REPO_URL = 'https://github.com/atharva9994/QAAI';
const VIDEO_URL = ''; // optional: put a video file in docs/ and its name here, for example 'demo.mp4'
const MINUTES_PER_FAILURE = 10; // assumed time for a person to triage one failure by hand

const D = window.REPLAY;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const MAX_RERUNS = { environment: 3, flaky: 3, real_bug: 1 };
const STATUS = {
  passed: { icon: '✓', text: 'Passed' },
  passed_on_rerun: { icon: '↻', text: 'Passed on rerun' },
  failed: { icon: '✕', text: 'Failed' },
  test_update: { icon: '✎', text: 'Needs a test update' },
  pending: { icon: '', text: 'Pending' },
  running: { icon: '', text: 'Running' },
  not_run: { icon: '–', text: 'Did not run' },
};
const LANES = [
  { label: 'real_bug', name: 'Bug' },
  { label: 'flaky', name: 'Flaky' },
  { label: 'expected_change', name: 'Test update' },
  { label: 'environment', name: 'Environment' },
];
if (D.reviews.some((r) => r.label === 'unsure')) LANES.push({ label: 'unsure', name: 'Unsure' });

// Simple line icons (24 x 24).
const ICONS = {
  tests: 'M5 4h14v16H5zM9 9l2 2 4-4M9 15h6',
  rule: 'M4 6h16M4 12h10M4 18h6M15 17l2 2 4-5',
  claude: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  reruns: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4',
  outcome: 'M4 6h16M4 12h16M4 18h16',
  check_recent_commits: 'M3 12h6M15 12h6M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',
  read_test_code: 'M9 7l-5 5 5 5M15 7l5 5-5 5',
  view_screenshot: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9h.01',
  rerun_test: 'M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4',
  try_fix: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  finish: 'M6 21V4h11l-2 4 2 4H6',
};
const TOOL_WORDS = {
  rerun_test: 'Rerun the test',
  read_test_code: 'Read the test code',
  view_screenshot: 'Look at the screenshot',
  check_recent_commits: 'Check recent commits',
  try_fix: 'Try a fix in a copy',
};

const byId = (id) => document.getElementById(id);
function make(tag, className = '', ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children.filter((child) => child !== null && child !== undefined && child !== false));
  return element;
}
function svg(name) {
  const NS = 'http://www.w3.org/2000/svg';
  const element = document.createElementNS(NS, 'svg');
  element.setAttribute('viewBox', '0 0 24 24');
  element.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', ICONS[name]);
  element.append(path);
  return element;
}
function icon(status) {
  const element = make('span', `icon ${status}`, STATUS[status].icon);
  element.setAttribute('aria-hidden', 'true');
  return element;
}
function badge(decidedBy) {
  if (decidedBy === 'rule') return make('span', 'badge rule', 'Rule');
  return make('span', 'badge claude', decidedBy);
}
function confidenceBar(value) {
  const fill = make('i');
  fill.style.width = `${value * 100}%`;
  return make('div', 'confidence', 'Confidence', make('span', 'bar', fill), value.toFixed(2));
}
const words = (label) => label.replace('_', ' ');
// A label with a small confidence bar next to it.
function labelConfidence(label, value) {
  const fill = make('i');
  fill.style.width = `${value * 100}%`;
  const element = make('span', 'label-conf', make('span', '', words(label)), make('span', 'mini', fill), make('span', 'num', value.toFixed(2)));
  element.title = `Confidence ${value.toFixed(2)}`;
  return element;
}
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, '0')}`;
// The suite name (for example "Part page") is part of the name, because there are several.
const shortName = (name) => name;
const isApi = (name) => D.tests.find((t) => t.name === name)?.api;
const reviewOf = (test) => D.reviews.find((r) => r.test === test);
const groupStatus = { needs_person: 'failed', passed_on_rerun: 'passed_on_rerun', test_update: 'test_update' };
const isLane = (key) => LANES.some((l) => l.label === key);
// Groups of failures that simple checks joined before Claude was asked (see lib/causes.js).
const causeGroups = () => {
  const seen = new Set();
  return D.reviews.filter((r) => r.causeGroup && !seen.has(r.causeGroup[0]) && seen.add(r.causeGroup[0]));
};
const causeCount = () => (D.facts.groups || []).length || D.reviews.length;

// While the final state is drawn at once, nothing moves.
let instant = false;
const still = () => instant || REDUCED.matches;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------- Caption, progress and stages ----------

function caption(html, playing = false) {
  const box = byId('caption');
  box.classList.toggle('playing', playing);
  box.firstElementChild.innerHTML = html; // only our own fixed texts
}
function progress(fraction) {
  byId('replay-progress').style.width = `${Math.round(fraction * 100)}%`;
}
// Stages: 1 start, 2 tests, 3 triage, 4 reruns, 5 report, 6 done.
function stage(number) {
  document.querySelectorAll('[data-stage]').forEach((element) => {
    const own = Number(element.dataset.stage);
    element.classList.toggle('active', own === number);
    element.classList.toggle('done', own < number);
  });
}

// ---------- The flow: each failed test as a chip moving to its lane ----------

const slots = {}; // station or lane -> element that holds chips
const chips = new Map(); // test -> chip
const passed = {}; // station -> how many chips went through it

function drawFlow() {
  const station = (key, name, note, stageNumber) => {
    slots[key] = make('div', 'slot');
    const count = make('span', 'count', '0');
    count.dataset.count = key;
    const element = make('li', 'station',
      make('div', 'station-head', make('span', 'station-icon', svg(key)), make('b', '', name), count),
      make('small', '', note), slots[key]);
    element.dataset.stage = stageNumber;
    return element;
  };
  const lanes = LANES.map((lane) => {
    slots[lane.label] = make('div', 'slot');
    const count = make('span', 'count', '0');
    count.dataset.count = lane.label;
    return make('div', `lane lane-${lane.label}`, make('div', 'lane-head', make('b', '', lane.name), count), slots[lane.label]);
  });
  const outcome = make('div', 'outcome',
    make('div', 'station-head', make('span', 'station-icon', svg('outcome')), make('b', '', 'Outcome'), make('small', '', 'one lane each')),
    make('div', 'lanes', ...lanes));
  outcome.dataset.stage = 5;
  byId('flow').replaceChildren(
    make('ol', 'stations',
      station('tests', 'Tests', 'Failed checks', 2),
      station('rule', 'Rules', 'Free, fixed checks', 3),
      station('claude', 'Claude', 'One question per group', 3),
      station('reruns', 'Reruns', 'Glitches only', 4)),
    outcome);
  chips.clear();
  for (const key of Object.keys(passed)) delete passed[key];
  counts();
}

function counts() {
  document.querySelectorAll('[data-count]').forEach((element) => {
    const key = element.dataset.count;
    element.textContent = String(isLane(key) ? slots[key].children.length : passed[key] || 0);
  });
}

function addChip(review) {
  const name = make('span', 'chip-name', isApi(review.test) ? make('span', 'chip-api', 'API') : null, shortName(review.test));
  const element = make('div', 'chip', name, make('span', 'chip-meta'));
  element.title = review.test;
  chips.set(review.test, element);
  slots.tests.append(element);
  passed.tests = (passed.tests || 0) + 1;
  counts();
  if (!still()) element.animate([{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
}

// Moves a chip to another station, sliding from where it was (FLIP).
function moveChip(test, key) {
  const element = chips.get(test);
  const first = element.getBoundingClientRect();
  slots[key].append(element);
  if (!isLane(key)) passed[key] = (passed[key] || 0) + 1;
  counts();
  if (still()) return;
  const last = element.getBoundingClientRect();
  const dx = first.left - last.left;
  const dy = first.top - last.top;
  if (!dx && !dy) return;
  element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
}

function labelChip(review) {
  const element = chips.get(review.test);
  element.dataset.label = review.label;
  element.querySelector('.chip-meta').replaceChildren(labelConfidence(review.label, review.confidence), make('span', 'dots'));
}
function rerunDot(review, outcome) {
  chips.get(review.test).querySelector('.dots').append(make('i', outcome === 'passed' ? 'ok' : 'no'));
}

// ---------- Tests and feed ----------

const testStatus = new Map();
function drawTests() {
  const groups = [
    ['API tests', D.tests.filter((t) => t.api)],
    ['Browser tests', D.tests.filter((t) => !t.api)],
  ];
  const items = [];
  for (const [title, tests] of groups) {
    items.push(make('li', 'group-title', `${title} · ${tests.length}`));
    for (const test of tests) {
      const status = testStatus.get(test.name) || 'pending';
      const li = make('li', `test ${status}`, make('span', '', shortName(test.name)),
        make('span', 'state', icon(status), STATUS[status].text));
      li.title = test.name;
      items.push(li);
    }
  }
  byId('tests').replaceChildren(...items);
  const done = D.tests.filter((t) => ['passed', 'failed'].includes(testStatus.get(t.name)));
  const failed = done.filter((t) => testStatus.get(t.name) === 'failed').length;
  byId('test-count').textContent = done.length ? `${done.length - failed} passed, ${failed} failed` : `${D.tests.length} tests`;
}

function feed(text, { status, decidedBy, confidence } = {}) {
  const li = make('li', '', decidedBy ? badge(decidedBy) : null, status ? icon(status) : null, make('span', 'text', text));
  if (confidence !== undefined) li.querySelector('.text').append(confidenceBar(confidence));
  const list = byId('feed');
  list.append(li);
  list.scrollTop = list.scrollHeight;
}

// ---------- The recorded run, as timed steps ----------

function timeline() {
  const steps = [];
  const at = (wait, run) => steps.push({ wait, run });
  const failures = D.reviews;
  const api = D.tests.filter((t) => t.api).length;

  at(0, () => { stage(1); caption('<b>Start</b> · Opening the demo part page.', true); feed('Run started.'); });
  at(900, () => {
    stage(2);
    caption(`<b>Run tests</b> · ${D.tests.length} checks: ${D.tests.length - api} in Chrome, ${api} on the API. Each failure becomes a chip.`, true);
  });
  for (const test of D.tests) {
    at(50, () => { testStatus.set(test.name, 'running'); drawTests(); });
    at(110, () => {
      testStatus.set(test.name, test.passed ? 'passed' : 'failed');
      drawTests();
      if (!test.passed) addChip(reviewOf(test.name));
    });
  }
  const failed = D.tests.filter((t) => !t.passed).length;
  at(500, () => feed(`Tests finished: ${D.tests.length - failed} passed, ${failed} failed.`));

  at(800, () => {
    stage(3);
    caption('<b>Triage</b> · Free rules catch clear outages. Claude labels the rest in one call, with a confidence score.', true);
    feed('Looking at what went wrong in each failure.');
  });
  const byRule = failures.filter((r) => r.decidedBy === 'rule');
  const byClaude = failures.filter((r) => r.decidedBy !== 'rule');
  for (const r of byRule) {
    at(650, () => {
      moveChip(r.test, 'rule');
      labelChip(r);
      feed(`${shortName(r.test)} → ${words(r.label)}`, { decidedBy: r.decidedBy, confidence: r.confidence });
    });
  }
  const groups = causeGroups();
  if (groups.length) {
    at(900, () => caption(`<b>Grouping</b> · Before asking Claude, simple checks look for failures with one cause: the same wrong value, endpoint, page element or error.`, true));
  }
  for (const g of groups) {
    at(900, () => {
      for (const test of g.causeGroup) chips.get(test)?.classList.add('grouped');
      feed(`Grouped ${g.causeGroup.length} failures by ${g.groupedBy}: 1 cause, ${g.causeGroup.length} tests affected.`, { status: 'passed' });
    });
  }
  if (byClaude.length) {
    const questions = byClaude.length - groups.reduce((sum, g) => sum + g.causeGroup.length - 1, 0);
    at(700, () => {
      byClaude.forEach((r) => moveChip(r.test, 'claude'));
      feed(`Asking Claude about ${byClaude.length} failures as ${questions} questions, in one call…`, { status: 'running' });
    });
  }
  for (const r of byClaude) {
    at(700, () => {
      labelChip(r);
      feed(`${shortName(r.test)} → ${words(r.label)}`, { decidedBy: r.decidedBy, confidence: r.confidence });
    });
  }

  at(900, () => {
    stage(4);
    caption('<b>Reruns</b> · Possible glitches are retried, a suspected bug is checked once more. Then each failure lands in its lane.', true);
  });
  for (const r of failures) {
    if (r.reruns.length) at(450, () => moveChip(r.test, 'reruns'));
    r.reruns.forEach((outcome, i) => {
      const most = MAX_RERUNS[r.label] || r.reruns.length;
      at(380, () => {
        rerunDot(r, outcome);
        feed(`Rerun ${i + 1} of ${most}: ${outcome} (${shortName(r.test)})`, { status: outcome === 'passed' ? 'passed' : 'failed' });
      });
    });
    at(r.reruns.length ? 450 : 350, () => {
      moveChip(r.test, r.label);
      feed(`${shortName(r.test)}: ${r.result}`);
    });
  }

  at(900, () => {
    stage(5);
    caption('<b>Report</b> · One bug draft per cause, and the proposed test fix is checked in a temporary copy.', true);
    feed('Writing the summary and the drafts.');
  });
  for (const bug of D.bugs) {
    const many = bug.tests.length > 1 ? `One bug draft for ${bug.tests.length} tests with the same cause` : 'Bug draft';
    at(700, () => feed(`${many}: ${bug.title}`));
  }
  for (const diff of D.diffs) {
    at(700, () => feed(`Checking the proposed update in a temporary copy (${shortName(diff.test)})…`, { status: 'running' }));
    at(1000, () => feed(`Proposed update: ${diff.fix?.verified ? 'fix verified' : 'fix not verified'} (${shortName(diff.test)})`, {
      status: diff.fix?.verified ? 'passed' : 'failed',
    }));
  }
  at(700, () => {
    stage(6);
    feed(`Suggestion: ${D.verdict}`, { status: D.verdict === 'READY' ? 'passed' : 'failed' });
    caption(`<b>Done</b> · Suggests <b>${D.verdict}</b>. Nothing was filed or changed: a person decides. Results are below.`);
  });
  return steps;
}

// ---------- Results ----------

function banner() {
  const ready = D.verdict === 'READY';
  return make('div', `card banner ${ready ? 'ready' : ''}`,
    make('p', 'verdict', icon(ready ? 'passed' : 'failed'), D.verdict),
    make('ul', '', ...D.reasons.map((reason) => make('li', '', reason))),
    make('p', 'next', make('strong', '', 'Next steps: '), D.nextSteps));
}

function stats() {
  const count = (group) => D.reviews.filter((r) => r.group === group).length;
  const tiles = [
    ['passed', D.tests.filter((t) => t.passed).length, 'Passed first time'],
    ['passed_on_rerun', count('passed_on_rerun'), 'Passed on rerun'],
    ['failed', count('needs_person'), 'Needs a person'],
    ['test_update', count('test_update'), 'Test updates proposed'],
  ];
  return make('div', 'stats', ...tiles.map(([status, number, label]) =>
    make('div', 'card stat', make('strong', '', String(number)), make('span', '', icon(status), label))));
}

function problems() {
  const groups = D.facts.groups || [];
  const title = groups.length < D.reviews.length
    ? `${D.reviews.length} failures → ${groups.length} causes`
    : `${D.reviews.length} failures, each with its own cause`;
  return make('div', 'card problems', make('h3', '', title),
    make('ul', '', ...groups.map((g) => {
      const review = reviewOf(g.tests[0]);
      const affected = g.tests.length > 1
        ? make('small', 'affected', `1 cause, ${g.tests.length} tests affected${g.why ? ` · grouped by ${g.why}` : ''}`)
        : null;
      const row = make('li', g.tests.length > 1 ? 'many' : '', icon(groupStatus[review?.group] || 'failed'), make('b', '', `×${g.tests.length}`),
        make('span', '', g.cause, make('br'), review ? labelConfidence(g.label, review.confidence) : make('small', 'soft', words(g.label)), affected),
        make('span', 'soft', g.tests.map(shortName).join(', ')));
      return row;
    })));
}

// Request and response of an API test, with the part the error is about marked.
function apiView(exchange, error = '') {
  const { request, response } = exchange;
  const url = new URL(request.url);
  const headers = Object.entries(request.headers || {});
  const status = response.status;
  const requestSide = make('div', 'api-side',
    make('h3', '', 'Request'),
    make('div', 'api-line', make('span', 'method', request.method), make('code', 'path', url.pathname + url.search)),
    make('small', 'soft', url.host),
    headers.length ? make('div', 'api-headers', ...headers.map(([k, v]) => make('div', '', make('span', 'k', `${k}: `), make('span', '', v)))) : null);
  const responseSide = make('div', 'api-side',
    make('h3', '', 'Response'),
    make('div', 'api-line', make('span', `status s${String(status)[0]}`, `${status} ${response.statusText}`),
      response.contentType ? make('small', 'soft', response.contentType.split(';')[0]) : null),
    jsonView(response.body, error));
  return make('div', 'api', requestSide, make('span', 'api-arrow', '→'), responseSide);
}

function jsonView(body, error) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return make('pre', 'json', typeof body === 'string' ? body : JSON.stringify(body, null, 2));
  }
  const entries = Object.entries(body);
  const value = (v) => {
    if (typeof v === 'string') return make('span', 'str', JSON.stringify(v));
    if (typeof v === 'number' || typeof v === 'boolean' || v === null) return make('span', 'num', String(v));
    return make('span', '', JSON.stringify(v));
  };
  const lines = entries.map(([k, v], i) => {
    const marked = error.includes(k) || (typeof v === 'string' && error.includes(v));
    const line = make('span', marked ? 'line marked' : 'line', '  ', make('span', 'key', JSON.stringify(k)), ': ', value(v), i < entries.length - 1 ? ',' : '');
    if (marked) line.title = 'This is what the test complained about';
    return line;
  });
  return make('pre', 'json', make('span', 'line', '{'), ...lines, make('span', 'line', '}'));
}

// The proposed test change as a red and green diff with line numbers.
function diffView(diff) {
  const lines = diff.text.split('\n');
  const file = (lines.find((l) => l.startsWith('+++ ')) || '').replace(/^\+\+\+ (b\/)?/, '');
  const rows = [];
  let oldLine = 0;
  let newLine = 0;
  for (const line of lines) {
    if (!line || line.startsWith('====') || /^(---|\+\+\+) /.test(line)) continue;
    const hunk = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)/);
    if (hunk) {
      [oldLine, newLine] = [Number(hunk[1]), Number(hunk[2])];
      rows.push(make('div', 'row hunk', make('span', 'code', `Line ${newLine}`)));
      continue;
    }
    const sign = line[0];
    const kind = { '+': 'added', '-': 'removed' }[sign] || 'same';
    const before = kind === 'added' ? '' : String(oldLine++);
    const after = kind === 'removed' ? '' : String(newLine++);
    rows.push(make('div', `row ${kind}`, make('span', 'ln', before), make('span', 'ln', after),
      make('span', 'sign', sign === ' ' ? '' : sign), make('span', 'code', line.slice(1))));
  }
  const verified = diff.fix?.verified;
  return make('div', '',
    make('h3', '', 'Proposed test update'),
    make('p', 'soft', `${diff.fix?.note || ''} In the app, one click opens it as a draft merge request in GitLab for a person to review.`),
    make('div', 'diff-box',
      make('div', 'diff-head', make('code', '', file),
        diff.fix ? make('span', `stamp ${verified ? 'ok' : 'no'}`, verified ? '✓ Fix verified' : '✕ Fix not verified') : null),
      make('div', 'diff', make('div', 'rows', ...rows))));
}

function bugBlock(bug, test) {
  const others = bug.tests.filter((t) => t !== test).map((t) => `"${shortName(t)}"`);
  const doc = make('div', 'document');
  doc.innerHTML = bug.html; // built from Markdown by build-replay.js, which escapes any HTML
  return make('div', '', make('h3', '', 'Draft bug report'),
    others.length ? make('p', 'shared', `One report for ${bug.tests.length} tests with the same cause, also ${others.join(', ')}.`) : null,
    make('p', 'soft', `${bug.title}. A person checks it before filing.`),
    make('details', 'fold', make('summary', '', 'Show draft'), doc));
}

// Claude's investigation as a chain of steps. Hover or tap a step to see why.
function investigationBlock(record) {
  const c = record.conclusion;
  const chain = make('ol', 'chain');
  chain.style.setProperty('--n', record.steps.length + 1);
  const detail = make('p', 'chain-detail', 'Hover or tap a step to see why Claude chose it.');
  detail.setAttribute('aria-live', 'polite');
  const end = make('div', '');
  const button = make('button', 'secondary', '▶ Replay investigation');
  button.type = 'button';
  const cost = `$${(record.api?.costUsd || 0).toFixed(3)}`;

  const select = (index) => {
    chain.querySelectorAll('.node').forEach((node, i) => node.classList.toggle('selected', i === index));
    const step = record.steps[index];
    if (!step) {
      detail.replaceChildren(make('b', '', `Conclusion: ${words(c.label)}`), ` · confidence ${c.confidence.toFixed(2)}. A person decides.`);
      return;
    }
    detail.replaceChildren(make('b', '', `Step ${step.number}: ${TOOL_WORDS[step.tool] || step.tool}.`),
      ` Why: ${step.why} `, make('span', 'soft', `→ ${step.outcome}`));
  };
  const node = (index, iconName, label, extra) => {
    const final = index === record.steps.length;
    const nodeButton = make('button', `node ${final ? 'final' : ''}`, svg(iconName), final ? null : make('span', 'step-no', String(index + 1)));
    nodeButton.type = 'button';
    nodeButton.setAttribute('aria-label', final ? `Conclusion: ${label}` : `Step ${index + 1}: ${label}`);
    nodeButton.title = final ? `${words(c.label)}, confidence ${c.confidence.toFixed(2)}` : `Why: ${record.steps[index].why}`;
    nodeButton.onmouseenter = () => select(index);
    nodeButton.onfocus = () => select(index);
    nodeButton.onclick = () => select(index);
    return make('li', 'link', nodeButton, make('span', 'node-label', label), extra);
  };
  const stepNode = (i) => {
    const tool = record.steps[i].tool;
    return node(i, tool in ICONS ? tool : 'finish', TOOL_WORDS[tool] || tool);
  };
  const endNode = () => node(record.steps.length, 'finish', 'Conclusion', labelConfidence(c.label, c.confidence));
  const conclusion = () => make('div', 'conclusion',
    make('p', 'label', make('span', '', words(c.label)), badge('Claude')),
    confidenceBar(c.confidence),
    make('p', '', c.conclusion),
    make('p', '', make('strong', '', 'Next step: '), c.nextStep),
    make('p', 'soft', 'A person decides. Nothing was filed, applied or changed.'));

  // The finished investigation, shown at once.
  chain.append(...record.steps.map((_, i) => stepNode(i)), endNode());
  end.append(conclusion());

  const box = make('div', 'investigation',
    make('div', 'head', make('h3', '', 'Investigation'), button),
    make('p', 'soft', `Claude chose its own steps (up to 6) and stopped when it was sure: ${record.steps.length} steps, ${record.seconds} s, ${cost}.`),
    chain, detail, end);
  let running = false;
  box.play = async () => {
    if (running) return;
    running = true;
    chain.replaceChildren();
    end.replaceChildren();
    detail.textContent = 'Claude is choosing its first step…';
    feed(`Investigating "${shortName(record.test)}": Claude chooses up to 6 steps.`);
    for (let i = 0; i < record.steps.length; i++) {
      await sleep(900);
      chain.append(stepNode(i));
      select(i);
      const step = record.steps[i];
      feed(`Step ${step.number} of 6: ${TOOL_WORDS[step.tool] || step.tool}. Why: ${step.why} → ${step.outcome}`);
    }
    await sleep(1100);
    chain.append(endNode());
    select(record.steps.length);
    end.append(conclusion());
    feed(`Conclusion: ${words(c.label)}. A person decides.`, { decidedBy: 'Claude', confidence: c.confidence });
    running = false;
  };
  button.onclick = box.play;
  return box;
}

function failureCard(r) {
  const status = groupStatus[r.group] || 'failed';
  const api = isApi(r.test);
  const card = make('details', 'card failure',
    make('summary', '', icon(status),
      make('span', 'name', shortName(r.test), api ? ' ' : null, api ? make('span', 'tag', 'API') : null, make('small', '', r.result)),
      r.fix ? make('span', 'badge good', r.fix.verified ? '✓ Fix verified' : '✕ Fix not verified') : null,
      labelConfidence(r.label, r.confidence), badge(r.decidedBy)));
  card.dataset.test = r.test;

  const why = make('div', 'why',
    make('h3', '', 'Why'), make('p', '', r.reason),
    r.flakyEvidence ? make('p', 'flaky-evidence', make('b', '', 'Flaky evidence: '), r.flakyEvidence) : null,
    r.causeGroup ? make('p', 'group-note', make('b', '', `1 cause, ${r.causeGroup.length} tests affected: `), r.causeGroup.filter((t) => t !== r.test).map(shortName).join(', ')) : null,
    confidenceBar(r.confidence),
    make('p', 'soft reruns', 'Reruns: ',
      r.reruns.length ? make('span', 'dots', ...r.reruns.map((o) => make('i', o === 'passed' ? 'ok' : 'no'))) : 'none',
      r.reruns.length ? ` ${r.reruns.join(', ')}` : null));
  const inside = make('div', 'inside');
  if (D.screenshots[r.test]) {
    const image = make('img');
    image.src = D.screenshots[r.test];
    image.alt = `What Chrome showed when "${shortName(r.test)}" failed`;
    const link = make('a', 'thumb', image, make('span', '', 'Open full size'));
    link.href = D.screenshots[r.test];
    link.target = '_blank';
    link.rel = 'noopener';
    inside.append(make('div', 'evidence-row', why, make('figure', 'evidence', link, make('figcaption', 'soft', 'What Chrome showed when it failed'))));
  } else {
    inside.append(why);
  }
  if (D.exchanges[r.test]) inside.append(apiView(D.exchanges[r.test], r.error));
  const bug = D.bugs.find((b) => b.tests.includes(r.test));
  if (bug) inside.append(bugBlock(bug, r.test));
  const diff = D.diffs.find((d) => d.test === r.test);
  if (diff) inside.append(diffView(diff));
  const investigation = D.investigations.find((i) => i.test === r.test);
  if (investigation) inside.append(investigationBlock(investigation));
  card.append(inside);
  return card;
}

function drawResults() {
  byId('results-body').replaceChildren(banner(), stats(), problems(), ...D.reviews.map(failureCard));
}

// ---------- Impact: by hand vs. with the agent ----------

function timelineCard() {
  const f = D.facts;
  const total = f.triaged + f.toPerson;
  const minute = 60000;
  const manualMs = total * MINUTES_PER_FAILURE * minute;
  const personMs = f.toPerson * MINUTES_PER_FAILURE * minute;
  const scale = Math.max(manualMs, f.agentMs + personMs);
  const width = (ms) => `${(ms / scale) * 100}%`;

  const manual = make('div', 'track');
  D.reviews.forEach((r) => {
    const part = make('i', 'seg manual');
    part.style.width = width(MINUTES_PER_FAILURE * minute);
    part.title = `${shortName(r.test)}: ${MINUTES_PER_FAILURE} min (assumed)`;
    manual.append(part);
  });
  const agent = make('div', 'track');
  const agentPart = make('i', 'seg agent');
  agentPart.style.width = width(f.agentMs);
  agentPart.title = `Agent: ${clock(f.agentMs)}, measured`;
  agent.append(agentPart);
  if (f.toPerson) {
    const person = make('i', 'seg manual');
    person.style.width = width(personMs);
    person.title = `${f.toPerson} failures left for a person (${MINUTES_PER_FAILURE} min each, assumed)`;
    agent.append(person);
  }

  const ticks = [];
  const every = scale / minute > 40 ? 15 : 5;
  for (let m = 0; m * minute <= scale; m += every) {
    const tick = make('span', '', String(m));
    tick.style.left = width(m * minute);
    ticks.push(tick);
  }
  if (ticks.length) ticks[ticks.length - 1].textContent += ' min';
  const card = make('div', 'card timeline',
    make('div', 'head', make('h3', '', 'Triage time: by hand vs. with the agent'), make('span', 'tag', 'Manual time is an estimate')),
    make('div', 'timeline-rows',
      make('span', 'row-name', 'By hand'), manual,
      make('span', 'row-value', `~${total * MINUTES_PER_FAILURE} min`, make('small', 'soft', `${total} × ${MINUTES_PER_FAILURE} min, assumed`)),
      make('span', 'row-name', 'Agent'), agent,
      make('span', 'row-value', clock(f.agentMs), make('small', 'soft', 'measured in this run')),
      make('span', ''), make('div', 'axis', ...ticks), make('span', '')),
    make('p', 'soft', 'Not counted: the time a person spends checking the drafts.'));
  if (still()) card.classList.add('shown');
  else requestAnimationFrame(() => requestAnimationFrame(() => card.classList.add('shown')));
  return card;
}

function drawImpact() {
  const f = D.facts;
  const bar = make('div', 'split-bar');
  const auto = make('i'); auto.style.flex = String(f.triaged || 0.001);
  const person = make('i'); person.style.flex = String(f.toPerson || 0.001);
  bar.append(auto, person);
  const tile = (value, label, ...more) => make('div', 'card', make('strong', '', value), make('span', '', label), ...more);
  const investigationCost = D.investigations.reduce((sum, i) => sum + (i.api?.costUsd || 0), 0);
  byId('impact-body').replaceChildren(
    timelineCard(),
    make('div', 'card',
      make('div', 'split',
        make('div', '', make('strong', '', String(f.triaged)), make('span', '', 'triaged automatically')),
        make('div', '', make('strong', '', String(f.toPerson)), make('span', '', 'sent to a person'))),
      bar),
    tile(f.bugsReadyMs ? clock(f.bugsReadyMs) : '–', 'Tests end to bug report'),
    tile(`$${f.api.costUsd.toFixed(3)}`, 'API cost of the run',
      investigationCost ? make('p', 'soft', `+ $${investigationCost.toFixed(3)} for the investigation`) : null),
    scaleCard());
}

// What a month of builds like this one would mean. Clearly an estimate.
const BUILDS_PER_MONTH = 20; // assumed
function scaleCard() {
  const f = D.facts;
  const failures = D.reviews.length;
  const byHandHours = (BUILDS_PER_MONTH * failures * MINUTES_PER_FAILURE) / 60;
  const leftHours = (BUILDS_PER_MONTH * f.toPerson * MINUTES_PER_FAILURE) / 60;
  const cost = BUILDS_PER_MONTH * f.api.costUsd;
  const row = (value, label) => make('li', '', make('strong', '', value), make('span', '', label));
  return make('div', 'card scale',
    make('div', 'head', make('h3', '', `At this scale: ${BUILDS_PER_MONTH} builds a month like this one`), make('span', 'tag', 'Estimate')),
    make('ul', '',
      row(`${failures} → ${causeCount()}`, 'failures → causes in this run (measured)'),
      row(`~${Math.round(byHandHours)} h`, `triage by hand a month (${failures} failures × ${MINUTES_PER_FAILURE} min, assumed)`),
      row(`~${Math.round(leftHours)} h`, `left for a person with the agent (${f.toPerson} unsure per build)`),
      row(`~$${cost.toFixed(2)}`, `API cost a month (this run’s measured cost × ${BUILDS_PER_MONTH})`)),
    make('p', 'soft', `Assumes ${BUILDS_PER_MONTH} builds a month with the same failures and ${MINUTES_PER_FAILURE} minutes to triage one failure by hand. Checking the drafts is not counted.`));
}

// ---------- Accuracy check on labelled sample failures ----------

function drawAccuracy() {
  const a = D.accuracy;
  byId('accuracy').hidden = !a;
  if (!a) return;
  const row = (c) => make('li', '', icon('failed'), make('span', 'name', c.name),
    make('span', 'soft', `${words(c.got)}, should be ${words(c.expected)}`),
    c.reason ? make('p', 'soft why', c.reason) : null);
  const labels = Object.entries(a.byLabel).map(([label, n]) =>
    make('li', '', make('b', '', `${n.matched}/${n.total}`), make('span', '', words(label))));
  byId('accuracy-body').replaceChildren(
    make('p', 'big', make('strong', '', `${a.matched} of ${a.checked}`), ' matched'),
    make('ul', 'by-label', ...labels),
    a.mismatches.length
      ? make('div', '', make('h3', '', `Mismatches · ${a.mismatches.length}`), make('ul', 'mismatches', ...a.mismatches.map(row)))
      : make('p', 'soft', 'No mismatches.'),
    make('p', 'soft', `${a.total} made-up failures with labels a person chose. ${a.questions} questions to Claude after grouping, in one call, $${a.costUsd.toFixed(3)}. The other cases were answered by the free rules.`));
}

function drawHistory() {
  const runs = D.history;
  // Tests that passed in every build would only make the grid long.
  const changed = D.tests.filter((test) => !test.passed || runs.some((r) => (r.results[test.name] || 'passed') !== 'passed'));
  const legend = make('div', 'legend', ...['passed', 'passed_on_rerun', 'failed', 'not_run']
    .map((s) => make('span', '', icon(s), STATUS[s].text)));
  const head = make('tr', '', make('th', '', 'Test'), ...runs.map((r) => {
    const th = make('th', '', r.build === 'local' ? 'now' : r.build, make('br'), r.date.slice(5), r.commit ? make('small', '', r.commit.slice(0, 4)) : null);
    th.title = r.commit ? `Build ${r.build}, commit ${r.commit} by ${r.author}: ${r.message}` : `This run, ${r.date}`;
    return th;
  }));
  const rows = changed.map((test) => make('tr', '', make('td', '', shortName(test.name), test.api ? ' ' : null, test.api ? make('span', 'tag', 'API') : null),
    ...runs.map((r) => {
      const status = r.results[test.name] || 'not_run';
      const cell = make('td', '', icon(STATUS[status] ? status : 'failed'));
      cell.title = STATUS[status]?.text || status;
      return cell;
    })));
  byId('history-body').replaceChildren(legend,
    make('div', 'history-grid', make('table', '', make('thead', '', head), make('tbody', '', ...rows))),
    make('p', 'soft', `${D.tests.length - changed.length} other tests passed in every build. Past builds, commits and authors are sample data; hover a build for its commit.`));
}

// ---------- Playing ----------

let playId = 0; // a new play or a skip changes this, which ends the old play
const header = () => document.querySelector('.top');

function reset() {
  testStatus.clear();
  drawTests();
  drawFlow();
  byId('feed').replaceChildren();
  stage(0);
  progress(0);
  byId('results').hidden = true;
  byId('impact').hidden = true;
}

function revealResults() {
  drawResults();
  byId('results').hidden = false;
  byId('impact').hidden = false;
  drawImpact();
  byId('speed').textContent = `Agent time in the real run: ${clock(D.facts.agentMs)}`;
}

// The finished state, shown when the page opens and after a skip.
function showFinal() {
  playId += 1;
  instant = true;
  reset();
  for (const step of timeline()) step.run();
  revealResults();
  instant = false;
  header().classList.remove('is-playing');
  delete byId('play').dataset.playing;
  byId('play').textContent = '▶ Run';
}

async function play() {
  if (byId('play').dataset.playing) {
    showFinal();
    idleCaption();
    return;
  }
  endTour();
  const id = ++playId;
  reset();
  byId('play').dataset.playing = 'yes';
  byId('play').textContent = 'Skip to end';
  byId('speed').textContent = 'Replayed faster than real time';
  header().classList.add('is-playing');
  scrollUnderHeader(byId('flow-card'));
  const steps = timeline();
  for (let i = 0; i < steps.length; i++) {
    await sleep(steps[i].wait);
    if (id !== playId) return;
    steps[i].run();
    progress((i + 1) / steps.length);
  }
  revealResults();
  delete byId('play').dataset.playing;
  byId('play').textContent = '▶ Run again';
  setTimeout(() => { if (id === playId) header().classList.remove('is-playing'); }, 1500);
}

function idleCaption() {
  // timeline() only lists the steps; nothing runs until a step is called.
  const seconds = Math.round(timeline().reduce((sum, step) => sum + step.wait, 0) / 5000) * 5;
  caption(`Press <b>▶ Run</b> to watch the recorded run (about ${seconds} s), or <b>Start tour</b> for a 5-step walkthrough.`);
}

// ---------- The guided tour ----------

// A flaky test that passed on rerun, preferring the clearest evidence.
const rerunExample = () => {
  const rerun = D.reviews.filter((r) => r.flakyEvidence && r.group === 'passed_on_rerun');
  return rerun.find((r) => r.flakyEvidence.startsWith('Passed and failed')) || rerun[0];
};

const TOUR = [
  {
    target: () => byId('tests-card'),
    title: 'Tests run',
    text: () => `${D.tests.length} automated checks on a sample CAD app: ${D.tests.filter((t) => !t.api).length} in a real Chrome browser, ${D.tests.filter((t) => t.api).length} on the API. ${D.reviews.length} fail.`,
  },
  {
    target: () => document.querySelector('.problems'),
    title: 'Grouping',
    text: () => {
      const g = causeGroups()[0];
      const example = g ? ` Here ${g.causeGroup.length} tests share ${g.groupedBy}: 1 cause, ${g.causeGroup.length} tests affected.` : '';
      return `${D.reviews.length} failures → ${causeCount()} causes. Free rules label clear outages. Simple checks group failures with one cause, and Claude gets one question per group.${example}`;
    },
  },
  {
    target: () => openCard(rerunExample() || D.reviews.find((r) => r.group === 'passed_on_rerun')),
    title: 'Safe reruns',
    text: () => {
      const r = rerunExample();
      return `Only possible glitches are retried. This check failed, then passed on a rerun.${r ? ` It may be called flaky only with proof in its history: ${r.flakyEvidence}.` : ''}`;
    },
  },
  {
    target: () => {
      const fixTest = D.diffs.find((d) => d.fix?.verified)?.test;
      const fixCard = openCard(fixTest && reviewOf(fixTest));
      const bugTest = D.bugs[0]?.tests[0];
      return openCard(bugTest && reviewOf(bugTest)) || fixCard;
    },
    title: 'Outputs',
    text: () => {
      const bug = D.bugs[0];
      const fixes = D.diffs.filter((d) => d.fix?.verified).length;
      return `It suggests ${D.verdict}. One bug draft per cause${bug ? `: this one lists all ${bug.tests.length} affected UI and API tests` : ''}. Out-of-date tests get a fix, verified in a temporary copy (${fixes} verified).`;
    },
  },
  {
    target: () => {
      const card = openCard(D.reviews.find((r) => D.investigations.some((i) => i.test === r.test)));
      const box = card?.querySelector('.investigation');
      box?.play();
      return box || card;
    },
    title: 'Investigate',
    text: () => 'On request, Claude investigates by itself: it picks each step, says why, and stops when it is sure. A person decides.',
  },
];

let tourStep = -1;
function openCard(review) {
  if (!review) return null;
  const card = [...document.querySelectorAll('.failure')].find((c) => c.dataset.test === review.test);
  if (card) card.open = true;
  return card;
}

// On a phone the header scrolls away and only the caption bar stays on screen.
function fitHeader() {
  header().style.top = innerWidth <= 620 ? `-${header().querySelector('.top-inner').offsetHeight}px` : '0px';
}
function scrollUnderHeader(element) {
  const visible = header().offsetHeight + (parseFloat(header().style.top) || 0);
  scrollTo({ top: Math.max(0, element.getBoundingClientRect().top + scrollY - visible - 12) });
}

function showTourStep(i) {
  document.querySelector('.tour-focus')?.classList.remove('tour-focus');
  tourStep = i;
  const step = TOUR[i];
  const target = step.target();
  if (target) {
    target.classList.add('tour-focus');
    scrollUnderHeader(target);
  }
  [...byId('tour-progress').children].forEach((li, n) => {
    li.classList.toggle('done', n < i);
    li.classList.toggle('current', n === i);
  });
  byId('tour-count').textContent = `Step ${i + 1} of ${TOUR.length}`;
  byId('tour-title').textContent = step.title;
  byId('tour-text').textContent = step.text();
  // The caption bar and its progress line follow the tour.
  caption(`<b>Tour ${i + 1} of ${TOUR.length}</b> · ${step.title}`);
  progress((i + 1) / TOUR.length);
  byId('tour-back').disabled = i === 0;
  byId('tour-next').textContent = i === TOUR.length - 1 ? 'Finish' : 'Next';
  byId('tour').hidden = false;
  byId('tour-next').focus({ preventScroll: true });
}

function startTour() {
  showFinal();
  header().classList.add('is-playing');
  showTourStep(0);
}

function endTour() {
  document.querySelector('.tour-focus')?.classList.remove('tour-focus');
  if (tourStep >= 0) {
    header().classList.remove('is-playing');
    progress(0);
    idleCaption();
  }
  byId('tour').hidden = true;
  tourStep = -1;
}

// ---------- Start ----------

document.addEventListener('DOMContentLoaded', () => {
  const date = new Date(D.recordedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  byId('recorded').textContent = `Replay of a real run on sample data, recorded on ${date}`;
  byId('repo-link').href = REPO_URL;

  const video = byId('video');
  if (VIDEO_URL) {
    const player = make('video');
    player.src = VIDEO_URL;
    player.controls = true;
    player.preload = 'metadata';
    video.replaceChildren(player);
  } else {
    video.replaceChildren(make('span', 'play', '▶'),
      make('span', '', make('b', '', 'Short video walkthrough'), make('br'), 'Coming soon. Until then, press ▶ Run or Start tour.'));
  }

  byId('tour-progress').replaceChildren(...TOUR.map((step, i) => {
    const button = make('button', '');
    button.type = 'button';
    button.title = step.title;
    button.setAttribute('aria-label', `Step ${i + 1}: ${step.title}`);
    button.onclick = () => showTourStep(i);
    return make('li', '', button);
  }));

  fitHeader();
  addEventListener('resize', fitHeader);
  showFinal();
  drawHistory();
  drawAccuracy();
  idleCaption();
  byId('play').onclick = play;
  byId('tour-start').onclick = startTour;
  byId('tour-next').onclick = () => (tourStep === TOUR.length - 1 ? endTour() : showTourStep(tourStep + 1));
  byId('tour-back').onclick = () => showTourStep(Math.max(0, tourStep - 1));
  byId('tour-close').onclick = endTour;
  document.addEventListener('keydown', (event) => {
    if (tourStep < 0) return;
    if (event.key === 'Escape') endTour();
    if (event.key === 'ArrowRight') byId('tour-next').click();
    if (event.key === 'ArrowLeft' && tourStep > 0) byId('tour-back').click();
  });
});
