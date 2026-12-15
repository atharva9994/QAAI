// Opens a draft merge request in GitLab for a verified test fix, like a teammate would.
// It creates a new branch, commits the test change there and opens the merge request.
// It never merges, and it never changes main or the files on this computer.
//
// Settings in .env (kept on the server, never sent to the page):
//   GITLAB_TOKEN    a project access token with the "api" scope (role Developer)
//   GITLAB_PROJECT  the project path, for example my-group/my-project
//   GITLAB_URL      optional, default https://gitlab.com
//   GITLAB_BRANCH   optional, the branch to merge into, default main
// Without a token, or in a dry run, it only shows what it would send.
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { parsePatch, applyPatch } = require('diff');
const { fileName } = require('./names');

const ENV_FILE = path.join(__dirname, '..', '.env');

// Reads only the GITLAB_ settings, so the Claude API key never enters the panel's
// process. They are read on each use, so a change in .env needs no restart.
function settings() {
  const file = fs.existsSync(ENV_FILE) ? dotenv.parse(fs.readFileSync(ENV_FILE)) : {};
  const get = (name) => process.env[name] || file[name] || '';
  return {
    url: (get('GITLAB_URL') || 'https://gitlab.com').replace(/\/+$/, ''),
    project: get('GITLAB_PROJECT'),
    token: get('GITLAB_TOKEN'),
    target: get('GITLAB_BRANCH') || 'main',
  };
}
const configured = () => {
  const { token, project } = settings();
  return Boolean(token && project);
};

const readJson = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null);

// Everything the merge request needs, from the agent's saved results. Only verified
// fixes of the latest run qualify.
function loadFix(folder, test) {
  const run = readJson(path.join(folder, 'run.json'));
  const fix = run?.fixes?.find((f) => f.test === test);
  if (!fix) throw new Error('There is no proposed fix for this test in the latest run.');
  if (!fix.verified) throw new Error('Only verified fixes can become a merge request.');
  const diffFile = path.join(folder, 'proposals', `${fileName(test)}.diff`);
  if (!fs.existsSync(diffFile)) throw new Error('The proposed fix file is missing. Run the agent again.');
  const diff = fs.readFileSync(diffFile, 'utf8');
  const [patch] = parsePatch(diff);
  const file = (patch?.newFileName || '').replace(/^b\//, '');
  if (!file || !/^tests\/[\w./-]+\.js$/.test(file) || file.includes('..')) {
    throw new Error('A fix may only change a test file.');
  }
  let decision = null;
  const log = path.join(folder, 'decisions.jsonl');
  if (fs.existsSync(log)) {
    for (const line of fs.readFileSync(log, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const entry = JSON.parse(line);
      if (entry.type === 'failure' && entry.runId === run.runId && entry.test === test) decision = entry;
    }
  }
  return { run, fix, diff, patch, file, decision };
}

function describe({ test, run, fix, diff, file, decision }) {
  const short = test.replace(/^Part (page|API) /, '');
  const title = `Draft: Update test "${short}"`;
  const lines = [
    `The test **${test}** failed in the run of ${run.runId.replace('T', ' ')}.`,
    '',
    decision ? `- **Why:** ${decision.reason}` : '',
    decision ? `- **Label:** ${decision.label.replace('_', ' ')} (confidence ${decision.confidence}, decided by ${decision.decidedBy})` : '',
    `- **Check:** ${fix.note}`,
    '',
    `Changes \`${file}\` only:`,
    '',
    '```diff',
    diff.split('\n').filter((l) => !l.startsWith('====')).join('\n').trimEnd(),
    '```',
    '',
    'Opened by the Run & Review Agent for a person to review. The agent does not merge.',
    'Before merging, check that the app change behind this failure was intended.',
  ];
  return { title, description: lines.filter((l, i) => l !== '' || lines[i - 1] !== '').join('\n') };
}

async function gitlab(method, route, body) {
  const { url, token } = settings();
  const response = await fetch(`${url}/api/v4${route}`, {
    method,
    headers: { 'PRIVATE-TOKEN': token, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const text = await response.text();
  if (!response.ok) {
    let message = text.slice(0, 200);
    try { message = JSON.stringify(JSON.parse(text).message || JSON.parse(text).error).slice(0, 200); } catch {}
    const hint = { 401: ' Check GITLAB_TOKEN.', 403: ' The token needs the api scope and the Developer role.', 404: ' Check GITLAB_PROJECT.' }[response.status] || '';
    throw new Error(`GitLab answered ${response.status}: ${message}.${hint}`);
  }
  return text ? JSON.parse(text) : null;
}

// Returns { preview: true, ... } or { url, iid, branch, ... }.
async function openMergeRequest({ folder, test, dryRun }) {
  const fix = loadFix(folder, test);
  const { title, description } = describe({ test, ...fix });
  const { project, target } = settings();
  const stamp = new Date().toISOString().slice(0, 16).replace(/\D/g, '');
  const branch = `agent/fix-${fileName(test)}-${stamp}`;
  const plan = { test, title, description, branch, target, file: fix.file };

  if (dryRun || !configured()) {
    return { preview: true, reason: dryRun ? 'Dry run' : 'GitLab is not set up (no GITLAB_TOKEN)', ...plan };
  }

  // Apply the fix to the file as it is on the target branch now, not to the local copy.
  const id = encodeURIComponent(project);
  const filePath = encodeURIComponent(fix.file);
  const current = await gitlab('GET', `/projects/${id}/repository/files/${filePath}?ref=${encodeURIComponent(target)}`);
  const content = Buffer.from(current.content, 'base64').toString('utf8');
  const changed = applyPatch(content, fix.patch);
  if (changed === false) {
    throw new Error(`The test file on ${target} has changed since the fix was made. Run the agent again.`);
  }

  await gitlab('POST', `/projects/${id}/repository/commits`, {
    branch,
    start_branch: target,
    commit_message: `${title.replace(/^Draft: /, '')}\n\nProposed by the Run & Review Agent. ${fix.fix.note}`,
    actions: [{ action: 'update', file_path: fix.file, content: changed }],
  });
  const mr = await gitlab('POST', `/projects/${id}/merge_requests`, {
    source_branch: branch,
    target_branch: target,
    title,
    description,
    remove_source_branch: true,
  });
  return { ...plan, url: mr.web_url, iid: mr.iid };
}

module.exports = { openMergeRequest, configured };
