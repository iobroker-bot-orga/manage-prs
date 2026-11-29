Update @iobroker/testing / @iobroker/legacy-testing dependencies

[German description can be found below](#deutsche-beschreibung)  
[Deutsche Beschreibung weiter unten](#deutsche-beschreibung)

> [!IMPORTANT]
> **Please examine this PR carefully.** It is the responsibility of the developer to ensure that the applied changes are valid for this specific environment. This PR should only be merged if the standard tests pass without errors.

## General information

This PR has been created by iobroker-bot. Please review the changes carefully and merge the PR if the review is ok.

Feel free to contact me (@ioBroker-Bot) if you have any questions or feel that a PR is faulty. Please open an issue at repository https://github.com/ioBroker/ioBroker.repochecker to report a faulty PR.

And **THANKS A LOT** for maintaining this adapter from me and all users.
*Let's work together for the best user experience.*

*your*
*ioBroker Check and Service Bot*

@mcm1957 for evidence

## Changes provided by this PR

This PR updates the following `devDependencies` in `package.json`:

__UPDATES_TABLE_EN__

A dependency is only updated if it already exists and specifies a version older than the target. No new dependency is added if none is present. If a dependency was changed, `package-lock.json` has been updated accordingly.

### Background

Older releases of `@iobroker/testing` and `@iobroker/legacy-testing` are no longer functional. They depend on internal APIs and test infrastructure that has changed in recent ioBroker releases. Using outdated versions causes test failures and prevents adapter CI pipelines from working correctly.

Updating to the specified target versions ensures compatibility with current ioBroker infrastructure and restores proper test execution.

---

# Deutsche Beschreibung

> [!IMPORTANT]
> **Bitte diesen PR sorgfältig prüfen.** Es liegt in der Verantwortung der entwickelnden Person, sicherzustellen, dass die angewendeten Änderungen für diese spezielle Umgebung gültig sind. Der PR sollte nur zusammengeführt werden, wenn die Standardtests fehlerfrei durchlaufen.

## Allgemeine Informationen

Dieser PR wurde von iobroker-bot erstellt. Bitte die Änderungen sorgfältig prüfen und den PR bei erfolgreicher Prüfung mergen.

Bei Fragen oder falls ein PR fehlerhaft erscheint, bitte mich (@ioBroker-Bot) kontaktieren. Bitte ein Issue im Repository https://github.com/ioBroker/ioBroker.repochecker öffnen, um einen fehlerhaften PR zu melden.

Und **VIELEN DANK** für die Pflege dieses Adapters von mir und allen Nutzern.
*Gemeinsam für die beste Benutzererfahrung arbeiten.*

*Euer*
*ioBroker Check and Service Bot*

@mcm1957 zur Kenntnisnahme

## Durch diesen PR bereitgestellte Änderungen

Dieser PR aktualisiert folgende `devDependencies` in der `package.json`:

__UPDATES_TABLE_DE__

Eine Abhängigkeit wird nur aktualisiert, wenn sie bereits vorhanden ist und eine ältere Version als die Zielversion angibt. Es wird keine neue Abhängigkeit hinzugefügt, falls aktuell keine vorhanden ist. Falls eine Abhängigkeit geändert wurde, wurde `package-lock.json` entsprechend aktualisiert.

### Hintergrund

Ältere Versionen von `@iobroker/testing` und `@iobroker/legacy-testing` funktionieren nicht mehr korrekt. Sie sind von internen APIs und Testinfrastrukturen abhängig, die sich in neueren ioBroker-Versionen geändert haben. Die Verwendung veralteter Versionen führt zu Testfehlern und verhindert, dass CI-Pipelines von Adaptern ordnungsgemäß funktionieren.

Die Aktualisierung auf die angegebenen Zielversionen stellt die Kompatibilität mit der aktuellen ioBroker-Infrastruktur sicher und stellt die korrekte Testausführung wieder her.
