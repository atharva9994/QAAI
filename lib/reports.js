// Builds the text of summary.md and the draft bug reports. No AI is used here.
const path = require('path');

const ROOT = path.join(__dirname, '..');

// Puts text on one line.
function singleLine(text) {
  return String(text).replace(/\s+/g, ' ').trim();
}

// Makes text safe to put in one Markdown table cell or bullet.
function oneLine(text) {
  return singleLine(text).replaceAll('|', '\\|');
}

// Says whether the proposed test update worked in a temporary copy.
function fixWords(fix) {
  return fix?.verified ? 'fix verified' : 'fix not verified';
}

// Decides whether to suggest "ready" or "blocked". Each reason names the test and cause.
function suggest(run) {
  const reasons = [];

  const missing = run.notRun.length;
  if (missing > 0) {
    const names = missing <= 3 ? run.notRun.join(', ') : 'listed below';
    reasons.push(`Incomplete run: ${missing} of ${run.suiteSize} tests did not run (${names})`);
  }

  for (const r of run.reviews) {
    // A flaky test that passed on rerun does not block. A suspected bug does,
    // even if it passed on rerun, because it may come and go.
    if (r.group === 'passed_on_rerun' && r.label !== 'real_bug') continue;
    const type = {
      real_bug: r.result, // for example "bug confirmed"
      environment: 'environment',
      flaky: r.result,
      expected_change: r.output
        ? `test update waiting for review, ${fixWords(r.fix)}`
        : 'needs a test update',
      unsure: 'needs a person to check',
    }[r.label];
    let cause = singleLine(r.shortCause || 'cause not known');
    const commit = run.recentChanges.find((change) => change.id === r.suspectedCommit);
    if (commit) {
      // The link to a commit is the agent's guess, so always say "possibly".
      cause += `, possibly caused by commit ${commit.id}`;
    } else if (r.label === 'unsure' && r.shortCause) {
      cause = `possibly ${cause}`;
    }
    reasons.push(`${r.test}: ${cause} (${type})`);
  }
  return { verdict: reasons.length > 0 ? 'BLOCKED' : 'READY', reasons };
}

// Lists what people should do next, as one short line.
function nextSteps(run) {
  const steps = [];
  if (run.notRun.length > 0) steps.push('fix the setup problem and run the tests again');
  const quote = (r) => `"${singleLine(r.title || r.test)}"`;
  const reported = new Set(); // bug reports already named in a step

  for (const r of run.reviews) {
    if (r.isSetup && run.notRun.length > 0) continue; // covered by the step above
    let name = quote(r);
    // One bug report can cover several tests: name it once, with all its tests.
    if (r.label === 'real_bug' && r.result === 'bug confirmed' && r.output) {
      if (reported.has(r.output)) continue;
      reported.add(r.output);
      const same = run.reviews.filter((other) => other.output === r.output);
      if (same.length > 1) name = `${same.slice(0, -1).map(quote).join(', ')} and ${quote(same.at(-1))}`;
    }

    if (r.group === 'passed_on_rerun') {
      if (r.label === 'real_bug') steps.push(`look into ${name}, which failed once and then passed`);
      continue;
    }
    // "material service is down" -> "material service"
    const service = r.shortCause?.match(/^(.+) is down$/)?.[1];
    const step = {
      real_bug:
        r.result === 'bug confirmed'
          ? `check and file the draft bug report for ${name}`
          : `run ${name} again to confirm the bug`,
      expected_change: r.output
        ? `review the proposed test update for ${name}`
        : `update the test ${name} by hand`,
      environment: service
        ? `get the ${service} running again`
        : /session expired/.test(r.shortCause || '')
          ? `renew the session of the test account that ${name} uses`
          : `fix the environment problem in ${name}`,
      flaky: `make ${name} more stable`,
      unsure: `find out why ${name} failed`,
    }[r.label];
    steps.push(step);
  }
  if (steps.length === 0) return 'None.';
  const line = steps.join('; ');
  return `${line[0].toUpperCase()}${line.slice(1)}.`;
}

function buildSummary(run) {
  const { verdict, reasons } = suggest(run);
  const inGroup = (group) => run.reviews.filter((r) => r.group === group).length;
  const lines = ['# Test run summary', ''];

  if (run.dryRun) {
    lines.push('> **Dry run:** Claude was not asked, so this is not a real review.', '');
  }
  if (run.notRun.length > 0) {
    lines.push(
      `> **This run was incomplete:** ${run.notRun.length} of ${run.suiteSize} tests did not run. ` +
        'The results below do not cover the whole suite.',
      ''
    );
  }

  lines.push(`**Suggestion: ${verdict}**`, '');
  for (const reason of reasons) lines.push(`- ${reason}`);
  if (verdict === 'READY') lines.push('- No open failures.');
  lines.push(
    '',
    `**Next steps:** ${nextSteps(run)}`,
    '',
    `Build: ${run.build}  `,
    `Tests started: ${run.runId.replace('T', ' ')} UTC`,
    '',
    '## Totals',
    '',
    '| | Tests |',
    '|---|---|',
    `| In the test suite | ${run.suiteSize} |`,
    `| Passed first time | ${run.passedFirstTime} |`,
    `| Passed on rerun (not a clean pass) | ${inGroup('passed_on_rerun')} |`,
    `| Needs a person | ${inGroup('needs_person')} |`,
    `| Test updates proposed | ${inGroup('test_update')} |`,
    `| Did not run | ${run.notRun.length} |`,
    ''
  );

  if (run.reviews.length > 0) {
    lines.push(
      '## Failures',
      '',
      '| Test | Result | Label | Decided by | Confidence |',
      '|---|---|---|---|---|'
    );
    for (const r of run.reviews) {
      lines.push(
        `| ${oneLine(r.test)} | **${r.result}** | ${r.label.replace('_', ' ')} | ${r.decidedBy} | ${r.confidence.toFixed(2)} |`
      );
    }
    lines.push('', '### Why', '');
    for (const r of run.reviews) {
      const link = r.output ? ` See [${r.output}](${r.output}).` : '';
      const note = [r.note, r.fix?.note].filter(Boolean).map((n) => ` ${oneLine(n)}`).join('');
      lines.push(`- **${oneLine(r.test)}:** ${oneLine(r.reason)}${note}${link}`);
    }
    lines.push('');
  }

  if (run.notRun.length > 0) {
    lines.push('## Tests that did not run', '');
    for (const name of run.notRun) lines.push(`- ${name}`);
    lines.push('');
  }
  return lines.join('\n');
}

// Reads the expected and actual values from Mocha's "-actual / +expected" lines.
function expectedAndActual(failure) {
  const expected = failure.details.match(/^\s*\+(?! expected - actual)(.*)$/m)?.[1];
  const actual = failure.details.match(/^\s*-(.*)$/m)?.[1];
  if (expected === undefined || actual === undefined) {
    return { expected: `The check "${failure.title}" passes.`, actual: failure.error };
  }
  return { expected: `\`${expected.trim()}\``, actual: `\`${actual.trim()}\`` };
}

// Keeps the first useful log lines: no Node internals and no local folder names.
function logExcerpt(failure) {
  return (failure.details || failure.error)
    .replaceAll(ROOT + path.sep, '')
    .split('\n')
    .filter((line) => line.trim() && !line.includes('node:internal'))
    .slice(0, 10)
    .join('\n');
}

// The "Suspected cause" section, or nothing if no commit is linked to the failure.
function suspectedCause(commit) {
  if (!commit) return '';
  return `
## Suspected cause

Commit \`${commit.id}\` (${commit.date}, ${commit.author}): "${oneLine(commit.message)}"  
Files changed: ${commit.files.map((file) => `\`${file}\``).join(', ')}

This is the agent's suggestion, based on the commit list. It has not read the app's code.
`;
}

// The request and response of a failed API test, or nothing for a browser test.
function requestAndResponse(exchange) {
  if (!exchange) return '';
  const { request, response } = exchange;
  const headers = Object.entries(request.headers || {}).map(([name, value]) => `${name}: ${value}`);
  const body = typeof response.body === 'string' ? response.body : JSON.stringify(response.body, null, 2);
  return `
## Request

\`\`\`http
${[`${request.method} ${request.url}`, ...headers].join('\n')}
\`\`\`

## Response

\`\`\`http
${response.status} ${response.statusText}
Content-Type: ${response.contentType || 'not given'}

${body.slice(0, 2000)}
\`\`\`
`;
}

// Steps for an API test: send the same request. For a browser test: open the page.
function steps(review, failure, run) {
  if (failure.exchange) {
    const { method, url } = failure.exchange.request;
    return `1. Start the app with \`npm start\`.
2. Send \`${method} ${url}\` (see the request below).
3. ${review.whatToSee ? oneLine(review.whatToSee) : `Compare the response with the expected result.`}`;
  }
  return `1. Start the app with \`npm start\`.
2. Open ${run.appUrl}.
3. ${review.whatToSee ? oneLine(review.whatToSee) : `Check this behaviour: "${failure.title}".`}`;
}

// The escaped full name of a test, for mocha --grep.
function grepName(name) {
  return name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// What one failing test showed: expected and actual, the request and response
// of an API test, the log and the test's history.
function testEvidence({ failure, past }, run, heading) {
  const { expected, actual } = expectedAndActual(failure);
  const history = past.map((p) => `| ${p.date} | ${p.build} | ${p.status.replaceAll('_', ' ')} |`);
  const h = heading ? '###' : '##';
  return `${heading ? `\n## ${heading}\n` : ''}
${h} Expected result

${expected}

${h} Actual result

${actual}
${requestAndResponse(failure.exchange).replaceAll('\n## ', `\n${h} `)}
${h} Log excerpt

\`\`\`
${logExcerpt(failure)}
\`\`\`

${h} History

| Date | Build | Result |
|---|---|---|
${[...history, `| ${run.runId.slice(0, 10)} | ${run.build} | failed (this run) |`].join('\n')}
`;
}

// Builds one draft bug report in GitLab issue Markdown.
// items: [{ review, failure, past }], one per failing test. Tests with the same
// cause (the same causeId from the triage, see agent.js) share one report, so
// developers get one bug, not one per test. "commit" is the linked recent change.
function buildBugReport(items, run, commit) {
  const [first] = items;
  const many = items.length > 1;
  const title = many
    ? `${singleLine(first.review.shortCause || first.failure.error)}: ${items.length} tests fail`
    : `${first.failure.name}: ${oneLine(first.failure.error)}`;
  // A browser test is the easiest to follow by hand, so its steps come first.
  const lead = items.find((item) => !item.failure.exchange) || first;
  const kind = (item) => (item.failure.exchange ? 'API' : 'Browser');
  const failing = many
    ? `
## Failing tests

These tests fail for the same reason, so they are one bug.

| Test | Type | Error |
|---|---|---|
${items.map((item) => `| ${oneLine(item.failure.name)} | ${kind(item)} | ${oneLine(item.failure.error)} |`).join('\n')}
`
    : '';
  const grep = items.map((item) => grepName(item.failure.name)).join('|');
  const evidence = many
    ? items.map((item) => testEvidence(item, run, `${item.failure.name} (${kind(item)})`)).join('')
    : testEvidence(first, run);
  const reruns = many
    ? 'Each test failed again in one confirming rerun.'
    : 'The test failed again in one confirming rerun.';

  return `# ${title}

**Build:** ${run.build}  
**Test run:** ${run.runId.replace('T', ' ')} UTC
${failing}${suspectedCause(commit)}
## Steps to reproduce

${steps(lead.review, lead.failure, run)}

To repeat the automated test${many ? 's' : ''}: \`npx mocha --grep "${grep}"\`
${evidence}
## Agent note

Draft written by the run-and-review agent. Please check it before filing.

- Label: real bug, decided by ${first.review.decidedBy}
- Confidence: ${items.map((item) => item.review.confidence.toFixed(2)).join(', ')}
- Reason: ${oneLine(first.review.reason)}
- ${reruns}${many ? `\n- Grouped because the triage gave these failures the same cause: \`${first.review.causeId}\`.` : ''}
`;
}

module.exports = { suggest, nextSteps, fixWords, buildSummary, buildBugReport };
