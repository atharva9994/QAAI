// The Investigate button on each failure card. The server runs the investigation
// (scripts/investigate.js); this page only starts it and shows each step.

const MAX_STEPS = 6; // keep the same as MAX_STEPS in lib/investigate.js

const TOOL_WORDS = {
  rerun_test: 'Rerun the test',
  read_test_code: 'Read the test code',
  view_screenshot: 'Look at the screenshot',
  check_recent_commits: 'Check recent commits',
  try_fix: 'Try a fix in a temporary copy',
};

const investigationBoxes = new Map(); // test name -> element in its failure card
let shownKind = ''; // the run the cards come from: real, dry, or '' in a simulation
let shownRunId = '';
let investigating = false;

function stepItem(step) {
  const status = ['running', 'passed', 'failed'].includes(step.status) ? step.status : '';
  return make(
    'li', '',
    status ? icon(status) : make('span', 'icon step-number', String(step.number)),
    make('div', '',
      make('b', '', TOOL_WORDS[step.tool] || step.tool),
      make('span', 'soft', ` · ${step.why}`),
      ...(step.outcome ? [make('small', '', step.outcome)] : []))
  );
}

function conclusionBlock(record) {
  const { conclusion: c, proposedFix: fix, api, seconds, dryRun } = record;
  const scripted = c.by === 'script';
  const parts = [
    make('p', 'label',
      make('b', '', c.label.replace('_', ' ')),
      scripted ? make('span', 'tag', 'SCRIPTED') : badge('Claude')),
  ];
  if (c.confidence !== null) parts.push(confidenceBar(c.confidence));
  parts.push(make('p', '', c.conclusion));
  if (c.nextStep) parts.push(make('p', '', make('strong', '', 'Next step: '), c.nextStep));
  if (fix) {
    const lines = fix.diff.split('\n').map((line) =>
      make('span', { '+': 'added', '-': 'removed', '@': 'place' }[line[0]] || '', line));
    parts.push(make('div', '',
      make('p', '', fixBadge(fix), ' ', fix.note),
      make('pre', 'diff', ...lines)));
  }
  parts.push(make('p', 'soft',
    `A person decides. Nothing was filed, applied or changed. ${costText(api)}, ${seconds} s` +
    (dryRun ? ', dry run' : '')));
  return make('div', 'conclusion', ...parts);
}

// Draws a finished investigation, or one that is still going on.
function drawInvestigation(box, data) {
  const list = box.querySelector('.steps');
  const steps = data.steps.filter(Boolean);
  list.replaceChildren(...steps.map(stepItem));
  list.hidden = steps.length === 0;
  const end = box.querySelector('.end');
  if (data.state === 'failed') end.replaceChildren(make('p', 'message', data.error));
  else if (data.conclusion) end.replaceChildren(conclusionBlock(data));
  else if (data.state === 'running') end.replaceChildren(make('p', 'soft', 'Working…'));
  else end.replaceChildren();
}

function investigateCost() {
  return byId('dry').checked
    ? 'Dry run: scripted steps, free'
    : `Claude picks up to ${MAX_STEPS} steps, about 1 to 6 cents`;
}

// The investigation part of a failure card.
function investigationBox(failure) {
  const button = make('button', 'secondary investigate', 'Investigate');
  button.type = 'button';
  button.disabled = investigating;
  button.onclick = () => startInvestigation(failure.test);
  const box = make(
    'div', 'investigation real-data',
    make('div', 'head', make('h3', '', 'Investigation'),
      make('div', 'action', make('span', 'soft cost', investigateCost()), button)),
    make('ol', 'steps'),
    make('div', 'end')
  );
  box.querySelector('.steps').hidden = true;
  investigationBoxes.set(failure.test, box);
  return box;
}

// Fills the boxes with the latest saved investigation of this run, real or dry.
async function loadInvestigations() {
  const kind = shownKind;
  const saved = [
    ...Object.values((await getJson('/panel/data/investigations/real')) || {}),
    ...Object.values((await getJson('/panel/data/investigations/dry')) || {}),
  ].filter((r) => r.from === kind && (!shownRunId || r.runId === shownRunId));
  for (const [test, box] of investigationBoxes) {
    // A real investigation says more than a scripted dry run, so it is shown first.
    const mine = saved.filter((r) => r.test === test).sort((a, b) => a.time.localeCompare(b.time));
    const latest = mine.filter((r) => !r.dryRun).at(-1) || mine.at(-1);
    if (latest && !box.dataset.live) drawInvestigation(box, latest);
  }
}

// Lines for the agent feed.
function investigationEvents(inv) {
  if (!inv || simulated) return [];
  const key = `investigation ${inv.started}`;
  const name = shortName(inv.test);
  const events = [{
    key,
    text: inv.dryRun
      ? `Investigating "${name}": dry run, SCRIPTED steps, no API call.`
      : `Investigating "${name}": Claude chooses up to ${MAX_STEPS} steps.`,
  }];
  for (const step of inv.steps.filter(Boolean)) {
    const done = step.outcome ? ` → ${step.outcome}` : '';
    const status = ['running', 'passed', 'failed'].includes(step.status) ? step.status : undefined;
    events.push({
      key: `${key} ${step.number}`,
      text: `Step ${step.number} of ${MAX_STEPS}: ${TOOL_WORDS[step.tool] || step.tool}. Why: ${step.why}${done}`,
      status,
    });
  }
  const c = inv.result?.conclusion;
  if (c) {
    const event = { key: `${key} end`, text: `Conclusion (${name}): ${c.label.replace('_', ' ')}. ${c.conclusion} A person decides.` };
    if (c.confidence !== null) Object.assign(event, { confidence: c.confidence, decidedBy: 'Claude' });
    events.push(event);
  }
  if (inv.state === 'failed') events.push({ key: `${key} end`, text: `Investigation stopped: ${inv.error}`, status: 'failed' });
  return events;
}

// Called by refresh() with each answer from /panel/status.
function followInvestigation(inv) {
  const was = investigating;
  investigating = inv?.state === 'running';
  if (was !== investigating) updateButtons();
  const box = inv && inv.from === shownKind && investigationBoxes.get(inv.test);
  if (!box || simulated) return;
  if (investigating || was) {
    box.dataset.live = 'yes';
    drawInvestigation(box, inv.result ? { ...inv.result, state: inv.state } : inv);
  }
}

async function startInvestigation(test) {
  investigating = true;
  updateButtons();
  try {
    await postJson('/panel/investigate', { test, from: shownKind, dryRun: byId('dry').checked });
  } catch (error) {
    showMessage(error.message);
  }
  await refresh();
}

function showInvestigateCosts() {
  for (const element of document.querySelectorAll('.investigation .cost')) {
    element.textContent = investigateCost();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  byId('dry').addEventListener('change', showInvestigateCosts);
});
