FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/contracts/ packages/contracts/
RUN npm ci --workspace=@kindred/web
COPY apps/web/ apps/web/
RUN npm run build --workspace=@kindred/web && chmod -R a+rX apps/web/dist

FROM nginxinc/nginx-unprivileged:stable-alpine
COPY --chmod=0644 infra/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist/ /usr/share/nginx/html/
