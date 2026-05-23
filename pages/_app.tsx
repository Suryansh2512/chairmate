import type { AppProps } from 'next/app'
import Head from 'next/head'
import '../styles/globals.css'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#F5F2EC" />
      </Head>
      {/* Grain texture overlay */}
      <div className="grain-overlay" aria-hidden="true" />
      <Component {...pageProps} />
    </>
  )
}
