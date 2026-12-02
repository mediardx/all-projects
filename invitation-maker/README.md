# Kindred Invitation Studio

Kindred's first milestone provides two screens, **Log in** and **Sign up**. Both support email and password, field-level validation, password visibility, and switching between forms. A successful sign-up or login creates a persistent session. The confirmation and log-out action appear in the same layout.

## Run with Docker

From the `invitation-maker` folder, with Docker running:

```sh
docker compose up --build
```

Open [localhost:3000](http://localhost:3000). The two routes are `/login` and `/signup`. Compose starts the React site, Node.js API, and MongoDB. Account and session data are stored in the `mongo-data` volume. `docker compose down` stops the app and preserves the volume.

## Work on the source

Use Node.js 22.12 or later and npm.

```sh
npm ci
npm run typecheck
npm run build
```

For local development without the app containers, start MongoDB on localhost, run `npm run dev:api` in one terminal and `npm run dev` in another, then open the URL printed by Vite. To use another database, put `MONGODB_URI` in `apps/api/.env` or set it in the terminal running the API.

Copy `apps/api/.env.example` to `apps/api/.env` for the local settings. The API listens on port 3000 and connects to `mongodb://127.0.0.1:27017/kindred`. To select another database, set its name in the URI. Startup initializes the `users` and `sessions` collections and their indexes before the API starts listening. Docker uses internal API port 4000 and its own MongoDB service. The local API environment file is excluded from Docker builds.

- `apps/web` contains the React app and invitation-studio styling.
- `apps/api` contains the Express API, authentication, and MongoDB access.
- `packages/contracts` contains shared form and API validation.
- `infra/nginx` contains the container's static hosting and API proxy configuration.

Compose defaults to a loopback-only HTTP listener. For an internet-facing deployment, terminate HTTPS at your reverse proxy, set `COOKIE_SECURE=true`, and use an authenticated MongoDB deployment. The default database container is isolated on Compose's internal data network.
