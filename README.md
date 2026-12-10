# Il mio quaderno – Italienisch-Grammatik in 16 Wochen

Eine kleine Lern-App für die italienische Grammatik, von A2 bis B1. In 16 Wochen lernst du alle Zeitformen mit ihren Ausnahmen, mit 10 bis 15 Minuten pro Tag.

Sie läuft komplett im Browser: kein Server, kein Konto, keine Installation. Der Fortschritt wird im Browser gespeichert (localStorage).

## Funktionen

- **Heute**: zeigt automatisch die Lektion des Tages. Montag bis Freitag gibt es eine Lektion, am Samstag einen Wochentest und am Sonntag eine Wiederholung.
- **Lektionen**: Regel, Konjugationstabellen, Ausnahmen und Fallen, Beispiele und 8 bis 12 Übungen mit Sofortkorrektur.
- **Tests**: Wochentests mit 15 Aufgaben, einen Halbzeit-Test (Woche 8) und einen Abschlusstest (Woche 16).
- **Verbtrainer**: endloses Konjugieren. Du wählst die Zeitformen und ob regelmässige oder unregelmässige Verben drankommen.
- **Verbtabellen**: alle Zeitformen von über 80 Verben.
- **Fehlerheft**: Jede falsche Antwort wird gesammelt, bis du sie richtig gelöst hast.
- **Offline-fähig**: Auf dem Handy lässt sich die App zum Home-Bildschirm hinzufügen.
- **Hell und dunkel**: Die App folgt der Einstellung deines Geräts.

## Auf GitHub Pages veröffentlichen

1. Erstelle auf GitHub ein neues Repository, zum Beispiel `italienisch`.
2. Klicke auf **Add file → Upload files** und ziehe **den Inhalt** dieses Ordners hinein. `index.html` muss dabei ganz oben im Repository liegen. Dann klickst du auf **Commit changes**.
3. Öffne **Settings → Pages**. Wähle unter „Build and deployment“ als Source **Deploy from a branch**, als Branch **main** und als Ordner **/ (root)**, dann **Save**.
4. Nach ein bis zwei Minuten ist die App erreichbar unter `https://DEIN-NAME.github.io/italienisch/`.

Lokal testen: `index.html` einfach im Browser öffnen. Der Offline-Modus funktioniert nur über https, also auf GitHub Pages.

## Aufbau

```
index.html            Gerüst und Navigation
css/style.css         Design (Schulheft-Stil, hell/dunkel)
js/verbs.js           Konjugations-Engine: alle Zeitformen, regelmässig und unregelmässig
js/lessons.js         Lehrplan: 16 Wochen mit Regeln, Ausnahmen, Beispielen und Übungen
js/app.js             App-Logik: Ansichten, Übungen, Fehlerheft, Speicher
sw.js                 Offline-Cache
manifest.webmanifest  App-Symbol und Name für den Home-Bildschirm
icons/                App-Symbole
```

## Inhalte erweitern

- **Neues Verb**: In `js/verbs.js` bei den Listen `reg(...)` eintragen, wenn es regelmässig ist. Ein unregelmässiges Verb bekommt eine eigene Zeile mit `irr(...)` und den abweichenden Formen.
- **Neue Übung**: In `js/lessons.js` bei der passenden Lektion unter `q:` ergänzen:
  - Lückentext: `["Ieri ___ (andare) al cinema. (io)", "sono andato|sono andata", "Hinweis"]`. Mehrere richtige Antworten trennst du mit `|`.
  - Auswahl: `{ q: "Frage", o: ["Antwort A", "Antwort B"], a: 1, h: "Hinweis" }`. Bei `a` steht die Nummer der richtigen Antwort, gezählt ab 0.
- Nach einer Änderung in `sw.js` die Versionsnummer `quaderno-v1` erhöhen, damit Handys die neue Fassung laden.

## Fortschritt auf ein anderes Gerät mitnehmen

Unter **Lehrplan → Einstellungen** tippst du auf „Fortschritt kopieren“. Auf dem anderen Gerät fügst du den Text bei „Fortschritt einfügen“ ein.
