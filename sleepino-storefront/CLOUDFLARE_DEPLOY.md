# Cloudflare Free deployment

The React site is served as Cloudflare Workers static assets. A SQLite-backed Durable Object runs the Express API and maintains a MongoDB Atlas connection. Product, inventory, order and review data remain in MongoDB. No Cloudflare Container or Docker engine is needed.

## Requirements

- Cloudflare Workers Free with SQLite-backed Durable Objects.
- A reachable MongoDB Atlas cluster and an appropriately scoped database user.
- Cloudflare access to the sleepino.in zone for the production routes.
- Proxied DNS records for sleepino.in and www.sleepino.in.

Cloudflare Free has request, CPU and resource limits. See https://developers.cloudflare.com/workers/platform/limits/ and https://developers.cloudflare.com/durable-objects/platform/limits/. MongoDB Atlas charges and limits are separate from Cloudflare.

## Deploy

Install dependencies and authenticate with Wrangler.

    npm ci
    npx wrangler login

Create an ignored .cloudflare-secrets.json in this directory with MONGODB_URI and SLEEPINO_UPLOAD_KEY. Use a random upload key of at least 24 characters. Never commit the file. Alternatively, set the secrets in the Cloudflare dashboard and deploy with --existing-secrets.

    npm run deploy:cloudflare

This builds and deploys to the workers.dev staging address. Check /api/health, /api/catalog and the staff workbook validation before activating the domain.

    npm run build
    node scripts/deploy-cloudflare.mjs --production --existing-secrets

The production command installs routes for sleepino.in and www.sleepino.in. It leaves DNS records unchanged. To roll back routing, remove those routes in Cloudflare Workers & Pages. Keep a previous Worker version available for application rollbacks.

## Operations

Keep Atlas network access and database permissions as restrictive as the hosting environment permits. Rotate any password shared in chat and update MONGODB_URI as a Worker secret. The private upload key is SLEEPINO_UPLOAD_KEY. Staff enter it on the catalog and store management screens.

Razorpay remains disabled until RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET are configured as Worker secrets. See README.md for setup. The scheduled trigger reconciles payments every five minutes when all three secrets are present. Configure the actual shipping fee before accepting orders.

Large workbook imports and large catalogs consume Worker resources. Monitor usage and split imports into smaller batches if free-plan limits are reached.
