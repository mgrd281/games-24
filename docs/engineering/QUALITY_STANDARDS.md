# Qualitätsmaßstab

## Automatische Prüfungen

| Prüfung | Befehl | Bricht ab, wenn |
| --- | --- | --- |
| Theme Check von Shopify | `npm run check:static` | eine Regel in einer Datei häufiger verletzt ist als in `tools/check/baseline.json` |
| Typen in JavaScript | `npm run check:static` | ein neuer Typfehler oder ein Syntaxfehler entsteht |
| Skills | `npm run skills:verify` | Aufbau, Verweise oder Prüfsummen nicht stimmen |
| Rendering | `npm run test:unit` | eine Seitenart nicht vollständig rendert, ein Text fehlt oder JSON-LD unlesbar ist |
| Kaufablauf und Filter | `npm run test:browser` | Preis, Variante, Menge, Warenkorb, Filter oder Browserverlauf nicht stimmen |
| Layout | `npm run test:browser` | eine Seite bei 320, 390, 768 oder 1440 px zu breit ist |
| WCAG 2.2 AA mit axe | `npm run test:browser` | ein Verstoß dazukommt, der nicht in `tests/browser/a11y-known.json` steht |

`npm run check` führt alles gleichzeitig aus. GitHub Actions führt dieselben Prüfungen bei jedem Push aus.

## Rückschrittsperre

Der Bestand enthält 2.340 Befunde: 2.162 fehlende Übersetzungen in Sprachen, die der Shop nicht anbietet, 129 Typfehler und 49 Hinweise. Sie sind gezählt, nicht gelöst. Behobene Befunde mit `npm run check:baseline` übernehmen. `--accept-regressions` nur mit Begründung im Commit verwenden.

## Leistung

| Wert | Ziel bei echten Nutzern (75. Perzentil) | Laborersatz |
| --- | --- | --- |
| LCP | höchstens 2,5 s | LCP |
| INP | höchstens 200 ms | TBT |
| CLS | höchstens 0,1 | CLS |

Lighthouse 95 oder mehr ist das Ziel, soweit Shopify und freigegebene Apps es zulassen.

Ausgangswerte vom 24.12.2026, lokale Simulation, mobil, Median aus drei Läufen:

| Seite | Leistung | Barrierefreiheit | Best Practices | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Startseite | 85 | 96 | 100 | 92 | 4,3 s | 0,008 | 18 ms |
| Produkt | 99 | 100 | 100 | 92 | 1,7 s | 0 | 5 ms |
| Kollektion | 99 | 98 | 100 | 92 | 1,7 s | 0,002 | 0 ms |

Diese Zahlen eignen sich nur für Vergleiche auf demselben Rechner. Werte echter Nutzer gibt es erst nach der Eröffnung.

## Grenzen der lokalen Simulation

`tools/theme-sim` rendert die echten Theme-Dateien mit erfundenen Produkten. Nicht enthalten oder nur angedeutet sind:

- Checkout, Zahlungsarten, Express-Knöpfe, Steuern und tatsächliche Versandkosten
- Einwilligung, Tracking, Apps und Kundenkonten
- Preise und Verfügbarkeit im Produktschema (`structured_data`)
- im Shopify-Editor gespeicherte Übersetzungen und echte Shopdaten
- Shopifys Bildserver und CDN

Diese Punkte in der Vorschau eines unveröffentlichten Themes prüfen. Safari und Firefox sowie echte Geräte gehören vor einer Eröffnung dazu.
