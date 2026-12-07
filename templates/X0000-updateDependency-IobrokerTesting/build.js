// This script implements the required changes for a PR
// The working directory is set to the root of the repository.
// The script must exit with status 0 if everything is ok.
// if no change is to be applied for any reason the script must not change any files. This will prohibit creation of a PR.

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

// Target versions for the testing packages
const TARGET_TESTING_VERSION = '6.3.4';
const TARGET_LEGACY_TESTING_VERSION = '4.0.2';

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
 * Compare two semver-like versions (major.minor.patch).
 * @param {string} versionA
 * @param {string} versionB
 * @returns {number} -1 if versionA < versionB, 1 if versionA > versionB, 0 if equal
 */
function compareVersions(versionA, versionB) {
    const partsA = String(versionA).split('.').map(part => parseInt(part, 10) || 0);
    const partsB = String(versionB).split('.').map(part => parseInt(part, 10) || 0);

    for (let i = 0; i < Math.max(partsA.length, partsB.length); i++) {
        const a = partsA[i] || 0;
        const b = partsB[i] || 0;
        if (a < b) return -1;
        if (a > b) return 1;
    }

    return 0;
}

/**
 * Extract the plain version number from a dependency requirement string.
 * @param {string} requirement - for example '^6.0.0' or '~6.1.0'
 * @returns {string|null} the extracted version or null if none could be found
 */
function extractVersion(requirement) {
    if (typeof requirement !== 'string') {
        return null;
    }

    const match = requirement.trim().match(/(\d+(?:\.\d+){0,2})/);
    return match ? match[1] : null;
}

/**
 * Replace placeholders in a prepared PR metadata file.
 * @param {string} fileName - name of the temporary file to update
 * @param {string} label - human readable label used for logging
 * @param {Object} replacements - map of placeholder string to replacement value
 */
function replacePlaceholdersInFile(fileName, label, replacements) {
    const filePath = path.join(process.cwd(), fileName);

    if (!fs.existsSync(filePath)) {
        return;
    }

    let content = fs.readFileSync(filePath, 'utf8');
    for (const [placeholder, value] of Object.entries(replacements)) {
        content = content.replaceAll(placeholder, value);
    }
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✔️ Updated PR ${label} with dynamic dependency information.`);
}

const packageJsonPath = './package.json';

if (!fs.existsSync(packageJsonPath)) {
    console.log(`ⓘ ${packageJsonPath} does not exist - skipping repository without changes.`);
    console.log('✔️ processing completed');
    process.exit(0);
}

console.log(`✔️ ${packageJsonPath} exists.`);

let packageJson;
try {
    packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
} catch (error) {
    console.error(`❌ Error parsing ${packageJsonPath}: ${error.message}`);
    process.exit(1);
}

const devDependencies = packageJson.devDependencies;

const hasTesting = devDependencies && Object.prototype.hasOwnProperty.call(devDependencies, '@iobroker/testing');
const hasLegacyTesting = devDependencies && Object.prototype.hasOwnProperty.call(devDependencies, '@iobroker/legacy-testing');

// If neither dependency is present, nothing to do
if (!hasTesting && !hasLegacyTesting) {
    console.log('ⓘ Neither @iobroker/testing nor @iobroker/legacy-testing devDependency found - nothing to do, no PR will be created.');
    console.log('✔️ processing completed');
    process.exit(0);
}

// Determine which packages actually need updating
const updates = [];

if (hasTesting) {
    const currentRequirement = devDependencies['@iobroker/testing'];
    const currentVersion = extractVersion(currentRequirement);

    if (!currentVersion) {
        console.log(`ⓘ Could not parse current @iobroker/testing requirement '${currentRequirement}' - skipping without changes.`);
    } else if (compareVersions(currentVersion, TARGET_TESTING_VERSION) >= 0) {
        console.log(`ⓘ @iobroker/testing '${currentRequirement}' already meets target version ${TARGET_TESTING_VERSION} - no update needed.`);
    } else {
        updates.push({
            pkg: '@iobroker/testing',
            currentRequirement,
            currentVersion,
            targetVersion: TARGET_TESTING_VERSION,
        });
    }
}

if (hasLegacyTesting) {
    const currentRequirement = devDependencies['@iobroker/legacy-testing'];
    const currentVersion = extractVersion(currentRequirement);

    if (!currentVersion) {
        console.log(`ⓘ Could not parse current @iobroker/legacy-testing requirement '${currentRequirement}' - skipping without changes.`);
    } else if (compareVersions(currentVersion, TARGET_LEGACY_TESTING_VERSION) >= 0) {
        console.log(`ⓘ @iobroker/legacy-testing '${currentRequirement}' already meets target version ${TARGET_LEGACY_TESTING_VERSION} - no update needed.`);
    } else {
        updates.push({
            pkg: '@iobroker/legacy-testing',
            currentRequirement,
            currentVersion,
            targetVersion: TARGET_LEGACY_TESTING_VERSION,
        });
    }
}

if (updates.length === 0) {
    console.log('ⓘ All testing packages already meet their target versions - nothing to do, no PR will be created.');
    console.log('✔️ processing completed');
    process.exit(0);
}

// Apply updates
for (const update of updates) {
    const newRequirement = `^${update.targetVersion}`;
    devDependencies[update.pkg] = newRequirement;
    console.log(`✔️ Updated ${update.pkg} from '${update.currentRequirement}' to '${newRequirement}'.`);
}

fs.writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`, 'utf8');
console.log(`✔️ Wrote updated ${packageJsonPath}.`);

try {
    console.log('ⓘ Running npm install to update package-lock.json.');
    execSync('npm install', { stdio: 'inherit' });
    console.log('✔️ package-lock.json updated via npm install.');
} catch (error) {
    console.error(`❌ npm install failed: ${error.message}`);
    process.exit(1);
}

// Build dynamic update table for PR body (Markdown)
const tableRowsEn = updates.map(u => `| \`${u.pkg}\` | \`${u.currentRequirement}\` | \`^${u.targetVersion}\` |`).join('\n');
const updatesTableEn =
    '| Package | Old version | New version |\n' +
    '|---------|-------------|-------------|\n' +
    tableRowsEn;

const tableRowsDe = updates.map(u => `| \`${u.pkg}\` | \`${u.currentRequirement}\` | \`^${u.targetVersion}\` |`).join('\n');
const updatesTableDe =
    '| Paket | Alte Version | Neue Version |\n' +
    '|-------|--------------|---------------|\n' +
    tableRowsDe;

const replacements = {
    '__UPDATES_TABLE_EN__': updatesTableEn,
    '__UPDATES_TABLE_DE__': updatesTableDe,
};

replacePlaceholdersInFile('.iobroker-pr-title.tmp', 'title', replacements);
replacePlaceholdersInFile('.iobroker-pr-body.tmp', 'body', replacements);

console.log(`✔️ processing completed (template: ${templateName}, repository: ${repositoryName})`);
process.exit(0);
