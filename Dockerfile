# syntax=docker/dockerfile:1

# ---- deps: install with bun from the lockfile ----
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# ---- build: produce the Next.js standalone output ----
FROM oven/bun:1 AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun run build
# Bundle the migration runner into one file so the runtime image needs no extra deps.
RUN bun build scripts/migrate.ts --target=node --outfile=dist/migrate.mjs

# ---- runtime: minimal Node image running the standalone server ----
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001 -G nodejs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/drizzle ./drizzle
COPY --from=builder --chown=nextjs:nodejs /app/dist/migrate.mjs ./migrate.mjs

USER nextjs
EXPOSE 3000
# Apply pending migrations, then start the server.
CMD ["sh", "-c", "node migrate.mjs && exec node server.js"]
