# JustBaby

Baby-App für Schlaf, Essen, Windeln, Medikamente und Tipps nach Alter.

- `JustBaby.html`: zum Testen im Browser öffnen
- `justbaby.update`: unterschriebene Oberfläche, die sich die Handy-App selbst holt
- `docs/`: Web-App für iPhones, https://xjustsmileee.github.io/JustBaby/ (wird von `html_bauen.py` erzeugt)
- `projekt/`: Quellcode der Android-App

Alle Einträge bleiben auf dem Gerät, außer man wählt selbst einen anderen Ort für Sicherungen. Die Tipps ersetzen keinen ärztlichen Rat.

## Neue Version veröffentlichen

1. Änderungen in `projekt/app/src/main/assets/` machen und `app-version` in `index.html` erhöhen.
2. `python projekt/html_bauen.py` ausführen (braucht den Signaturschlüssel, der nicht in diesem Ordner liegt).
3. Hochladen.
