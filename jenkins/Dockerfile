# A Jenkins agent with Node and headless Chrome.
# The base image has Java, git, curl and the program that connects to Jenkins.
FROM jenkins/inbound-agent:latest-jdk21

USER root

# Node and npm, copied from the official Node image.
COPY --from=node:22-slim /usr/local/ /usr/local/

# Google Chrome. Selenium downloads the matching chromedriver on the first test run.
# Google publishes this package for Intel/AMD (amd64) processors only.
RUN curl -fsSLo /tmp/chrome.deb https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb \
 && apt-get update \
 && apt-get install -y --no-install-recommends /tmp/chrome.deb \
 && rm -rf /tmp/chrome.deb /var/lib/apt/lists/*

# Let git read the project folder, which belongs to a different user in the container.
RUN git config --system --add safe.directory '*'

# See tests/part-page.test.js for what this does.
ENV CHROME_NO_SANDBOX=1

USER jenkins
