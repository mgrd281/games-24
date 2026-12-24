---
name: google-merchant-optimization
description: Prepare and check product data for Google Merchant Center, Google Shopping and free listings. Use for product feeds, GTIN or EAN, titles, availability, preorders, prices, shipping data, disapproved products and differences between feed, product page and structured data.
---

# Google Merchant Optimization

## Purpose

Get games, consoles and accessories approved in Merchant Center with data that matches the product page, structured data and checkout exactly.

## Activation Conditions

- The Google sales channel or a feed is set up, or products are disapproved or limited.
- EAN, title, price, availability, preorder or shipping data changes for many products.
- `gtin`, `offers` or shipping appear in structured data work. Use `schema` for the markup itself.

## Required Context

- Real product data from the Shopify connector, read-only.
- Merchant Center diagnostics through a connected tool or a screenshot from the owner. Without access, say that approval was not checked.
- `german-ecommerce-review` for prices, tax and discounts.

## Workflow

1. List per variant: title, vendor, barcode, SKU, price, compare price, availability, preorder date, image and shipping cost.
2. Check the rules below. Open the [product data specification](https://support.google.com/merchants/answer/7052112) when a value is disputed. The rules here were read on 24.12.2026.
3. Compare feed value, visible page, structured data and checkout for at least one product of each type.
4. Sort problems by effect: blocks approval, limits visibility, improves the match with searches.
5. Prepare changes as a table with old and new value. Write to the shop only after approval.

| Attribute | Rule |
| --- | --- |
| `gtin` | EAN or UPC from the package in Shopify's barcode field, one per platform and edition. Submit it only when it is certainly correct |
| `brand` | Required for new products, with exceptions such as films, books and music |
| `mpn` | Required only when the manufacturer assigned no GTIN |
| `identifier_exists` | `no` only when no identifier exists, never because it is unknown |
| `title` | At most 150 characters, same product as the page, no advertising text or capitals only |
| `price` | Including VAT for Germany, identical to page and checkout. 0 is not allowed for normal goods |
| `sale_price` | In addition to the regular price, with the same reduced price on the page |
| `availability` | `in_stock`, `out_of_stock`, `preorder` or `backorder`, identical to the page |
| `availability_date` | Required for preorders, at most one year ahead, also visible on the page |
| `image_link` | Real product, no promotional text, watermark or border. At least 500 × 500 px, enforced from 31.01.2027 |
| `shipping` | Required for Germany, see [shipping](https://support.google.com/merchants/answer/12471847) |

## Best Practices

- Title pattern: game, edition, platform, contents. Example: "Legendenliga 27 Deluxe Edition – PS5 (Code in der Box)".
- One variant per platform with its own EAN and cover.
- Submit the exact product category and keep vendor spelling consistent.
- Fix the source field in Shopify instead of adding rules in Merchant Center.

## Common Mistakes

- The EAN of the PS5 version on the Xbox variant.
- Net prices in the feed while the page shows gross prices.
- A preorder reported as `in_stock` because stock is above zero.
- Test products with price 0 published to the Google channel.
- Structured data showing the first variant while the link opens another.

## Validation Rules

- Verify the check digit of every EAN and compare it with the package or the manufacturer. A valid check digit alone does not prove the right product.
- Never look up or guess identifiers, ratings or release dates without a citable source.
- Policies for age-restricted games and download codes were not confirmed for this skill. Read Google's current policy before advertising them.

## Quality Checklist

- [ ] Every published variant has a price, image and correct identifier
- [ ] Preorders have a date in feed and page
- [ ] Shipping cost in the feed equals the rate a German customer is offered
- [ ] Sample of page, structured data and checkout matches
- [ ] Disapprovals are listed with product and reason

## Acceptance Criteria

No product of the checked set violates a rule in the table, deviations between the four places are zero, and unverified points are listed.

## Output Format

| Product and variant | Attribute | Current | Expected | Effect | Source |
| --- | --- | --- | --- | --- | --- |

## Examples

EAN check digit: weights 1 and 3 alternate from the left over the first 12 digits. The check digit completes the sum to a multiple of 10.

```sh
node -e "const e=process.argv[1];const s=[...e.slice(0,12)].reduce((a,d,i)=>a+d*(i%2?3:1),0);console.log(e.length===13&&(10-s%10)%10===+e[12])" 4006381333931
```

## Failure Handling

- No Merchant Center access: deliver the data check and name the missing access.
- A disapproval contradicts these rules: Google's message and the current specification take precedence. Update this skill.
- Missing EANs: hand the owner a list by variant. Do not set `identifier_exists` to `no` as a workaround.

## Verification Methods

- Merchant Center diagnostics after the next processing
- Rich Results Test on a public product page
- Product page as a visitor with a German delivery address
