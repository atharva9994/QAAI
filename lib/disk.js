// A full disk stops Chrome from starting and can damage the saved files.
const fs = require('fs');
const os = require('os');
const path = require('path');

const MIN_FREE_MB = 300;

function checkDiskSpace() {
  for (const folder of [path.join(__dirname, '..'), os.tmpdir()]) {
    const { bavail, bsize } = fs.statfsSync(folder);
    const freeMb = Math.floor((bavail * bsize) / (1024 * 1024));
    if (freeMb < MIN_FREE_MB) {
      throw new Error(
        `Not enough disk space: only ${freeMb} MB free for ${folder}. Free at least ${MIN_FREE_MB} MB and try again.`
      );
    }
  }
}

module.exports = { checkDiskSpace };
