# Storefront performance

## Measurement method

The baseline is `feature/sleepino-seo-1` at `40fa814`. Measurements use a local production build, the same Windows machine and headless Chrome 159 with Lighthouse 13.9.1. Lighthouse uses its simulated mobile and desktop throttling. The API runs against the checked-in catalog snapshot without a live MongoDB connection. Results are single lab runs and can vary with machine load, network and production infrastructure.

| Metric | Mobile before | Mobile after | Desktop before | Desktop after |
| --- | ---: | ---: | ---: | ---: |
| Performance | 90 | 97 | 100 | 100 |
| Accessibility | 96 | 100 | 92 | 100 |
| Best practices | 100 | 100 | 100 | 100 |
| SEO | 92 | 100 | 92 | 100 |
| LCP | 2,649 ms | 1,361 ms | 572 ms | 539 ms |
| CLS | 0.023 | 0.034 | 0.008 | 0.008 |
| Total blocking time | 303 ms | 206 ms | 4 ms | 0 ms |

The table uses the first final run. Two additional final runs put mobile performance at 98 and 100, mobile LCP at 1,355 and 1,354 ms, and mobile blocking time at 158 and 60 ms. All three desktop runs scored 100 for performance, with LCP between 528 and 539 ms.

The browser DevTools scenario opens search and types `cotton fitted`. Script time, task time, heap and event timings are recorded through the Chrome DevTools Protocol. Script time fell from 144 to 119 ms, task time from 738 to 540 ms, and heap from 8.95 to 5.25 MB. The longest observed event fell from 192 to 88 ms in this scripted scenario.

The React production profiling build recorded 100.1 ms across 9 commits before and 74.6 ms across 8 commits after. The longest commit increased from 29.9 to 36.0 ms, so the single-run profile is not a uniform improvement. The entry chunk fell from 392,865 to 322,678 bytes, or 127,144 to 103,450 bytes with gzip.

Lighthouse does not establish field INP. Validate the 200 ms target with real-user measurements after deployment, including product, checkout and low-end mobile sessions. Production database latency and Cloudflare cache behavior were not measured here.

## Changes

- Route and home-section splitting defer nonessential code. Hover and keyboard intent warm selected routes while respecting data-saving settings.
- Product browsing returns bounded pages of card data with server-side filters and sorting. Product details fetch only the selected item and recommendations. Requests are deduplicated and cached briefly.
- Responsive WebP thumbnails, image sizing, priority hints and static cache headers reduce media transfer. Imported remote image hosts remain responsible for their own compression and caching.
- The React Compiler is enabled for React 19. Store contexts isolate bag counts and saved items, and pointer effects are batched per frame. Reduced-motion settings remain supported.
- The Cloudflare Worker caches eligible public HTML and avoids database reads for static page metadata. Checkout still revalidates live inventory and prices.

## Reproduce

Use Node.js 22.19 or newer and an installed Chrome. Set `CHROME_PATH` if Chrome is not at the default Windows installation path used by the scripts.

```sh
npm ci
npm run build
npm start
```

With the API running on port 8787, run `npm run perf:audit -- http://127.0.0.1:8787 local` and `npm run test:ui -- http://127.0.0.1:8787`. The audit writes detailed reports to the ignored `performance-results` directory. Run `npm run perf:bundle` for per-chunk gzip, Brotli and module sizes in `performance-results/bundle.json`.

For React profiling, run `npm run perf:profile:build`, then `npx vite preview --mode profile --port 8792 --strictPort` with `SLEEPINO_PORT=8787` set in the environment. Run `npm run perf:profile -- http://localhost:8792 local` in another terminal.

Run `npm run test:catalog`, `npm run test:payments` and `npx wrangler deploy --dry-run` for the catalog, payment and Cloudflare build checks. The dry run does not publish anything. Run `npm run optimize:images` after adding local product originals named with 24 hexadecimal characters.
