import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { SessionProvider } from 'next-auth/react'
import SiteHeader from '@/components/site-header'
import { ThemeProvider, themeInitScript } from '@/components/theme-provider'
import { getEnabledProviders } from '@/lib/auth-providers'
import './globals.css'

export const metadata: Metadata = {
  title: 'ChairMate — Find your chair twin',
  description:
    'The global community for chair enthusiasts. Discover, save, and share the world\'s most beautiful seats.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f3f1eb' },
    { media: '(prefers-color-scheme: dark)', color: '#111315' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const authEnabled = getEnabledProviders().length > 0

  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body className="antialiased">
        {/* Applies the stored theme before the first paint (no flash of the wrong theme). */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <ThemeProvider>
          <SessionProvider>
            <SiteHeader authEnabled={authEnabled} />
            {children}
          </SessionProvider>
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
