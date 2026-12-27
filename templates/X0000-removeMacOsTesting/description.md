Temporarily disable testing on macOS

[German description can be found below](#deutsche-beschreibung)
[Deutsche Beschreibung befindet sich weiter unten](#deutsche-beschreibung)

## General information

This PR has been created by iobroker-bot. Please review the changes carefully and merge the PR if the review is ok.

Feel free to contact me (@ioBroker-Bot) if you have any questions or feel that a PR is faulty. Please open an issue at repository https://github.com/ioBroker/ioBroker.repochecker to report a faulty PR.

And **THANKS A LOT** for maintaining this adapter from me and all users.
*Let's work together for the best user experience.*

*your*
*ioBroker Check and Service Bot*

@mcm1957 for evidence

## Changes provided by this PR

Testing with macOS can be temporarily disabled due to current problems with the GitHub macOS runners.

This PR removes `macos-latest` from the `os` matrix of job `adapter-tests` in `.github/workflows/test-and-release.yml`. The workflow is not changed otherwise.

macOS testing can be re-enabled as soon as the GitHub runner problems are solved.

---

## Deutsche Beschreibung

## Tests unter macOS vorübergehend deaktivieren

## Allgemeine Informationen

Dieser PR wurde durch iobroker-bot erstellt. Bitte die Änderungen sorgfältig überprüfen und den PR nach erfolgreicher Prüfung zusammenführen.

Bei Fragen oder wenn ein PR fehlerhaft erscheint, kann gerne Kontakt mit mir (@ioBroker-Bot) aufgenommen werden. Bitte ein Issue im Repository https://github.com/ioBroker/ioBroker.repochecker öffnen, um einen fehlerhaften PR zu melden.

Und **VIELEN DANK** für die Wartung dieses Adapters von mir und allen Nutzern.
*Gemeinsam für das beste Nutzererlebnis arbeiten.*

*Euer*
*ioBroker Check and Service Bot*

@mcm1957 zum Nachweis

## Durch diesen PR bereitgestellte Änderungen

Aufgrund aktueller Probleme mit den GitHub macOS-Runnern können Tests unter macOS vorübergehend deaktiviert werden.

Dieser PR entfernt `macos-latest` aus der `os`-Matrix des Jobs `adapter-tests` in `.github/workflows/test-and-release.yml`. Der Workflow wird ansonsten nicht verändert.

Die Tests unter macOS können wieder aktiviert werden, sobald die Probleme mit den GitHub-Runnern behoben sind.
