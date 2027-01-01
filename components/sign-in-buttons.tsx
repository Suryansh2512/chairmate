'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'
import type { AuthProvider } from '@/lib/auth-providers'

export default function SignInButtons({
  providers,
  callbackUrl,
}: {
  providers: AuthProvider[]
  callbackUrl: string
}) {
  const [pending, setPending] = useState<string | null>(null)

  if (providers.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-sm leading-6 text-[var(--muted-foreground)]">
        <p className="font-medium text-[var(--foreground)]">Sign-in is not configured yet.</p>
        <p className="mt-2">
          Add <code className="font-mono">GITHUB_ID</code> /{' '}
          <code className="font-mono">GITHUB_SECRET</code> (or the Google equivalents) to
          your <code className="font-mono">.env</code> file and restart the dev server.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {providers.map((provider) => (
        <button
          key={provider.id}
          type="button"
          disabled={pending !== null}
          onClick={() => {
            setPending(provider.id)
            void signIn(provider.id, { callbackUrl })
          }}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-foreground)] disabled:opacity-60"
        >
          {pending === provider.id ? `Redirecting to ${provider.name}...` : `Continue with ${provider.name}`}
        </button>
      ))}
    </div>
  )
}
