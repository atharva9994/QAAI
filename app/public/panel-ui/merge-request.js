// The "Open merge request" button under a verified test fix. The server opens a draft
// merge request in GitLab on a new branch (lib/merge-request.js). A person reviews and
// merges it there. Without a GitLab token, or in a dry run, it shows a preview only.

let mergeRequests = null; // { configured, opened } from the server, loaded once

async function loadMergeRequests() {
  mergeRequests ??= getJson('/panel/merge-requests').catch(() => ({ configured: false, opened: [] }));
  return mergeRequests;
}

// Only https links from GitLab are shown as links.
function mergeRequestLink(result) {
  const link = make('a', '', `Draft merge request !${result.iid}`);
  if (/^https:\/\//.test(result.url || '')) {
    link.href = result.url;
    link.target = '_blank';
    link.rel = 'noopener';
  }
  return make('p', 'opened', icon('passed'), make('span', '', link, ` is open on branch `, make('code', '', result.branch),
    '. A person reviews and merges it in GitLab.'));
}

function previewOf(result) {
  return make('div', 'preview',
    make('p', '', make('span', 'tag', 'Preview'), ` ${result.reason}. Nothing was sent to GitLab. This is what it would open:`),
    make('dl', '',
      make('dt', '', 'Branch'), make('dd', '', make('code', '', `${result.branch} → ${result.target}`)),
      make('dt', '', 'Title'), make('dd', '', result.title),
      make('dt', '', 'Changes'), make('dd', '', make('code', '', result.file))),
    make('details', 'fold', make('summary', '', 'Show description'), make('pre', 'code-block', result.description)));
}

function mergeRequestBox(failure) {
  const button = make('button', 'primary', 'Open merge request');
  button.type = 'button';
  const note = make('span', 'soft', '');
  const result = make('div', 'mr-result');
  const problem = make('p', 'message', '');
  problem.setAttribute('role', 'alert');
  problem.hidden = true;

  loadMergeRequests().then(({ configured, opened }) => {
    note.textContent = configured ? 'Opens a draft in GitLab' : 'GitLab is not set up: shows a preview';
    const earlier = opened.find((mr) => mr.test === failure.test && mr.runId === shownRunId);
    if (earlier) {
      result.replaceChildren(mergeRequestLink(earlier));
      button.hidden = true;
    }
  });

  button.onclick = async () => {
    button.disabled = true;
    button.textContent = 'Opening…';
    problem.hidden = true;
    try {
      const answer = await postJson('/panel/merge-request', { test: failure.test, kind: shownKind, dryRun: byId('dry').checked });
      if (answer.preview) {
        result.replaceChildren(previewOf(answer));
      } else {
        result.replaceChildren(mergeRequestLink(answer));
        button.hidden = true;
        mergeRequests = null; // load the new list next time
      }
    } catch (error) {
      problem.textContent = error.message;
      problem.hidden = false;
    }
    button.disabled = false;
    button.textContent = 'Open merge request';
  };

  return make('div', 'merge-request',
    make('h3', '', 'Send the fix for review'),
    make('p', 'soft', 'Opens a draft merge request on a new branch. CI runs on it, a person reviews and merges it. Main and your files stay unchanged.'),
    make('div', 'action', button, note),
    problem, result);
}
