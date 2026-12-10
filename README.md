# Bebecorn Finance

A budget tracking app built with Next.js, Postgres, Drizzle ORM, React, TypeScript, Tailwind, and shadcn/ui.

## Features

- **Income Sources** — Set up sources of funds (salary, freelance, etc.) with different frequencies (weekly, bi-weekly, monthly, yearly)
- **Budget Planning** — Allocate your income across expenses, savings, insurance, and more
- **Transactions** — Log expenses that automatically deduct from the relevant budget category

## Setup

1. **Install dependencies**

   ```bash
   bun install
   ```

2. **Set up the database**

   - Use any Postgres database (local, Neon, etc.)
   - Put its connection string in a `.env` file:

   ```env
   DATABASE_URL="postgresql://user:password@host/database?sslmode=require"
   ```

3. **Push the schema to the database**

   ```bash
   bun run db:push
   ```

4. **Run the development server**

   ```bash
   bun dev
   ```

   Open [http://localhost:3000](http://localhost:3000)

## App password

Set `APP_PASSWORD` to lock the app behind a password screen. Once entered, it's remembered in a cookie for a year (the lock icon in the header signs out). Changing the password signs everyone out. If `APP_PASSWORD` is unset, the app is open, which is handy for local dev.

## Database Scripts

- `bun run db:push` — Push schema changes to the database
- `bun run db:generate` — Generate migrations
- `bun run db:studio` — Open Drizzle Studio to inspect data

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Database:** Postgres + Drizzle ORM (postgres.js driver)
- **UI:** React, TypeScript, Tailwind CSS, shadcn/ui

## Deploying to Dokploy

`docker-compose.yml` runs two services: `app` (Next.js, built from the `Dockerfile`) and `db` (Postgres 18, data in the `db-data` volume). On every start the app container applies pending migrations from `drizzle/`, then starts the server.

1. In Dokploy, create a **Compose** service, connect this Git repository, and keep the compose path as `./docker-compose.yml`.
2. **Environment:** set `APP_PASSWORD` (the password to unlock the app) and `POSTGRES_PASSWORD` (both required). `POSTGRES_USER` and `POSTGRES_DB` default to `budget`. The app's `DATABASE_URL` is built from these, so don't set it.
3. **Domains:** add your domain to the `app` service, port **3000**.
4. Deploy.

### Schema changes

Edit `lib/db/schema.ts`, run `bun run db:generate`, and commit the new file in `drizzle/`. The next deploy applies it.

### Moving existing data from Neon

Deploy once so the tables exist, then copy the rows over. Run this on the Dokploy server (a pg_dump that's at least as new as Neon's Postgres comes from the image):

```bash
docker run --rm postgres:18-alpine pg_dump "<neon connection string>" \
  --data-only --no-owner --no-privileges > budget.sql

# The db container's name is shown in Dokploy (or: docker ps | grep db)
docker exec -i <db-container> psql -U budget -d budget < budget.sql
```

### Running the stack locally

```bash
APP_PASSWORD=dev POSTGRES_PASSWORD=dev docker compose up --build
```
