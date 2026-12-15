// Runs the tests, then the run-and-review agent, and keeps the results.
// Needs a Jenkins agent with the label "node-chrome" (see jenkins/Dockerfile).
pipeline {
  agent { label 'node-chrome' }

  options {
    disableConcurrentBuilds() // builds share port 3000 and the history file
    timeout(time: 30, unit: 'MINUTES')
  }

  environment {
    ANTHROPIC_MODEL = 'claude-sonnet-5-5'
    // Outside the workspace, because each checkout resets the workspace's history.json.
    HISTORY_FILE = '/home/jenkins/agent/run-and-review-history.json'
  }

  stages {
    stage('Install') {
      steps {
        // Remove the previous build's results, so old files are never archived as new.
        sh 'rm -rf reports bugs proposals screenshots api-exchanges report.html summary.md decisions.jsonl'
        sh 'npm ci'
        // The first build starts from the sample history in the repository.
        sh '[ -f "$HISTORY_FILE" ] || cp history.json "$HISTORY_FILE"'
      }
    }

    stage('Start app') {
      steps {
        // Start the app in the background and wait until it answers.
        sh '''
          mkdir -p reports
          node app/server.js > reports/app.log 2>&1 &
          echo $! > reports/app.pid
          for i in $(seq 30); do
            curl -sf http://localhost:3000 > /dev/null && exit 0
            sleep 1
          done
          echo "The app did not start:"
          cat reports/app.log
          exit 1
        '''
      }
    }

    stage('Run tests') {
      steps {
        // Failing tests mark the build "unstable" (yellow), and the pipeline goes on.
        catchError(buildResult: 'UNSTABLE', stageResult: 'UNSTABLE') {
          sh 'npm test'
        }
      }
    }

    stage('Run agent') {
      steps {
        // If the agent itself breaks, the build fails but the files are still archived.
        catchError(buildResult: 'FAILURE', stageResult: 'FAILURE') {
          // The key comes from Jenkins credentials and only exists inside this block.
          // Jenkins also hides it in the log.
          withCredentials([string(credentialsId: 'anthropic-api-key', variable: 'ANTHROPIC_API_KEY')]) {
            sh 'npm run agent'
          }
        }
      }
    }

    stage('Archive') {
      steps {
        junit testResults: 'reports/results.xml', allowEmptyResults: true
        archiveArtifacts(
          artifacts: 'report.html, summary.md, bugs/**, proposals/**, screenshots/**, api-exchanges/**, decisions.jsonl, reports/results.xml, reports/app.log',
          allowEmptyArchive: true
        )
      }
    }
  }

  post {
    always {
      // Stop the app, whatever happened above.
      sh 'if [ -f reports/app.pid ]; then kill "$(cat reports/app.pid)" || true; fi'
    }
  }
}
