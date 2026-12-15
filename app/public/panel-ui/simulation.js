// SIMULATED large run: replays fixtures/simulated-run.json in the page. Nothing is
// tested, Claude is not asked and nothing is saved. While it is on, style.css puts
// the word SIMULATED on every part that shows its data, and hides the real data.

let simulated = false;

// The same groups as in agent.js and lib/reports.js.
const SIM_GROUPS = [
  ['real_bug', 'bug confirmed', 'confirmed bugs', 'check and file the draft bug reports'],
  ['real_bug', 'passed on rerun, bug not confirmed', 'possible bug that passed on rerun', 'look into the bug that came and went'],
  ['expected_change', 'needs a test update', 'tests need an update', 'review the proposed test updates'],
  ['environment', 'environment problem, still failing', 'environment problems', 'get the services running again'],
  ['flaky', 'looked flaky, but still failing', 'unstable test still failing', 'make the unstable test more stable'],
  ['unsure', 'needs a person to check', 'failures need a person', 'find out why the unclear tests failed'],
];

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function simulatedReport(data) {
  const { tests, failures, agentSeconds, bugsReadySeconds } = data;
  const groups = SIM_GROUPS
    .map(([label, result, words, step]) => ({
      words, step, count: failures.filter((f) => f.label === label && f.result === result).length,
    }))
    .filter(({ count }) => count > 0);
  const steps = groups.map(({ step }) => step).join('; ');
  const toPerson = failures.filter((f) => f.label === 'unsure').length;
  const rerun = failures.filter((f) => f.result.startsWith('passed on rerun')).length;
  const updates = failures.filter((f) => f.label === 'expected_change').length;
  const statusOfResult = (result) => {
    if (result.startsWith('passed on rerun')) return 'passed_on_rerun';
    return result === 'needs a test update' ? 'test_update' : 'failed';
  };
  return {
    started: 'Made-up data',
    verdict: groups.length > 0 ? 'BLOCKED' : 'READY',
    reasons: groups.map(({ count, words }) => `${count} ${words}`),
    next: `${steps[0].toUpperCase()}${steps.slice(1)}.`,
    notices: [],
    stats: [
      { number: String(tests.length - failures.length), status: 'passed', label: 'Passed first time' },
      { number: String(rerun), status: 'passed_on_rerun', label: 'Passed on rerun' },
      { number: String(failures.length - rerun - updates), status: 'failed', label: 'Needs a person' },
      { number: String(updates), status: 'test_update', label: 'Test updates proposed' },
    ],
    groups: data.groups,
    failures: failures.map((f) => ({
      ...f,
      label: f.label.replace('_', ' '),
      result: f.result[0].toUpperCase() + f.result.slice(1),
      status: statusOfResult(f.result),
      reruns: f.reruns.length > 0 ? `${f.reruns.length} (${f.reruns.join(', ')})` : 'none',
      fix: f.fixVerified === undefined ? undefined : { verified: f.fixVerified, note: '' },
    })),
    facts: {
      triaged: failures.length - toPerson,
      toPerson,
      agentMs: agentSeconds * 1000,
      bugsReadyMs: bugsReadySeconds * 1000,
      api: { calls: 0 },
    },
  };
}

// Plays the run in about 15 seconds. Stops early when the person leaves the simulation.
async function playSimulation(data) {
  const run = {
    state: 'running', dryRun: true, step: 'Running the tests', tests: [], failures: [], verdict: '',
  };
  const draw = () => drawRun(run, true);
  // Waits, then shows the next moment. Returns false when it should stop.
  const next = async (ms) => {
    await wait(ms);
    if (simulated) draw();
    return simulated;
  };

  draw();
  for (let i = 0; i < data.tests.length; i += 5) {
    for (const name of data.tests.slice(i, i + 5)) {
      run.tests.push({ name, passed: !data.failures.some((f) => f.test === name) });
    }
    if (!(await next(110))) return;
  }

  run.step = 'Labelling the failures';
  for (const { test, label, decidedBy, confidence } of data.failures) {
    run.failures.push({ test, label, decidedBy, confidence, reruns: [], result: '' });
    if (!(await next(130))) return;
  }

  run.step = 'Rerunning possible glitches';
  for (const [i, { reruns, result }] of data.failures.entries()) {
    for (const outcome of reruns) {
      run.failures[i].reruns.push(outcome);
      if (!(await next(120))) return;
    }
    run.failures[i].result = result;
  }

  run.step = 'Writing the reports';
  for (const [i, { fixVerified }] of data.failures.entries()) {
    if (fixVerified === undefined) continue;
    run.failures[i].fix = fixVerified ? 'fix verified' : 'fix not verified';
    if (!(await next(200))) return;
  }

  const report = simulatedReport(data);
  run.state = 'done';
  run.verdict = report.verdict;
  draw();
  showResults(report, '', '');
  showImpact(report.facts);
}

async function startSimulation() {
  simulated = true;
  showTab('run'); // Insights shows real data only
  clearTimeout(pollTimer);
  updateButtons();
  try {
    const data = await getJson('/panel/simulation');
    document.body.classList.add('simulated');
    byId('results').hidden = true;
    byId('impact').hidden = true;
    showMessage('');
    clearProgress();
    learnTests(data);
    window.scrollTo({ top: 0 });
    await playSimulation(data);
  } catch (error) {
    console.error(error);
    await stopSimulation();
    showMessage(OFFLINE);
  }
}

// Goes back to the real data.
async function stopSimulation() {
  simulated = false;
  document.body.classList.remove('simulated');
  clearProgress();
  byId('results').hidden = true;
  byId('impact').hidden = true;
  state = ''; // load everything again
  await refresh();
}

document.addEventListener('DOMContentLoaded', () => {
  byId('simulate').onclick = startSimulation;
  byId('simulate-stop').onclick = stopSimulation;
});
