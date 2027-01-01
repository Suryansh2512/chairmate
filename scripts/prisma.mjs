#!/usr/bin/env node
/**
 * Prisma CLI wrapper.
 *
 * ChairMate targets PostgreSQL in production (`prisma/schema.prisma`) and
 * SQLite for local development (`prisma/local/schema.prisma`). Prisma only
 * supports one provider per schema file, so this wrapper picks the right
 * schema based on the shape of DATABASE_URL:
 *
 *   file:...        -> prisma/local/schema.prisma   (local SQLite file)
 *   postgres://...  -> prisma/schema.prisma         (hosted PostgreSQL)
 *
 * Usage: node scripts/prisma.mjs <prisma args...>
 *   node scripts/prisma.mjs generate
 *   node scripts/prisma.mjs migrate deploy
 *   node scripts/prisma.mjs db push
 *   node scripts/prisma.mjs db seed
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** Minimal .env parser so the wrapper knows DATABASE_URL before Prisma starts. */
function loadEnvFile(file) {
  if (!existsSync(file)) return
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq === -1) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = value
  }
}

loadEnvFile(path.join(root, '.env'))
loadEnvFile(path.join(root, '.env.local'))

const databaseUrl = process.env.DATABASE_URL ?? ''
const isLocalFile = databaseUrl === '' || databaseUrl.startsWith('file:')
const schema = isLocalFile
  ? path.join('prisma', 'local', 'schema.prisma')
  : path.join('prisma', 'schema.prisma')

// `prisma generate` refuses to run without a DATABASE_URL, so an empty
// environment falls back to the local SQLite file.
const childEnv = { ...process.env }
if (!childEnv.DATABASE_URL) {
  childEnv.DATABASE_URL = 'file:./dev.db'
}
// The PostgreSQL schema declares `directUrl = env("DIRECT_URL")` (poolers such
// as Supabase need a direct connection for migrations). Fall back to
// DATABASE_URL so the schema also works for providers without a second URL.
if (!childEnv.DIRECT_URL && childEnv.DATABASE_URL) {
  childEnv.DIRECT_URL = childEnv.DATABASE_URL
}

const args = process.argv.slice(2)
if (args.length === 0) {
  console.error('Usage: node scripts/prisma.mjs <prisma args...>')
  process.exit(1)
}

// `db seed` runs the seed script from package.json; everything else is a
// normal Prisma CLI invocation against the selected schema.
const cliArgs = args[0] === 'db' && args[1] === 'seed'
  ? args
  : [...args, '--schema', schema]

const prismaCli = path.join(root, 'node_modules', 'prisma', 'build', 'index.js')
if (!existsSync(prismaCli)) {
  console.error('Prisma CLI not found. Run `pnpm install` first.')
  process.exit(1)
}

console.log(
  `[prisma] ${args.join(' ')} -> ${schema}${isLocalFile ? ' (local SQLite)' : ' (PostgreSQL)'}`,
)

const result = spawnSync(process.execPath, [prismaCli, ...cliArgs], {
  cwd: root,
  stdio: 'inherit',
  env: childEnv,
})

process.exit(result.status ?? 1)
