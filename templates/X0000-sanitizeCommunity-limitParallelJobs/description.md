Limit parallel jobs of adapter-tests to 3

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

The number of jobs of the matrix of job `adapter-tests` running in parallel is limited to 3 to reduce the load on the GitHub runners.

This PR adds `max-parallel: 3` to `strategy` of job `adapter-tests` in `.github/workflows/test-and-release.yml`. An already existing larger `max-parallel` value is lowered to 3. The workflow is not changed otherwise.

---

## Deutsche Beschreibung

## Parallele Jobs von adapter-tests auf 3 begrenzen

## Allgemeine Informationen

Dieser PR wurde durch iobroker-bot erstellt. Bitte die Änderungen sorgfältig überprüfen und den PR nach erfolgreicher Prüfung zusammenführen.

Bei Fragen oder wenn ein PR fehlerhaft erscheint, kann gerne Kontakt mit mir (@ioBroker-Bot) aufgenommen werden. Bitte ein Issue im Repository https://github.com/ioBroker/ioBroker.repochecker öffnen, um einen fehlerhaften PR zu melden.

Und **VIELEN DANK** für die Wartung dieses Adapters von mir und allen Nutzern.
*Gemeinsam für das beste Nutzererlebnis arbeiten.*

*Euer*
*ioBroker Check and Service Bot*

@mcm1957 zum Nachweis

## Durch diesen PR bereitgestellte Änderungen

Die Anzahl der parallel ausgeführten Jobs der Matrix des Jobs `adapter-tests` wird auf 3 begrenzt, um die Last auf den GitHub-Runnern zu reduzieren.

Dieser PR fügt `max-parallel: 3` in `strategy` des Jobs `adapter-tests` in `.github/workflows/test-and-release.yml` hinzu. Ein bereits vorhandener größerer `max-parallel`-Wert wird auf 3 reduziert. Der Workflow wird ansonsten nicht verändert.
