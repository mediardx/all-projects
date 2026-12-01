FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/contracts/ packages/contracts/
RUN npm ci --workspace=@kindred/api
COPY apps/api/ apps/api/
RUN npm run build --workspace=@kindred/api && npm prune --omit=dev --workspace=@kindred/api

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules/ node_modules/
COPY --from=build /app/apps/api/dist/server.js ./server.mjs
USER node
EXPOSE 4000
CMD ["node", "server.mjs"]
