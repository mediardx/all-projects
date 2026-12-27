# Sleepino product page programme (PROVISIONAL), 27 December 2026

## Verdict
All 818 product pages now get the same template fixes. None can be tiered yet: there is no revenue export, and Ahrefs has no API units left, so search demand was not measured. The biggest content problem is that 818 products share very few descriptions.

Tooling: live catalog (verified). Ahrefs: unavailable. Search Console: not queried. Revenue: not provided.

## Catalog findings (verified, per product in product-pages-audit.csv)
| Finding | Products |
|---|---|
| Description shared with other products | 777 (only 29 distinct descriptions in the whole catalog) |
| Title over 100 characters, shown as the H1 | 141 |
| Title identical to another product | 61 |
| No description | 38 |
| No material | 28 |
| Marked Microfiber but text claims cotton | 19 |
| Marked Cotton but text says microfiber | 14 |
| Description under 80 words | 9 |

## Template changes shipped locally
- Product photos had empty alt text; each now has a short description of colour, material and type.
- Per-URL title, meta, canonical, breadcrumb and Product schema, rendered by the Worker.
- Rating schema appears only with approved reviews.

## Over-optimisation check
Not run. It needs a rendered-versus-source count on live pages after deploy.

## De-optimisation register
Empty. 771 product titles contain their category term (INFERRED risk only). No ranking data shows a product outranking its category, so no titles were changed for this reason. Check in Search Console: Performance, filter by "bed sheets", then Pages.

## Variants
Each colour is already its own URL with a self-canonical. Keep as is until colour-level demand is measured. Sizes stay as an on-page selector.

## End of life
No product was identified as discontinued. Out-of-stock pages stay live and indexed.

## What is missing
1. Units or revenue per SKU for 12 months: needed to pick the hero products.
2. Ahrefs units or a Search Console export: needed for demand and the de-optimisation register.
3. Fabric confirmation for the 33 material conflicts before any description is rewritten.
