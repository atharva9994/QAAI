// Investigates one failed test. Claude chooses which tool to use next, up to
// MAX_STEPS times, and then gives a conclusion with its confidence.
//
// Nothing here changes a real file, files a bug or applies a fix:
// - rerun_test runs the test as it is
// - try_fix only changes a temporary copy (see lib/verify.js)
// A person reads the conclusion and decides.
//
// In a dry run Claude is not asked. A fixed list of steps is run instead, and
// the result says clearly that it was scripted.
const fs = require('fs');
const { callClaude } = require('./claude');
const { runOnce } = require('./rerun');
const { verifyFix } = require('./verify');
const { findTestCode } = require('./testcode');

const MAX_STEPS = 6;
const LABELS = ['environment', 'flaky', 'expected_change', 'real_bug', 'unsure'];

// Every tool asks for "why", so the panel can show the reason for each step.
const WHY = {
  type: 'string',
  description: 'One short sentence, in plain words, on why this step helps now.',
};

function tool(name, description, properties = {}) {
  return {
    name,
    description,
    strict: true,
    input_schema: {
      type: 'object',
      properties: { why: WHY, ...properties },
      required: ['why', ...Object.keys(properties)],
      additionalProperties: false,
    },
  };
}

const TOOLS = [
  tool('rerun_test', 'Runs the failed test once more against the running app and returns the result.'),
  tool('read_test_code', 'Returns the source code of the failed test.'),
  tool('view_screenshot', 'Returns the screenshot that Chrome took when the test failed.'),
  tool('check_recent_commits', 'Returns the recent commits: id, date, message and changed files.'),
  tool(
    'try_fix',
    'Applies a change to the test file in a temporary copy, runs only this test there and ' +
      'says whether it passed. The real file is never changed. Only for a test that is out ' +
      'of date or has a timing problem: never change what the test checks to hide a bug.',
    {
      diff: {
        type: 'string',
        description: 'A unified diff of the test file, with @@ hunk headers and 3 lines of context.',
      },
    }
  ),
];

const FINISH = {
  name: 'finish',
  description: 'Ends the investigation with a conclusion for the person who decides.',
  strict: true,
  input_schema: {
    type: 'object',
    properties: {
      label: { type: 'string', enum: LABELS },
      confidence: { type: 'number', description: 'From 0 to 1.' },
      conclusion: {
        type: 'string',
        description: 'Up to 3 plain sentences: what is wrong and which evidence shows it.',
      },
      next_step: { type: 'string', description: 'One sentence: what the person should do now.' },
    },
    required: ['label', 'confidence', 'conclusion', 'next_step'],
    additionalProperties: false,
  },
};

const INSTRUCTIONS = `You investigate one failed automated UI test (Selenium with Mocha) of a demo CAD part page.
A person will read your conclusion and decide what happens next.

Use the tools to collect evidence. Each tool call is one step, and you have at most ${MAX_STEPS}.
Choose the step that is most likely to settle the question next.
Call finish as soon as you are confident (0.8 or more). Do not use steps you do not need.
If the steps run out, call finish with what you know and a lower confidence.

Labels:
- environment: something the test depends on was unavailable or misconfigured.
- flaky: the test fails from time to time without a related code change, for example because of timing.
- expected_change: the app was changed on purpose and the test is out of date.
- real_bug: the app gives a wrong result.
- unsure: the evidence does not clearly support one label.

Use try_fix only for a test that is out of date or has a timing problem.
Never change what a test checks so that a real bug passes.
Nothing you do changes real files, files a bug or applies a fix.
Write for someone who is not a programmer: short sentences, no jargon.`;

// A short, readable outcome of each tool, for the panel and the log.
function shortError(error) {
  return (error || '').split('\n')[0].replace(/\s*\(Session info.*$/, '').slice(0, 200);
}

// Runs one tool. Returns { outcome, status, content, fix } where content goes back to Claude.
function runTool(name, input, failure) {
  if (name === 'rerun_test') {
    const { outcome, error } = runOnce(failure.test);
    const text = outcome === 'passed' ? 'Passed.' : `${outcome}: ${shortError(error)}`;
    return { outcome: text, status: outcome === 'passed' ? 'passed' : 'failed', content: text };
  }
  if (name === 'read_test_code') {
    const code = findTestCode(failure.file, failure.title);
    if (!code) return { outcome: 'The test code was not found.', status: 'failed', content: 'Not found.' };
    return { outcome: `Read ${code.split('\n').length} lines of test code.`, content: code };
  }
  if (name === 'view_screenshot') {
    if (!failure.screenshot || !fs.existsSync(failure.screenshot)) {
      return { outcome: 'No screenshot was saved.', status: 'failed', content: 'No screenshot.' };
    }
    const data = fs.readFileSync(failure.screenshot).toString('base64');
    return {
      outcome: 'Looked at the screenshot.',
      content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data } }],
    };
  }
  if (name === 'check_recent_commits') {
    const commits = failure.recentChanges;
    return { outcome: `Read ${commits.length} recent commits.`, content: JSON.stringify(commits, null, 2) };
  }
  if (name === 'try_fix') {
    const fix = verifyFix({ file: failure.file, name: failure.test }, input.diff);
    const text = `${fix.verified ? 'Fix verified' : 'Fix not verified'}. ${fix.note}`;
    return {
      outcome: text,
      status: fix.verified ? 'passed' : 'failed',
      content: text,
      fix: { diff: input.diff, ...fix },
    };
  }
  return { outcome: `Unknown tool ${name}.`, status: 'failed', content: 'Unknown tool.' };
}

// Turns Claude's finish input into a checked conclusion.
function checkConclusion(input) {
  const confidence = Math.min(1, Math.max(0, Number(input.confidence) || 0));
  return {
    label: LABELS.includes(input.label) ? input.label : 'unsure',
    confidence,
    conclusion: String(input.conclusion || '').slice(0, 1000),
    nextStep: String(input.next_step || '').slice(0, 400),
    by: 'Claude',
  };
}

function giveUp(text) {
  return { label: 'unsure', confidence: 0, conclusion: text, nextStep: 'A person needs to look at this failure.', by: 'Claude' };
}

// failure: { test, title, file, error, label, reason, screenshot, exchange, recentChanges, pastResults }
// onStep(step) is called when a step starts (status "running") and when it ends.
async function investigate({ failure, model, dryRun, onStep = () => {} }) {
  if (dryRun) return scripted(failure, onStep);

  const steps = [];
  let proposedFix = null;
  const messages = [{
    role: 'user',
    content: JSON.stringify({
      test: failure.test,
      error: shortError(failure.error) || 'Not kept. Rerun the test to see it.',
      firstTriage: failure.label ? { label: failure.label, reason: failure.reason } : null,
      requestAndResponse: failure.exchange || undefined, // only for API tests
      pastResults: failure.pastResults,
    }, null, 2),
  }];

  // One extra turn is allowed for the final answer, and one in case Claude
  // writes text instead of calling a tool.
  for (let turn = 0; turn < MAX_STEPS + 2; turn++) {
    // The tool list stays the same in every turn, so earlier turns stay valid.
    // Extra steps are refused below instead.
    const { response, error } = await callClaude({
      model,
      system: INSTRUCTIONS,
      tools: [...TOOLS, FINISH],
      messages,
    });
    if (error) return { steps, conclusion: giveUp(error), proposedFix };
    if (response.stop_reason === 'refusal') {
      return { steps, conclusion: giveUp('Claude declined to continue.'), proposedFix };
    }
    // Keep the whole reply, thinking included, as the API expects.
    messages.push({ role: 'assistant', content: response.content });

    const uses = response.content.filter((block) => block.type === 'tool_use');
    const finish = uses.find((use) => use.name === 'finish');
    if (finish) return { steps, conclusion: checkConclusion(finish.input), proposedFix };
    if (uses.length === 0) {
      messages.push({ role: 'user', content: 'Use one of the tools, or call finish.' });
      continue;
    }

    const results = [];
    for (const use of uses) {
      if (steps.length >= MAX_STEPS) {
        results.push({ type: 'tool_result', tool_use_id: use.id, is_error: true, content: 'Not run: no steps left.' });
        continue;
      }
      const step = { number: steps.length + 1, tool: use.name, why: String(use.input.why || ''), status: 'running' };
      steps.push(step);
      await onStep(step);
      const result = runTool(use.name, use.input, failure);
      Object.assign(step, { outcome: result.outcome, status: result.status || 'info' });
      if (result.fix) proposedFix = result.fix;
      await onStep(step);
      results.push({ type: 'tool_result', tool_use_id: use.id, content: result.content });
    }
    if (steps.length >= MAX_STEPS) {
      results.push({ type: 'text', text: `All ${MAX_STEPS} steps are used. Call finish now.` });
    }
    messages.push({ role: 'user', content: results });
  }
  return { steps, conclusion: giveUp('Claude did not finish within the step limit.'), proposedFix };
}

// The dry run: the same tools, run in a fixed order, with no API call.
const SCRIPT = [
  ['read_test_code', 'Scripted step: see what the test checks.'],
  ['view_screenshot', 'Scripted step: see what the page showed.'],
  ['check_recent_commits', 'Scripted step: look for a related change.'],
  ['rerun_test', 'Scripted step: check whether it fails again.'],
];

async function scripted(failure, onStep) {
  const steps = [];
  // An API test has no screenshot; its request and response are in the card already.
  const script = failure.exchange ? SCRIPT.filter(([name]) => name !== 'view_screenshot') : SCRIPT;
  for (const [name, why] of script) {
    const step = { number: steps.length + 1, tool: name, why, status: 'running' };
    steps.push(step);
    await onStep(step);
    const result = runTool(name, {}, failure);
    Object.assign(step, { outcome: result.outcome, status: result.status || 'info' });
    await onStep(step);
  }
  return {
    steps,
    conclusion: {
      label: failure.label || 'unsure',
      confidence: null,
      conclusion:
        'SCRIPTED dry run: these steps were fixed in advance, not chosen by Claude, ' +
        'and no conclusion was drawn. The label is the one from the run.',
      nextStep: 'Turn off Dry run to let Claude choose the steps.',
      by: 'script',
    },
    proposedFix: null,
  };
}

module.exports = { investigate, MAX_STEPS };
