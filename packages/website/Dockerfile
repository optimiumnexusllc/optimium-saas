# The public website: static files served by Caddy. Build it from the root of the repository.
FROM node:22-alpine AS build
WORKDIR /repo
RUN npm install -g pnpm@10
COPY packages/website/package.json packages/website/pnpm-lock.yaml packages/website/pnpm-workspace.yaml ./packages/website/
RUN cd packages/website && pnpm install --frozen-lockfile
# The brand, the prices, the logo and the pictures have one source for the whole repository
COPY brand.json ./
COPY .github/images/screenshots ./.github/images/screenshots
COPY packages/backend/apps/finances/plans.json ./packages/backend/apps/finances/
COPY packages/webapp/public/icons ./packages/webapp/public/icons
COPY packages/webapp/src/images/icons ./packages/webapp/src/images/icons
COPY packages/website ./packages/website
ARG SITE_URL
ARG APP_URL
ENV SITE_URL=$SITE_URL APP_URL=$APP_URL ASTRO_TELEMETRY_DISABLED=1
RUN cd packages/website && pnpm run build

FROM caddy:2.11-alpine
COPY packages/website/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/packages/website/dist /srv
USER 1000:1000
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q --spider http://localhost:8080/health || exit 1
