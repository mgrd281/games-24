---
name: german-ecommerce-review
description: Check shop pages, texts, prices and processes against German and EU rules for selling games, consoles and accessories online. Use for Impressum, AGB, Widerruf, Datenschutz, cookies, price and tax notes, delivery times, discounts, USK ratings, product safety, batteries, packaging or newsletter changes.
---

# German Ecommerce Review

## Purpose

Find missing or contradictory legal information before customers, competitors or authorities do. The result is a prepared checklist with sources, not legal advice. Final texts need a lawyer or a legal text service.

## Activation Conditions

- A change to prices, taxes, shipping, discounts, legal pages, forms, tracking, product safety or age ratings.
- A new market, product type or payment method.
- A launch review.

## Required Context

Ask the owner once and record the answers without personal data:

1. Regular VAT or small business rule (§ 19 UStG)?
2. Which products: disc, code in a box, download code, hardware, own imports?
3. Countries supplied, and who pays for returns?
4. How age verification and delivery of USK 18 games work.
5. Number of employees and annual turnover, relevant for the BFSG exemption.

## Workflow

1. Separate what the theme prints, what Shopify prints and what is only stored in the shop settings. Check the live page, not only the code.
2. Go through the table below. Open the linked source when a point matters for the decision, because rules and dates change.
3. For each point record: fulfilled, missing, contradictory or not checked, each with evidence.
4. Compare the same statement everywhere: delivery time, shipping cost, return cost and shop name often differ between product page, legal page, cart and checkout.
5. Prepare the change. Legal texts and shop settings only after the owner approved them.

| Topic | Look for | Source |
| --- | --- | --- |
| Provider details | Complete Impressum, reachable from every page | [§ 5 DDG](https://www.buzer.de/5_DDG.htm) |
| Total price | Price including VAT, note on tax and shipping near the price | [§ 6 PAngV](https://www.buzer.de/6_Preisangabenverordnung.htm) |
| Discounts | Lowest price of the last 30 days | [§ 11 PAngV](https://www.buzer.de/11_Preisangabenverordnung.htm) |
| Order button | Summary directly before an unambiguous button | [§ 312j BGB](https://www.gesetze-im-internet.de/bgb/__312j.html) |
| Withdrawal | Complete instruction, exceptions fit the product type | [§ 312g BGB](https://www.gesetze-im-internet.de/bgb/__312g.html), [§ 356 BGB](https://www.gesetze-im-internet.de/bgb/__356.html) |
| Withdrawal button | Function to withdraw from the contract online, since 19.06.2026 | [§ 356a BGB](https://www.gesetze-im-internet.de/bgb/__356a.html) |
| Statutory warranty | Harmonised EU notice, since 27.09.2026 | [EU 2025/1960](https://eur-lex.europa.eu/eli/reg_impl/2025/1960/oj) |
| Product safety | Manufacturer, address, contact, responsible person in the EU, warnings | [GPSR, Art. 19](https://eur-lex.europa.eu/eli/reg/2023/988/oj) |
| Age rating | Rating visible, USK 18 only with verified age at order and delivery | [§ 12 JuSchG](https://www.buzer.de/12_JuSchG.htm), [guidance of the federal states](https://www.ms.niedersachsen.de/download/62657) |
| Tracking | No optional storage or scripts before consent | [§ 25 TDDDG](https://www.buzer.de/25_TDDDG.htm) |
| Newsletter | Consent, confirmation mail, withdrawal, link to the privacy policy | [§ 7 UWG](https://www.buzer.de/7_UWG.htm) |
| Accessibility | Applies unless the exemption for micro-enterprises is confirmed | [§ 3 BFSG](https://www.gesetze-im-internet.de/bfsg/__3.html) |
| Batteries | Information for controllers, headsets and consoles | [§ 24 BattDG](https://www.buzer.de/24_BattDG.htm) |
| Packaging | Registration, and rules of every other country supplied | [LUCID](https://www.verpackungsregister.org/ppwr/versand-und-onlinehandel) |

## Best Practices

- Quote the exact text from the page and the place it appears.
- Phrase uncertain points as a question for the legal adviser.
- "Code in der Box" combines a physical item with digital content. Have the withdrawal text for it reviewed separately.
- Use "Lieferzeit" with a clear range and state from when it counts.

## Common Mistakes

- Assuming a legal page is visible because the file or draft exists.
- Copying texts from another shop or generating missing company details.
- A tax note in the theme that does not match the tax settings in Shopify.
- Checking a cookie banner from outside the EU and drawing conclusions for Germany.
- Repeating a rule from memory without opening its source.

## Validation Rules

- Never invent company data, registration numbers, addresses, tax status or a legal opinion.
- Never put the owner's personal data into this public repository, a skill or a test.
- Mark every statement as confirmed, risk or not checked.
- Every reported legal point has a source and the date it was read.

## Quality Checklist

- [ ] Legal pages are published, linked in the footer and complete
- [ ] No placeholders remain
- [ ] Product page, cart, checkout and legal pages agree
- [ ] All supplied countries were considered
- [ ] Open decisions are listed for the owner

## Acceptance Criteria

Each row of the table has a status with evidence or a reason why it could not be checked, and no text was published without the owner's approval.

## Output Format

| Topic | Status | Evidence | Source, read on | Next step | Decision needed |
| --- | --- | --- | --- | --- | --- |

Answer the owner in their language. Keep German legal terms in German.

## Examples

- "Free shipping" badge planned: check the actual shipping rates for Germany first, then the wording and its conditions, then the cart threshold.
- Discount from 79,99 € to 69,99 €: find the lowest price of the last 30 days. Without that history, do not show a crossed-out price.

## Failure Handling

- A source is unreachable: name the point as not checked. Do not replace it with memory.
- The checkout or consent banner cannot be opened: list the exact screenshots needed from the owner.
- The owner wants to open despite an open point: explain the consequence once, record the decision, and do not declare the shop compliant.

## Verification Methods

- Open each page as a visitor in a private window, ideally with a German connection
- Search the rendered page for placeholders such as "[", "TODO", "Muster" and "XXX"
- Read settings through the Shopify connector without changing them
