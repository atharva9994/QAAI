// Builds docs/replay-data.js from the latest REAL run, for the static replay page.
// Usage (after a real run, from the project folder): node docs/build-replay.js
//
// It only reads files the agent already wrote. It makes no API calls and does
// not change the app. The page then works with no server and no API key.
const fs = require('fs');
const path = require('path');
const MarkdownIt = require('markdown-it');
const { XMLParser } = require('fast-xml-parser');

const ROOT = path.join(__dirname, '..');
const OUT = __dirname;
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const readJson = (file) => JSON.parse(read(file));
const exists = (file) => fs.existsSync(path.join(ROOT, file));
// The same file names as lib/names.js.
const fileName = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Bug drafts become HTML here. markdown-it escapes any raw HTML in them.
const markdown = new MarkdownIt();
for (const rule of ['heading_open', 'heading_close']) {
  markdown.renderer.rules[rule] = (tokens, i) => {
    const level = Number(tokens[i].tag[1]) + 2; // the page has its own h1 and h2
    return rule === 'heading_open' ? `<h${level}>` : `</h${level}>\n`;
  };
}

function main() {
  const facts = readJson('run.json');
  if (facts.dryRun) throw new Error('run.json is from a dry run. Do a real run first.');
  const { runId } = facts;

  // The decisions of this run, from the log.
  const log = read('decisions.jsonl').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const reviews = log.filter((e) => e.type === 'failure' && e.runId === runId && !e.dryRun);
  const suggestion = log.filter((e) => e.type === 'suggestion' && e.runId === runId && !e.dryRun).at(-1);
  if (!suggestion) throw new Error(`No decisions found for run ${runId}.`);

  // Every test with its result, in the order Mocha ran them.
  const parser = new XMLParser({
    ignoreAttributes: false, attributeNamePrefix: '',
    isArray: (name) => name === 'testsuite' || name === 'testcase',
  });
  const report = parser.parse(read('reports/results.xml'));
  const suites = report.testsuites.testsuite;
  if (suites[0].timestamp !== runId) throw new Error('reports/results.xml is not from the same run as run.json.');
  const apiTests = new Set(facts.apiTests || []);
  const tests = suites.flatMap((suite) => (suite.testcase || []).map((t) => ({
    name: t.name,
    title: t.classname,
    passed: t.failure === undefined,
    api: apiTests.has(t.name),
  })));

  // Bug drafts: one file can cover several tests.
  const bugs = [];
  for (const output of [...new Set(reviews.map((r) => r.output).filter((o) => o?.startsWith('bugs/')))]) {
    const text = read(output);
    bugs.push({
      tests: reviews.filter((r) => r.output === output).map((r) => r.test),
      title: text.split('\n')[0].replace(/^#\s*/, ''),
      html: markdown.render(text),
    });
  }
  // Proposed test updates, with the result of the check in a temporary copy.
  const diffs = reviews
    .filter((r) => r.output?.startsWith('proposals/'))
    .map((r) => ({ test: r.test, text: read(r.output), fix: r.fix }));

  // Screenshots are copied next to the page.
  fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });
  const screenshots = {};
  for (const [test, name] of Object.entries(facts.screenshots || {})) {
    fs.copyFileSync(path.join(ROOT, 'screenshots', name), path.join(OUT, 'img', name));
    screenshots[test] = `img/${name}`;
  }

  // The real investigations of this run (not the scripted dry run ones).
  const saved = exists('investigations.json') ? readJson('investigations.json') : {};
  const investigations = Object.values(saved).filter((r) => r.runId === runId && !r.dryRun);

  // The past runs, for the grid: the sample builds and this run. Only the
  // results and the made-up commits, no error texts.
  const history = readJson('history.json').slice(-19).map((r) => ({
    date: r.date,
    build: r.build,
    commit: r.commit,
    author: r.author,
    message: r.message,
    results: Object.fromEntries(Object.entries(r.results).map(([test, v]) => [test, v.status])),
  }));

  // The accuracy check on labelled sample failures, if a real one was run.
  let accuracy = null;
  if (exists('accuracy.json')) {
    const a = readJson('accuracy.json');
    if (!a.dryRun) {
      const byLabel = {};
      for (const c of a.cases) {
        byLabel[c.expected] ??= { matched: 0, total: 0 };
        byLabel[c.expected].total += 1;
        if (c.got === c.expected) byLabel[c.expected].matched += 1;
      }
      const ruled = a.cases.filter((c) => c.decidedBy === 'rule').length;
      accuracy = {
        time: a.time,
        matched: a.matched,
        checked: a.checked,
        total: a.total,
        byLabel,
        // One question per group of failures, for the ones the rules did not answer.
        questions: a.causes - ruled,
        costUsd: a.api?.costUsd || 0,
        mismatches: a.cases
          .filter((c) => c.got !== null && c.got !== c.expected)
          .map((c) => ({ name: c.name, expected: c.expected, got: c.got, reason: c.reason })),
      };
    }
  }

  const nextSteps = read('summary.md').match(/\*\*Next steps:\*\* (.+)/)?.[1] || '';

  const data = {
    recordedAt: suggestion.time,
    runId,
    verdict: suggestion.verdict,
    reasons: suggestion.reasons,
    nextSteps,
    tests,
    reviews: reviews.map((r) => ({
      test: r.test, title: r.title, label: r.label, decidedBy: r.decidedBy,
      confidence: r.confidence, reason: r.reason, shortCause: r.shortCause,
      reruns: r.reruns, result: r.result, group: r.group, output: r.output,
      fix: r.fix, error: (r.error || '').split('\n')[0].replace(/\s*\(Session info.*$/, ''),
      flakyEvidence: r.flakyEvidence, causeGroup: r.causeGroup, groupedBy: r.groupedBy,
      suspectedCommit: r.suspectedCommit,
    })),
    facts: {
      triaged: facts.triaged, toPerson: facts.toPerson, agentMs: facts.agentMs,
      bugsReadyMs: facts.bugsReadyMs, api: facts.api, groups: facts.groups,
    },
    exchanges: facts.exchanges || {},
    screenshots,
    bugs,
    diffs,
    investigations,
    history,
    accuracy,
    sampleData: true,
    recentChanges: readJson('recent-changes.json'),
  };

  const text = `// Built by docs/build-replay.js from a real run. Do not edit by hand.\nwindow.REPLAY = ${JSON.stringify(data, null, 1)};\n`;
  // A last check, because this file will be public.
  if (/sk-ant-|ANTHROPIC_API_KEY=|Bearer (?!\[hidden\])\S{6,}/.test(text)) {
    throw new Error('The replay data looks like it holds a key or token. Stopped.');
  }
  fs.writeFileSync(path.join(OUT, 'replay-data.js'), text);
  console.log(`Replay data written: run ${runId}, ${tests.length} tests, ${reviews.length} failures, ` +
    `${bugs.length} bug draft(s), ${diffs.length} test update(s), ${investigations.length} investigation(s).`);
}

main();
