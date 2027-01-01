export type ProviderId = 'github' | 'google'

export type AuthProvider = {
  id: ProviderId
  name: string
}

/**
 * OAuth providers that are fully configured in the current environment.
 *
 * Auth.js throws when a provider is registered without credentials, so the
 * provider list is built from the environment instead of being hard-coded.
 */
export function getEnabledProviders(): AuthProvider[] {
  const providers: AuthProvider[] = []

  if (process.env.GITHUB_ID && process.env.GITHUB_SECRET) {
    providers.push({ id: 'github', name: 'GitHub' })
  }

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.push({ id: 'google', name: 'Google' })
  }

  return providers
}
