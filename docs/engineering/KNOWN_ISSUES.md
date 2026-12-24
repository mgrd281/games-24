# Bekannte Mängel im Theme

Nur technische Punkte. Rechtliche, geschäftliche und shopbezogene Punkte gehören nicht in dieses öffentliche Repository. Stand 24.12.2026.

## Offen

| Bereich | Mangel | Fundstelle |
| --- | --- | --- |
| Produktseite | Bei vier oder mehr Plattformen brechen Namen mitten im Wort um | `assets/product-page.css`, Plattformauswahl |
| Produktseite | Überschriften in Empfehlungen und Beschreibung verwenden Newsreader statt Manrope | `snippets/theme-styles-variables.liquid`, `assets/base.css` |
| Produktkarten | Plattform, USK, Verfügbarkeit und Lieferdatum fehlen, Schnellkauf auf dem Handy ebenfalls | `snippets/product-card*.liquid` |
| Plattformen | Nur PS5 und Xbox Series haben eigene Symbole und Zuordnung | `snippets/game-platform-icon.liquid` |
| Kollektion | Weitere Seiten sind ohne JavaScript nicht erreichbar | `snippets/product-grid.liquid`, `sections/main-collection.liquid` |
| Kollektion | Doppelte HTML-IDs in den Filtern | `blocks/filters.liquid` |
| Strukturierte Daten | Organization ist unvollständig, die URL wechselt je Seite | `sections/header.liquid` |
| Strukturierte Daten | Navigationspfad nur auf Produktseiten, Produktschema wird als Text verändert | `snippets/game-product-schema.liquid` |
| Suche | Seite ohne `h1` | `templates/search.json` |
| Pflege | Shop- und Markennamen stehen fest im Code | `blocks/_header-logo.liquid`, `snippets/brand-collection.liquid` |
| Typen | 129 Typfehler, überwiegend in `game-gallery.js`, `game-comparison.js` und `game-article.js` | `tools/check/baseline.json` |
| Barrierefreiheit | `aria-hidden-focus` (Startseite), `scrollable-region-focusable`, `label-content-name-mismatch`, `list` | `tests/browser/a11y-known.json` |
| Leistung | Startseite im Labor mit LCP 4,3 s über dem Ziel von 2,5 s | `docs/engineering/QUALITY_STANDARDS.md` |

## Behoben

| Datum | Mangel | Test |
| --- | --- | --- |
| 24.12.2026 | „Zurück“ nach dem Filtern stellte Liste und Auswahl nicht wieder her | `tests/browser/collection.test.mjs` |
