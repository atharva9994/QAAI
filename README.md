# run-and-review-agent

A small prototype of an agent that reviews an automated test run. It reads the test
report, works out why each test failed, reruns only the failures that may be glitches,
and writes a manager summary and draft bug reports.

All data is made up: the app, the commits, the test history and the bugs.

## What it does

1. Eight Selenium tests check a small fake "CAD part" web page. Four are built to fail:

   | Test | Why it fails |
   |---|---|
   | saves the part | The button was renamed from "Save" to "Save file" |
   | shows the correct mass | A real bug: the mass is 0 instead of 7.85 |
   | shows the preview | Flaky: it fails about half the time |
   | reaches the material service | The service it calls is down |

2. The agent labels each failure. Network errors are labelled by a fixed rule. All other
   failures go to Claude in one API call, with the error, the test code, past results and
   recent commits. Labels with a confidence below 0.6 go to a person.

3. It reruns a test only if the label allows it:

   | Label | Reruns |
   |---|---|
   | environment, flaky | up to 3, stops at the first pass |
   | real_bug | 1, to confirm it |
   | expected_change, unsure | none |

4. It writes the results:

   | File | Content |
   |---|---|
   | `report.html` | Dashboard: the whole run on one page. Open it in a browser |
   | `summary.md` | Manager summary with a READY or BLOCKED suggestion |
   | `bugs/` | One draft bug report per confirmed bug, in GitLab issue format |
   | `proposals/` | One suggested test update (diff) per expected change. Never applied automatically |
   | `decisions.jsonl` | One line per decision |
   | `history.json` | Results of past runs. The first four runs are sample data |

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

To accept a proposed test update, check it first, then run:

```powershell
git apply proposals/part-page-saves-the-part.diff
```

### Use the control panel instead

With the app running, open <http://localhost:3000/panel> and select **Run tests and agent**.
The page shows each step as it happens and then the dashboard. Tick **Dry run** to make no
API calls. Only one run can go on at a time.

The app only accepts connections from your own computer, and the API key is never sent to
the page.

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
| `app/server.js`, `app/public/` | The fake CAD part page |
| `app/panel.js`, `app/panel.html` | The local control panel |
| `tests/` | The Selenium tests |
| `agent.js` | The agent's main flow |
| `lib/results.js`, `lib/history.js` | Read the test report and past runs |
| `lib/classify.js` | The network rule, Claude's instructions and the checks on its answer |
| `lib/claude.js` | The only file that calls the Claude API |
| `lib/rerun.js` | Reruns one test by name |
| `lib/testcode.js`, `lib/propose.js` | Find a test's code and build the proposed diff |
| `lib/reports.js` | Writes the summary and bug reports |
| `lib/dashboard.js` | Builds `report.html` |
| `recent-changes.json` | Made-up recent commits |
| `scripts/test-summary.js` | Prints the test results for the GitHub Actions run page |
| `.github/workflows/test-and-review.yml` | The GitHub Actions workflow |
| `.gitlab-ci.yml` | The GitLab CI pipeline |
| `Jenkinsfile` | The Jenkins pipeline |
| `jenkins/` | Docker files for Jenkins and its agent |
