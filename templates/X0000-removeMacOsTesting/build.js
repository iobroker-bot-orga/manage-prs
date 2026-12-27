// This script implements the required changes for a PR
// The working directory is set to the root of the repository.
// The script must exit with status 0 if everything is ok.
// If no change is to be applied for any reason the script must not change any files. This will prohibit creation of a PR.

'use strict';

const fs = require('node:fs');
const yaml = require('js-yaml');

// Standard parameter handling
const args = process.argv.slice(2);

if (args.length < 2) {
    console.error('❌ Error: Missing required arguments');
    process.exit(1);
}

const templateName = args[0];
const repositoryName = args[1];
const parameterData = args[2] || '';

const workflowPath = '.github/workflows/test-and-release.yml';
const jobName = 'adapter-tests';
const osToRemove = 'macos-latest';

if (!fs.existsSync(workflowPath)) {
    console.log(`ⓘ ${workflowPath} does not exist, skipping PR creation.`);
    process.exit(0);
}

const content = fs.readFileSync(workflowPath, 'utf8');

let doc;
try {
    doc = yaml.load(content);
} catch (error) {
    console.error(`❌ ${workflowPath} is not valid YAML: ${error.message}`);
    process.exit(1);
}

const osList = doc?.jobs?.[jobName]?.strategy?.matrix?.os;
if (!Array.isArray(osList) || !osList.includes(osToRemove)) {
    console.log(`ⓘ ${osToRemove} is not part of ${jobName} -> strategy -> matrix -> os, skipping PR creation.`);
    process.exit(0);
}

const lines = content.split('\n');

const getIndent = line => line.match(/^\s*/)[0].length;
const isSkippable = line => !line.trim() || line.trim().startsWith('#');

/**
 * Find the first non-comment line matching a regex within [start, end) whose indent equals the given one (-1 = any).
 */
function findLine(regex, start, end, indent = -1) {
    for (let i = start; i < end; i++) {
        if (isSkippable(lines[i])) continue;
        if (regex.test(lines[i]) && (indent === -1 || getIndent(lines[i]) === indent)) return i;
    }
    return -1;
}

/**
 * End of a block: next non-comment line with indent <= the indent of the block header.
 */
function blockEnd(start) {
    const indent = getIndent(lines[start]);
    for (let i = start + 1; i < lines.length; i++) {
        if (!isSkippable(lines[i]) && getIndent(lines[i]) <= indent) return i;
    }
    return lines.length;
}

const jobsIdx = findLine(/^jobs:\s*(#.*)?$/, 0, lines.length, 0);
const jobIdx = jobsIdx === -1 ? -1 : findLine(new RegExp(`^\\s*['"]?${jobName}['"]?:\\s*(#.*)?$`), jobsIdx + 1, blockEnd(jobsIdx));
if (jobIdx === -1) {
    console.error(`❌ Could not locate job ${jobName} in ${workflowPath}`);
    process.exit(1);
}
const jobEnd = blockEnd(jobIdx);

const strategyIdx = findLine(/^\s*strategy:\s*(#.*)?$/, jobIdx + 1, jobEnd);
const matrixIdx = strategyIdx === -1 ? -1 : findLine(/^\s*matrix:\s*(#.*)?$/, strategyIdx + 1, blockEnd(strategyIdx));
const osIdx = matrixIdx === -1 ? -1 : findLine(/^\s*os:/, matrixIdx + 1, blockEnd(matrixIdx));
if (osIdx === -1) {
    console.error(`❌ Could not locate matrix os of job ${jobName} in ${workflowPath}`);
    process.exit(1);
}

const itemRegex = new RegExp(`^(\\s*)-\\s*['"]?${osToRemove}['"]?\\s*(#.*)?$`);
let modified = false;

const inline = lines[osIdx].match(/^(\s*os:\s*)\[(.*)\](\s*(#.*)?)$/);
if (inline) {
    // flow style: os: [ubuntu-latest, macos-latest]
    const items = inline[2].split(',').map(s => s.trim()).filter(Boolean);
    const kept = items.filter(s => s.replace(/^['"]|['"]$/g, '') !== osToRemove);
    if (kept.length !== items.length) {
        lines[osIdx] = `${inline[1]}[${kept.join(', ')}]${inline[3]}`;
        modified = true;
    }
} else {
    // block style: list items below "os:"
    const end = blockEnd(osIdx);
    for (let i = end - 1; i > osIdx; i--) {
        if (itemRegex.test(lines[i])) {
            lines.splice(i, 1);
            modified = true;
        }
    }
}

if (!modified) {
    console.error(`❌ ${osToRemove} found in parsed matrix but could not be removed from text (unsupported formatting).`);
    process.exit(1);
}

const result = lines.join('\n');

// verify result
try {
    const check = yaml.load(result)?.jobs?.[jobName]?.strategy?.matrix?.os;
    if (!Array.isArray(check) || check.includes(osToRemove) || check.length !== osList.length - 1) {
        throw new Error('unexpected os matrix after modification');
    }
} catch (error) {
    console.error(`❌ Verification of modified ${workflowPath} failed: ${error.message}`);
    process.exit(1);
}

fs.writeFileSync(workflowPath, result, 'utf8');
console.log(`✔️ Removed ${osToRemove} from ${jobName} matrix os in ${workflowPath}`);
console.log(`✔️ processing completed`);
process.exit(0);
