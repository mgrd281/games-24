# Gelernt

Aufnehmen, was sich wiederholen könnte. Aufbau: Beobachtung, Ursache, Schutz.

## Browserverlauf vergisst die Produktliste (24.12.2026)

- **Beobachtung:** Nach Filtern und „Zurück“ zeigte die Kollektion weiter die gefilterten Produkte und markierten Filter.
- **Ursache:** `assets/facets.js` schrieb mit `history.pushState` neue Adressen, reagierte aber nicht auf `popstate`.
- **Schutz:** `tests/browser/collection.test.mjs`. Wer `pushState` verwendet, braucht immer auch den Rückweg.

## Ein Test kann aus dem falschen Grund bestehen (24.12.2026)

- **Beobachtung:** Der erste Test zum Nachladen blieb grün, obwohl der Schutz im Code entfernt war.
- **Ursache:** Er ging nur zurück, der Fehler zeigt sich erst beim erneuten Vorwärtsgehen.
- **Schutz:** Nach jedem neuen Test die Änderung absichtlich kaputt machen. Das steht im Skill `regression-prevention`.

## Englischer Quelltext heißt nicht englischer Shop (24.12.2026)

- **Beobachtung:** Eine Prüfung hielt mehrere Seiten für englisch, weil die JSON-Vorlagen englische Texte enthalten.
- **Ursache:** Die deutschen Fassungen liegen in Shopifys Übersetzungen und nicht im Repository.
- **Schutz:** Sprachaussagen nur anhand der echten Shopdaten oder einer Vorschau treffen.

## Simulation und Shop haben verschiedene Einstellungen (24.12.2026)

- **Beobachtung:** Die Simulation zeigt Angaben, die von Shop-Einstellungen abhängen und dort anders ausfallen können.
- **Ursache:** Steuern, Versand und Märkte sind in den Testdaten nur angenommen.
- **Schutz:** Aussagen zu Preisen, Steuern und Versand immer mit den Shop-Einstellungen vergleichen.
