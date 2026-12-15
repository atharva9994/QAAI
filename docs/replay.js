// The static replay page. It replays the recorded data in replay-data.js
// (built by docs/build-replay.js from a real run). No server, no API calls.

const REPO_URL = 'https://github.com/atharva9994/QAAI';
const VIDEO_URL = ''; // optional: put a video file in docs/ and its name here, for example 'demo.mp4'

const D = window.REPLAY;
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
const TOOL_WORDS = {
  rerun_test: 'Rerun the test',
  read_test_code: 'Read the test code',
  view_screenshot: 'Look at the screenshot',
  check_recent_commits: 'Check recent commits',
  try_fix: 'Try a fix in a temporary copy',
};

const byId = (id) => document.getElementById(id);
function make(tag, className = '', ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children.filter((child) => child !== null && child !== undefined));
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
const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, '0')}`;

// "Part page saves the part" -> "saves the part", "Part API lists ..." -> "lists ..."
const prefixes = ['Part page ', 'Part API '];
const shortName = (name) => {
  const prefix = prefixes.find((p) => name.startsWith(p));
  return prefix ? name.slice(prefix.length) : name;
};
const isApi = (name) => D.tests.find((t) => t.name === name)?.api;
const reviewOf = (test) => D.reviews.find((r) => r.test === test);
const groupStatus = { needs_person: 'failed', passed_on_rerun: 'passed_on_rerun', test_update: 'test_update' };

// ---------- Caption, pipeline, tests and feed ----------

function caption(html, playing = false) {
  const box = byId('caption');
  box.classList.toggle('playing', playing);
  box.firstElementChild.innerHTML = html; // only our own fixed texts
}

function stage(number) {
  [...byId('pipeline').children].forEach((li, i) => {
    li.className = i + 1 < number ? 'done' : i + 1 === number ? 'active' : '';
  });
}

const testStatus = new Map(); // name -> status shown in the grid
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
  return li;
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
    caption(`<b>Run tests</b> · ${D.tests.length} checks: ${D.tests.length - api} click through the page in Chrome, ${api} call the API.`, true);
  });
  for (const test of D.tests) {
    at(120, () => { testStatus.set(test.name, 'running'); drawTests(); });
    at(260, () => { testStatus.set(test.name, test.passed ? 'passed' : 'failed'); drawTests(); });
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
    at(600, () => feed(`${shortName(r.test)} → ${words(r.label)}`, { decidedBy: r.decidedBy, confidence: r.confidence }));
  }
  if (byClaude.length) at(600, () => feed(`Asking Claude about ${byClaude.length} failures in one call…`, { status: 'running' }));
  for (const r of byClaude) {
    at(700, () => feed(`${shortName(r.test)} → ${words(r.label)}`, { decidedBy: r.decidedBy, confidence: r.confidence }));
  }

  at(900, () => {
    stage(4);
    caption('<b>Reruns</b> · Possible glitches are retried. A suspected bug is checked once more.', true);
  });
  for (const r of failures) {
    r.reruns.forEach((outcome, i) => {
      const most = MAX_RERUNS[r.label] || r.reruns.length;
      at(550, () => feed(`Rerun ${i + 1} of ${most}: ${outcome} (${shortName(r.test)})`, { status: outcome === 'passed' ? 'passed' : 'failed' }));
    });
    at(r.reruns.length ? 350 : 250, () => feed(`${shortName(r.test)}: ${r.result}`));
  }

  at(900, () => {
    stage(5);
    caption('<b>Report</b> · Writing bug drafts, and checking the proposed test fix in a temporary copy.', true);
    feed('Writing the summary and the drafts.');
  });
  for (const bug of D.bugs) {
    const many = bug.tests.length > 1 ? `One bug draft for ${bug.tests.length} tests with the same cause` : 'Bug draft';
    at(700, () => feed(`${many}: ${bug.title}`));
  }
  for (const diff of D.diffs) {
    at(700, () => feed(`Checking the proposed update in a temporary copy (${shortName(diff.test)})…`, { status: 'running' }));
    at(1100, () => feed(`Proposed update: ${diff.fix?.verified ? 'fix verified' : 'fix not verified'} (${shortName(diff.test)})`, {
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
    ? `${D.reviews.length} failures, ${groups.length} problems`
    : `${D.reviews.length} failures, each with its own cause`;
  return make('div', 'card problems', make('h3', '', title),
    make('ul', '', ...groups.map((g) => {
      const status = groupStatus[reviewOf(g.tests[0])?.group] || 'failed';
      return make('li', '', icon(status), make('b', '', `×${g.tests.length}`),
        make('span', '', g.cause, make('small', 'soft', words(g.label))),
        make('span', 'soft', g.tests.map(shortName).join(', ')));
    })));
}

function exchangeBlock(exchange) {
  const { request, response } = exchange;
  const headers = Object.entries(request.headers || {}).map(([k, v]) => `\n${k}: ${v}`).join('');
  const body = typeof response.body === 'string' ? response.body : JSON.stringify(response.body, null, 2);
  return make('div', 'exchange',
    make('div', '', make('h3', '', 'Request'), make('pre', '', `${request.method} ${request.url}${headers}`)),
    make('div', '', make('h3', '', 'Response'), make('pre', '', `${response.status} ${response.statusText}\n\n${body}`)));
}

function diffBlock(diff) {
  const lines = diff.text.split('\n')
    .filter((line) => line && !line.startsWith('====') && !/^(---|\+\+\+) /.test(line))
    .map((line) => make('span', { '+': 'added', '-': 'removed', '@': 'place' }[line[0]] || '', line));
  return make('div', '', make('h3', '', 'Proposed test update'),
    make('p', '', diff.fix?.note || ''),
    make('p', 'soft', 'Not applied. Lines with - are removed, lines with + are added.'),
    make('pre', 'diff', ...lines));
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

// The recorded investigation, shown step by step when asked.
function investigationBlock(record) {
  const list = make('ol', 'steps');
  const end = make('div', '');
  const button = make('button', 'secondary', '▶ Replay investigation');
  button.type = 'button';
  const c = record.conclusion;
  const cost = `$${(record.api?.costUsd || 0).toFixed(3)}`;
  const box = make('div', 'investigation',
    make('div', 'head', make('h3', '', 'Investigation'), button),
    make('p', 'soft', `Claude chose its own steps (up to 6), said why for each, and stopped when it was sure. It took ${record.steps.length} steps, ${record.seconds} s, ${cost}.`),
    list, end);
  let running = false;
  box.play = async () => {
    if (running) return;
    running = true;
    list.replaceChildren();
    end.replaceChildren();
    feed(`Investigating "${shortName(record.test)}": Claude chooses up to 6 steps.`);
    for (const step of record.steps) {
      await sleep(700);
      const li = make('li', '', make('span', 'icon step-number', String(step.number)),
        make('div', '', make('b', '', TOOL_WORDS[step.tool] || step.tool),
          make('span', 'soft', ` · ${step.why}`), make('small', 'soft', step.outcome)));
      list.append(li);
      feed(`Step ${step.number} of 6: ${TOOL_WORDS[step.tool] || step.tool}. Why: ${step.why} → ${step.outcome}`);
    }
    await sleep(800);
    end.replaceChildren(make('div', 'conclusion',
      make('p', 'label', make('span', '', words(c.label)), badge('Claude')),
      confidenceBar(c.confidence),
      make('p', '', c.conclusion),
      make('p', '', make('strong', '', 'Next step: '), c.nextStep),
      make('p', 'soft', 'A person decides. Nothing was filed, applied or changed.')));
    feed(`Conclusion: ${words(c.label)}. A person decides.`, { decidedBy: 'Claude', confidence: c.confidence });
    running = false;
  };
  button.onclick = box.play;
  return box;
}

function failureCard(r) {
  const status = groupStatus[r.group] || 'failed';
  const card = make('details', 'card failure',
    make('summary', '', icon(status),
      make('span', 'name', shortName(r.test), isApi(r.test) ? ' ' : null, isApi(r.test) ? make('span', 'tag', 'API') : null,
        make('small', '', r.result)),
      r.fix ? make('span', 'badge good', r.fix.verified ? '✓ Fix verified' : '✕ Fix not verified') : null,
      make('span', 'soft', words(r.label)), badge(r.decidedBy)));
  card.dataset.test = r.test;
  const inside = make('div', 'inside',
    make('div', '', make('h3', '', 'Why'), make('p', '', r.reason)),
    confidenceBar(r.confidence),
    make('p', 'soft', `Reruns: ${r.reruns.length ? `${r.reruns.length} (${r.reruns.join(', ')})` : 'none'}`));
  if (D.exchanges[r.test]) inside.append(exchangeBlock(D.exchanges[r.test]));
  else if (D.screenshots[r.test]) {
    const image = make('img');
    image.src = D.screenshots[r.test];
    image.alt = `What Chrome showed when "${shortName(r.test)}" failed`;
    inside.append(make('figure', 'screenshot', image, make('figcaption', 'soft', 'What Chrome showed when the check failed')));
  }
  const bug = D.bugs.find((b) => b.tests.includes(r.test));
  if (bug) inside.append(bugBlock(bug, r.test));
  const diff = D.diffs.find((d) => d.test === r.test);
  if (diff) inside.append(diffBlock(diff));
  const investigation = D.investigations.find((i) => i.test === r.test);
  if (investigation) inside.append(investigationBlock(investigation));
  card.append(inside);
  return card;
}

function drawResults() {
  byId('results-body').replaceChildren(banner(), stats(), problems(), ...D.reviews.map(failureCard));
}

function drawImpact() {
  const f = D.facts;
  const total = f.triaged + f.toPerson;
  const bar = make('div', 'split-bar');
  const auto = make('i'); auto.style.flex = String(f.triaged || 0.001);
  const person = make('i'); person.style.flex = String(f.toPerson || 0.001);
  bar.append(auto, person);
  const minutes = total * 10;
  const tile = (value, label, ...more) => make('div', 'card', make('strong', '', value), make('span', '', label), ...more);
  const investigationCost = D.investigations.reduce((sum, i) => sum + (i.api?.costUsd || 0), 0);
  byId('impact-body').replaceChildren(
    make('div', 'card wide',
      make('div', 'split',
        make('div', '', make('strong', '', String(f.triaged)), make('span', '', 'triaged automatically')),
        make('div', '', make('strong', '', String(f.toPerson)), make('span', '', 'sent to a person to triage'))),
      bar),
    make('div', 'card wide estimate',
      make('strong', '', `~${minutes} min`), make('span', '', 'Review time saved '), make('span', 'tag', 'Estimate'),
      make('p', 'soft', `${total} failures × 10 min each (assumed)`)),
    tile(clock(f.agentMs), 'Agent time'),
    tile(f.bugsReadyMs ? clock(f.bugsReadyMs) : '–', 'Tests end to bug report'),
    tile(`$${f.api.costUsd.toFixed(3)}`, 'API cost of the run',
      investigationCost ? make('p', 'soft', `+ $${investigationCost.toFixed(3)} for the investigation`) : null));
}

function drawHistory() {
  const runs = D.history;
  const legend = make('div', 'legend', ...['passed', 'passed_on_rerun', 'failed', 'not_run']
    .map((s) => make('span', '', icon(s), STATUS[s].text)));
  const head = make('tr', '', make('th', '', 'Test'), ...runs.map((r) => make('th', '', r.build, make('br'), r.date.slice(5))));
  const rows = D.tests.map((test) => make('tr', '', make('td', '', shortName(test.name), test.api ? ' ' : null, test.api ? make('span', 'tag', 'API') : null),
    ...runs.map((r) => {
      const status = r.results[test.name] || 'not_run';
      const cell = make('td', '', icon(STATUS[status] ? status : 'failed'));
      cell.title = STATUS[status]?.text || status;
      return cell;
    })));
  byId('history-body').replaceChildren(legend,
    make('div', 'history-grid', make('table', '', make('thead', '', head), make('tbody', '', ...rows))));
}

// ---------- Playing ----------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let playId = 0; // a new play or a stop changes this, which ends the old play

function reset() {
  testStatus.clear();
  drawTests();
  byId('feed').replaceChildren();
  stage(0);
  byId('results').hidden = true;
  byId('impact').hidden = true;
}

// The finished state, shown when the page opens and after a skip.
function showFinal() {
  playId += 1;
  reset();
  for (const step of timeline()) step.run();
  drawResults();
  drawImpact();
  byId('results').hidden = false;
  byId('impact').hidden = false;
  byId('play').textContent = '▶ Run';
  byId('speed').textContent = `Agent time in the real run: ${clock(D.facts.agentMs)}`;
}

async function play() {
  if (byId('play').dataset.playing) return showFinal(), delete byId('play').dataset.playing, idleCaption();
  endTour();
  const id = ++playId;
  reset();
  byId('play').dataset.playing = 'yes';
  byId('play').textContent = 'Skip to end';
  byId('speed').textContent = 'Replayed faster than real time';
  scrollUnderHeader(byId('pipeline-card'));
  for (const step of timeline()) {
    await sleep(step.wait);
    if (id !== playId) return;
    step.run();
  }
  drawResults();
  drawImpact();
  byId('results').hidden = false;
  byId('impact').hidden = false;
  delete byId('play').dataset.playing;
  byId('play').textContent = '▶ Run again';
  byId('speed').textContent = `Agent time in the real run: ${clock(D.facts.agentMs)}`;
}

function idleCaption() {
  caption('Press <b>▶ Run</b> to watch the recorded run (about 30 s), or <b>Start tour</b> for a 5-step walkthrough.');
}

// ---------- The guided tour ----------

const TOUR = [
  {
    target: () => byId('tests-card'),
    title: 'Tests run',
    text: () => `${D.tests.length} automated checks: ${D.tests.filter((t) => !t.api).length} click through the page in a real Chrome browser, ${D.tests.filter((t) => t.api).length} call the API. ${D.tests.filter((t) => !t.passed).length} fail.`,
  },
  {
    target: () => byId('feed-card'),
    title: 'Triage',
    text: () => 'Free rules label clear outages. Claude labels the rest in one call, with a confidence score and a reason.',
  },
  {
    target: () => openCard(D.reviews.find((r) => r.group === 'passed_on_rerun') || D.reviews[0]),
    title: 'Safe reruns',
    text: () => 'Possible glitches are retried. This check failed, then passed on a later try: flaky, not a bug. A suspected bug is retried once to confirm it.',
  },
  {
    target: () => byId('results-body').firstElementChild,
    title: 'Outputs',
    text: () => `It suggests ${D.verdict}, writes one bug draft per cause (the mass bug fails in the page and the API, so it is one bug), and a test fix it already verified in a temporary copy.`,
  },
  {
    target: () => {
      const card = openCard(D.reviews.find((r) => D.investigations.some((i) => i.test === r.test)));
      const box = card?.querySelector('.investigation');
      box?.play();
      return box || card;
    },
    title: 'Investigate',
    text: () => 'On request, Claude investigates by itself: it picks each step, says why, and stops when it is sure. A person always decides.',
  },
];

let tourStep = -1;

// On a phone the header scrolls away and only the caption bar stays on screen.
function fitHeader() {
  const header = document.querySelector('.top');
  header.style.top = innerWidth <= 620 ? `-${header.querySelector('.top-inner').offsetHeight}px` : '0px';
}
function scrollUnderHeader(element) {
  const header = document.querySelector('.top');
  const visible = header.offsetHeight + (parseFloat(header.style.top) || 0);
  scrollTo({ top: Math.max(0, element.getBoundingClientRect().top + scrollY - visible - 12) });
}
function openCard(review) {
  if (!review) return null;
  const card = [...document.querySelectorAll('.failure')].find((c) => c.dataset.test === review.test);
  if (card) card.open = true;
  return card;
}

function showTourStep(i) {
  document.querySelector('.tour-focus')?.classList.remove('tour-focus');
  tourStep = i;
  const step = TOUR[i];
  const target = step.target();
  if (target) {
    target.classList.add('tour-focus');
    // Just under the sticky bar, so the tour box at the bottom covers as little as possible.
    scrollUnderHeader(target);
  }
  byId('tour-count').textContent = `Step ${i + 1} of ${TOUR.length}`;
  byId('tour-title').textContent = step.title;
  byId('tour-text').textContent = step.text();
  byId('tour-back').disabled = i === 0;
  byId('tour-next').textContent = i === TOUR.length - 1 ? 'Finish' : 'Next';
  byId('tour').hidden = false;
  byId('tour-next').focus({ preventScroll: true });
}

function startTour() {
  if (byId('play').dataset.playing) delete byId('play').dataset.playing;
  showFinal();
  idleCaption();
  showTourStep(0);
}

function endTour() {
  document.querySelector('.tour-focus')?.classList.remove('tour-focus');
  byId('tour').hidden = true;
  tourStep = -1;
}

// ---------- Start ----------

document.addEventListener('DOMContentLoaded', () => {
  const date = new Date(D.recordedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  byId('recorded').textContent = `Replay of a real run, with AI results from Claude, recorded on ${date}`;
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

  fitHeader();
  addEventListener('resize', fitHeader);
  showFinal();
  drawHistory();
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
