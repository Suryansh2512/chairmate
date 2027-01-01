# 🪑 ChairMate

ChairMate is a global community platform for chair enthusiasts. It allows users to discover beautiful chairs from around the world, track their favorite makers and eras, and share their own finds.

## ✨ Features

- **Explore Chairs**: A curated feed of iconic and modern chairs with detailed metadata.
- **Global Discovery**: Information on chairs' origins, materials, and historical eras.
- **Personal Collections**: Save chairs to your personal bookmarks and like your favorites.
- **Community-Driven**: A space for "chair people" to connect and share their passion.
- **Light & Dark Themes**: The whole interface follows the theme you pick, and your choice is remembered.

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
- **UI**: [React 19](https://react.dev/), [Tailwind CSS 4](https://tailwindcss.com/)
- **Database**: [Prisma ORM](https://www.prisma.io/) — PostgreSQL in production, SQLite for local development
- **Authentication**: [Auth.js](https://authjs.dev/) with GitHub / Google OAuth
- **Icons**: [Lucide React](https://lucide.dev/)

## 🚀 Getting Started

### Prerequisites

- Node.js 20.9+
- pnpm (recommended) or npm

### 1. Install dependencies

```bash
pnpm install
```

### 2. Environment setup

Create a `.env` file in the project root based on `.env.example`:

```bash
cp .env.example .env
```

Minimum required values:

| Variable       | Purpose                                                        |
| -------------- | -------------------------------------------------------------- |
| `DATABASE_URL` | `file:./dev.db` for local SQLite, or a PostgreSQL URL in production |
| `AUTH_SECRET`  | Secret used to encrypt sessions (`openssl rand -base64 32`)   |
| `GITHUB_ID` / `GITHUB_SECRET` | Enables GitHub sign-in                       |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Enables Google sign-in    |

OAuth providers are only enabled when their credentials are present, so the app
still boots (and simply shows "sign-in not configured") without them.

### 3. Database setup

The Prisma commands are wrapped by `scripts/prisma.mjs`, which automatically
selects the right schema:

- `DATABASE_URL="file:..."` → `prisma/local/schema.prisma` (SQLite)
- `DATABASE_URL="postgresql://..."` → `prisma/schema.prisma` (PostgreSQL)

```bash
# Local (SQLite)
pnpm db:generate      # generate the Prisma client for the active schema
pnpm db:deploy        # apply migrations (or `pnpm db:push` for a quick sync)
pnpm db:seed          # insert the curated chair catalogue (idempotent)

# Production (PostgreSQL)
pnpm db:deploy
pnpm db:seed
```

### 4. Run the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## 🗂️ Project structure

```
app/                     App Router pages and route handlers
  api/chairs/            Public catalogue API (+ like / save endpoints)
  api/users/[userId]/    Signed-in user's liked / saved chairs
  chairs/[id]/           Chair detail page
  collection/            Personal collection (saved + liked chairs)
  signin/                OAuth sign-in screen
components/              UI components (header, cards, theme provider)
lib/                     Shared helpers (db client, auth providers, API utils)
prisma/
  schema.prisma          Production schema (PostgreSQL)
  local/schema.prisma    Local development schema (SQLite)
  seed.ts                Idempotent seed of the curated catalogue
scripts/prisma.mjs       Prisma CLI wrapper that picks the active schema
types/                   TypeScript module augmentation
```

## 🔧 Useful scripts

| Script              | Description                                        |
| ------------------- | -------------------------------------------------- |
| `pnpm dev`          | Start the dev server (regenerates the Prisma client) |
| `pnpm build`        | Production build                                   |
| `pnpm typecheck`    | `tsc --noEmit`                                     |
| `pnpm db:generate`  | Generate the Prisma client for the active schema    |
| `pnpm db:deploy`    | Apply migrations                                   |
| `pnpm db:push`      | Sync the schema without a migration (dev only)      |
| `pnpm db:seed`      | Seed the curated catalogue                          |
| `pnpm db:studio`    | Open Prisma Studio                                 |
| `pnpm db:reset`     | Reset the database and re-apply migrations          |

## 🚀 Deploy to Vercel

1. Create a PostgreSQL database (Neon, Supabase, Vercel Postgres) and copy its
   connection string into `DATABASE_URL`.
2. Create GitHub and Google OAuth apps. Use callback URLs
   `https://YOUR_DOMAIN/api/auth/callback/github` and
   `https://YOUR_DOMAIN/api/auth/callback/google` (and matching localhost URLs
   for development).
3. Import the repository into Vercel and add the variables from `.env.example`.
   Generate a new production `AUTH_SECRET`.
4. After the first deployment run `pnpm db:deploy` and `pnpm db:seed` with the
   hosted `DATABASE_URL` (the Prisma wrapper picks the PostgreSQL schema
   automatically).

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
