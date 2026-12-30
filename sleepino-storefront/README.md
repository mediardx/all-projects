# Sleepino storefront

A standalone React, TypeScript, Vite and MongoDB storefront. Public catalog images, product details and customer-care pages are served locally. Shopping, order tracking and staff workflows stay within this application.

For Cloudflare Free deployment, see [CLOUDFLARE_DEPLOY.md](./CLOUDFLARE_DEPLOY.md).

## Navigation and catalog regression checks

After `npm run build`, start the server with `npm start`, then run `npm run test:navigation -- http://127.0.0.1:8787` in another terminal. The browser test requires Node.js 22.12+ and Chrome. Set `CHROME_PATH` if Chrome is installed outside the default Windows location. Run `npm run test:catalog-cache` for cache and outage tests.

Public catalog reads share a short-lived cache and refresh in the background. If live reads fail, the site can show saved data with a warning and disables new purchases until availability is refreshed. Checkout always reads live inventory and prices.

## Local development

Use Node.js 20.19+ or 22.12+ and a running MongoDB instance.

    npm ci
    Copy-Item .env.example .env
    npm run seed:catalog
    npm start

Set MONGODB_URI, MONGODB_DB and a random SLEEPINO_UPLOAD_KEY of at least 24 characters in .env before starting. Keep the key private. Generate one with

    node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"

In a second terminal, run

    npm run dev

Open the Vite URL, normally http://localhost:5173/. Vite proxies /api to the Node server on port 8787. Set SLEEPINO_PORT to change that port. For a production build, run

    npm run build
    npm start

The Node server serves the built site and API on one origin at http://127.0.0.1:8787/. Set SLEEPINO_HOST appropriately behind an HTTPS reverse proxy for remote deployment. Keep .env out of source control.

## Catalog and media

The public reference catalog contains 818 products and 3,423 variants. Its 6,241 WebP product images live in public/products and are served locally. The product data and stock are a point-in-time migration. Check prices, availability, product descriptions and collection assignments before launch.

The seed command inserts missing reference_products documents without replacing existing ones. Run it before starting the server. Restart the server after changing the reference collection directly because it is cached in memory. The bundled catalog.json provides a browsing fallback for a static preview.

Staff can open /admin/products from the footer, download the Excel template, validate a workbook and import it. Match PRODUCT SKU between Products and Variants. Set PUBLISH to YES to list an item. Imported products and drafts live in the products collection.

Reimporting a SKU replaces its details and variants. A reference product can be updated using its REF-… product SKU and matching variant SKUs. A draft override hides that product. Workbook stock represents physical units including reservations on open orders. Reimporting subtracts those reservations from the supplied stock. The legacy PRODUCT URL column is ignored. Images can use local paths or direct HTTPS URLs outside the retired website.

## Orders and reviews

Checkout within India requires an online deposit of at least 10% of the total, including delivery. Customers can choose a higher percentage up to 100%. The remaining balance is payable in cash on delivery. The server calculates the split in paise, rounding the deposit up when necessary, verifies the captured payment and stores the order in MongoDB. SLEEPINO_SHIPPING_FEE_INR sets the flat delivery charge and defaults to zero. Configure the actual delivery charge before accepting orders.

### Razorpay setup

For local setup, open a terminal in this project and run

    npm run configure:payments

Generate Test Mode API keys in the Razorpay Dashboard under Account & Settings → API Keys. The command prompts for the key ID and hides the key secret as you type. It verifies the pair with Razorpay and saves it to the ignored .env file. Do not paste secrets into chat or commit them. Restart the API after setup.

The local setup has already generated a private RAZORPAY_WEBHOOK_SECRET in .env. Copy that value into the webhook secret field in the Razorpay Dashboard when configuring the endpoint. The same secret must be set on both sides.

For manual or production configuration, set these values in the server's private environment.

    RAZORPAY_KEY_ID=your_key_id
    RAZORPAY_KEY_SECRET=your_key_secret
    RAZORPAY_WEBHOOK_SECRET=your_webhook_secret

Use Razorpay test credentials first. Enable automatic capture in the Razorpay account. Configure a webhook at the public HTTPS URL of this API, ending in /api/payments/razorpay/webhook. Subscribe to payment.captured, refund.processed and refund.failed. Set the same webhook secret in Razorpay and the server environment. A localhost address cannot receive provider webhooks without a secure public tunnel. Use live credentials and a production HTTPS endpoint for real orders. Checkout remains disabled until all three values are configured.

The API verifies checkout signatures and captured amounts. Unpaid reservations expire after 45 minutes when the provider reports no authorization or capture. Late captures appear in Store management for a refund. Cancelling an eligible paid order requests a refund of its deposit. Monitor refund statuses in Razorpay and investigate failed refunds.

Run npm run test:payments to exercise the payment flow with a simulated gateway and an isolated temporary MongoDB database. Set TEST_MONGODB_URI to use a different test server.

Customers receive an order number and private tracking code. Tracking details are saved in the current browser for convenience. Staff can use /admin/orders with the same staff key to confirm, ship, deliver or cancel orders and moderate submitted reviews. Cancellation releases reserved stock.

Historical customer accounts and orders from the retired platform are not available here without an authorized export and import. Carrier integration and email notifications require separate implementation. Review the migrated policies against the new data handling and business practices before launch.

## Maintenance

| Location | Purpose |
| --- | --- |
| src/pages | Storefront, customer care, checkout, tracking and staff screens |
| src/components | Shared navigation, product cards, photos and dialogs |
| src/data | Types, policy content, collections and API helpers |
| server | MongoDB API, catalog imports, orders and review moderation |
| public/catalog.json | Migrated reference snapshot |
| public/products | Local product photography |
| scripts | Optional reference migration and specification refresh tools |

The one-time migration scripts require Python with requests, beautifulsoup4, lxml and Pillow. They access the public reference site and are unnecessary at runtime. Some reference media URLs returned streaming playlists instead of images and could not be migrated as photos. Product photos that were available as images are stored locally.

Run npm run build to type-check and build. Back up MongoDB and restrict staff access before deploying publicly. The current request rate limits are process-local. Use a shared rate limiter when running multiple API instances.
