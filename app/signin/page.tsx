import { Metadata } from 'next'
import { getEnabledProviders } from '@/lib/auth-providers'
import SignInButtons from '@/components/sign-in-buttons'

export const metadata: Metadata = {
  title: 'Sign in — ChairMate',
  description: 'Sign in to like and save the chairs you love.',
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string | string[] }>
}) {
  const params = await searchParams
  const rawCallbackUrl = Array.isArray(params.callbackUrl)
    ? params.callbackUrl[0]
    : params.callbackUrl
  // Only same-origin paths are accepted as a redirect target.
  const callbackUrl =
    rawCallbackUrl && rawCallbackUrl.startsWith('/') && !rawCallbackUrl.startsWith('//')
      ? rawCallbackUrl
      : '/'

  const providers = getEnabledProviders()

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-5 py-16">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink)]">
        Welcome back
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em]">Sign in</h1>
      <p className="mt-4 leading-7 text-[var(--muted-foreground)]">
        Sign in to like chairs, save them to your collection and keep track of the
        designs you love.
      </p>

      <div className="mt-10">
        <SignInButtons providers={providers} callbackUrl={callbackUrl} />
      </div>
    </main>
  )
}
