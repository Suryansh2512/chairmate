import NextAuth, { type NextAuthConfig } from 'next-auth'
import { PrismaAdapter } from '@auth/prisma-adapter'
import GitHub from 'next-auth/providers/github'
import Google from 'next-auth/providers/google'
import prisma from '@/lib/db'
import { getEnabledProviders } from '@/lib/auth-providers'

const enabledProviders = getEnabledProviders()

const providers: NextAuthConfig['providers'] = []

if (enabledProviders.some((provider) => provider.id === 'github')) {
  providers.push(
    GitHub({
      clientId: process.env.GITHUB_ID as string,
      clientSecret: process.env.GITHUB_SECRET as string,
    }),
  )
}

if (enabledProviders.some((provider) => provider.id === 'google')) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    }),
  )
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers,
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/signin',
  },
  callbacks: {
    /**
     * The session strategy is `jwt`, so the user id has to travel in the token.
     * Reading `user.id` from the session callback would be `undefined` on
     * every request after the initial sign-in.
     */
    jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id
      }
      return token
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub
      }
      return session
    },
  },
})
