import { Html, Head, Main, NextScript } from 'next/document'

// Link previews (LinkedIn, X, WhatsApp, Slack) need absolute URLs
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://chairmate-srynshmsr.vercel.app').replace(/\/$/, '')
const TITLE = 'ChairMate — Find Your Seated Soulmate'
const DESCRIPTION = 'Upload a photo of your chair. AI finds its closest match somewhere on Earth and writes it an official chair report.'

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="description" content={DESCRIPTION} />
        <meta property="og:title"        content={TITLE} />
        <meta property="og:description"  content={DESCRIPTION} />
        <meta property="og:type"         content="website" />
        <meta property="og:url"          content={SITE_URL} />
        <meta property="og:site_name"    content="ChairMate" />
        <meta property="og:image"        content={`${SITE_URL}/og.png`} />
        <meta property="og:image:width"  content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt"    content="ChairMate: Upload your chair. Find your people. A sample match card showing 87% compatibility." />
        <meta name="twitter:card"        content="summary_large_image" />
        <meta name="twitter:title"       content={TITLE} />
        <meta name="twitter:description" content={DESCRIPTION} />
        <meta name="twitter:image"       content={`${SITE_URL}/og.png`} />
        <meta name="theme-color"         content="#F5F2EC" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🪑</text></svg>" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:ital,wght@0,300;0,400;0,500;1,300&family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&display=swap" rel="stylesheet" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
