# Games 24

Games 24 richtet sich an Menschen, die Konsolenspiele auf Deutsch vergleichen und kaufen. Die Gestaltung wirkt ruhig, präzise und verlässlich. **Die Cover liefern die Farbe, Schwarz und Weiß lenken den Blick auf Spieltitel, Plattform, Preis und Kaufaktion.**

## Farben

Die Farbpalette im Shopify-Editor steuert das gesamte Theme. `snippets/color-palette.liquid` stellt dieselben Werte für die Games-24-Komponenten bereit. Bei Änderungen auch das Preset Dwell prüfen.

| Farbe | Wert | CSS-Variable | Verwendung |
| --- | --- | --- | --- |
| Weiß | `#FFFFFF` | `--g24-paper` | Seitenfläche, inverse Schrift, zweite Aktion |
| Schwarz | `#000000` | `--g24-ink` | Titel, Preis, Hauptaktion, Auswahl, Footerfläche |
| Anthrazit | `#262626` | `--g24-strong` | Hauptaktion bei Hover, niedriger Bestand mit weißem Text |
| Dunkelgrau | `#434343` | `--g24-secondary` | Zusatzinformationen auf Weiß, Trennlinien im Footer |
| Hellgrau | `#D9D9D9` | `--g24-divider` | Feine Linien, gesperrte Aktionen, Zusatztext im Footer |
| Mittelgrau | `#858585` | `--g24-control` | Rahmen von Feldern, Radiobuttons und Schaltern |
| Lichtgrau | `#F5F5F5` | `--g24-surface` | Galerie, aktuelle Auswahl, dezente Hintergründe |

Für normalen Text mindestens 4,5 zu 1 Kontrast einhalten, für Bedienelemente mindestens 3 zu 1. Mittelgrau auf Weiß nur für grafische Elemente verwenden. Die Ziffern im großen Footer-Schriftzug sind in `#ADADAD` abgesetzt.

## Schrift und Aufbau

- Produktseite und Footer verwenden Manrope mit system-ui und sans-serif als Ersatz. Spieltitel 31–50 px, Gewicht 800, Zeilenhöhe 1,08 und Laufweite −0,059 em. Preise 28–36 px, 700, 1,35 und −0,045 em mit Tabellenziffern.
- Beschriftungen und Fließtext in Manrope 14–16 px, Gewicht 400–650, Zeilenhöhe 1,4–1,6 und normale Laufweite. Im übrigen Dwell-Layout bleiben Newsreader (serif, 400 für Fließtext und 300 für Überschriften) und Red Hat Display (sans-serif, 500 für Akzente) aus dem Editor erhalten.
- Produktseite und Footer bis 80 rem Inhalt zentrieren. Außenabstand aus dem Theme übernehmen. Zusammengehörige Angaben mit 8–12 px Abstand gruppieren. Zwischen eigenständigen Abschnitten 36–66 px einplanen.
- Auf schmalen Geräten folgen Kaufoptionen direkt auf die Galerie. Auf breiten Bildschirmen stehen beide nebeneinander. Die Artikelbeschreibung und der Versionsvergleich bleiben darunter.

## Komponenten

- Navigation und Symbole übernehmen die Textfarbe. Die Suche und der Warenkorb verwenden dieselben Feldrahmen wie das Kontaktformular.
- Kaufaktion schwarz mit weißer Schrift, zweite Aktion weiß mit schwarzer Kontur. Auf der Produktseite 54 px Höhe und 13 px Eckenradius. Shopify-Zahlungsmarken in ihrer Originaldarstellung belassen.
- Plattformen mit 11 px Eckenradius, klarer Kontur und Häkchen für die aktuelle Auswahl. Verfügbarkeit und Fehler immer in Worten ausdrücken. Tastaturfokus deutlich markieren.
- Kollektionen und Produktkarten verwenden neutrale Flächen, vollständige Cover und gut lesbare Preise. Originalbilder, Markenlogos und echte Farbmuster behalten ihre Farben. Nur die SVG-Platzhalter von Shopify in Graustufen darstellen. Farbige Verläufe und großflächige Schatten vermeiden.
- Produktkarten nennen unter dem Preis die Plattform in Dunkelgrau, 14 px. Sie stammt aus der Option „Plattform“, sonst aus den Plattform-Tags. Ohne Angabe entfällt die Zeile.
- Im Footer trennen feine Linien Newsletter, Navigation, Service und Rechtliches. Bewegung auf kurze Rückmeldungen an Bedienelementen beschränken und reduzierte Bewegung respektieren.

## Produktbilder und Artikelbeschreibung

- Die Galerie zeigt ausschließlich die unter „Medien“ gespeicherten Shopify-Produktmedien. Bei einer zugeordneten Variantenansicht hat diese Vorrang. Keine Bilder aus dem Beschreibungstext in die Galerie kopieren.
- Unter 750 px reicht die hellgraue Bildfläche bis an beide Bildschirmränder. Cover vollständig zeigen und die oberen Ecken für den Link zur Kollektion und die Teilen-Funktion freihalten. Nur bei mehreren Bildern die Bildnummer und die Pfeile einblenden. Bei einem Wechsel ins Querformat bleibt das ausgewählte Bild erhalten.
- Die vollständige „Artikelbeschreibung“ einschließlich Stichpunkten, Geschichte, Spieldetails und Fragen im Shopify-Feld „Beschreibung“ pflegen. Das Theme übernimmt `product.description` direkt. Eigene Absätze und Bilder bleiben im Text.
- Bei Spielen mit `custom.game_profile` die Klassen der Abschnitte im HTML-Editor beibehalten. Das Theme verschiebt `.game-article__extra` mit der Überschrift `h3` in den aufklappbaren Bereich. Es ordnet `.game-article__steps`, `.game-article__faq` und `.game-article__play` den passenden Bereichen zu. Ohne diese Struktur oder ohne JavaScript ist die Beschreibung in der Reihenfolge des Editors lesbar.
- Beim Variantenwechsel nur die zugehörigen Angaben und Empfehlungen aktualisieren. Produkttexte und Produktfotos gehören nicht in die Theme-Dateien.
- „Passend dazu“ steht vor der Artikelbeschreibung. Im Shop erscheinen nur zur aktuellen Plattform passende, verfügbare Produkte mit positivem Preis. Entwürfe dürfen ausschließlich in der Vorschau als solche erscheinen. Ohne Produktfoto bleibt die Zeile textbasiert.
- Als Markenlogo zuerst `custom.brand_logo` des Produkts, dann das gleichnamige Feld der passenden Markenkollektion verwenden. Das vorhandene Rockstar-Logo teilen sich Marken- und Produktseite. Ohne passendes Logo nur den Namen zeigen.
- Auf dem Smartphone bleibt nach dem Scrollen der Kaufbereich mit Preis und aktueller Auswahl erreichbar. Antippen der Zusammenfassung führt zurück zu den Optionen. Bei mehreren Stück den Preis als Stückpreis kennzeichnen.
- „Zahlung & Rückgabe“ unter den Kaufaktionen zeigt die von Shopify aktivierten Zahlungsarten. Nur verfügbare Richtlinien und veröffentlichte Seiten verlinken. Für Rückfragen zum Widerruf auf die Kontaktseite oder die Shop-E-Mail verweisen.
- Eine Artikelnummer erscheint nur bei ausgefüllter Varianten-SKU. Interne Shopify-IDs nicht als Artikelnummer verwenden.
- Nach einem Plattformwechsel die Kaufaktionen erst freigeben, wenn die ausgewählten Optionen, das Produkt und die Varianten-ID im Formular mit der Antwort von Shopify übereinstimmen. Bei einem Netzwerkfehler bleiben beide Warenkorb-Schaltflächen und der Direktkauf gesperrt. „Erneut versuchen“ prüft dieselbe Auswahl erneut.

## Links und Tastaturfokus

- Links und als Links gestaltete Schaltflächen im gesamten Shop ohne Unterstreichung darstellen. Das gilt auch bei `:hover` und `:focus-visible`, für verschachtelte Beschriftungen und für neue Komponenten. Keine Unterstreichungen mit Rahmen oder Pseudoelementen nachbilden.
- Links im Fließtext durch höhere Schriftstärke hervorheben. Beim Überfahren die Textfarbe oder den Hintergrund dezent ändern. Den sichtbaren Fokusrahmen für die Tastatur beibehalten.
- Bei Änderungen die Links in der Beschreibung, „Artikelbeschreibung“ und „Versionen vergleichen“ sowie die Navigation und den Footer mit Maus und Tabulatortaste prüfen.

## Lieferzeit auf der Produktseite

- Den Block für Lieferform und Versand zwischen Variantenauswahl und Kaufaktionen platzieren. Die Lieferzeiten in `snippets/product-delivery.liquid` mit der Seite „Versand und Lieferung“ abgleichen. Werktage sind Montag bis Freitag, außer an Feiertagen am Versand- oder Lieferort.
- Bei bestätigtem Bestand und Lieferung innerhalb Deutschlands berechnet `assets/product-delivery.js` aus 1–2 Werktagen einen ungefähren Lieferzeitraum. Grundlage ist der aktuelle Tag in Berlin. Bei möglichen regionalen Feiertagen, veralteter Seite oder deaktiviertem JavaScript bleibt die Dauer in Werktagen sichtbar.
- Die Beträge im Versandblock in Eurocent eintragen (390 für Deutschland und 899 für das übrige Europa). Nach Tarifänderungen mit den Versandprofilen in Shopify abgleichen oder die Anzeige deaktivieren. Die Anzeige allein ändert den Checkout nicht.
- Den optionalen Steuerhinweis im Preisblock erst nach Klärung der steuerlichen Behandlung ausfüllen. Weist Shopify bereits enthaltene Steuern aus, hat dieser automatische Hinweis Vorrang.
- Das Produktmetafeld `custom.code_in_box` steuert den aufklappbaren Hinweis zur Box über der Lieferzeit. Für jede Plattform das passende Titelbild in Shopify der jeweiligen Variante zuordnen. Nur plattformübergreifende Bilder ohne Variantenzuordnung lassen.
- Für Vorbestellungen das Tag `Vorbestellung` verwenden. Ein bestätigtes zukünftiges Versanddatum im Datumsfeld `custom.versand_ab` der Variante oder des Produkts hinterlegen. Die Variante hat Vorrang. Nach Versandstart das Tag entfernen, sobald der Artikel regulär lieferbar ist.

## Markenseiten

- Der Markenname über dem Produkttitel, das Logo und der gleichnamige Herausgeber in den Spieldetails führen zur selben Produktliste. Nur bei exakter Übereinstimmung von Herausgeber und Marke verlinken.
- Für eine eigene Markenseite eine automatische Kollektion mit der Bedingung „Anbieter ist gleich Markenname“ anlegen. Den Handle aus `marke-` und dem von Shopify normalisierten Namen bilden, etwa `marke-rockstar-games`. Die Vorlage `collection.brand` verwenden und die Kollektion im Onlineshop veröffentlichen.
- Bei abweichendem Kollektionstitel enthält das Kollektionsmetafeld `custom.brand_vendor` (einzeiliger Text) den genauen Anbieternamen, etwa „PlayStation“ für „Marke PlayStation“. Nur bei passender Vorlage und übereinstimmendem Namen wird die eigene Kollektion verwendet.
- Für neue Anbieter verwendet das Theme automatisch die Shopify-Anbieterübersicht mit der Vorlage `brand`. Sie benötigt mindestens ein veröffentlichtes Produkt. Plattformkollektionen wie `playstation` können mehrere Anbieter enthalten. Produktentwürfe bleiben im Shop unsichtbar.
- Das Kollektionsbild bildet den breiten Seitenkopf. Motive mit Platz für den Markennamen links und auf dem Smartphone unten wählen. Für Rockstar Games dient bei fehlendem Kollektionsbild die vorhandene Shopify-Datei `games24-vice-city.webp` als Ersatz.
- Die Filter stammen aus Shopify Search & Discovery. Auf schmalen Bildschirmen öffnen sie sich zusammen mit der Sortierung. Nur bei einer komplett leeren Kollektion sind die Bedienelemente ausgeblendet. Bei null Treffern nach dem Filtern muss das Zurücksetzen möglich bleiben.

## Automatische Produktzuordnung

- **Anbieter** einheitlich schreiben. Er bestimmt die Marke, unabhängig von der unterstützten Plattform.
- **Produktkategorie** möglichst genau wählen. Die automatischen Kollektionen akzeptieren die passende Shopify-Kategorie einschließlich Unterkategorien oder den bisherigen Produkttyp. „PC- & Videospiele“ umfasst physische und digitale Spiele. „Zubehör für Videospielkonsolen“ und „Gaming-Headsets“ gehören zum Gaming-Zubehör. Controller, Gaming-Headsets und Ladestationen haben zusätzlich eigene Kollektionen.
- **Plattform** bei mehreren Ausführungen als Variantenoption pflegen. Bei Zubehör mit fester Kompatibilität passende Tags wie `PS5`, `Xbox Series X|S`, `Nintendo Switch` oder `PC` setzen. Die Plattformkollektionen erkennen Tags oder Variantentitel. Ein Plattform-Tag erzeugt keine Variantenoption.
- **Filter** werden für den gesamten Trefferbestand von Shopify bereitgestellt. Optionsfilter verwenden die exakte Optionsbezeichnung, Metafeldfilter die gepflegten Werte. Die Verfügbarkeit der Filter hängt von der Shop-Konfiguration und den Produkten ab. Keine fest verdrahteten Filterwerte oder clientseitige Filterung einer einzelnen Ergebnisseite.
