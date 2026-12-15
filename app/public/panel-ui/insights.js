// The parts of the panel around a run: impact, flaky tests and the accuracy check.
// Uses the helpers from script.js, which is loaded first.

const MINUTES_KEY = 'panel-review-minutes';
const DEFAULT_MINUTES = 10; // assumed time to review one failure by hand

// ---------- Impact ----------

function reviewMinutes() {
  const saved = Number(localStorage.getItem(MINUTES_KEY));
  return saved > 0 ? saved : DEFAULT_MINUTES;
}

function duration(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ''}`;
}

// The cost is worked out from the tokens that the API reported.
function costText(api) {
  if (!api || api.calls === 0) return 'No API calls';
  if (api.costUsd === null) return `${api.inputTokens + api.outputTokens} tokens`;
  return `$${api.costUsd.toFixed(3)}`;
}

function tile(value, label, ...more) {
  return make('div', 'card stat', make('strong', '', value), make('span', '', label), ...more);
}

// facts: { triaged, toPerson, agentMs, bugsReadyMs, api }, from run.json or the simulation.
function showImpact(facts) {
  byId('impact').hidden = !facts;
  if (!facts) return;
  const { triaged, toPerson } = facts;

  const split = make('div', 'split');
  for (const [name, count] of [['auto', triaged], ['person', toPerson]]) {
    const part = make('i', name);
    part.style.flexGrow = count;
    if (count > 0) split.append(part);
  }
  const triage = make(
    'div', 'card stat wide',
    make('div', 'split-numbers',
      make('div', '', make('strong', '', String(triaged)), 'triaged automatically'),
      make('div', '', make('strong', '', String(toPerson)), 'sent to a person to triage')),
    split
  );

  const input = make('input');
  input.type = 'number';
  input.min = 1;
  input.max = 240;
  input.value = reviewMinutes();
  input.setAttribute('aria-label', 'Assumed minutes to review one failure by hand');
  const saved = make('strong');
  const showSaved = () => (saved.textContent = `~${duration(triaged * reviewMinutes())}`);
  input.oninput = () => {
    if (!input.validity.valid || !input.value) return;
    localStorage.setItem(MINUTES_KEY, input.value);
    showSaved();
  };
  showSaved();
  const estimate = make(
    'div', 'card stat estimate',
    saved,
    make('span', '', 'Review time saved', make('em', 'tag', 'Estimate')),
    make('label', 'soft', `${triaged} ${triaged === 1 ? 'failure' : 'failures'} × `, input, ' min each (assumed)')
  );

  byId('impact-body').replaceChildren(
    triage,
    estimate,
    tile(clock(facts.agentMs), 'Agent time'),
    tile(facts.bugsReadyMs === null ? '–' : clock(facts.bugsReadyMs), 'Tests end to bug report'),
    tile(costText(facts.api), 'API cost')
  );
}

// ---------- Flaky tests ----------

function codeChange({ before, after }) {
  return make('pre', 'diff', make('span', 'removed', `- ${before}`), make('span', 'added', `+ ${after}`));
}

async function showFlaky() {
  const tests = await getJson('/panel/flaky');
  byId('flaky').hidden = tests.length === 0;
  byId('flaky-body').replaceChildren(...tests.map((test) => {
    const fill = make('i');
    fill.style.width = `${test.score * 100}%`;
    const row = make(
      'li', test.flaky ? 'is-flaky' : '',
      make('span', 'name', shortName(test.test)),
      make('span', 'bar', fill),
      make('b', '', `${Math.round(test.score * 100)}%`)
    );
    row.title = `The result changed ${test.changes} times in ${test.runs} runs`;
    if (test.flaky) {
      const { text, before, after } = test.suggestion;
      row.append(make(
        'div', 'suggestion',
        make('p', '', make('em', 'tag', 'Suggestion'), ` ${text}`),
        ...(before ? [codeChange({ before, after })] : [])
      ));
    }
    return row;
  }));
}

// ---------- Accuracy check ----------

function showAccuracy(result) {
  if (!result) return;
  const { matched, checked, total, cases, dryRun, error, api, time } = result;
  const words = (label) => label.replace('_', ' ');
  const row = (c) => {
    const right = c.got === c.expected;
    const status = c.got === null ? 'not_run' : right ? 'passed' : 'failed';
    let answer = words(c.expected);
    if (c.got === null) answer = 'not asked';
    else if (!right) answer = `${words(c.got)}, should be ${words(c.expected)}`;
    return make('li', '', icon(status), make('span', 'name', c.name), make('span', 'soft', answer));
  };
  // The mismatches come first, with Claude's reason, so a person can judge them.
  const wrong = cases.filter((c) => c.got !== null && c.got !== c.expected);
  const mismatches = wrong.map((c) => {
    const item = row(c);
    if (c.reason) item.append(make('p', 'soft why', c.reason));
    return item;
  });
  let note = '';
  if (dryRun) note = `Dry run: only the fixed rules were checked. The other ${total - checked} cases need Claude.`;
  else if (error) note = `${total - checked} cases got no answer. ${error}`;

  const all = make('details', 'all-cases', make('summary', '', `All ${total} cases`), make('ul', 'cases', ...cases.map(row)));
  byId('accuracy-body').replaceChildren(
    make('p', 'big', make('strong', '', `${matched} of ${checked}`), ' matched', make('em', 'tag', 'Sample data')),
    ...(note ? [make('p', 'soft', note)] : []),
    ...(wrong.length > 0
      ? [make('h3', '', `Mismatches · ${wrong.length}`), make('ul', 'cases mismatches', ...mismatches)]
      : checked > 0 ? [make('p', 'soft', 'No mismatches.')] : []),
    all,
    make('p', 'soft', `${total} made-up failures with known labels. ${costText(api)}, ${new Date(time).toLocaleString()}.`)
  );
}

// ---------- The task button ----------

const TASK_VIEWS = { accuracy: showAccuracy };

// Says what a click will cost, because that depends on the dry run switch.
function showTaskCosts() {
  const dry = byId('dry').checked;
  byId('accuracy-cost').textContent = dry ? 'Dry run: rules only, free' : 'Uses 1 API call';
}

async function startTask(name) {
  const button = byId(`${name}-run`);
  const label = button.textContent;
  const problem = byId(`${name}-problem`);
  taskRunning = true;
  updateButtons();
  button.textContent = 'Working…';
  problem.hidden = true;
  try {
    const result = await postJson(`/panel/task/${name}`, { dryRun: byId('dry').checked });
    TASK_VIEWS[name](result);
  } catch (error) {
    problem.textContent = error.message;
    problem.hidden = false;
  }
  button.textContent = label;
  taskRunning = false;
  updateButtons();
}

document.addEventListener('DOMContentLoaded', async () => {
  byId('dry').addEventListener('change', showTaskCosts);
  showTaskCosts();
  for (const name of Object.keys(TASK_VIEWS)) {
    byId(`${name}-run`).onclick = () => startTask(name);
    // Show the last real result, or else the last dry run.
    const data = (await getJson(`/panel/data/${name}/real`)) || (await getJson(`/panel/data/${name}/dry`));
    TASK_VIEWS[name](data);
  }
});
