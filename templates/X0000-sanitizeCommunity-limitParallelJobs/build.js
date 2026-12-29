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
const maxParallel = 3;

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

const job = doc?.jobs?.[jobName];
if (!job) {
    console.log(`ⓘ Job ${jobName} does not exist in ${workflowPath}, skipping PR creation.`);
    process.exit(0);
}
if (!job.strategy || typeof job.strategy !== 'object') {
    console.log(`ⓘ Job ${jobName} has no strategy, skipping PR creation.`);
    process.exit(0);
}

const current = job.strategy['max-parallel'];
if (typeof current === 'number' && current <= maxParallel) {
    console.log(`ⓘ max-parallel of ${jobName} is already ${current}, skipping PR creation.`);
    process.exit(0);
}
if (current !== undefined && typeof current !== 'number') {
    console.log(`ⓘ max-parallel of ${jobName} is an expression (${current}), skipping PR creation.`);
    process.exit(0);
}

const lines = content.split('\n');

const getIndent = line => line.match(/^\s*/)[0].length;
const isSkippable = line => !line.trim() || line.trim().startsWith('#');

function findLine(regex, start, end, indent = -1) {
    for (let i = start; i < end; i++) {
        if (isSkippable(lines[i])) continue;
        if (regex.test(lines[i]) && (indent === -1 || getIndent(lines[i]) === indent)) return i;
    }
    return -1;
}

// End of a block: next non-comment line with indent <= the indent of the block header.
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
const strategyIdx = findLine(/^\s*strategy:\s*(#.*)?$/, jobIdx + 1, blockEnd(jobIdx));
if (strategyIdx === -1) {
    console.error(`❌ Could not locate strategy of job ${jobName} in ${workflowPath} (unsupported formatting).`);
    process.exit(1);
}
const strategyEnd = blockEnd(strategyIdx);

if (current !== undefined) {
    const idx = findLine(/^\s*['"]?max-parallel['"]?:/, strategyIdx + 1, strategyEnd);
    if (idx === -1) {
        console.error(`❌ Could not locate max-parallel of job ${jobName} in ${workflowPath} (unsupported formatting).`);
        process.exit(1);
    }
    lines[idx] = lines[idx].replace(/^(\s*['"]?max-parallel['"]?:\s*)\S+(.*)$/, `$1${maxParallel}$2`);
} else {
    // insert as first entry of strategy, using the indentation of its children
    const childIdx = findLine(/./, strategyIdx + 1, strategyEnd);
    if (childIdx === -1) {
        console.error(`❌ strategy of job ${jobName} is empty or uses unsupported formatting.`);
        process.exit(1);
    }
    const indent = ' '.repeat(getIndent(lines[childIdx]));
    lines.splice(strategyIdx + 1, 0, `${indent}max-parallel: ${maxParallel}`);
}

const result = lines.join('\n');

// verify result
try {
    const check = yaml.load(result);
    const checkJob = check?.jobs?.[jobName];
    if (checkJob?.strategy?.['max-parallel'] !== maxParallel) {
        throw new Error('max-parallel not set as expected');
    }
    const strip = o => { const c = JSON.parse(JSON.stringify(o)); delete c.jobs[jobName].strategy['max-parallel']; return JSON.stringify(c); };
    if (strip(check) !== strip(doc)) {
        throw new Error('workflow changed unexpectedly');
    }
} catch (error) {
    console.error(`❌ Verification of modified ${workflowPath} failed: ${error.message}`);
    process.exit(1);
}

fs.writeFileSync(workflowPath, result, 'utf8');
console.log(`✔️ Set max-parallel to ${maxParallel} for ${jobName} in ${workflowPath}`);
console.log(`✔️ processing completed`);
process.exit(0);
