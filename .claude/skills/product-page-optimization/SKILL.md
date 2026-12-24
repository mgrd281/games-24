---
name: product-page-optimization
description: Improve or review game, console and accessory product pages in this shop. Use when working on platform and edition choice, price and delivery information, USK ratings, "Code in der Box" notices, preorders, product descriptions, cross-selling or the mobile buy area.
---

# Product Page Optimization

## Purpose

Help a buyer answer five questions without scrolling back and forth: Does it run on my console? What exactly is in the box? What do I pay in total? When does it arrive? May I buy it at my age?

## Activation Conditions

- Work on `sections/product-information.liquid`, `assets/product-*.{js,css}`, `snippets/game-*`, `snippets/product-delivery.liquid` or product cards.
- Creating or reviewing product data for a game, console, accessory or credit card.
- For general conversion theory use `cro`, for wording use `copywriting`. This skill adds the rules for games.

## Required Context

1. `DESIGN.md`: "Produktbilder und Artikelbeschreibung", "Lieferzeit auf der Produktseite", "Automatische Produktzuordnung".
2. The product's real data. Never judge a page from placeholder products alone.
3. `german-ecommerce-review` for every change to price, tax, delivery, rating or withdrawal texts.

## Workflow

1. Write down what the product is: game on disc, code in a box, download code, console, accessory or credit. The buying information depends on it.
2. Check the data first: vendor, category, platform option, variant image, EAN in `barcode`, SKU, `custom.game_profile`, `custom.code_in_box`, `custom.versand_ab`.
3. Read the page as a buyer at 390 px. Note each of the five questions that is not answered before the buy button.
4. Fix data gaps in the shop data, not with text in the theme. Propose shop changes to the user and wait for approval.
5. Fix theme gaps with the smallest change to the existing components.
6. Compare screenshots before and after at 390 px and 1280 px.

## Best Practices

- Platform is a variant option with one consistent spelling. Edition is a second option, not part of the platform value.
- "Code in der Box" appears next to the price: a buyer who expects a disc must see it before adding to the cart.
- Preorders show the confirmed shipping date. Without a confirmed date, say so instead of estimating.
- Name the delivery cost for Germany on the page and link the delivery terms.
- Recommend only products that fit the selected platform and are in stock.
- Show ratings only from real, verifiable reviews.

## Common Mistakes

- Countdown timers, invented stock levels or visitor counts. They mislead buyers and are unlawful in Germany.
- Two spellings of the rating on one page, such as "USK 18" and "USK ab 18".
- The console name only in the title, so filters and variant images cannot use it.
- A cover of the wrong platform after switching the variant.
- A crossed-out price without the lowest price of the last 30 days.

## Validation Rules

- Price, availability, image and form ID belong to the selected variant after every switch.
- The buy button stays locked while a new variant is loading or failed to load.
- A product with price 0 or without a confirmed price must not be purchasable.
- The title is unique, begins with the game's name and contains no advertising phrases.

## Quality Checklist

- [ ] All five buyer questions are answered above or directly beside the buy button
- [ ] Rating, contents and preorder date are readable text, not only part of an image
- [ ] The mobile buy bar shows the selected platform and price
- [ ] Long German titles wrap without cutting words at 320 px
- [ ] Sold-out variants are named in words, not only greyed out
- [ ] Description headings follow each other in order

## Acceptance Criteria

`tests/browser/purchase.test.mjs` passes, the before and after screenshots show the intended difference, and no statement on the page lacks a source in the product data or shop settings.

## Output Format

A table with question, current state, change and evidence, followed by changed files and a separate list of shop data the user has to supply.

## Examples

- Game with a code: `custom.code_in_box` is true, the notice reads "Downloadcode in der Box, keine Disc", and the withdrawal text is reviewed for digital content.
- Accessory for one console: platform tag set, no artificial platform option, compatible games linked.

## Failure Handling

- Missing data: list the exact field and variant. Do not fill in EANs, release dates, ratings or languages from memory.
- Conflicting data between title and variant: stop and ask which one is right, because the buyer would receive the wrong version.
- A change helps one device and hurts another: keep the mobile version working first and show the user both.

## Verification Methods

- `npm run test:browser`
- `npm run sim` with `/products/grand-game-vi` (code in a box), `/products/legendenliga-27` (15 variants), `/products/sternenreise-ps5` (preorder), `/products/zelda-aequivalent` (sold out)
- Shopify preview for real descriptions, payment buttons and structured data
