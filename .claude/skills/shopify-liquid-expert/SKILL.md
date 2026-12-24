---
name: shopify-liquid-expert
description: Work on this repository's Shopify theme (Dwell with the Games 24 components). Use for any change to .liquid files, section or block schemas, JSON templates, locales, theme CSS or theme JavaScript, and for questions about how this theme renders.
---

# Shopify Liquid Expert

## Purpose

Change this theme without breaking Dwell's section rendering, the shared purchase flow or the merchant's settings. General Liquid syntax is assumed. This skill holds what is specific to this theme.

## Activation Conditions

- A file in `assets/`, `blocks/`, `config/`, `layout/`, `locales/`, `sections/`, `snippets/` or `templates/` is read for a change.
- A question about theme behaviour, editor settings, translations or the Section Rendering API.
- Not for shop data (products, prices, shipping). Use the Shopify connector and its `admin-graphql` skill for those, read-only unless the user approved a change.

## Required Context

1. `DESIGN.md` for the part you change. It is binding for appearance and for product data conventions.
2. The `{% doc %}` header of every snippet you call or edit.
3. `docs/engineering/KNOWN_ISSUES.md`, so an old defect is not mistaken for a new one.
4. Shopify's current documentation through the `shopify-dev` MCP server when a filter, object or schema type is unfamiliar.

## Workflow

1. Find every caller before editing: `grep -rn "render 'name'"`, `"type": "name"` in `templates/` and `sections/*.json`, and `@theme/name` in `assets/`.
2. Decide the layer. Editable by the merchant: section or block with `{% schema %}`. Reused markup: snippet with `{% doc %}`. Behaviour: a module in `assets/` that extends `Component` from `@theme/component`.
3. Prefer the Games 24 files (`game-*`, `product-page.css`, `product-delivery`, `product-service`) over Dwell core files. Each edit to a core file makes the next Dwell update harder, so keep it small and note it in the commit.
4. Add texts to `locales/de.json` and `locales/en.default.json` together. Schema labels go to `de.schema.json` and `en.default.schema.json`.
5. For JavaScript that updates the page, use `sectionRenderer` and `morph` instead of replacing HTML, so focus, open panels and form state survive.
6. Write or extend a test first when behaviour changes, then implement, then run `npm run check`.

## Best Practices

- Pass values into `{% render %}` explicitly. Snippets do not see outer variables.
- New modules need an entry in the import map in `snippets/scripts.liquid`.
- Guard custom elements with `if (!customElements.get(...))`, and remove global listeners in `disconnectedCallback`.
- Use `| escape` for merchant or customer text in attributes and `| json` for values in scripts.
- Use `image_url` with `width` plus `image_tag` with `sizes`. Only the main image of a page loads eagerly.
- Several `facets-form-component` elements can exist on one page. Global events must be handled once.

## Common Mistakes

- Editing `config/settings_data.json` or `templates/*.json` for a design change. Shopify writes merchant edits into these files and commits them to `main`. Pull first and change single values only.
- Reading a source string in English and concluding the shop is English. German texts for templates are stored in Shopify's translations, not in this repository.
- Using CSS variables such as `--font-h3--family` below `:root` after changing only the base variable. They were already computed at `:root`.
- Relying on `product.metafields.custom.*` without a blank check. Many products have none.
- Adding a price, tax or delivery sentence that repeats or contradicts what Shopify already prints.

## Validation Rules

- `npm run check:static` reports no new finding compared with `tools/check/baseline.json`.
- No file outside Shopify's folders is needed at runtime.
- Every new setting has a label from the schema locale files and a default that renders well.
- No secrets, customer data or unpublished shop details in the repository. It is public.

## Quality Checklist

- [ ] All callers of changed snippets still pass the required parameters
- [ ] German and English texts exist
- [ ] Works with one variant, many variants, sold-out variants and missing images
- [ ] Works after a section re-render, not only on first load
- [ ] Keyboard focus is visible and stays in place after updates
- [ ] `DESIGN.md` still describes the result

## Acceptance Criteria

The behaviour is covered by a test that fails without the change, `npm run check` passes, and the diff contains only files the task needs.

## Output Format

Report the changed files with line references, the test that proves the change, the commands that ran with their results, and anything that only a Shopify preview can confirm.

## Examples

- "Zurück nach dem Filtern zeigt die falsche Liste": the cause was `history.pushState` without a `popstate` handler in `assets/facets.js`. The fix compares a filter key without the page number, because infinite scroll also pushes entries. Tests: `tests/browser/collection.test.mjs`.
- "Neuer Hinweis im Kaufbereich": add a block setting, render it in the existing snippet, add both locale entries, check 320 px and 1440 px.

## Failure Handling

- The local simulation reports an unknown tag or filter: check Shopify's documentation, then extend `tools/theme-sim/engine.mjs` with the documented behaviour. Do not change the theme to please the simulation.
- The simulation and a Shopify preview disagree: the preview is right. Correct the simulation and record it in `docs/engineering/LESSONS_LEARNED.md`.
- A static finding seems wrong: explain it to the user. Never use `--accept-regressions` to get past it silently.

## Verification Methods

- `npm run check`
- `npm run sim`, then look at the page in a browser at 390 px and 1280 px
- `validate_theme` or `validate` from the `shopify-dev` MCP server for new Liquid
- Preview of an unpublished theme for checkout, payment buttons, structured data and apps, which the simulation cannot show
