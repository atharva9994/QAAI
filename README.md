# Run & Review Agent

**When automated tests fail, this AI agent works out why, retries the glitches, and drafts the bug reports and test fixes. A person makes the final call.**

### ▶ [Watch the interactive replay](https://atharva9994.github.io/QAAI/)

It runs in the browser with no setup. It replays a real run with real results from Claude, and has a 5-step guided tour.

> **Sample data.** The app under test is a made-up CAD app built for this demo. Its bugs, commits,
> authors (dev-one to dev-five) and past builds are made up too. The test run, the reruns and
> Claude's answers are real. No real product, company or person is used.

![The replay: each failed test moves through the rules, Claude and reruns, and lands in a lane with its label and confidence](docs/img/screenshot-replay.png)

| 12 failures → 10 causes: failures with one cause are grouped before Claude is asked | Investigate: Claude picks its own steps and says why |
|---|---|
| ![The grouping card: three mass failures on the page and in two APIs are one cause](docs/img/screenshot-grouping.png) | ![An investigation with two steps and a conclusion](docs/img/screenshot-investigation.png) |

## The problem

A test run in CI fails, and someone has to look at every red test to find out what happened:
- Is it a real bug?
- Is it a glitch?
- Is a server down?
- Or did the app change and the test was never updated?

That sorting is slow and repetitive, and real bugs wait while it happens.

## How it works

1. **Tests run.** 54 tests on a sample CAD app: 30 Selenium tests in Chrome and 24 API tests, across login, parts, assemblies, drawings and export. Both write a standard JUnit report.
2. **Triage.** Fixed rules label clear outages for free. Simple checks then **group failures that share a cause** (the same wrong value, endpoint, page element or error), and Claude gets **one question per group**, all in one call. Each label shows who decided (rule or Claude) and a confidence score. Labels it is unsure about go to a person.
   A test is only called **flaky** if its history shows it passed and failed **on the same commit**; the evidence is shown on its card.
3. **Safe reruns.** Only possible glitches are retried, a suspected bug is retried once to confirm it, and nothing else is rerun.
4. **Outputs.** The agent writes:
   - a READY or BLOCKED suggestion;
   - one bug draft per cause (with steps, expected and actual results, logs, the suspected commit, and the request and response for API bugs);
   - a test fix that it has already checked in a temporary copy. One click sends it to GitLab as a **draft merge request** for a person to review and merge.
5. **Investigate (on request).** Claude chooses up to 6 steps itself (rerun, read the test, look at the screenshot, check commits, try a fix in a copy), says why for each, and stops when it is sure.

Nothing is filed, merged or changed automatically. A merge request is opened only when a person clicks, and only a person merges it.

In the recorded run, **12 failures became 10 causes**: 3 environment failures went to the free rules, 9 failures went to Claude as 7 questions in one call, and the 3 out-of-date tests each got a verified fix. That run cost **$0.036** of API use (4 calls). An investigation costs about 1.5 cents.

**Accuracy check:** on 28 made-up failures whose correct label a person chose, the triage matched **26 of 28**. The 2 mismatches are listed on the replay page with Claude's reason.

## Tech stack

- Node.js 20, Express 5.
- Selenium WebDriver with headless Chrome, and Mocha with JUnit XML reports.
- Claude Sonnet 5.5 through the Anthropic SDK, with structured output for the labels and tool use for Investigate.
- A plain HTML, CSS and JavaScript control panel. The replay page in `docs/` is static.
- Pipelines for GitHub Actions, GitLab CI and Jenkins (Docker).

## Run it locally

You need Node.js 20+ and Google Chrome. **No API key is needed for a dry run.**

```powershell
npm install
npm start                 # terminal 1: the demo app and the control panel
npm run agent:dry         # terminal 2: the full pipeline with no API calls (free)
```

Then open <http://localhost:3000/panel>, turn on **Dry run** and select **Run**. For real AI results, put an Anthropic API key in `.env` (see [Set up](#set-up)).

## What it doesn't do yet

- It has only been tried on the sample app, with 54 tests and 18 made-up past builds. It has not been tried on a real project.
- Bug reports are drafts: filing them in a bug tracker is planned. Test fixes can already go to GitLab as draft merge requests.
- It has not read the app's code. A suspected commit is a guess from the commit list.
- The time saved is an estimate (10 minutes per failure, 20 builds a month, assumed), not a measurement.
- The accuracy check has 28 made-up cases, so a good score is a hint, not proof.

All data is sample data: the app, the commits, the authors, the test history and the bugs.

---

# Details

## What it does

1. 30 Selenium tests check the pages of a sample CAD app (login, part, assembly, drawing,
   export), and 24 API tests check its API without a browser. The app has **planted
   problems**, marked `PLANTED` in `app/server.js`, so 12 tests fail in every run:

   | Planted problem | Failing tests | Expected label |
   |---|---|---|
   | A real bug: a unit helper rounds the volume down, so every mass is 0 (commit b72e4d1) | Part page shows the correct mass, Part API returns the part mass in kg, Assembly API returns the total mass of the assembly | real bug, **one cause for 3 tests** |
   | The Save button was renamed (a1f3c09) | Part page saves the part | expected change |
   | The default drawing scale is now 1:2 (d4e88f0) | Drawing page shows the default scale | expected change |
   | The export API field `fileType` is now `format` (e19b7c3) | Export API returns the file type of an export | expected change |
   | The 3D preview is slow every other time | Part page shows the preview | flaky |
   | Every other STEP export is slow | Export API finishes a STEP export | flaky |
   | The material service is down | Part page reaches the material service | environment (rule) |
   | The CI test account's session expired | Part API lists the part revisions | environment (rule) |
   | The render service times out (504) | Drawing API renders the drawing as PDF | environment (rule) |
   | IGES is missing from the export formats after two unclear commits (e7c21aa, f2b6a90) | Export page lists the export formats | unsure |

   The two flaky timings alternate instead of being random, so the demo gives the same
   picture every time: the first run fails and the rerun passes.

   `scripts/sample-history.js` writes 18 made-up past builds to `history.json` (`npm run
   sample-history`). They fit the planted problems: the flaky tests went on and off, also
   on nightly rebuilds of the same commit, the two services were each down once before, and
   everything the newest commits broke passed until now. `recent-changes.json` holds the
   seven newest made-up commits.

   API tests are the ones in a suite with "API" in its name. They have their own group in
   the panel and an API mark in `report.html`. For each failed API test, the request and
   the response are saved (tokens and passwords are hidden) and added to its bug draft,
   instead of a screenshot. The shared test helpers are in `tests/support/`.

2. The agent labels each failure:
   - **Rules (free):** network errors, a 401 "session expired" and a 504 from a service
     that did not answer are labelled environment.
   - **Grouping (free, `lib/causes.js`):** the other failures are grouped when they share
     the same wrong value of the same field, the same endpoint and status, the same missing
     page element, or the same error (generic messages such as "Expected values to be
     strictly equal" do not count).
   - **Claude:** one question per group, all in one API call, with the errors, the test
     code, the past results with their commits, and the recent commits. All tests in a group
     get the same label and cause, and a confirmed bug gets **one** bug draft that lists all
     its UI and API tests.
   - **Stricter flaky rule:** "flaky" stands only if the history shows the test passed and
     failed on the same commit (a pass on rerun in one build counts). Otherwise the failure
     goes to a person as unsure. The evidence, for example "Passed and failed on commit
     5c9b4f2 (builds 116 and 117)", is shown on the card.
   - Labels with a confidence below 0.6 go to a person.

3. It reruns a test only if the label allows it:

   | Label | Reruns |
   |---|---|
   | environment, flaky | up to 3, stops at the first pass |
   | real_bug | 1, to confirm it |
   | expected_change, unsure | none |

4. It tries each proposed test update in a temporary copy, reruns only that test, and marks
   it **Fix verified** or **Fix not verified**. The real test files are never changed.

5. It writes the results:

   | File | Content |
   |---|---|
   | `report.html` | Dashboard: the whole run on one page. Open it in a browser |
   | `summary.md` | Manager summary with a READY or BLOCKED suggestion |
   | `bugs/` | One draft bug report per confirmed bug, in GitLab issue format. Failures with the same cause share one report |
   | `proposals/` | One suggested test update (diff) per expected change. Never applied automatically |
   | `run.json` | Times, API cost, fix checks and failure groups of the last run, for the control panel |
   | `screenshots/` | What Chrome showed when each test failed |
   | `api-exchanges/` | The request and response of each failed API test |
   | `decisions.jsonl` | One line per decision, and one per investigation |
   | `history.json` | Results of past runs. Starts with 18 sample builds from `scripts/sample-history.js` |

   Each normal run replaces the files in `bugs/` and `proposals/`, so copy any draft
   you want to keep.

## Set up

You need Node.js 20 or later, Google Chrome, and an Anthropic API key. Without a key the
agent still runs, but failures the rule does not catch are labelled "unsure".

In PowerShell, in the project folder:

```powershell
npm install
Copy-Item .env.example .env
```

Open `.env` and replace `your-key-here` with your key. Git ignores this file. Never commit it.

## Run locally

Start the app in one terminal and leave it running. The agent needs it for reruns.

```powershell
npm start
```

In a second terminal:

```powershell
npm test             # runs the tests; some fail on purpose
npm run agent:dry    # free: no API calls, writes to the dry-run folder
npm run agent        # real run: uses the API, usually 2 small calls
```

Open the dashboard in your browser:

```powershell
Start-Process report.html            # after a normal run
Start-Process dry-run\report.html    # after a dry run
```

Use `agent:dry`, not `npm run agent --dry-run`. npm keeps that option for itself, and the
agent would do a real run.

### Send a test fix for review (GitLab merge request)

A verified test fix has an **Open merge request** button in the panel. It works the way a teammate would:

1. It creates a new branch, for example `agent/fix-part-page-saves-the-part-…`.
2. It commits the test change there. The fix is applied to the file as it is on `main` now; if that file
   changed since the run, it stops and asks for a new run.
3. It opens a **Draft** merge request with the reason, the label and confidence, the check result and the diff.

CI runs on the merge request, and a person reviews and merges it in GitLab. The agent never merges, and
`main` and your local files do not change. Only verified fixes get the button, and each fix gets one merge
request per run.

To turn it on, add to `.env` (see `.env.example`):

```
GITLAB_TOKEN=...                       # project access token, role Developer, scope "api"
GITLAB_PROJECT=your-group/your-project
```

The token stays on the server and is never sent to the page. Without a token, or with **Dry run** on, the
button shows a preview of exactly what it would send, and nothing goes to GitLab. Each merge request is
logged in `decisions.jsonl`.

To apply a fix by hand instead, check it first, then run:

```powershell
git apply proposals/part-page-saves-the-part.diff
```

### Use the control panel instead

With the app running, open <http://localhost:3000/panel> and select **Run**. The page shows the
pipeline, each test and each decision of the agent as it happens, and then the results. Turn on
**Dry run** to make no API calls. Only one run can go on at a time.

The page has three tabs:

- **Run:** the run itself, the results and the Impact numbers. Draft bug reports are folded;
  select **Show draft** to read one.
- **Insights:** the history of past runs, flaky tests and the accuracy check.
- **About:** how it plugs in (Jenkins, the agent stage, a bug tracker and GitLab; it starts
  read-only), how it works and why this approach.

The app only accepts connections from your own computer, and the API key is never sent to
the page.

The panel also has these parts:

| Part | Tab | What it shows | API calls |
|---|---|---|---|
| Impact | Run | Failures triaged automatically or sent to a person, times, and API cost | none extra |
| Problems | Run | Failures with the same label and error, shown as one problem | none |
| Screenshots | Run | What Chrome showed when each check failed, in the failure's card | none |
| Investigate | Run | In a failure's card: Claude chooses up to 6 steps (rerun the test, read the test code, look at the screenshot, check recent commits, try a fix in a temporary copy), shows why it chose each one, and ends with a conclusion and its confidence | 1 per step, plus 1 |
| Simulate 200 tests | Run | Replays a made-up run with 25 failures. Labelled SIMULATED everywhere | none |
| Flaky tests | Insights | How often each test's result changes, with a suggested fix for flaky tests | none |
| Accuracy check | Insights | Runs the triage on 28 made-up failures with known answers and lists the mismatches | 1 |

**Investigate** is the one part where Claude decides what to do next. The step limit,
the tools and the checks are in code: a fix is only tried in a temporary copy, nothing
is filed or applied, and a person decides. With **Dry run** on, a fixed list of steps runs
instead, marked SCRIPTED, with no API call. Each investigation is added to
`decisions.jsonl` (or `dry-run/decisions.jsonl`). From a terminal:
`node scripts/investigate.js --test "Part page shows the correct mass" [--dry-run]`.

With **Dry run** on, the accuracy check only tests the fixed rule, so it is free. You can also
run it from a terminal: `npm run accuracy` or `npm run accuracy:dry`.

How the numbers are worked out:

- **Review time saved** is an estimate: failures triaged automatically, times an assumed 10
  minutes each. You can change the 10 in the panel. It does not include the time a person
  needs to check the agent's work.
- **Tests end to bug report** is the time from the end of the test run until the last draft
  bug report was saved. If you start the agent later by hand, the wait is included.
- **API cost** is the number of tokens the API reported, times the list price in
  `lib/claude.js`. Check that price when you change the model.
- **Flakiness** is how often a test's first result differs from the run before. A test is
  called flaky when it changed at least twice and in at least 30% of the runs, **and** it
  passed and failed on the same commit. The suggestion comes from simple code rules, not
  from AI.

## Why this approach

**Fit with existing tools.** The agent reads a JUnit XML report. The tests here use Selenium
and Mocha, and the project includes pipelines for Jenkins, GitLab CI and GitHub Actions. Other
tools that write JUnit reports could be connected, but the reruns and proposed updates are
written for Mocha and would need changes.

**Guardrails.**

- Fixed rules label clear network errors, expired sessions and service timeouts before any AI is used.
- "Flaky" needs proof: a pass and a fail on the same commit.
- Labels with a confidence below 0.6 go to a person.
- Reruns are limited by label, and a test that passed only on a rerun is never shown as a
  clean pass.
- Bug reports and test updates are drafts. Nothing is filed or applied automatically.
- Code written by Claude runs only in a temporary copy, without the API key. Code that uses
  files, programs or the network directly is not run. This is a simple word check, not a
  full sandbox.
- The API key stays on the server, and the panel only answers on your own computer.

**Cost.** Measured with Claude Sonnet 5.5 on the sample data, from the tokens the API reported.
The panel shows the cost of each use.

| Action | API calls | Cost |
|---|---|---|
| Full run: 12 failures, 7 questions to Claude, 3 test fixes | 4 | 3.6 cents (measured) |
| Accuracy check: 28 cases | 1 | 5.5 cents (measured) |
| Investigate one failure | 2 to 7 | 1 to 6 cents (the mass bug: 2 steps, 1.5 cents) |
| Dry run, simulation, flaky tests, checking a fix | 0 | free |

All groups of a run go to Claude in one call, and failures with one cause are one question,
so the cost grows with the number of causes, not with the number of tests.

**Rollout plan.** Give the agent more to do only when the step before works well:

1. **Suggest.** It only reads reports and suggests labels. People work as before.
2. **Measure accuracy.** Compare its labels with what people decided.
3. **Enable reruns.** Let it rerun the failures that may be glitches.
4. **Draft bugs and fixes.** Let it write drafts. People still approve each one.

**Current limits.**

- It is a prototype with a sample app, 54 tests and 18 made-up past builds. It has not been
  tried on a real project.
- The accuracy check has only 28 made-up cases, so a good score is a hint, not proof.
- Grouping uses simple signals. Two failures with the same wrong value but different causes
  would be grouped, and Claude is told to answer "unsure" if a group does not fit together.
- A verified fix passed once. It can still be the wrong fix, for example if the app change
  was a mistake.
- The agent has not read the app's code. A suspected commit is a guess from the commit list.
- The simulated run shows what a large run looks like. Its times and labels are invented, so
  it says nothing about real speed or accuracy.

## Run in GitHub Actions

The workflow is in `.github/workflows/test-and-review.yml`. It runs on every push to
`main`, and each run uses the Claude API.

1. **Add the API key.** In your GitHub repository, go to **Settings > Secrets and variables >
   Actions > New repository secret**:
   - Name: `ANTHROPIC_API_KEY`
   - Secret: your Anthropic API key
2. **Push to `main`**, or go to **Actions > Test and review > Run workflow**.
3. **Open the run.** The summary page shows the test results and the manager summary.
   For the dashboard, download the file under **Artifacts**, unzip it and open
   `report.html`. The artifact also has the bug reports, proposals and other files, and is
   kept for 30 days.

The run is green even when tests fail, because some fail on purpose. A warning on the run
page tells you when that happens. A red run means something else broke, so read the log.

Without the key, the workflow still runs, but most failures are labelled "unsure". The test
history is kept in GitHub's cache. If the cache is cleared, it starts again from the sample
data.

### Publish the dashboard (off by default)

The workflow can also publish `report.html` as a web page with GitHub Pages after each run.

**Anyone on the internet can open the page, even if the repository is private.** For a
private repository, GitHub Pages also needs a paid GitHub plan.

To turn it on:

1. Go to **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Go to **Settings > Secrets and variables > Actions > Variables > New repository
   variable**. Name: `PUBLISH_REPORT`. Value: `true`.
3. Run the workflow. The page's address is shown on the run page, in the
   `publish-report` job.

To stop publishing, delete the variable. The last page stays online until you unpublish it
in **Settings > Pages**.

## Run in GitLab CI

The pipeline is in `.gitlab-ci.yml`. It runs on every push to `main`, and each run uses
the Claude API.

1. **Add the API key before your first push.** In your GitLab project, go to
   **Settings > CI/CD > Variables > Add variable**:
   - Key: `ANTHROPIC_API_KEY`
   - Value: your Anthropic API key
   - Visibility: **Masked**, so it is hidden in job logs
   - Protect variable: on. It is then only available on protected branches, such as `main`
2. **Push to `main`**, or start a run from **Build > Pipelines > New pipeline**.
3. **Open the pipeline.** It should end with an orange warning, because some tests fail on
   purpose. A red result means something else broke, so read the job log.

Where to find the results:

- **Test results:** the pipeline's **Tests** tab.
- **Dashboard (`report.html`), summary, bug reports and proposals:** open the job and select **Browse** under
  **Job artifacts**. They are kept for 30 days.

Without the key, the pipeline still runs, but most failures are labelled "unsure". The test
history is kept in GitLab's cache. If the cache is cleared, it starts again from the sample
data.

## Run in Jenkins with Docker Desktop on Windows

Two containers run on your computer: the Jenkins server, and an agent with Node and
Chrome that runs the builds. Jenkins reads the code from your local Git repository.

### 1. Check the requirements

- 8 GB of RAM or more (Docker Desktop's minimum)
- About 15 GB of free disk space
- An Intel or AMD processor, because Google's Chrome package is not made for Arm
- Git

### 2. Install Docker Desktop

Download the installer from <https://www.docker.com/products/docker-desktop/>, run it and
keep the WSL 2 option. Start Docker Desktop and wait until it says the engine is running.

If drive C: is short of space, install from PowerShell (as administrator) in the folder
with the installer. This example puts Docker on drive D:

```powershell
Start-Process '.\Docker Desktop Installer.exe' -Wait -ArgumentList 'install', '--installation-dir=D:\Docker\app', '--wsl-default-data-root=D:\Docker\data'
```

Check that it works:

```powershell
docker run --rm hello-world
```

### 3. Commit the project to Git

Jenkins only sees committed files. In the project folder:

```powershell
git init -b main
git add .
git status
```

Check that `.env` is **not** in the list, then commit:

```powershell
git commit -m "First version"
```

### 4. Start Jenkins

```powershell
cd jenkins
docker compose up -d jenkins
docker compose exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

If the last command says the file does not exist, wait a minute and try it again.

1. Open <http://localhost:8080> and paste the password.
2. Choose **Install suggested plugins**.
3. Create your admin user and keep the suggested URL.

### 5. Add the API key as a credential

1. Go to **Manage Jenkins > Credentials > System > Global credentials > Add Credentials**.
2. Kind: **Secret text**.
3. Secret: your Anthropic API key.
4. ID: `anthropic-api-key`. It must match exactly, because the Jenkinsfile uses this name.
5. Select **Create**.

Jenkins stores the key encrypted and hides it in build logs.

### 6. Connect the agent

1. Go to **Manage Jenkins > Nodes > New Node**.
2. Name: `node-chrome`. Type: **Permanent Agent**. Select **Create**.
3. Remote root directory: `/home/jenkins/agent`
4. Labels: `node-chrome`
5. Launch method: **Launch agent by connecting it to the controller**. Select **Save**.
6. Open the new node. Jenkins shows a command with `-secret` followed by a long code.
   Copy only that code.
7. In the `jenkins` folder, create the settings file and paste the code into it:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

8. Build and start the agent. The first build downloads Chrome and takes a few minutes.

   ```powershell
   docker compose up -d --build agent
   ```

The node should show as connected in Jenkins after a few seconds.

### 7. Create the job and run it

1. From the Jenkins home page, select **New Item**.
2. Name: `run-and-review`. Type: **Pipeline**. Select **OK**.
3. Under **Pipeline**, set:
   - Definition: **Pipeline script from SCM**
   - SCM: **Git**
   - Repository URL: `file:///project`
   - Credentials: none
   - Branch: `*/main`
   - Script Path: `Jenkinsfile`
4. Select **Save**, then **Build Now**.

The build should end as **unstable** (yellow), because some tests fail on purpose. Open it
to see the results under **Build Artifacts**, and the test results under **Test Result**.
Download `report.html` and open it from your computer, because Jenkins blocks the styling
of pages it shows itself.

Each build uses the API, like a local run. After changing a file, commit it before you
build again.

### Stop or remove Jenkins

```powershell
docker compose stop       # stop it and keep everything
docker compose start      # start it again
docker compose down -v    # delete the containers, the jobs, the credential and the history
```

## If something goes wrong

| Problem | What to check |
|---|---|
| Summary says the run was incomplete | The app was not running. Start it with `npm start` and run the tests again |
| "port is already in use" when starting the app | Another copy is running. Close it or use it |
| Every failure is "unsure" | The API key is missing or wrong. The reason is in `summary.md` |
| Build waits for "node-chrome" | The agent is not connected. Run `docker compose logs agent` |
| "Could not find credentials entry" | The credential ID must be `anthropic-api-key` |
| Jenkins cannot find the repository | Commit the project first, then run `docker compose up -d --force-recreate jenkins agent` |

## Project layout

| Path | Purpose |
|---|---|
| `app/server.js`, `app/public/*.html` | The sample CAD app (login, part, assembly, drawing and export pages) with its planted problems |
| `app/panel.js` | The server side of the local control panel |
| `app/panel.html`, `app/public/panel-ui/` | The page of the control panel, with its style, script and font |
| `tests/` | The Selenium tests (`*-page.test.js`) and the API tests (`*-api.test.js`); shared helpers in `tests/support/` |
| `agent.js` | The agent's main flow |
| `lib/results.js`, `lib/history.js` | Read the test report and past runs |
| `lib/classify.js` | The rules, Claude's instructions, the stricter flaky rule and the checks on its answer |
| `lib/causes.js` | Groups failures with the same signals before Claude is asked |
| `lib/claude.js` | The only file that calls the Claude API |
| `lib/rerun.js` | Reruns one test by name |
| `lib/testcode.js`, `lib/propose.js` | Find a test's code and build the proposed diff |
| `lib/reports.js` | Writes the summary and bug reports |
| `lib/dashboard.js` | Builds `report.html` |
| `lib/sandbox.js`, `lib/verify.js` | Run a changed test in a temporary copy |
| `lib/flaky.js` | Flakiness scores and suggestions |
| `lib/groups.js`, `lib/names.js` | Group failures with the same cause, and make file names from test names |
| `lib/accuracy.js`, `scripts/task.js` | The accuracy check |
| `lib/investigate.js`, `scripts/investigate.js` | The Investigate button: the tools, the step limit and the log |
| `lib/merge-request.js`, `app/public/panel-ui/merge-request.js` | The Open merge request button: a draft merge request in GitLab for a verified fix |
| `lib/env.js`, `lib/disk.js` | Shared settings and the check for free disk space |
| `fixtures/` | Made-up data: the simulated run and the accuracy cases |
| `recent-changes.json` | Made-up recent commits |
| `scripts/sample-history.js` | Writes 18 made-up past builds to `history.json` |
| `scripts/test-summary.js` | Prints the test results for the GitHub Actions run page |
| `.github/workflows/test-and-review.yml` | The GitHub Actions workflow |
| `.gitlab-ci.yml` | The GitLab CI pipeline |
| `Jenkinsfile` | The Jenkins pipeline |
| `jenkins/` | Docker files for Jenkins and its agent |
| `docs/` | The static replay page for GitHub Pages: `index.html`, `replay.js`, `replay.css` and the recorded data |
| `docs/build-replay.js` | Builds `docs/replay-data.js` and `docs/img/` from the last real run |

## Update the replay page

The replay in `docs/` shows saved results. It has no server and makes no API calls. To record a new one:

```powershell
npm run sample-history                                         # reset history.json to the 18 sample builds
npm start                                                      # in its own terminal; restart it so the flaky timings start fresh
npm test
npm run agent                                                  # a real run (not a dry run)
npm run accuracy                                               # optional: the accuracy section
node scripts/investigate.js --test "Part page shows the correct mass"   # optional
node docs/build-replay.js
```

The script refuses dry runs and stops if it finds anything that looks like an API key or token.
To add a video, put the file in `docs/` and set `VIDEO_URL` at the top of `docs/replay.js`.
