'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { Bookmark, Compass, Menu, Moon, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTheme } from '@/components/theme-provider'

const navLinks = [
  { href: '/#explore', label: 'Explore' },
  { href: '/#map', label: 'World map' },
  { href: '/#community', label: 'Community' },
]

export default function SiteHeader({ authEnabled = true }: { authEnabled?: boolean }) {
  const { data: session, status } = useSession()
  const { theme, toggleTheme } = useTheme()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  const isSignedIn = status === 'authenticated'

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-5 py-4 lg:px-10">
        <button
          type="button"
          className="lg:hidden"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((open) => !open)}
        >
          {mobileOpen ? <X /> : <Menu />}
        </button>

        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)]">
            <Compass className="size-5" />
          </span>
          <span className="font-mono text-lg font-bold tracking-tight">CHAIRMATE</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm text-[var(--muted-foreground)] lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-medium text-[var(--foreground)]"
            >
              {link.label}
            </Link>
          ))}
          {isSignedIn && (
            <Link href="/collection" className="flex items-center gap-1.5">
              <Bookmark className="size-3.5" />
              Collection
            </Link>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="grid size-9 place-items-center rounded-full bg-[var(--overlay)]"
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>

          {isSignedIn ? (
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/' })}
              className="hidden rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)] sm:block"
            >
              Sign out
            </button>
          ) : authEnabled ? (
            <Link
              href="/signin"
              className="hidden rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)] sm:block"
            >
              Sign in
            </Link>
          ) : (
            <span
              title="Add OAuth credentials to .env to enable sign-in"
              className="hidden max-w-[10rem] truncate text-xs text-[var(--dim)] lg:block"
            >
              Sign-in not configured
            </span>
          )}
        </div>
      </div>

      {mobileOpen && (
        <nav className="flex flex-col gap-4 border-t border-[var(--border)] px-5 py-5 text-sm text-[var(--foreground)] lg:hidden">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
          {isSignedIn && (
            <Link href="/collection" className="flex items-center gap-1.5">
              <Bookmark className="size-3.5" />
              Collection
            </Link>
          )}
          {isSignedIn ? (
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/' })}
              className="w-fit rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)]"
            >
              Sign out
            </button>
          ) : authEnabled ? (
            <Link
              href="/signin"
              className="w-fit rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary-foreground)]"
            >
              Sign in
            </Link>
          ) : null}
        </nav>
      )}
    </header>
  )
}
