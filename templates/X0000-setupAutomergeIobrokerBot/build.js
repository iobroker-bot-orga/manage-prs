// This script implements the required changes for a PR
// The working directory is set to the root of the repository.
// The script must exit with status 0 if everything is ok.
// if no change is to be applied for any reason the script must not change any files. This will prohibit creation of a PR.

const fs = require('node:fs');
const path = require('node:path');
const https = require('node:https');

// GitHub raw URL for the example workflow
const AUTOMERGE_IOBROKER_BOT_WORKFLOW_URL = 'https://raw.githubusercontent.com/iobroker-bot-orga/action-automerge-iobroker-bot/main/.github/workflows/automerge-iobroker-bot.example.yml';

// prepare standard parameters
const args = process.argv.slice(2);

if (args.length < 2) {
  console.error('❌ Error: Missing required arguments');
  process.exit(1);
}

const templateName = args[0];
const repositoryName = args[1];
const parameterData = args[2] || '';

/**
 * Fetch content from a URL using https, following redirects.
 */
function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        fetchUrl(res.headers.location).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode} for ${url}`));
        return;
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function main() {
  // Define paths
  const workflowsDir = '.github/workflows';
  const newWorkflowPath = path.join(workflowsDir, 'automerge-iobroker-bot.yml');

  let changesMade = false;

  // Fetch the example workflow from the action repository
  let workflowContent;
  try {
    workflowContent = await fetchUrl(AUTOMERGE_IOBROKER_BOT_WORKFLOW_URL);
    console.log(`✔️ Fetched example workflow from ${AUTOMERGE_IOBROKER_BOT_WORKFLOW_URL}`);
  } catch (err) {
    console.error(`❌ Failed to fetch example workflow: ${err.message}`);
    process.exit(1);
  }

  // Ensure .github/workflows directory exists
  if (!fs.existsSync(workflowsDir)) {
    fs.mkdirSync(workflowsDir, { recursive: true });
    console.log(`✔️ Created directory: ${workflowsDir}`);
  }

  // Check if workflow already exists and compare content
  if (fs.existsSync(newWorkflowPath)) {
    const existingContent = fs.readFileSync(newWorkflowPath, 'utf8');
    if (existingContent !== workflowContent) {
      fs.writeFileSync(newWorkflowPath, workflowContent, 'utf8');
      console.log(`✔️ Updated workflow: ${newWorkflowPath}`);
      changesMade = true;
    } else {
      console.log(`ⓘ ${newWorkflowPath} already exists and is up to date.`);
    }
  } else {
    fs.writeFileSync(newWorkflowPath, workflowContent, 'utf8');
    console.log(`✔️ Created workflow: ${newWorkflowPath}`);
    changesMade = true;
  }

  if (!changesMade) {
    console.log('ⓘ No changes were made.');
    process.exit(0);
  }

  console.log(`✔️ processing completed`);

  process.exit(0);
}

main();
