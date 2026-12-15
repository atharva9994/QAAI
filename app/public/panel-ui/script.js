// The control panel page. It only reads what the server already offers:
//   /panel/status         the progress of the current or latest run
//   /panel/report/<kind>  the finished report, which also holds the past runs
//   /panel/data/...       times and costs of a run, and results of the extra tasks
// It never talks to Claude and never sees the API key.

const THEME_KEY = 'panel-theme';
const TIMES_KEY = 'panel-run-times'; // when the latest run started and ended
const POLL_MS = 500;

// Set the theme before anything is drawn, so the page does not flash.
document.documentElement.dataset.theme = localStorage.getItem(THEME_KEY) || 'light';

// The same icons and words as in report.html.
const STATUS = {
  passed: { icon: '✓', text: 'Passed' },
  passed_on_rerun: { icon: '↻', text: 'Passed on rerun' },
  failed: { icon: '✕', text: 'Failed' },
  not_run: { icon: '–', text: 'Did not run' },
  test_update: { icon: '✎', text: 'Needs a test update' },
  pending: { icon: '', text: 'Pending' },
  running: { icon: '', text: 'Running' },
};

// The places in the pipeline, and the step texts that belong to them
// (see panel.js for the first two and agent.js for the rest).
const TESTS = 1;
const TRIAGE = 2;
const RERUNS = 3;
const REPORT = 4;
const FINISHED = 5;
const STAGES = {
  'Running the tests': TESTS,
  'Starting the agent': TRIAGE,
  'Labelling the failures': TRIAGE,
  'Rerunning possible glitches': RERUNS,
  'Writing the reports': REPORT,
};

// The most reruns a label can get. Keep the same as MAX_RERUNS in lib/rerun.js.
const MAX_RERUNS = { environment: 3, flaky: 3, real_bug: 1 };

// With more failures than this, their cards are folded together.
const MANY_FAILURES = 8;

// With more tests than this, the test grid shows small squares.
const MANY_TESTS = 40;

const OFFLINE = 'The app is not answering. Is "npm start" still running?';

const byId = (id) => document.getElementById(id);

let state = ''; // the run state that the page shows now; empty when the page opens
let pollTimer;
let taskRunning = false; // an accuracy check is running (see insights.js)

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

// Sends a request that starts something. Throws an error with the server's words.
async function postJson(url, data) {
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  } catch {
    throw new Error(OFFLINE);
  }
  const answer = await response.json();
  if (!response.ok) throw new Error(answer.error);
  return answer;
}

// Makes an element. Strings are added as plain text and never as HTML, so test
// names and error messages cannot change the page.
function make(tag, className = '', ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  return element;
}

function icon(status) {
  const element = make('span', `icon ${status}`, STATUS[status].icon);
  element.setAttribute('aria-hidden', 'true');
  return element;
}

function badge(decidedBy) {
  if (decidedBy === 'rule') return make('span', 'badge rule', 'Rule');
  if (decidedBy.startsWith('Claude')) return make('span', 'badge claude', decidedBy);
  return make('span', 'badge', 'No AI answer');
}

function confidenceBar(value) {
  const fill = make('i');
  fill.style.width = `${value * 100}%`;
  return make('div', 'confidence', 'Confidence', make('span', 'bar', fill), value.toFixed(2));
}

// "Part page saves the part" -> "saves the part", "Part API returns the part name" -> "returns the part name"
let prefixes = []; // the words that the names in each group start with
function shortName(name) {
  const prefix = prefixes.find((start) => name.startsWith(start));
  return prefix ? name.slice(prefix.length) : name;
}

// API tests are the ones in a suite with "API" in its name (see agent.js).
// run.json lists them; before the first such run, the name is the only clue.
let apiNames = new Set();
function isApi(name) {
  return apiNames.has(name) || /^(\S+ ){0,2}API /.test(name);
}

// ---------- Timer ----------

function readTimes() {
  return JSON.parse(localStorage.getItem(TIMES_KEY) || '{}');
}

function saveTimes(times) {
  localStorage.setItem(TIMES_KEY, JSON.stringify(times));
}

function clock(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

// Shows a dash when the run was started somewhere else, so its start is not known.
function showTimer() {
  const { start, end } = readTimes();
  let text = '0:00';
  if (simulated) text = 'Replay';
  else if (state === 'running') text = start ? clock(Date.now() - start) : '–';
  else if (state !== 'idle') text = start && end ? clock(end - start) : '–';
  byId('timer').textContent = text;
}

// ---------- Pipeline ----------

let shownStage = 0;
let targetStage = 0;
let stageTimer;

function drawPipeline() {
  const atTarget = shownStage === targetStage;
  [...byId('pipeline').children].forEach((step, i) => {
    let look = '';
    if (i < shownStage) look = 'done';
    else if (i === shownStage && state === 'failed' && atTarget) look = 'stopped';
    else if (i === shownStage && state !== 'idle') look = 'active';
    step.className = look;
    step.toggleAttribute('aria-current', look === 'active');
  });
}

// Moves one step at a time, so a very quick step can still be seen.
function movePipeline() {
  clearTimeout(stageTimer);
  if (shownStage < targetStage) {
    shownStage += 1;
    stageTimer = setTimeout(movePipeline, 250);
  }
  drawPipeline();
}

function findStage(run) {
  if (run.state === 'idle') return 0;
  if (run.state === 'done') return FINISHED;
  if (STAGES[run.step]) return STAGES[run.step];
  // A failed run has the error in "step", so work out how far it came.
  if (run.tests.length === 0 || /no tests ran|did not produce/.test(run.step)) return TESTS;
  const reviewing = run.failures.some((f) => f.reruns.length > 0 || f.result);
  return Math.max(targetStage, reviewing ? RERUNS : TRIAGE);
}

// ---------- Live tests ----------

let suite = []; // all test names, from the last report

function showTests(run) {
  const live = run.tests || [];
  const waiting = run.state === 'running' && targetStage === TESTS;
  const left = [...live];
  const cards = suite.map((name) => {
    const i = left.findIndex((test) => name === test.name || name.endsWith(` ${test.name}`));
    if (i >= 0) {
      const [test] = left.splice(i, 1);
      return { name, status: test.passed ? 'passed' : 'failed' };
    }
    return { name, status: run.state === 'idle' || waiting ? 'pending' : 'not_run' };
  });
  // Tests that are new since the last report, and failed setup steps.
  for (const test of left) cards.push({ name: test.name, status: test.passed ? 'passed' : 'failed' });

  // Live results say themselves whether they are API tests.
  for (const test of live) {
    const card = cards.find((c) => c.name === test.name || c.name.endsWith(` ${test.name}`));
    if (test.api && card) apiNames.add(card.name);
  }
  // API tests get their own group. Mocha runs tests/part-api.test.js first, so it comes first.
  const api = cards.filter((card) => isApi(card.name));
  if (api.length > 0) {
    const others = cards.filter((card) => !isApi(card.name));
    cards.splice(0, cards.length,
      { heading: `API tests · ${api.length}` }, ...api,
      { heading: `Browser tests · ${others.length}` }, ...others);
  }

  // Mocha runs the tests in order, so the first one without a result is running now.
  const next = waiting && cards.find((card) => card.status === 'pending');
  if (next) next.status = 'running';

  const list = byId('tests');
  list.classList.toggle('many', cards.length > MANY_TESTS); // small squares instead of cards
  cards.forEach((card, i) => {
    const old = list.children[i];
    // Leave a card alone if nothing changed, so its animation does not start again.
    if (card.heading) {
      if (old?.dataset.name === card.heading) return;
      const title = make('li', 'group-title', card.heading);
      title.dataset.name = card.heading;
      if (old) old.replaceWith(title);
      else list.append(title);
      return;
    }
    if (old?.dataset.name === card.name && old.dataset.status === card.status) return;
    const words = make('span', 'state', icon(card.status), STATUS[card.status].text);
    const element = make('li', 'test', shortName(card.name), words);
    element.dataset.name = card.name;
    element.dataset.status = card.status;
    element.title = `${card.name}: ${STATUS[card.status].text}`;
    if (old) old.replaceWith(element);
    else list.append(element);
  });
  while (list.children.length > cards.length) list.lastElementChild.remove();

  const passed = live.filter((test) => test.passed).length;
  let count = 'The tests appear here during the first run.';
  if (live.length > 0) count = `${passed} passed, ${live.length - passed} failed`;
  else if (cards.length > 0) count = `${cards.length} tests`;
  byId('test-count').textContent = count;
}

// ---------- Agent feed ----------

// Turns the progress into a list of events, in the order in which they happen.
function feedEvents(run) {
  const events = [];
  const add = (key, text, extra = {}) => events.push({ key, text, ...extra });
  if (run.state === 'idle') return events;

  if (simulated) add('start', 'SIMULATED run started. Nothing is really tested.');
  else add('start', run.dryRun ? 'Dry run started. Claude will not be asked.' : 'Full run started.');
  if (targetStage >= TRIAGE) {
    const failed = run.tests.filter((test) => !test.passed).length;
    add('tests', `Tests finished: ${run.tests.length - failed} passed, ${failed} failed.`);
    if (failed > 0) add('triage', 'Looking at what went wrong in each failure.');
  }
  for (const f of run.failures) {
    add(`label ${f.test}`, `${shortName(f.test)} → ${f.label.replace('_', ' ')}`, {
      decidedBy: f.decidedBy,
      confidence: f.confidence,
    });
  }
  for (const f of run.failures) {
    f.reruns.forEach((outcome, i) => {
      const most = MAX_RERUNS[f.label] || f.reruns.length;
      const known = ['passed', 'failed', 'running'].includes(outcome);
      add(`rerun ${i} ${f.test}`, `Rerun ${i + 1} of ${most}: ${outcome} (${shortName(f.test)})`, {
        status: known ? outcome : 'not_run',
      });
    });
    if (f.result) add(`result ${f.test}`, `${shortName(f.test)}: ${f.result}`);
  }
  if (targetStage >= REPORT) add('report', 'Writing the summary and the drafts.');
  for (const f of run.failures.filter((failure) => failure.fix)) {
    const status = { checking: 'running', 'fix verified': 'passed' }[f.fix] || 'failed';
    add(`fix ${f.test}`, `Proposed update in a temporary copy: ${f.fix} (${shortName(f.test)})`, { status });
  }
  if (run.state === 'done') {
    const status = run.verdict === 'READY' ? 'passed' : 'failed';
    add('verdict', `Suggestion: ${run.verdict}`, { status });
  }
  if (run.state === 'failed') add('error', `Stopped: ${run.step}`, { status: 'failed' });
  return events;
}

const feedItems = new Map(); // key -> { element, text }

// live: whether the events are happening now, or happened before the page was opened.
function showFeed(run, live) {
  const feed = byId('feed');
  const atEnd = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 40;
  const { start } = simulated ? {} : readTimes();
  let changed = false;

  for (const event of [...feedEvents(run), ...investigationEvents(run.investigation)]) {
    const old = feedItems.get(event.key);
    if (old?.text === event.text) continue;
    changed = true;

    const line = make('div', 'line');
    if (event.decidedBy) line.append(badge(event.decidedBy));
    if (event.status) line.append(icon(event.status));
    line.append(make('span', 'text', event.text));
    if (live && start) line.append(make('time', '', clock(Date.now() - start)));

    const element = make('li', live && !old ? 'new' : '', line);
    if (event.confidence !== undefined) element.append(confidenceBar(event.confidence));
    if (old) old.element.replaceWith(element);
    else feed.append(element);
    feedItems.set(event.key, { element, text: event.text });
  }
  byId('feed-empty').hidden = feedItems.size > 0;
  // Follow the newest line, unless someone scrolled up to read.
  if (changed && atEnd) feed.scrollTop = feed.scrollHeight;
}

function clearProgress() {
  feedItems.clear();
  byId('feed').replaceChildren();
  shownStage = 0;
  targetStage = 0;
}

// ---------- Reading the report ----------

function textOf(parent, selector) {
  return parent.querySelector(selector)?.textContent.trim() || '';
}

function findSection(page, title) {
  return [...page.querySelectorAll('section')].find((s) => textOf(s, 'h2') === title);
}

// All matching elements in the section with this title, or none if it is missing.
function inSection(page, title, selector) {
  return [...(findSection(page, title)?.querySelectorAll(selector) || [])];
}

function statusOf(element) {
  const symbol = textOf(element, '.icon');
  return Object.keys(STATUS).find((key) => STATUS[key].icon === symbol) || 'not_run';
}

// report.html has everything about a finished run, so the panel reads it from there.
// A page made by DOMParser is never shown and runs no scripts.
// If you change the layout in lib/dashboard.js, check this function too.
async function readReport(kind) {
  const response = await fetch(`/panel/report/${kind}`);
  if (!response.ok) return null;
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');

  const reasons = {};
  for (const dt of inSection(page, 'Why', 'dt')) {
    reasons[dt.textContent] = dt.nextElementSibling.textContent;
  }
  const bugs = inSection(page, 'Bug reports', 'article');
  const diffs = inSection(page, 'Proposed test updates', 'article');

  const failures = [];
  for (const row of inSection(page, 'All tests', 'tbody tr')) {
    const cells = [...row.cells].map((cell) => cell.textContent.trim());
    const [test, result, label, decidedBy, confidence, reruns] = cells;
    if (!label) continue; // only reviewed failures have a label
    failures.push({
      test, label, decidedBy, reruns,
      status: statusOf(row),
      result: result.slice(1).trim(), // without the icon
      confidence: Number(confidence),
      reason: reasons[test] || '',
      // One report can cover several tests; it lists them in data-tests.
      bug: bugs.find((article) => JSON.parse(article.dataset.tests || '[]').includes(test)) ||
        bugs.find((article) => textOf(article, 'h3').startsWith(`${test}:`)),
      diff: diffs.find((article) => textOf(article, 'h3') === test),
    });
  }

  // run.json is only used if it belongs to this report. Older reports do not have one.
  const started = textOf(page, 'header .hint');
  const saved = await getJson(`/panel/data/run/${kind}`);
  const facts = saved && started.includes(saved.runId.replace('T', ' ')) ? saved : null;
  for (const failure of failures) {
    failure.fix = facts?.fixes.find((fix) => fix.test === failure.test);
  }

  if (facts?.apiTests) apiNames = new Set(facts.apiTests);
  for (const failure of failures) {
    failure.exchange = facts?.exchanges?.[failure.test];
    failure.flakyEvidence = facts?.flakyEvidence?.[failure.test];
    const name = facts?.screenshots?.[failure.test];
    if (name) failure.screenshot = `/panel/screenshot/${kind}/${encodeURIComponent(name)}`;
  }

  const rows = inSection(page, 'Past runs', 'tbody tr');
  const heads = inSection(page, 'Past runs', 'thead th').slice(1);
  return {
    facts,
    groups: facts?.groups,
    started,
    verdict: textOf(page, '.banner h2').match(/READY|BLOCKED/)?.[0] || '',
    reasons: [...page.querySelectorAll('.banner li')].map((li) => li.textContent),
    next: textOf(page, '.banner .next').replace(/^Next steps:\s*/, ''),
    notices: [...page.querySelectorAll('.notice')].map((p) => p.textContent),
    stats: [...page.querySelectorAll('.tile')].map((tile) => ({
      number: textOf(tile, '.number'),
      status: statusOf(tile),
      label: tile.lastElementChild.textContent.trim().slice(1).trim(), // without the icon
    })),
    failures,
    tests: rows.map((row) => row.cells[0].textContent),
    runs: heads.map((head, i) => ({
      build: head.firstChild.textContent,
      date: textOf(head, '.hint'),
      results: rows.map((row) => statusOf(row.cells[i + 1])),
    })),
  };
}

// ---------- Results ----------

// Copies only simple text elements, without links, pictures or attributes. Bug
// reports contain error messages, which can hold anything.
const SAFE_TAGS = 'H3 H4 H5 P STRONG EM CODE PRE OL UL LI TABLE THEAD TBODY TR TH TD BR'.split(' ');
function safeCopy(node) {
  if (node.nodeType !== Node.ELEMENT_NODE) return node.textContent;
  const tag = SAFE_TAGS.includes(node.tagName) ? node.tagName : 'span';
  return make(tag, '', ...[...node.childNodes].map(safeCopy));
}

function fixBadge({ verified }) {
  return verified ? make('span', 'badge good', '✓ Fix verified') : make('span', 'badge bad', '✕ Fix not verified');
}

function failureCard(failure) {
  const name = make('span', 'name', shortName(failure.test),
    ...(isApi(failure.test) ? [' ', make('span', 'tag', 'API')] : []), make('small', '', failure.result));
  const summary = make(
    'summary', '',
    icon(failure.status), name, ...(failure.fix ? [fixBadge(failure.fix)] : []),
    make('span', 'soft', failure.label), badge(failure.decidedBy)
  );
  const inside = make(
    'div', 'inside',
    make('div', '', make('h3', '', 'Why'), make('p', '', failure.reason)),
    confidenceBar(failure.confidence),
    ...(failure.flakyEvidence ? [make('p', 'evidence', make('strong', '', 'Flaky evidence: '), failure.flakyEvidence)] : []),
    make('p', 'soft', `Reruns: ${failure.reruns}`)
  );

  if (failure.exchange) {
    const { request, response } = failure.exchange;
    const headers = Object.entries(request.headers || {}).map(([key, value]) => `\n${key}: ${value}`);
    const body = typeof response.body === 'string' ? response.body : JSON.stringify(response.body, null, 2);
    inside.append(make('div', 'exchange',
      make('div', '', make('h3', '', 'Request'), make('pre', '', `${request.method} ${request.url}${headers.join('')}`)),
      make('div', '', make('h3', '', 'Response'),
        make('pre', '', `${response.status} ${response.statusText}\n\n${body}`))));
  }
  if (failure.screenshot) {
    const image = make('img');
    image.src = failure.screenshot;
    image.alt = `What Chrome showed when "${shortName(failure.test)}" failed`;
    inside.append(make('figure', 'screenshot', image,
      make('figcaption', 'soft', 'What Chrome showed when the check failed')));
  }

  if (failure.bug) {
    // Folded, because a full bug report is about a screen long.
    const title = failure.bug.querySelector('h3, h4')?.textContent || 'Draft bug report';
    const tests = JSON.parse(failure.bug.dataset.tests || '[]');
    const others = tests.filter((test) => test !== failure.test).map((test) => `"${shortName(test)}"`);
    inside.append(make(
      'div', '',
      make('h3', '', 'Draft bug report'),
      ...(others.length > 0
        ? [make('p', 'shared', `One report for ${tests.length} tests with the same cause, also ${others.join(', ')}.`)]
        : []),
      make('p', 'soft', `${title}. Please check it before filing.`),
      make('details', 'fold', make('summary', '', 'Show draft'),
        make('div', 'document', ...[...failure.bug.children].map(safeCopy)))
    ));
  }
  if (failure.diff) {
    const lines = [...failure.diff.querySelectorAll('.diff span')].map((line) => {
      const type = ['added', 'removed', 'place'].find((c) => line.classList.contains(c));
      return make('span', type, line.textContent);
    });
    inside.append(make(
      'div', '',
      make('h3', '', 'Proposed test update'),
      ...(failure.fix ? [make('p', '', failure.fix.note)] : []),
      make('p', 'soft', 'Not applied. Lines with - are removed, lines with + are added.'),
      make('pre', 'diff', ...lines)
    ));
    // A verified fix can go to review as a merge request (see merge-request.js).
    if (shownKind && failure.fix?.verified) inside.append(mergeRequestBox(failure));
  }
  if (shownKind) inside.append(investigationBox(failure)); // see investigate.js
  return make('details', 'card failure', summary, inside);
}

// Failures with the same label and the same error probably have one cause,
// so they are shown as one problem (see lib/groups.js).
function problemsCard({ groups, failures }) {
  const statusOf = (test) => failures.find((f) => f.test === test)?.status || 'failed';
  const count = failures.length;
  const title = groups.length < count
    ? `${count} failures → ${groups.length} ${groups.length === 1 ? 'cause' : 'causes'}`
    : `${count} ${count === 1 ? 'failure' : 'failures'}, each with its own cause`;
  const rows = groups.map(({ label, cause, why, tests }) => {
    const names = make('span', 'soft', tests.map(shortName).join(', '));
    const affected = tests.length > 1
      ? [make('small', 'affected', `1 cause, ${tests.length} tests affected${why ? `: grouped by ${why}` : ''}`)]
      : [];
    return make(
      'li', '',
      icon(statusOf(tests[0])),
      make('b', 'count', `×${tests.length}`),
      make('span', 'cause', cause, make('small', '', label.replace('_', ' ')), ...affected),
      names
    );
  });
  return make('div', 'card problems', make('h3', '', title), make('ul', '', ...rows));
}

function showResults(report, kind, note) {
  const ready = report.verdict === 'READY';
  const banner = make(
    'div', `card banner ${ready ? 'ready' : ''}`,
    make('p', 'verdict', icon(ready ? 'passed' : 'failed'), report.verdict),
    ready
      ? make('p', '', 'No open failures.')
      : make('ul', '', ...report.reasons.map((reason) => make('li', '', reason))),
    make('p', 'next', make('strong', '', 'Next steps: '), report.next)
  );
  const stats = report.stats.map(({ number, status, label }) =>
    make('div', 'card stat', make('strong', '', number), make('span', '', icon(status), label))
  );

  const problems = report.groups ? [problemsCard(report)] : [];
  shownKind = kind;
  shownRunId = report.facts?.runId || '';
  investigationBoxes.clear();
  let cards = report.failures.map(failureCard);
  if (cards.length > MANY_FAILURES) {
    const title = make('summary', '', `Show all ${cards.length} failures`);
    cards = [make('details', 'card all-failures', title, ...cards)];
  }
  byId('results-body').replaceChildren(banner, make('div', 'stats', ...stats), ...problems, ...cards);
  byId('results-note').textContent =
    [note, ...report.notices, `${report.started}.`].filter(Boolean).join(' ');
  byId('full-report').hidden = !kind; // a simulation has no report file
  byId('full-report').href = `/panel/report/${kind}`;
  byId('results').hidden = false;
  if (kind) loadInvestigations().catch(console.error);
}

// ---------- History ----------

const HISTORY_ORDER = ['passed', 'passed_on_rerun', 'failed', 'not_run']; // bottom to top

// One stacked bar per run. The number above a bar is the number of failed tests.
function historyColumn(run) {
  const counts = HISTORY_ORDER
    .map((status) => ({ status, count: run.results.filter((r) => r === status).length }))
    .filter(({ count }) => count > 0);
  const words = counts.map(({ status, count }) => `${count} ${STATUS[status].text.toLowerCase()}`);

  const column = make('button', 'column');
  column.type = 'button';
  column.setAttribute('aria-label', `Build ${run.build}, ${run.date}: ${words.join(', ')}`);
  const failed = counts.find(({ status }) => status === 'failed');
  if (failed) column.append(make('span', '', String(failed.count)));
  for (const { status, count } of counts.reverse()) {
    const part = make('i', status);
    part.style.height = `${(count / run.results.length) * 82}%`; // leaves room for the number
    column.append(part);
  }
  return column;
}

function showHistory({ runs, tests }) {
  byId('history').hidden = runs.length === 0;
  if (runs.length === 0) return;

  byId('legend').replaceChildren(
    ...HISTORY_ORDER.map((status) => make('span', '', icon(status), STATUS[status].text))
  );

  const detail = byId('chart-detail');
  const hint = 'The numbers show failed tests. Point at a bar for details.';
  detail.textContent = hint;
  const columns = runs.map(historyColumn);
  for (const column of columns) {
    const showDetail = () => (detail.textContent = column.getAttribute('aria-label'));
    column.onmouseenter = showDetail;
    column.onfocus = showDetail;
    column.onclick = showDetail;
    column.onmouseleave = () => (detail.textContent = hint);
  }
  byId('chart').replaceChildren(...columns);

  const head = make(
    'tr', '', make('th', '', 'Test'),
    ...runs.map((run) => make('th', '', run.build, make('br'), run.date))
  );
  const rows = tests.map((test, t) => {
    const cells = runs.map((run) => {
      const { text } = STATUS[run.results[t]];
      const cell = make('td', '', icon(run.results[t]));
      cell.title = text;
      cell.setAttribute('aria-label', text);
      return cell;
    });
    return make('tr', '', make('td', '', shortName(test)), ...cells);
  });
  byId('grid').replaceChildren(
    make('table', '', make('thead', '', head), make('tbody', '', ...rows))
  );
}

// Remembers the test names, so their cards can be shown before they run.
// The words that all these names start with, for example "Part page ".
function commonStart(names) {
  if (names.length < 2) return '';
  const words = names[0].split(' ').slice(0, -1);
  while (words.length > 0 && !names.every((name) => name.startsWith(`${words.join(' ')} `))) {
    words.pop();
  }
  return words.length > 0 ? `${words.join(' ')} ` : '';
}

function learnTests({ tests }) {
  if (tests.length === 0) return;
  suite = tests;
  const api = suite.filter(isApi);
  prefixes = [commonStart(suite.filter((name) => !isApi(name))), commonStart(api)].filter(Boolean);
}

// ---------- Putting it together ----------

function showMessage(text) {
  byId('message').textContent = text;
  byId('message').hidden = !text;
}

// Only one thing can run at a time.
function updateButtons() {
  const busy = state === 'running' || state === 'starting' || taskRunning || investigating || simulated;
  for (const id of ['run', 'dry', 'simulate', 'accuracy-run']) {
    byId(id).disabled = busy;
  }
  for (const button of document.querySelectorAll('.investigate')) button.disabled = busy;
  byId('run').textContent = state === 'running' && !simulated ? 'Running…' : 'Run';
}

function showControls(run) {
  if (run.state === 'running' && !simulated) {
    byId('dry').checked = run.dryRun; // also right when the page is opened during a run
    showTaskCosts();
  }
  updateButtons();

  const pill = byId('pill');
  let words = { idle: 'Idle', running: 'Running', done: 'Done', failed: 'Stopped' }[run.state];
  if (simulated) words = `SIMULATED: ${words}`;
  // Only change the text when it is different, so screen readers do not repeat it.
  if (pill.textContent !== words) pill.textContent = words;
  pill.dataset.state = run.state;
}

// Shows the report of the run that just ended, or else of the last full run.
async function showLatestReport(run) {
  if (run.state !== 'done' && !run.hasLastReport) return;
  const kind = run.state === 'done' && run.dryRun ? 'dry' : 'real';
  const report = await readReport(kind);
  if (!report || simulated) return;
  learnTests(report); // first, so the cards get the short test names
  showResults(report, kind, run.state === 'done' ? '' : 'From the last full run.');
  showImpact(report.facts);
  if (kind === 'real') {
    showHistory(report); // dry runs are not kept in the history
    await showFlaky();
  }
}

// Draws one moment of a run. live: see showFeed.
function drawRun(run, live) {
  state = run.state;
  targetStage = findStage(run);
  movePipeline();
  showControls(run);
  showTimer();
  showTests(run);
  showFeed(run, live);
}

// Asks the server for the progress, and asks again while a run is going on.
async function refresh() {
  clearTimeout(pollTimer);
  try {
    const run = await getJson('/panel/status');
    if (simulated) return;
    const before = state;
    const running = run.state === 'running';
    const live = before === 'running' || before === 'starting';

    if (before === '') {
      // The page has just opened. The last full run has the test names and the history.
      const report = await readReport(run.hasLastReport ? 'real' : 'dry');
      if (report) {
        learnTests(report);
        showHistory(report);
      }
      await showFlaky();
      shownStage = findStage(run); // no animation when the page opens
    }
    state = run.state;

    if (running && before !== 'running') {
      clearProgress();
      byId('results').hidden = true;
      byId('impact').hidden = true;
    }
    if (live && !running) saveTimes({ ...readTimes(), end: Date.now() });
    if (run.state === 'idle') {
      localStorage.removeItem(TIMES_KEY);
      clearProgress(); // for example, the app was started again
    }

    drawRun(run, live);
    followInvestigation(run.investigation);
    showMessage(run.state === 'failed' ? run.step : '');

    if (running || run.investigation?.state === 'running') pollTimer = setTimeout(refresh, POLL_MS);
    else if (before !== run.state) await showLatestReport(run);
  } catch (error) {
    console.error(error);
    showMessage(OFFLINE);
    state = ''; // load everything again when the app is back
    pollTimer = setTimeout(refresh, 3000);
  }
}

async function startRun() {
  byId('run').disabled = true; // at once, so a double click cannot start two runs
  showTab('run');
  const start = Date.now();
  let problem = '';
  try {
    await postJson('/panel/run', { dryRun: byId('dry').checked });
    saveTimes({ start });
    clearProgress();
    state = 'starting'; // so a run that stops at once is noticed too
  } catch (error) {
    problem = error.message;
  }
  await refresh();
  if (problem) showMessage(problem);
}

// ---------- Tabs ----------

const TAB_KEY = 'panel-tab';
const TABS = ['run', 'insights', 'about'];

function showTab(name) {
  if (!TABS.includes(name) || (name === 'insights' && simulated)) name = 'run';
  for (const tab of TABS) {
    const on = tab === name;
    byId(`tab-${tab}`).setAttribute('aria-selected', String(on));
    byId(`tab-${tab}`).tabIndex = on ? 0 : -1;
    byId(`view-${tab}`).hidden = !on;
  }
  localStorage.setItem(TAB_KEY, name);
}

function setUpTabs() {
  for (const tab of TABS) byId(`tab-${tab}`).onclick = () => showTab(tab);
  // Arrow keys move between tabs, as in other tab lists.
  document.querySelector('.tabs').onkeydown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const visible = TABS.filter((tab) => byId(`tab-${tab}`).offsetParent);
    const now = visible.indexOf(localStorage.getItem(TAB_KEY));
    const next = visible[(now + step + visible.length) % visible.length];
    showTab(next);
    byId(`tab-${next}`).focus();
  };
  showTab(localStorage.getItem(TAB_KEY) || 'run');
}

function showThemeButton() {
  const dark = document.documentElement.dataset.theme === 'dark';
  byId('theme').textContent = dark ? 'Light mode' : 'Dark mode';
}

document.addEventListener('DOMContentLoaded', () => {
  showThemeButton();
  setUpTabs();
  byId('theme').onclick = () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
    showThemeButton();
  };
  byId('run').onclick = startRun;
  // Keeps the seconds moving between two answers from the server.
  setInterval(() => {
    if (state === 'running') showTimer();
  }, 250);
  refresh();
});
