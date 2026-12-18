import Head from 'next/head'
import Link from 'next/link'
import type { GetServerSideProps } from 'next'
import { supabaseAdmin } from '../lib/supabase'

interface Credit {
  id: string
  image_url: string
  chair_type: string
  credit: string
  credit_url: string | null
}

// Starter chair photos come from Wikimedia Commons under free licenses that
// require crediting the photographer. This page lists every one of them.
export const getServerSideProps: GetServerSideProps<{ credits: Credit[] }> = async ({ res }) => {
  try {
    const { data, error } = await supabaseAdmin()
      .from('chairs')
      .select('id,image_url,chair_type,credit,credit_url')
      .not('credit', 'is', null)
      .order('chair_type')
    if (error) throw error
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
    return { props: { credits: (data ?? []) as Credit[] } }
  } catch (err) {
    console.error('[credits]', err)
    return { props: { credits: [] } }
  }
}

export default function Credits({ credits }: { credits: Credit[] }) {
  return (
    <>
      <Head><title>Photo credits · ChairMate</title></Head>
      <main className="max-w-md mx-auto px-4 py-12">
        <Link href="/" className="font-mono text-xs text-muted underline">← Back</Link>
        <h1 className="font-serif text-3xl font-black mt-6 mb-2">Photo credits</h1>
        <p className="font-mono text-xs text-muted leading-relaxed mb-8">
          The starter chairs in the registry use free-licensed photos from Wikimedia Commons.
          Each links to its Commons page, which shows the full author details and license.
        </p>
        {credits.length === 0 && (
          <p className="font-mono text-xs text-muted">No credited photos yet.</p>
        )}
        <ul className="space-y-3">
          {credits.map(c => (
            <li key={c.id} className="flex items-center gap-3 border border-charcoal/10 rounded-lg p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image_url} alt={c.chair_type} className="w-12 h-12 object-cover rounded flex-shrink-0 bg-parchment" />
              <div className="min-w-0">
                <p className="font-mono text-xs text-charcoal truncate">{c.chair_type}</p>
                {c.credit_url ? (
                  <a href={c.credit_url} target="_blank" rel="noopener noreferrer"
                    className="font-mono text-[11px] text-muted underline decoration-dotted break-words">{c.credit}</a>
                ) : (
                  <p className="font-mono text-[11px] text-muted break-words">{c.credit}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
