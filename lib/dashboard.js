// Builds report.html: one page with the whole run. It has no scripts and loads
// nothing from the internet, so it can be opened from disk or sent as a file.
// Everything comes from data the agent already has. No AI is used here.
const MarkdownIt = require('markdown-it');
const { suggest, nextSteps, fixWords } = require('./reports');

// How many past runs the history table shows.
const HISTORY_RUNS = 10;

// Error messages can contain anything, so every value goes through here
// before it is put in the page.
function escape(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Turns the bug reports into HTML. markdown-it escapes any raw HTML by default.
const markdown = new MarkdownIt();
// Move headings down two levels, because the page has its own h1 and h2.
for (const rule of ['heading_open', 'heading_close']) {
  markdown.renderer.rules[rule] = (tokens, i) => {
    const level = Number(tokens[i].tag[1]) + 2;
    return rule === 'heading_open' ? `<h${level}>` : `</h${level}>\n`;
  };
}

// Each status has an icon and words, so colour is never the only signal.
const STATUS = {
  passed: { icon: '✓', text: 'Passed', tone: 'good' },
  passed_on_rerun: { icon: '↻', text: 'Passed on rerun', tone: 'warning' },
  failed: { icon: '✕', text: 'Failed', tone: 'critical' },
  test_update: { icon: '✎', text: 'Needs a test update', tone: 'warning' },
  not_run: { icon: '–', text: 'Did not run', tone: 'muted' },
};

function icon(status) {
  const { icon: symbol, tone } = STATUS[status];
  return `<span class="icon ${tone}" aria-hidden="true">${symbol}</span>`;
}

function capitalise(text) {
  return text[0].toUpperCase() + text.slice(1);
}

function banner(run) {
  const { verdict, reasons } = suggest(run);
  const ready = verdict === 'READY';
  const items = reasons.map((reason) => `<li>${escape(reason)}</li>`).join('\n');
  return `<section class="banner ${ready ? 'good' : 'critical'}">
<h2>${icon(ready ? 'passed' : 'failed')} ${verdict}</h2>
${ready ? '<p>No open failures.</p>' : `<ul>\n${items}\n</ul>`}
<p class="next"><strong>Next steps:</strong> ${escape(nextSteps(run))}</p>
</section>`;
}

function notices(run) {
  const list = [];
  if (run.sampleData) {
    list.push('<strong>Sample data.</strong> The app, tests, commits, authors and past builds are made up for a demo.');
  }
  if (run.dryRun) {
    list.push('<strong>Dry run.</strong> Claude was not asked, so this is not a real review.');
  }
  if (run.notRun.length > 0) {
    list.push(
      `<strong>This run was incomplete.</strong> ${run.notRun.length} of ${run.suiteSize} tests did not run.`
    );
  }
  return list.map((text) => `<p class="notice">${text}</p>`).join('\n');
}

function totals(run) {
  const inGroup = (group) => run.reviews.filter((r) => r.group === group).length;
  const tiles = [
    ['passed', run.passedFirstTime, 'Passed first time'],
    ['passed_on_rerun', inGroup('passed_on_rerun'), 'Passed on rerun'],
    ['failed', inGroup('needs_person'), 'Needs a person'],
    ['test_update', inGroup('test_update'), 'Test updates proposed'],
  ];
  if (run.notRun.length > 0) tiles.push(['not_run', run.notRun.length, 'Did not run']);
  return `<section class="tiles" aria-label="Totals">
${tiles
  .map(
    ([status, number, label]) =>
      `<div class="tile"><div class="number">${number}</div><div>${icon(status)} ${label}</div></div>`
  )
  .join('\n')}
</section>`;
}

// All tests: failures first, then tests that did not run, then passed tests.
function testTable(run, tests) {
  const groupStatus = {
    needs_person: 'failed',
    passed_on_rerun: 'passed_on_rerun',
    test_update: 'test_update',
  };
  // API tests get a small "API" mark (added by CSS, so the name text stays the same).
  const api = new Set(run.apiTests || []);
  const row = (status, name, result, cells = ['', '', '', '']) =>
    `<tr${api.has(name) ? ' class="api"' : ''}><td>${escape(name)}</td><td class="result">${icon(status)} ${escape(capitalise(result))}</td>` +
    cells.map((cell) => `<td>${escape(cell)}</td>`).join('') +
    '</tr>';

  const rows = [
    ...run.reviews.map((r) =>
      row(groupStatus[r.group], r.test, r.result, [
        r.label.replace('_', ' '),
        r.decidedBy,
        r.confidence.toFixed(2),
        r.reruns.length > 0 ? `${r.reruns.length} (${r.reruns.join(', ')})` : 'none',
      ])
    ),
    ...run.notRun.map((name) => row('not_run', name, 'did not run')),
    ...tests.filter((test) => test.passed).map((test) => row('passed', test.name, 'passed')),
  ];
  return `<section>
<h2>All tests</h2>
<div class="scroll"><table>
<thead><tr><th>Test</th><th>Result</th><th>Label</th><th>Decided by</th><th>Confidence</th><th>Reruns</th></tr></thead>
<tbody>
${rows.join('\n')}
</tbody></table></div>
</section>`;
}

function whySection(run) {
  if (run.reviews.length === 0) return '';
  const items = run.reviews.map(
    (r) => `<dt>${escape(r.test)}</dt><dd>${escape(r.reason)}${r.note ? ` ${escape(r.note)}` : ''}` +
      `${r.flakyEvidence ? ` Flaky evidence: ${escape(r.flakyEvidence)}.` : ''}</dd>`
  );
  return `<section>\n<h2>Why</h2>\n<dl>\n${items.join('\n')}\n</dl>\n</section>`;
}

function bugSection(bugs) {
  if (bugs.length === 0) return '';
  return `<section>
<h2>Bug reports</h2>
<p class="hint">Drafts. Please check them before filing.</p>
${bugs.map((bug) => `<article data-tests="${escape(JSON.stringify(bug.tests))}">${markdown.render(bug.text)}</article>`).join('\n')}
</section>`;
}

// Shows a diff with coloured lines. The + and - signs stay visible.
function diffLines(text) {
  return text
    .split('\n')
    .filter((line) => line && !line.startsWith('====') && !/^(---|\+\+\+) /.test(line))
    .map((line) => {
      const type = { '+': 'added', '-': 'removed', '@': 'place' }[line[0]] || '';
      return `<span class="${type}">${escape(line)}</span>`;
    })
    .join('');
}

function diffSection(diffs) {
  if (diffs.length === 0) return '';
  const items = diffs.map((diff) => {
    const file = diff.text.match(/^\+\+\+ b\/(\S+)/m)?.[1] || '';
    return `<article>
<h3>${escape(diff.test)}</h3>
<p><strong>${capitalise(fixWords(diff.fix))}.</strong> ${escape(diff.fix?.note || '')}</p>
<p class="hint">Change in ${escape(file)}. Lines with - are removed, lines with + are added.</p>
<pre class="diff">${diffLines(diff.text)}</pre>
</article>`;
  });
  return `<section>
<h2>Proposed test updates</h2>
<p class="hint">Suggestions only. Nothing has been changed.</p>
${items.join('\n')}
</section>`;
}

// One row per test and one column per run, oldest run first.
function historySection(pastRuns, suite) {
  const runs = pastRuns.slice(-HISTORY_RUNS);
  if (runs.length === 0) return '';
  const heads = runs.map(
    (run) => `<th>${escape(run.build)}<br><span class="hint">${escape(run.date.slice(5))}</span></th>`
  );
  const rows = suite.map((name) => {
    const cells = runs.map((run) => {
      const status = run.results[name]?.status || 'not_run';
      const { text } = STATUS[status];
      return `<td title="${text}">${icon(status)}<span class="hidden">${text}</span></td>`;
    });
    return `<tr><td>${escape(name)}</td>${cells.join('')}</tr>`;
  });
  const legend = ['passed', 'passed_on_rerun', 'failed', 'not_run'].map(
    (status) => `<span>${icon(status)} ${STATUS[status].text}</span>`
  );
  return `<section>
<h2>Past runs</h2>
<p class="legend">${legend.join('\n')}</p>
<div class="scroll"><table class="history">
<thead><tr><th>Build and date</th>${heads.join('')}</tr></thead>
<tbody>
${rows.join('\n')}
</tbody></table></div>
</section>`;
}

const STYLE = `
:root {
  color-scheme: light dark;
  --page: #f6f6f5; --card: #ffffff; --ink: #191919; --soft: #666666; --line: #e7e7e7;
  --good: #0aac23; --warning: #fbb315; --critical: #dc3c3d; --muted: #c2c2c2;
  --added: #e3f5e6; --removed: #fbe6e6;
}
@media (prefers-color-scheme: dark) {
  :root {
    --page: #101010; --card: #191919; --ink: #efefef; --soft: #9c9c9c; --line: #303030;
    --muted: #474747; --added: #12341a; --removed: #43191a;
  }
}
* { box-sizing: border-box; }
body {
  margin: 0 auto; padding: 32px 20px 64px; max-width: 1040px;
  background: var(--page); color: var(--ink);
  font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif;
}
h1 { font-size: 22px; margin: 0; }
h2 { font-size: 18px; margin: 0 0 12px; }
h3 { font-size: 16px; margin: 0 0 8px; }
h4 { font-size: 15px; margin: 20px 0 4px; }
p { margin: 0 0 12px; }
header { margin-bottom: 20px; }
section { margin-top: 32px; }
.hint { color: var(--soft); font-size: 13px; font-weight: normal; }
tr.api td:first-child::after { content: "API"; margin-left: 8px; padding: 0 6px; border: 1px solid var(--soft); border-radius: 5px; font-size: 11px; color: var(--soft); }
.banner, .tile, article, .scroll, dl, .notice {
  background: var(--card); border: 1px solid var(--line); border-radius: 8px;
}
.banner { margin-top: 0; padding: 20px 24px; border-left-width: 6px; }
.banner.good { border-left-color: var(--good); }
.banner.critical { border-left-color: var(--critical); }
.banner h2 { font-size: 26px; }
.banner ul { margin: 0; padding-left: 20px; }
.banner li { margin-top: 6px; }
.banner p { margin: 0; }
.banner .next { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--line); }
.notice { padding: 12px 16px; }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-top: 16px; }
.tile { padding: 16px; }
.number { font-size: 32px; font-weight: 600; line-height: 1.2; }
.icon {
  display: inline-block; width: 20px; height: 20px; border-radius: 50%;
  text-align: center; font-size: 13px; line-height: 20px; font-weight: 700; color: #0b0b0b;
}
.banner .icon { width: 28px; height: 28px; line-height: 28px; font-size: 17px; }
.icon.good { background: var(--good); }
.icon.warning { background: var(--warning); }
.icon.critical { background: var(--critical); color: #ffffff; }
.icon.muted { background: var(--muted); color: var(--ink); }
.scroll { overflow-x: auto; position: relative; }
table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
th { white-space: nowrap; }
td:first-child { min-width: 180px; }
th, td { text-align: left; padding: 9px 14px; border-top: 1px solid var(--line); vertical-align: top; }
thead th { border-top: 0; color: var(--soft); font-size: 13px; font-weight: 600; }
.result { min-width: 210px; }
.history th, .history td { text-align: center; padding: 7px 8px; }
.history th:first-child, .history td:first-child { text-align: left; padding-left: 14px; }
.legend { display: flex; flex-wrap: wrap; gap: 6px 20px; font-size: 13px; }
dl { margin: 0; padding: 16px 24px; }
dt { font-weight: 600; }
dd { margin: 2px 0 14px; }
dd:last-child { margin-bottom: 0; }
article { padding: 20px 24px; overflow-x: auto; }
article + article { margin-top: 12px; }
article table { width: auto; }
article td:first-child { min-width: 0; }
code, pre { font: 13px/1.5 Consolas, ui-monospace, monospace; }
pre { margin: 0; padding: 12px; overflow-x: auto; border: 1px solid var(--line); border-radius: 6px; }
.diff span { display: block; width: max-content; min-width: 100%; }
.diff .added { background: var(--added); }
.diff .removed { background: var(--removed); }
.diff .place { color: var(--soft); }
.hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
@media print { body { background: #ffffff; } section, article { break-inside: avoid-page; } }
`;

// run: the same data the summary uses. tests: this run's results. suite: all test names.
// bugs: [{ tests, text }], one report can cover several tests. diffs: [{ test, text, fix }]. pastRuns: entries from history.json.
function buildDashboard({ run, tests, suite, bugs, diffs, pastRuns }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Blocks scripts and anything loaded from the internet. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Test run ${escape(run.build)}: ${suggest(run).verdict}</title>
<style>${STYLE}</style>
</head>
<body>
<header>
<h1>Test run report</h1>
<div class="hint">Build ${escape(run.build)}, tests started ${escape(run.runId.replace('T', ' '))} UTC</div>
</header>
<main>
${[
  notices(run),
  banner(run),
  totals(run),
  testTable(run, tests),
  whySection(run),
  bugSection(bugs),
  diffSection(diffs),
  historySection(pastRuns, suite),
].join('\n')}
</main>
</body>
</html>
`;
}

module.exports = { buildDashboard };
