# Skills und Werkzeuge

Stand 24.12.2026. Welche Aufgabe welchen Skill lädt, steht in `AGENTS.md`.

## Eigene Skills

| Skill | Aufgabe |
| --- | --- |
| `shopify-liquid-expert` | Änderungen am Theme mit den Regeln dieses Projekts |
| `product-page-optimization` | Produktseiten für Spiele, Konsolen und Zubehör |
| `german-ecommerce-review` | Prüfung nach deutschen und europäischen Regeln, mit Quellen |
| `google-merchant-optimization` | Produktdaten für Google Shopping |
| `automatic-image-optimization` | Bilder vorbereiten und Bildausgabe im Theme prüfen |
| `regression-prevention` | Prüfungen vor Commit und Schutz vor wiederkehrenden Fehlern |

## Übernommene Skills

Commit, Lizenz und Prüfsumme je Skill stehen in `tools/skills/sources.json` und `tools/skills/lock.json`. Lizenztexte liegen in den Skill-Ordnern, soweit die Quelle sie enthält.

| Quelle | Commit | Lizenz | Skills |
| --- | --- | --- | --- |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | `702dac3` | MIT | `accessibility-engineering`, `browser-testing-with-devtools`, `ci-cd-and-automation`, `code-review-and-quality`, `code-simplification`, `debugging-and-error-recovery`, `documentation-and-adrs`, `observability-and-instrumentation`, `performance-optimization`, `security-and-hardening`, `shipping-and-launch`, `spec-driven-development`, `test-driven-development` |
| [obra/superpowers](https://github.com/obra/superpowers) | `522986d` | MIT | `verification-before-completion` |
| [anthropics/skills](https://github.com/anthropics/skills) | `719bc4d` | Apache 2.0 | `frontend-design` |
| [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `18e8440` | MIT laut README | `web-design-guidelines` |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | `52e78c7` | MIT | `ab-testing`, `ai-seo`, `analytics`, `competitor-profiling`, `content-strategy`, `copywriting`, `cro`, `schema`, `seo-audit`, `site-architecture` |

`web-design-guidelines` lädt seine Regeln bei jeder Verwendung aus dem Netz. Dieser Teil hat keinen festen Stand.

## Nicht übernommen

| Quelle | Grund |
| --- | --- |
| ui-ux-pro-max | Schlug im Test einen Stil vor, der `DESIGN.md` widerspricht |
| Shopify-AI-Toolkit | Rund 12 MB, Telemetrie ab Werk aktiv, überschneidet sich mit `shopify-dev` und dem Shopify-Connector |
| Shopify/liquid-skills | Keine Lizenzdatei, daher keine Kopie in diesem öffentlichen Repository. Installation siehe unten |
| Skills für React, Next.js und Vercel | Kommen im Projekt nicht vor |
| openai/skills | Für andere Dienste gedacht oder bereits abgedeckt |
| Übrige superpowers | Doppeln Skills für Tests, Fehlersuche und Planung |
| Übrige marketingskills | Für Softwareabos und Kaltakquise |
| squoosh, quicklink, critical | Squoosh-Pakete werden nicht gepflegt. Vorabladen und Bildformate übernehmen Theme und Shopify |

## Installieren, aktualisieren, zurücknehmen

```sh
npm run skills:install   # holt den Stand aus sources.json
npm run skills:verify    # Aufbau, Verweise, Prüfsummen
```

Zum Aktualisieren die Änderungen der Quelle lesen, den Commit in `sources.json` ändern, installieren, prüfen und den Diff wie Code begutachten. Zurücknehmen mit `git revert`.

## Wahlweise, von jeder Person selbst einzurichten

- Liquid-Skills von Shopify: in Claude Code `/plugin marketplace add Shopify/liquid-skills`, dann `/plugin install liquid-skills@liquid-skills`.
- Falls Beschreibungen der Skills abgeschnitten werden: `"skillListingBudgetFraction": 0.03` in den eigenen Einstellungen von Claude Code.

## MCP-Server

| Server | Version | Zugang | Geprüft mit |
| --- | --- | --- | --- |
| `shopify-dev` | 1.19.8 | keiner | `npm run mcp:check`, Suche in der Dokumentation |
| `chrome-devtools` | 1.17.0 | keiner, benötigt Chrome | `npm run mcp:check`, Seite geöffnet und gelesen |

## Dienste mit eigenem Zugang

Zugänge gehören in den persönlichen Connector oder in die Umgebung, nie in dieses Repository.

| Dienst | Benötigt |
| --- | --- |
| Shopify | Shopify-Connector im eigenen Konto |
| Google Search Console, Analytics 4, Merchant Center | Google-Anmeldung im Connector mit Zugriff auf die jeweilige Property |
| Ahrefs | Bezahlter Tarif mit API-Zugriff |
| Semrush | `SEMRUSH_API_KEY`, kostenpflichtig |
| DataForSEO | `DATAFORSEO_LOGIN` und `DATAFORSEO_PASSWORD`, kostenpflichtig |
| PageSpeed Insights | `PAGESPEED_API_KEY`. Für `npm run perf` nicht nötig |
| Vorschau-Theme in GitHub Actions | `SHOPIFY_CLI_THEME_TOKEN` und `SHOPIFY_FLAG_STORE` als GitHub-Secrets |
