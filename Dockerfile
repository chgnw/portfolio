# syntax=docker/dockerfile:1
# Portfolio — production image (Next.js standalone server).
#   docker compose up -d --build

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Full source + dev tools. Also used by the "tools" service for the database scripts.
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Values exposed to the browser are baked in at build time.
ARG NEXT_PUBLIC_EMAILJS_SERVICE_ID=""
ARG NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=""
ARG NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=""
ENV NEXT_PUBLIC_EMAILJS_SERVICE_ID=$NEXT_PUBLIC_EMAILJS_SERVICE_ID \
    NEXT_PUBLIC_EMAILJS_TEMPLATE_ID=$NEXT_PUBLIC_EMAILJS_TEMPLATE_ID \
    NEXT_PUBLIC_EMAILJS_PUBLIC_KEY=$NEXT_PUBLIC_EMAILJS_PUBLIC_KEY \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/docker/start.mjs ./docker/start.mjs
USER node
EXPOSE 3000
CMD ["node", "docker/start.mjs"]
