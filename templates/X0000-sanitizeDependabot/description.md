Sanitize Dependabot configuration
[German description can be found below](#deutsche-beschreibung) | [Deutsche Beschreibung weiter unten](#deutsche-beschreibung)

## General information 

This PR has been created by iobroker-bot. Please review the changes carefully and merge the PR if review is ok.

Feel free to contact me (@ioBroker-Bot) if you have any questions or feel that a PR is faulty. Please open a issue at repository https://github.com/ioBroker/ioBroker.repochecker to report a faulty PR.

And **THANKS A LOT** for maintaining this adapter from me and all users.
*Let's work together for the best user experience.*

*your*
*ioBroker Check and Service Bot*

@mcm1957 for evidence

## Changes provided by this PR

This PR sanitizes the Dependabot configuration in `.github/dependabot.yml` to ensure correct configuration, improved scheduling, and proper handling of all package ecosystems.

### Problem

ioBroker adapter repositories may be missing a Dependabot configuration entirely, or existing configurations may have one or more of the following issues: monthly schedules that cause high load on GitHub on the first of every month, low PR limits that block updates, missing `github-actions` blocks, missing `@types/node` ignore rules, and multiple fragmented npm blocks that could be consolidated.

### Solution

This PR applied the following corrections to `.github/dependabot.yml`:

{{CHANGES_EN}}

### Benefits

- Reduced load on GitHub infrastructure by distributing Dependabot runs across the month
- Faster workflow execution due to reduced system congestion
- More dependency updates can be processed in parallel
- GitHub Actions workflow dependencies are kept up to date
- Major Node.js type updates are not accidentally bumped by Dependabot
- Cleaner configuration with a single npm block covering all package locations

### Reference

For more information about Dependabot configuration options, see the [GitHub Dependabot Options Reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference).

---

## Deutsche Beschreibung

Diese PR bereinigt die Dependabot-Konfiguration in `.github/dependabot.yml`, um eine korrekte Konfiguration, verbessertes Scheduling und die richtige Behandlung aller Paket-Ökosysteme sicherzustellen.

### Problem

Dependabot-Konfigurationen in ioBroker Adapter-Repositories haben häufig eines oder mehrere der folgenden Probleme: Monatliche Zeitpläne, die am ersten eines jeden Monats eine hohe Last auf GitHub verursachen, zu niedrige PR-Limits, die Updates blockieren, fehlende `github-actions`-Blöcke, fehlende `@types/node`-Ignore-Regeln sowie mehrere fragmentierte npm-Blöcke, die konsolidiert werden könnten.

### Lösung

Diese PR hat die folgenden Korrekturen an `.github/dependabot.yml` durchgeführt:

{{CHANGES_DE}}

### Vorteile

- Reduzierte Last auf die GitHub-Infrastruktur durch Verteilung der Dependabot-Läufe über den Monat
- Schnellere Workflow-Ausführung aufgrund reduzierter Systemauslastung
- Mehr Abhängigkeits-Updates können parallel verarbeitet werden
- GitHub Actions Workflow-Abhängigkeiten werden aktuell gehalten
- Major Node.js Typ-Updates werden nicht versehentlich durch Dependabot aktualisiert
- Sauberere Konfiguration mit einem einzigen npm-Block, der alle Paketstandorte abdeckt

### Referenz

Weitere Informationen zu den Dependabot-Konfigurationsoptionen finden sich in der [GitHub Dependabot Options Reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference).
