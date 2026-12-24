# Entscheidungen

Neue Einträge oben anfügen. Eine überholte Entscheidung bleibt stehen und verweist auf ihre Nachfolgerin.

## 7. Keine Berechtigungen im Repository (24.12.2026)

`.claude/settings.json` wird nicht angelegt. Welche Befehle ohne Rückfrage laufen, entscheidet jede Person selbst.

## 6. Shopify-Paket ohne Lizenzangabe nicht kopieren (24.12.2026)

`Shopify/liquid-skills` enthält keine Lizenzdatei. Das Repository ist öffentlich, deshalb werden die Dateien nicht übernommen. Das Paket lässt sich von Shopify direkt als Plugin installieren, siehe `SKILLS_INVENTORY.md`. Der eigene Skill `shopify-liquid-expert` enthält nur projektspezifische Regeln.

## 5. Zwei MCP-Server (24.12.2026)

`.mcp.json` enthält `shopify-dev` und `chrome-devtools`, beide mit fester Version und abgeschalteter Nutzungsstatistik. Playwright MCP überschneidet sich mit `chrome-devtools`. Supabase, Vercel und Context7 haben in einem Theme ohne Server und ohne Framework keine Aufgabe.

## 4. Fremde Skills mit festem Stand (24.12.2026)

Skills werden als Kopie mit Commit, Lizenz und Prüfsumme abgelegt. So ändert sich ihr Verhalten nur durch einen sichtbaren Commit. Testfälle der Anbieter werden nicht übernommen.

## 3. Rückschrittsperre statt sofortiger Bereinigung (24.12.2026)

Der Bestand hat 2.340 statische Befunde. Eine Bereinigung in einem Zug würde viele Kerndateien von Dwell ändern. Gezählt wird je Regel und Datei, damit ein neuer Fehler nicht durch einen behobenen verdeckt wird.

## 2. Lokale Simulation für Tests (24.12.2026)

`shopify theme dev` braucht einen Zugang zum Shop und verändert dort ein Entwicklungstheme. Tests sollen ohne Zugang, gefahrlos und in GitHub Actions laufen. Deshalb rendert `tools/theme-sim` die Theme-Dateien mit LiquidJS. Die Simulation ersetzt die Vorschau in Shopify nicht.

## 1. Kein Build-Schritt im Theme (24.12.2026)

Shopify übernimmt die Theme-Ordner direkt. Werkzeuge liegen außerhalb dieser Ordner und erzeugen keine Theme-Dateien.
