# cinematic-web: production image for a Next.js site (output: "standalone").
# Build:  docker build -t site .
# Run:    docker run -p 127.0.0.1:8080:8080 --env-file .env.production.local site
# Public NEXT_PUBLIC_* values are baked in at BUILD time - pass them as build args.
# Secrets (DATABASE_URL, LEADS_SALT) are given at RUN time only - never as build args, never COPY'd.

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_LEADS_ENDPOINT=/api/lead
ENV NEXT_PUBLIC_LEADS_ENDPOINT=${NEXT_PUBLIC_LEADS_ENDPOINT}
ENV BUILD_TARGET=standalone
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:${NODE_VERSION}-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=8080
ENV HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
USER app
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
CMD ["node", "server.js"]
