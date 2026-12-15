// This script implements the required changes for a PR
// The working directory is set to the root of the repository.
// The script must exit with status 0 if everything is ok.
// if no change is to be applied for any reason the script must not change any files. This will prohibit creation of a PR.

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');

// prepare standard parameters
const args = process.argv.slice(2);

if (args.length < 2) {
    console.error('❌ Error: Missing required arguments');
    process.exit(1);
}

const templateName = args[0];
const repositoryName = args[1];
const parameterData = args[2] || '';

// Check if dependabot.yml exists
const dependabotPath = '.github/dependabot.yml';
if (!fs.existsSync(dependabotPath)) {
    console.log('ⓘ No dependabot.yml found - creating a new configuration');

    // Ensure .github directory exists
    const githubDir = path.dirname(dependabotPath);
    if (!fs.existsSync(githubDir)) {
        fs.mkdirSync(githubDir, { recursive: true });
    }

    // Generate a randomized cron schedule for the new file
    const newRandomDay = Math.floor(Math.random() * 27) + 2; // 2 to 28
    const newRandomHour = Math.floor(Math.random() * 3) + 1; // 1 to 3
    const newRandomMinute = Math.floor(Math.random() * 60);  // 0 to 59
    const newCron = `${newRandomMinute} ${newRandomHour} ${newRandomDay} * *`;

    const newContent = [
        "version: 2",
        "updates:",
        "",
        "  - package-ecosystem: 'npm'",
        "    directories:",
        "      - '**/*'",
        "    schedule:",
        "      interval: 'cron'",
        "      timezone: 'Europe/Berlin'",
        `      cronjob: '${newCron}'`,
        "    open-pull-requests-limit: 25",
        "    cooldown:",
        "      default-days: 7",
        "    ignore:",
        "      - dependency-name: '@types/node'",
        "        update-types:",
        "          - version-update:semver-major",
        "",
        "  - package-ecosystem: 'github-actions'",
        "    directory: '/'",
        "    schedule:",
        "      interval: 'cron'",
        "      timezone: 'Europe/Berlin'",
        `      cronjob: '${newCron}'`,
        "    open-pull-requests-limit: 15",
        "    cooldown:",
        "      default-days: 7",
        "",
    ].join("\n");

    fs.writeFileSync(dependabotPath, newContent, 'utf8');
    console.log(`✔️ ${dependabotPath} created successfully.`);

    // Build a minimal applied object for the PR body and exit
    const appliedNew = {
        schedule: false, limit: false, timezone: false, multiDir: false, syntax: false,
        quotes: false, mergeNpm: false, ignoreTypesNode: false, addGithubActions: false,
        githubActionsCooldown: false, reorder: false, blankLines: false,
        setupNew: true, npmCooldown: false,
    };
    updatePrBody(appliedNew);
    console.log(`\n✔️ processing completed (template: ${templateName}, repository: ${repositoryName})`);
    process.exit(0);
}

console.log(`✔️ ${dependabotPath} exists.`);

// Read and parse dependabot.yml using parseDocument to preserve comments.
// Existing comments must never be added, changed or removed by this template.
const dependabotContent = fs.readFileSync(dependabotPath, 'utf8');
let doc;

try {
    doc = YAML.parseDocument(dependabotContent);
} catch (e) {
    console.error(`❌ Error parsing ${dependabotPath}: ${e.message}`);
    process.exit(1);
}

if (doc.errors && doc.errors.length > 0) {
    console.error(`❌ Error parsing ${dependabotPath}: ${doc.errors[0].message}`);
    process.exit(1);
}

const updatesNode = doc.get('updates', /* keepNode */ true);

if (!updatesNode || !updatesNode.items) {
    console.log('ⓘ No updates section found in dependabot.yml - skipping');
    process.exit(0);
}

// ---------------------------------------------------------------------------
// Change tracking - each flag is only set when a real modification is applied.
// The PR body (description.md) lists exactly the corrections really performed.
// ---------------------------------------------------------------------------
const applied = {
    schedule: false,             // (1) randomized/unified cron schedule
    limit: false,                // (2) npm open-pull-requests-limit raised to >= 25
    timezone: false,             // (3) timezone set to Europe/Berlin
    multiDir: false,             // (4) npm directory entry -> directories: ['**/*']
    syntax: false,               // (5) invalid directories string -> array
    quotes: false,               // string values normalized to single quotes
    mergeNpm: false,             // (6) multiple npm blocks merged into one
    ignoreTypesNode: false,      // (7) @types/node semver-major ignore clause added
    addGithubActions: false,     // (8) github-actions block added
    githubActionsCooldown: false,// (9) cooldown added/updated in existing github-actions block
    reorder: false,              // (10) blocks reordered: npm first, github-actions second
    blankLines: false,           // (11) blank line added before each - package-ecosystem: block
    setupNew: false,             // (12) new dependabot.yml created from scratch
    npmCooldown: false,          // (13) cooldown default-days: 7 added/updated in npm block
};

/**
 * Create a single-quoted scalar node for a string value.
 * @param {string} value - String value to wrap
 * @returns {*} Scalar node serialized with single quotes
 */
function singleQuotedScalar(value) {
    const node = doc.createNode(value);
    node.type = 'QUOTE_SINGLE';
    return node;
}

function applySingleQuotesToNode(node) {
    YAML.visit(node, {
        Scalar(key, item) {
            if (key !== 'key' && typeof item.value === 'string') {
                item.type = 'QUOTE_SINGLE';
            }
        },
    });
}

// ---------------------------------------------------------------------------
// Determine a single common cron value shared by all cron schedules.
// ---------------------------------------------------------------------------
const existingCronValues = new Set();
for (const update of updatesNode.items) {
    const sched = update.get('schedule', /* keepNode */ true);
    if (sched && sched.get && sched.get('interval') === 'cron') {
        const cronjob = sched.get('cronjob');
        if (cronjob) {
            existingCronValues.add(cronjob);
        }
    }
}

let targetCron;
if (existingCronValues.size === 1) {
    targetCron = [...existingCronValues][0];
    console.log(`ⓘ Reusing existing cron value for all schedules: ${targetCron}`);
} else {
    const randomDay = Math.floor(Math.random() * 27) + 2; // 2 to 28
    const randomHour = Math.floor(Math.random() * 3) + 1; // 1 to 3
    const randomMinute = Math.floor(Math.random() * 60);  // 0 to 59
    targetCron = `${randomMinute} ${randomHour} ${randomDay} * *`;
    console.log(`ⓘ Generated common cron value for all schedules: ${targetCron}`);
}

// ---------------------------------------------------------------------------
// Step 1: Merge multiple npm blocks into one
// ---------------------------------------------------------------------------
const npmIndices = [];
for (let i = 0; i < updatesNode.items.length; i++) {
    if (updatesNode.items[i].get('package-ecosystem') === 'npm') {
        npmIndices.push(i);
    }
}

if (npmIndices.length > 1) {
    console.log(`✔️ Found ${npmIndices.length} npm blocks - merging into one`);
    const primaryNpmBlock = updatesNode.items[npmIndices[0]];

    for (let i = 1; i < npmIndices.length; i++) {
        const otherBlock = updatesNode.items[npmIndices[i]];
        const otherIgnore = otherBlock.get('ignore', /* keepNode */ true);
        if (otherIgnore && otherIgnore.items && otherIgnore.items.length > 0) {
            let primaryIgnore = primaryNpmBlock.get('ignore', /* keepNode */ true);
            if (!primaryIgnore) {
                primaryNpmBlock.set('ignore', doc.createNode([]));
                primaryIgnore = primaryNpmBlock.get('ignore', /* keepNode */ true);
            }
            for (const ignoreEntry of otherIgnore.items) {
                const depName = ignoreEntry.get('dependency-name');
                const alreadyPresent = primaryIgnore.items.some(e => e.get('dependency-name') === depName);
                if (!alreadyPresent) {
                    primaryIgnore.add(ignoreEntry);
                }
            }
        }
    }

    // Remove extra npm blocks (from end to start to preserve indices)
    for (let i = npmIndices.length - 1; i >= 1; i--) {
        updatesNode.items.splice(npmIndices[i], 1);
    }

    applied.mergeNpm = true;
}

// ---------------------------------------------------------------------------
// Step 2: Process each update block
// ---------------------------------------------------------------------------
for (let index = 0; index < updatesNode.items.length; index++) {
    const update = updatesNode.items[index];
    const ecosystem = update.get('package-ecosystem');
    console.log(`\nⓘ Processing update block ${index + 1}: ${ecosystem}`);

    // (1) Schedule normalization
    const sched = update.get('schedule', /* keepNode */ true);
    if (sched && sched.get) {
        const interval = sched.get('interval');

        if (interval === 'monthly') {
            console.log('✔️ Converting monthly schedule to cron');
            sched.set('interval', singleQuotedScalar('cron'));
            sched.set('cronjob', singleQuotedScalar(targetCron));
            if (sched.has('day')) sched.delete('day');
            if (sched.has('time')) sched.delete('time');
            applied.schedule = true;
        } else if (interval === 'cron') {
            if (sched.get('cronjob') !== targetCron) {
                console.log(`✔️ Unifying cron value to ${targetCron}`);
                sched.set('cronjob', singleQuotedScalar(targetCron));
                applied.schedule = true;
            }
            if (sched.has('day')) { sched.delete('day'); applied.schedule = true; }
            if (sched.has('time')) { sched.delete('time'); applied.schedule = true; }
        }

        // (3) Timezone
        if (sched.get('timezone') !== 'Europe/Berlin') {
            console.log('✔️ Setting timezone to Europe/Berlin');
            sched.set('timezone', singleQuotedScalar('Europe/Berlin'));
            applied.timezone = true;
        }
    }

    if (ecosystem === 'npm') {
        // (2) npm open-pull-requests-limit: at least 25
        const currentLimit = update.get('open-pull-requests-limit');
        if (currentLimit === undefined || currentLimit === null || currentLimit < 25) {
            const oldLimit = (currentLimit === undefined || currentLimit === null) ? 'default (5)' : currentLimit;
            update.set('open-pull-requests-limit', 25);
            console.log(`✔️ Updated open-pull-requests-limit from ${oldLimit} to 25`);
            applied.limit = true;
        } else {
            console.log(`ⓘ open-pull-requests-limit is ${currentLimit}, no change needed`);
        }

        // (4) Convert directory -> directories: ['**/*'] if directories not yet used
        const directory = update.get('directory');
        const directoriesExisting = update.get('directories');
        if ((directory !== undefined && directory !== null) && (directoriesExisting === undefined || directoriesExisting === null)) {
            console.log(`✔️ Converting directory: '${directory}' to directories: ['**/*']`);
            // Find package-ecosystem position BEFORE deleting anything
            const pkgEcoIdx = update.items.findIndex(p => {
                const k = p.key;
                return k === 'package-ecosystem' || (k && k.value === 'package-ecosystem');
            });
            update.delete('directory');
            const dirs = doc.createNode([]);
            dirs.add(singleQuotedScalar('**/*'));
            // Build the pair manually and splice it right after package-ecosystem
            const keyNode = doc.createNode('directories');
            const dirsPair = new YAML.Pair(keyNode, dirs);
            const insertAt = pkgEcoIdx !== -1 ? pkgEcoIdx + 1 : 1;
            update.items.splice(insertAt, 0, dirsPair);
            applied.multiDir = true;
        }

        // (5) Fix invalid directories string syntax -> array
        const directoriesVal = update.get('directories');
        if (typeof directoriesVal === 'string') {
            console.log('✔️ Converting directories from string to array format');
            const dirs = doc.createNode([]);
            dirs.add(singleQuotedScalar(directoriesVal));
            update.set('directories', dirs);
            applied.syntax = true;
        }

        // (7) Add @types/node semver-major ignore clause
        const ignoreNode = update.get('ignore', /* keepNode */ true);
        let typesNodeEntry = null;
        if (ignoreNode && ignoreNode.items) {
            for (const item of ignoreNode.items) {
                if (item.get('dependency-name') === '@types/node') {
                    typesNodeEntry = item;
                    break;
                }
            }
        }

        if (typesNodeEntry) {
            const updateTypesRaw = typesNodeEntry.get('update-types', /* keepNode */ true);
            const updateTypes = updateTypesRaw && typeof updateTypesRaw.toJSON === 'function'
                ? updateTypesRaw.toJSON() : (updateTypesRaw || []);
            const hasMajor = Array.isArray(updateTypes) && updateTypes.includes('version-update:semver-major');
            if (!hasMajor) {
                const updateTypesNode = typesNodeEntry.get('update-types', /* keepNode */ true);
                if (!updateTypesNode) {
                    typesNodeEntry.set('update-types', doc.createNode(['version-update:semver-major']));
                } else {
                    updateTypesNode.add(doc.createNode('version-update:semver-major'));
                }
                console.log('✔️ Added semver-major to existing @types/node ignore clause');
                applied.ignoreTypesNode = true;
            } else {
                console.log('ⓘ @types/node ignore clause with semver-major already present');
            }
        } else {
            if (ignoreNode && ignoreNode.items) {
                ignoreNode.add(doc.createNode({
                    'dependency-name': '@types/node',
                    'update-types': ['version-update:semver-major'],
                }));
            } else {
                update.set('ignore', doc.createNode([{
                    'dependency-name': '@types/node',
                    'update-types': ['version-update:semver-major'],
                }]));
            }
            console.log('✔️ Added @types/node ignore clause with semver-major');
            applied.ignoreTypesNode = true;
        }

        // (13) Add cooldown: default-days: 7 to npm block
        const npmCooldownNode = update.get('cooldown', /* keepNode */ true);
        if (!npmCooldownNode) {
            update.set('cooldown', doc.createNode({ 'default-days': 7 }));
            console.log('✔️ Added cooldown: default-days: 7 to npm block');
            applied.npmCooldown = true;
        } else {
            const npmDefaultDays = npmCooldownNode.get('default-days');
            if (npmDefaultDays === undefined || npmDefaultDays === null || npmDefaultDays < 7) {
                npmCooldownNode.set('default-days', 7);
                console.log('✔️ Updated cooldown default-days to 7 in npm block');
                applied.npmCooldown = true;
            } else {
                console.log(`ⓘ npm cooldown default-days is ${npmDefaultDays}, no change needed`);
            }
        }

    } else if (ecosystem === 'github-actions') {
        // github-actions: limit stays at 15
        const currentLimit = update.get('open-pull-requests-limit');
        if (currentLimit === undefined || currentLimit === null || currentLimit < 15) {
            const oldLimit = (currentLimit === undefined || currentLimit === null) ? 'default (5)' : currentLimit;
            update.set('open-pull-requests-limit', 15);
            console.log(`✔️ Updated open-pull-requests-limit from ${oldLimit} to 15`);
            applied.limit = true;
        } else {
            console.log(`ⓘ open-pull-requests-limit is ${currentLimit}, no change needed`);
        }

        // (9) Add cooldown: default-days: 7 to github-actions
        const cooldownNode = update.get('cooldown', /* keepNode */ true);
        if (!cooldownNode) {
            update.set('cooldown', doc.createNode({ 'default-days': 7 }));
            console.log('✔️ Added cooldown: default-days: 7 to github-actions block');
            applied.githubActionsCooldown = true;
        } else {
            const defaultDays = cooldownNode.get('default-days');
            if (defaultDays === undefined || defaultDays === null || defaultDays < 7) {
                cooldownNode.set('default-days', 7);
                console.log('✔️ Updated cooldown default-days to 7 in github-actions block');
                applied.githubActionsCooldown = true;
            } else {
                console.log(`ⓘ github-actions cooldown default-days is ${defaultDays}, no change needed`);
            }
        }

    } else {
        // Other ecosystems: limit to 15
        const currentLimit = update.get('open-pull-requests-limit');
        if (currentLimit === undefined || currentLimit === null || currentLimit < 15) {
            const oldLimit = (currentLimit === undefined || currentLimit === null) ? 'default (5)' : currentLimit;
            update.set('open-pull-requests-limit', 15);
            console.log(`✔️ Updated open-pull-requests-limit from ${oldLimit} to 15`);
            applied.limit = true;
        } else {
            console.log(`ⓘ open-pull-requests-limit is ${currentLimit}, no change needed`);
        }
    }
}

// ---------------------------------------------------------------------------
// Step 3: Add github-actions block if missing
// ---------------------------------------------------------------------------
const hasGithubActionsBlock = updatesNode.items.some(u => u.get('package-ecosystem') === 'github-actions');
if (!hasGithubActionsBlock) {
    console.log('✔️ Adding missing github-actions block');
    const githubActionsNode = doc.createNode({
        'package-ecosystem': 'github-actions',
        directory: '/',
        schedule: {
            interval: 'cron',
            timezone: 'Europe/Berlin',
            cronjob: targetCron,
        },
        'open-pull-requests-limit': 15,
        cooldown: { 'default-days': 7 },
    });
    applySingleQuotesToNode(githubActionsNode);
    updatesNode.add(githubActionsNode);
    applied.addGithubActions = true;
}

// ---------------------------------------------------------------------------
// Step 4: Reorder blocks — npm first, github-actions second, others after
// ---------------------------------------------------------------------------
{
    const npmBlocks = updatesNode.items.filter(u => u.get('package-ecosystem') === 'npm');
    const gaBlocks = updatesNode.items.filter(u => u.get('package-ecosystem') === 'github-actions');
    const otherBlocks = updatesNode.items.filter(u => {
        const eco = u.get('package-ecosystem');
        return eco !== 'npm' && eco !== 'github-actions';
    });
    const newOrder = [...npmBlocks, ...gaBlocks, ...otherBlocks];
    const orderChanged = newOrder.some((block, i) => block !== updatesNode.items[i]);
    if (orderChanged) {
        updatesNode.items.length = 0;
        updatesNode.items.push(...newOrder);
        applied.reorder = true;
        console.log('✔️ Reordered blocks: npm first, github-actions second, others follow');
    }
}

// ---------------------------------------------------------------------------
// Detect pre-existing double quoted strings (created nodes are QUOTE_SINGLE).
// ---------------------------------------------------------------------------
let hadDoubleQuotes = false;
YAML.visit(doc, {
    Scalar(key, node) {
        if (node.type === 'QUOTE_DOUBLE') {
            hadDoubleQuotes = true;
        }
    },
});
applied.quotes = hadDoubleQuotes;

// Normalize all double quoted strings to single quotes (safe no-op when none present).
YAML.visit(doc, {
    Scalar(key, node) {
        if (node.type === 'QUOTE_DOUBLE') {
            node.type = 'QUOTE_SINGLE';
        }
    },
});

// ---------------------------------------------------------------------------
// Step 5: Ensure a blank line before every `- package-ecosystem:` block
// ---------------------------------------------------------------------------
let output = doc.toString();
// Add a blank line before each `- package-ecosystem:` only when there is not already
// one. The pattern matches a non-newline character immediately before the newline that
// precedes the block, meaning there is no blank line there yet.
const outputWithBlankLines = output.replace(/([^\n])\n(\s+- package-ecosystem:)/g, '$1\n\n$2');
if (outputWithBlankLines !== output) {
    output = outputWithBlankLines;
    applied.blankLines = true;
    console.log('✔️ Added blank lines before package-ecosystem blocks');
}

const anyChange = Object.values(applied).some(Boolean);

if (!anyChange) {
    console.log('\nⓘ No changes required - dependabot.yml already matches the desired setup.');
    console.log('ⓘ No PR will be created (comment-only or whitespace-only differences are ignored).');
    process.exit(0);
}

// Write updated dependabot.yml - output preserves all existing comments.
fs.writeFileSync(dependabotPath, output, 'utf8');
console.log(`\n✔️ ${dependabotPath} updated successfully.`);

// ---------------------------------------------------------------------------
// Update the PR body so it only lists the corrections really performed.
// ---------------------------------------------------------------------------
updatePrBody(applied);

console.log(`\n✔️ processing completed (template: ${templateName}, repository: ${repositoryName})`);

process.exit(0);

/**
 * Replace the {{CHANGES_EN}} / {{CHANGES_DE}} placeholders in the generated
 * PR body file with the list of corrections that were really applied.
 * @param {Object} appliedChanges - Flags describing the applied corrections
 */
function updatePrBody(appliedChanges) {
    const bodyFile = '.iobroker-pr-body.tmp';
    if (!fs.existsSync(bodyFile)) {
        console.log(`ⓘ ${bodyFile} not found - skipping PR body customization`);
        return;
    }

    const items = [
        {
            flag: 'schedule',
            en: '**Randomized Monthly Schedule**: Converts monthly schedules from `interval: monthly` to `interval: cron` with a randomized execution time. The job will now run once a month on a random day (between the 2nd and 28th) at a random time (between 1:00 and 4:00), spreading the load across GitHub systems. All cron schedules use the same execution time.',
            de: '**Randomisierter monatlicher Zeitplan**: Die monatlichen Zeitpläne werden von `interval: monthly` auf `interval: cron` mit einer zufälligen Ausführungszeit umgestellt. Der Job wird nun einmal im Monat an einem zufälligen Tag (zwischen dem 2. und 28.) zu einer zufälligen Uhrzeit (zwischen 1:00 und 4:00 Uhr) ausgeführt, wodurch die Last auf die GitHub-Systeme verteilt wird. Alle Cron-Zeitpläne verwenden denselben Ausführungszeitpunkt.',
        },
        {
            flag: 'limit',
            en: '**Increased Pull Request Limit**: Sets the `open-pull-requests-limit` for npm to a minimum of 25 (up from the default of 5) and for github-actions to a minimum of 15. This ensures that more dependency updates can be processed simultaneously without blocking critical updates.',
            de: '**Erhöhtes Pull-Request-Limit**: Das `open-pull-requests-limit` wird für npm auf mindestens 25 gesetzt (statt dem Standard von 5) und für github-actions auf mindestens 15. Dies stellt sicher, dass mehr Abhängigkeits-Updates gleichzeitig verarbeitet werden können, ohne kritische Updates zu blockieren.',
        },
        {
            flag: 'timezone',
            en: '**Timezone Configuration**: Ensures all schedules use `timezone: Europe/Berlin` for consistent timing.',
            de: '**Zeitzonenkonfiguration**: Alle Zeitpläne verwenden `timezone: Europe/Berlin` für eine konsistente Zeitplanung.',
        },
        {
            flag: 'multiDir',
            en: '**Directory to Directories Migration**: Converts the `directory` entry to `directories: [\'**/*\']` for npm blocks. This is the preferred format and allows Dependabot to scan all subdirectories for package dependencies. The correct format is:\n   ```yaml\n   directories:\n     - \'**/*\'\n   ```',
            de: '**Migration von Directory zu Directories**: Der `directory`-Eintrag wird für npm-Blöcke in `directories: [\'**/*\']` umgewandelt. Dies ist das bevorzugte Format und ermöglicht es Dependabot, alle Unterverzeichnisse nach Paketabhängigkeiten zu durchsuchen. Das korrekte Format ist:\n   ```yaml\n   directories:\n     - \'**/*\'\n   ```',
        },
        {
            flag: 'syntax',
            en: '**Syntax Correction**: Corrects existing invalid `directories: "**/*"` string syntax to the proper YAML array format. The incorrect string syntax is not supported by GitHub Dependabot and must be an array.',
            de: '**Syntaxkorrektur**: Vorhandene ungültige `directories: "**/*"` String-Syntax wurde in das richtige YAML-Array-Format korrigiert. Die falsche String-Syntax wird von GitHub Dependabot nicht unterstützt und muss ein Array sein.',
        },
        {
            flag: 'quotes',
            en: '**Single Quote Normalization**: Normalizes all quoted string values in the configuration to use single quotes instead of double quotes. Double quotes are known to make Dependabot fail in some situations (for example when a value contains characters that YAML interprets inside double-quoted strings), so single quotes are used to keep the configuration robust.',
            de: '**Normalisierung einfacher Anführungszeichen**: Alle in Anführungszeichen gesetzten Zeichenketten in der Konfiguration werden auf einfache statt doppelte Anführungszeichen umgestellt. Doppelte Anführungszeichen führen in einigen Situationen bekanntermaßen dazu, dass Dependabot fehlschlägt (zum Beispiel wenn ein Wert Zeichen enthält, die YAML innerhalb doppelt gequoteter Zeichenketten interpretiert), daher werden einfache Anführungszeichen verwendet, um die Konfiguration robust zu halten.',
        },
        {
            flag: 'mergeNpm',
            en: '**Multiple npm Blocks Merged**: Multiple `package-ecosystem: npm` blocks were detected in the configuration. These have been merged into a single block using `directories: [\'**/*\']` to cover all package locations. Ignore clauses from all blocks are preserved in the merged block.',
            de: '**Mehrere npm-Blöcke zusammengeführt**: In der Konfiguration wurden mehrere `package-ecosystem: npm`-Blöcke gefunden. Diese wurden in einem einzigen Block mit `directories: [\'**/*\']` zusammengeführt, um alle Paketstandorte abzudecken. Ignore-Klauseln aus allen Blöcken werden im zusammengeführten Block beibehalten.',
        },
        {
            flag: 'ignoreTypesNode',
            en: '**@types/node Semver-Major Ignore**: Adds an ignore clause for `@types/node` semver-major updates to npm blocks. Major version updates of `@types/node` are tightly coupled to the Node.js version in use and must not be updated independently by Dependabot.',
            de: '**@types/node Semver-Major Ignore**: Fügt eine Ignore-Klausel für `@types/node` Semver-Major-Updates zu npm-Blöcken hinzu. Hauptversions-Updates von `@types/node` sind eng an die verwendete Node.js-Version gekoppelt und dürfen nicht unabhängig von Dependabot aktualisiert werden.',
        },
        {
            flag: 'addGithubActions',
            en: '**GitHub Actions Block Added**: A missing `package-ecosystem: github-actions` block was added to the Dependabot configuration. This ensures that GitHub Actions workflow dependencies are kept up to date. The block uses a cron schedule matching the existing npm schedule, a PR limit of 15, and a cooldown of 7 days.',
            de: '**GitHub Actions Block hinzugefügt**: Der fehlende `package-ecosystem: github-actions`-Block wurde zur Dependabot-Konfiguration hinzugefügt. Dadurch werden die Abhängigkeiten der GitHub Actions Workflows aktuell gehalten. Der Block verwendet einen Cron-Zeitplan passend zum bestehenden npm-Zeitplan, ein PR-Limit von 15 und einen Cooldown von 7 Tagen.',
        },
        {
            flag: 'githubActionsCooldown',
            en: '**GitHub Actions Cooldown**: Adds or updates `cooldown: default-days: 7` in the `github-actions` block. This prevents Dependabot from opening pull requests for GitHub Actions updates that were recently published, reducing noise from rapid patch releases.',
            de: '**GitHub Actions Cooldown**: Fügt `cooldown: default-days: 7` im `github-actions`-Block hinzu oder aktualisiert diesen. Dadurch werden Pull Requests für kürzlich veröffentlichte GitHub Actions Updates verhindert, was das Rauschen durch schnelle Patch-Releases reduziert.',
        },
        {
            flag: 'npmCooldown',
            en: '**npm Cooldown**: Adds or updates `cooldown: default-days: 7` in the `npm` block. This prevents Dependabot from opening pull requests for npm package updates that were recently published, reducing noise from rapid patch releases.',
            de: '**npm Cooldown**: Fügt `cooldown: default-days: 7` im `npm`-Block hinzu oder aktualisiert diesen. Dadurch werden Pull Requests für kürzlich veröffentlichte npm-Paket-Updates verhindert, was das Rauschen durch schnelle Patch-Releases reduziert.',
        },
        {
            flag: 'reorder',
            en: '**Block Order Normalized**: The update blocks have been reordered so that the `npm` block appears first, followed by `github-actions`, with any other blocks afterwards. This ensures a consistent and predictable structure across all ioBroker adapter repositories.',
            de: '**Block-Reihenfolge normalisiert**: Die Update-Blöcke wurden so umsortiert, dass der `npm`-Block zuerst erscheint, gefolgt von `github-actions`, und alle weiteren Blöcke danach. Dies sorgt für eine konsistente und vorhersehbare Struktur in allen ioBroker Adapter-Repositories.',
        },
        {
            flag: 'blankLines',
            en: '**Blank Line Before Each Block**: Ensures that each `- package-ecosystem:` entry in the `updates` list is preceded by a blank line. This improves readability of the configuration file.',
            de: '**Leerzeile vor jedem Block**: Stellt sicher, dass jedem `- package-ecosystem:`-Eintrag in der `updates`-Liste eine Leerzeile vorangestellt wird. Dies verbessert die Lesbarkeit der Konfigurationsdatei.',
        },
        {
            flag: 'setupNew',
            en: '**New Dependabot Configuration Created**: No `.github/dependabot.yml` was found in this repository. A new configuration has been created with an `npm` block (covering all directories via `**/*`, with a 25 PR limit and `@types/node` semver-major ignore) and a `github-actions` block (with a 15 PR limit and a 7-day cooldown). Both blocks use a randomized monthly cron schedule in the `Europe/Berlin` timezone.',
            de: '**Neue Dependabot-Konfiguration erstellt**: In diesem Repository wurde keine `.github/dependabot.yml` gefunden. Eine neue Konfiguration wurde erstellt mit einem `npm`-Block (der alle Verzeichnisse via `**/*` abdeckt, mit einem PR-Limit von 25 und einer `@types/node` Semver-Major-Ignore-Regel) und einem `github-actions`-Block (mit einem PR-Limit von 15 und einem 7-Tage-Cooldown). Beide Blöcke verwenden einen randomisierten monatlichen Cron-Zeitplan in der Zeitzone `Europe/Berlin`.',
        },
    ];

    const enList = [];
    const deList = [];
    for (const item of items) {
        if (appliedChanges[item.flag]) {
            enList.push(item.en);
            deList.push(item.de);
        }
    }

    const numbered = list => list.map((text, i) => `${i + 1}. ${text}`).join('\n\n');

    let body = fs.readFileSync(bodyFile, 'utf8');
    body = body.replace('{{CHANGES_EN}}', numbered(enList));
    body = body.replace('{{CHANGES_DE}}', numbered(deList));
    fs.writeFileSync(bodyFile, body, 'utf8');
    console.log(`✔️ PR body updated with ${enList.length} applied correction(s)`);
}
