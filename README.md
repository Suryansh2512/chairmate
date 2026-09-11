# 🪑 ChairMate

ChairMate is a global community platform for chair enthusiasts. It allows users to discover beautiful chairs from around the world, track their favorite makers and eras, and share their own finds.

## ✨ Features

- **Explore Chairs**: A curated feed of iconic and modern chairs with detailed metadata.
- **Global Discovery**: Information on chairs' origins, materials, and historical eras.
- **Personal Collections**: Save chairs to your personal bookmarks and like your favorites.
- **Community-Driven**: A space for "chair people" to connect and share their passion.

## 🛠️ Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **UI**: [React 19](https://react.dev/), [Tailwind CSS 4](https://tailwindcss.com/)
- **Database**: [Prisma ORM](https://www.prisma.io/) with PostgreSQL
- **Authentication**: [Auth.js](https://authjs.dev/) with GitHub OAuth
- **Icons**: [Lucide React](https://lucide.dev/)

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- pnpm (recommended) or npm/yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/chairmate.git
   cd chairmate
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Environment Setup**
   Create a `.env` file in the root directory based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Add `DATABASE_URL`, `AUTH_SECRET`, and the OAuth credentials from `.env.example` to the `.env` file.

4. **Database Migration**
   ```bash
   pnpm db:deploy
   pnpm db:seed
   ```

5. **Run the development server**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploy to Vercel

1. Create a PostgreSQL database with Neon, Supabase, or Vercel Postgres and copy its connection string.
2. Create GitHub and Google OAuth apps. Use callback URLs `https://YOUR_DOMAIN/api/auth/callback/github` and `https://YOUR_DOMAIN/api/auth/callback/google` (and matching localhost URLs for development).
3. Import the repository into Vercel and add the variables from `.env.example`. Generate a new production `AUTH_SECRET`.
4. After the first deployment, run `pnpm db:deploy` and `pnpm db:seed` with the hosted `DATABASE_URL`, or run those commands from a local shell using the production connection string.

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
