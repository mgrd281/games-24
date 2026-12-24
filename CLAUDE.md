@AGENTS.md

## Ergänzung für Claude Code

- Antworten in der Sprache der Anfrage. Dokumentation in diesem Repository auf Deutsch, Skills und Commits auf Englisch.
- In Cloud-Sitzungen ist Chromium vorhanden. Playwright ist auf die dazu passende Version festgelegt, kein weiterer Browser nötig. `chrome-devtools` findet diesen Browser dort nicht von selbst, deshalb für Browserprüfungen die Tests in `tests/browser` verwenden.
- Für Shopdaten den Shopify-Connector mit dem Skill `admin-graphql` verwenden, für Fragen zur Verwaltung `admin-pages`.
- `.claude/settings.json` und Berechtigungen nur ändern, wenn es ausdrücklich beauftragt wurde.
