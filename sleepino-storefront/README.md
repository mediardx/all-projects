# Sleepino storefront

A React and TypeScript redesign of [Sleepino](https://sleepino.in/) with Vite, Tailwind CSS, React Router, Motion, and Lucide. The project runs independently inside the all-projects repository.

## Run locally

    cd D:\Sleepino\all-projects\sleepino-storefront
    npm ci
    npm run dev

Use Node.js 20.19+ or 22.12+. Vite prints the local preview URL.

Run npm run build to type-check and build the production bundle. Run npm run preview to serve that bundle. Configure the production host to serve index.html for client-side routes while serving static assets directly.

## Storefront structure

| Location | Purpose |
| --- | --- |
| src/pages | Home, categories, catalog, search, product details, bag, checkout handoff, orders, and customer care |
| src/components | Shared navigation, product cards, dialogs, and page elements |
| src/data | Category routes, merchant links, product types, catalog loader, and featured items |
| src/state | Browser-local bag, saved items, and status messages |
| src/styles.css | Tailwind theme tokens, layouts, responsive rules, and reduced-motion styles |
| public/catalog.json | Browsable snapshot from 31 public collection pages, with 176 product records and the variants exposed in those listings |
| public/images | Original editorial images in three WebP sizes |

## Reference coverage and merchant handoff

The reference audit covered the homepage, category navigation and subcollections, search, collection filters and sorting, product and variant pages, bag, orders, reviews, support channels, and merchant policies. Where the local catalog covers part of a collection, the collection links to the live catalog. The product pages link to the precise live variant and official photography.

The bag and saved items use local browser storage. The checkout page lists direct links to the selected variants, and customers add them to the official bag to purchase. The entire selection can also be drafted as a WhatsApp inquiry. Sleepino handles sign-in, order history, stock, current offers, shipping estimates, and payment. A seamless cart transfer and live catalog synchronization require an authorized merchant integration.

The lifestyle imagery is original and marked editorial. Store policy pages summarize the source and link to the full official text. Update catalog.json and featured.json together when updating featured product records.
