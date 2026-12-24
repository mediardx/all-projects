# Cloudflare deployment

The frontend is served from Cloudflare Workers static assets. API requests go to the Node application in a Cloudflare Container built from the Dockerfile. MongoDB Atlas stores the catalog, inventory, orders and reviews.

## Prerequisites

- A Cloudflare account with Workers Paid and Containers enabled. Containers incur usage charges.
- A MongoDB Atlas database reachable from Cloudflare Container outbound connections.
- Docker with a working Linux engine for local deployment, or a connected Cloudflare Workers Builds repository.
- A proxied DNS record for sleepino.in when activating the production route.

## Local deployment

Run the following from this directory after installing dependencies.

    npm ci
    npx wrangler login
    npm run deploy:cloudflare

The last command builds and deploys the staging Worker to its workers.dev address. It reads the ignored .cloudflare-secrets.json file for MONGODB_URI and SLEEPINO_UPLOAD_KEY and uploads them as Worker secrets. Create that private file locally if it is missing. Never commit it. The MongoDB database name defaults to sleepino in wrangler.json.

Check the staging URL, /api/health, the catalog, checkout and staff screens. After staging passes, activate the sleepino.in route with

    npm run build
    node scripts/deploy-cloudflare.mjs --production

The production command disables workers.dev and installs a route for sleepino.in/*. It leaves the existing DNS record intact. Remove the Worker route in Cloudflare to restore the previous origin.

## Hosted builds

Cloudflare Workers Builds can build the Dockerfile without a local Docker installation. Connect the GitHub repository in Workers & Pages, authorize the Cloudflare GitHub App, and select the feature branch or your production branch. Set the root directory to sleepino-storefront.

Use npm run build as the build command and npx wrangler deploy as the staging deploy command. Set the runtime secrets MONGODB_URI and SLEEPINO_UPLOAD_KEY in the Worker's settings. For production, use node scripts/deploy-cloudflare.mjs --production --existing-secrets as the deploy command after validating staging. These commands require the Worker runtime secrets to be set before the API can start.

## Operations

Keep Atlas network access restricted as far as the hosting setup permits. Cloudflare Container egress may require an Atlas allowlist change. Verify connectivity with /api/health after deployment. Rotate any database password that has been shared in chat and update the Worker secret.

Razorpay is optional and remains disabled until RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET are configured as Worker secrets. See README.md for webhook events and test-mode setup. Payment reconciliation runs on a Cloudflare cron trigger when Razorpay is configured.
