import { useState, useRef } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import UploadZone from '../components/UploadZone'
import LoadingScreen from '../components/LoadingScreen'
import MatchScreen from '../components/MatchScreen'
import Gallery from '../components/Gallery'
import ExampleMatch from '../components/ExampleMatch'
import { COUNTRIES, UploadResponse } from '../lib/types'
import { checkOwnerName, OWNER_NAME_MAX } from '../lib/ownerName'

type Stage = 'landing' | 'loading' | 'result'

// ── Shrink the photo in the browser before upload ─────────────
// Phone photos are often 5–10 MB; Vercel rejects bodies over 4.5 MB.
// Re-encoding through a canvas also drops EXIF data (including GPS).
const MAX_SIDE = 1600
const MAX_FILE_BYTES = 25 * 1024 * 1024

async function shrinkToDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload  = () => resolve(el)
      el.onerror = () => reject(new Error('decode'))
      el.src = url
    })
    const scale  = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width  = Math.max(1, Math.round(img.naturalWidth  * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas')
    ctx.fillStyle = '#fff'   // transparent PNGs get a white background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.85)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function Home() {
  const [stage,    setStage]    = useState<Stage>('landing')
  const [preview,  setPreview]  = useState('')
  const [result,   setResult]   = useState<UploadResponse | null>(null)
  const [country,  setCountry]  = useState('')
  const [name,     setName]     = useState('')
  const [error,    setError]    = useState('')
  const uploadRef = useRef<HTMLDivElement>(null)

  function fail(message: string) {
    setError(message)
    setStage('landing')
    setPreview('')
    // wait for the landing page to render, then bring the error into view
    setTimeout(() => uploadRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
  }

  async function handleFile(file: File) {
    setError('')
    if (!file.type.startsWith('image/')) return fail('That file is not an image.')
    if (file.size > MAX_FILE_BYTES) return fail('That photo is over 25 MB. Try a smaller one.')
    const nameCheck = checkOwnerName(name)
    if (!nameCheck.ok) return fail(nameCheck.error)

    let dataUrl: string
    try {
      dataUrl = await shrinkToDataUrl(file)
    } catch {
      return fail('Your browser could not read that photo. Try a JPG or PNG.')
    }

    setPreview(dataUrl)
    setStage('loading')

    try {
      const resp = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          country: country || undefined,
          name: nameCheck.name ?? undefined,
        }),
      })
      const data = await resp.json().catch(() => null)
      if (!resp.ok || !data) {
        return fail(data?.error ?? `Upload failed (${resp.status}). Please try again.`)
      }
      setResult(data as UploadResponse)
      setStage('result')
    } catch {
      fail('Could not reach the chair network. Check your connection and try again.')
    }
  }

  function reset() {
    setStage('landing')
    setPreview('')
    setResult(null)
  }

  // ── Loading screen ──────────────────────────────────────────
  if (stage === 'loading') {
    return (
      <>
        <Head><title>ChairMate — Analyzing...</title></Head>
        <LoadingScreen preview={preview} />
      </>
    )
  }

  // ── Result screen ───────────────────────────────────────────
  if (stage === 'result' && result) {
    return (
      <>
        <Head><title>ChairMate — Match Found</title></Head>
        <MatchScreen {...result} onReset={reset} />
      </>
    )
  }

  // ── Landing screen ──────────────────────────────────────────
  return (
    <>
      <Head>
        <title>ChairMate — Find Your Seated Soulmate</title>
      </Head>

      <main className="min-h-screen bg-cream">

        {/* Hero */}
        <section className="min-h-[75vh] flex flex-col items-center justify-center px-4 text-center">
          <p className="font-mono text-xs tracking-[.35em] text-muted mb-6 uppercase">
            The Global Chair Matching Protocol
          </p>
          <h1 className="font-serif text-5xl md:text-7xl font-black leading-[1.05] mb-5 animate-fade-in">
            Upload Your Chair.<br />
            <em>Find Your People.</em>
          </h1>
          <p className="font-mono text-sm text-muted max-w-xs mb-10 leading-relaxed">
            Somewhere on Earth, someone sits exactly like you.
          </p>
          <button
            onClick={() => uploadRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="btn-dark px-8 py-3.5 rounded-lg font-mono text-sm tracking-wide"
          >
            Begin Chair Analysis →
          </button>
          <p className="font-mono text-xs text-muted opacity-35 mt-6 italic">
            Divided by borders. United by chairs.
          </p>
        </section>

        {/* Example result, so visitors see what they get before uploading */}
        <ExampleMatch onStart={() => uploadRef.current?.scrollIntoView({ behavior: 'smooth' })} />

        {/* Upload section */}
        <section ref={uploadRef} className="py-20 px-4 border-t border-charcoal/8">
          <div className="max-w-md mx-auto">
            <div className="text-center mb-8">
              <p className="font-mono text-xs tracking-[.3em] text-muted mb-3 uppercase">Step 1 of 1</p>
              <h2 className="font-serif text-3xl font-black mb-2">Submit Your Chair</h2>
              <p className="font-mono text-xs text-muted leading-relaxed">
                The algorithm does not take this lightly. Neither should you.
              </p>
            </div>

            {/* Optional public name */}
            <div className="mb-5">
              <label htmlFor="owner-name" className="font-mono text-xs text-muted block mb-2">Your name (optional)</label>
              <input
                id="owner-name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                maxLength={OWNER_NAME_MAX}
                autoComplete="given-name"
                placeholder="e.g. Priya"
                aria-describedby="owner-name-hint"
                className="w-full border border-charcoal/15 rounded-lg px-4 py-3 font-mono text-xs bg-white/60
                  focus:outline-none focus:border-charcoal/50 text-charcoal placeholder:text-muted/60"
              />
              <p id="owner-name-hint" className="font-mono text-xs text-muted opacity-70 mt-1.5">
                Shown publicly with your chair. A first name or nickname is best.
              </p>
            </div>

            {/* Country selector */}
            <div className="mb-5">
              <label className="font-mono text-xs text-muted block mb-2">Your location (optional)</label>
              <select
                value={country}
                onChange={e => setCountry(e.target.value)}
                className="w-full border border-charcoal/15 rounded-lg px-4 py-3 font-mono text-xs bg-white/60
                  focus:outline-none focus:border-charcoal/50 text-charcoal"
              >
                <option value="">Select country...</option>
                {COUNTRIES.map(c => (
                  <option key={c.code} value={c.name}>{c.flag} {c.name}</option>
                ))}
              </select>
            </div>

            {error && (
              <div role="alert" className="mb-5 border border-red-800/30 bg-red-50 rounded-lg px-4 py-3 font-mono text-xs text-red-900">
                {error}
              </div>
            )}

            <UploadZone onFile={handleFile} />

            {/* Rules */}
            <div className="mt-8 border-t border-charcoal/8 pt-6 space-y-2">
              <p className="font-mono text-xs text-muted opacity-50 tracking-widest uppercase mb-3">
                Chair Requirements
              </p>
              {[
                'Must be a chair. Not a sofa. Not a stool.',
                'Blurry photos accepted. Life is blurry.',
                'Do not photograph a chair you do not own.',
                'No gaming chairs with 6+ adjustment levers.',
                'Your photo joins the public registry. Keep people out of it.',
              ].map(r => (
                <p key={r} className="font-mono text-xs text-muted opacity-60 flex gap-2">
                  <span>—</span><span>{r}</span>
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 px-4 border-t border-charcoal/8 bg-parchment/40">
          <div className="max-w-md mx-auto">
            <div className="ornament mb-8">The Science</div>
            <div className="grid grid-cols-3 gap-5">
              {[
                { n:'01', t:'You upload.', b:'Your chair enters the global network. A moment of consequence.' },
                { n:'02', t:'We analyze.', b:'Visual embeddings extract the essence of your chair.' },
                { n:'03', t:'Fate intervenes.', b:'A match is found. The world is quietly unified.' },
              ].map(({ n, t, b }) => (
                <div key={n}>
                  <p className="font-mono text-xs text-muted opacity-50 mb-1">{n}</p>
                  <p className="font-serif text-base font-bold mb-1">{t}</p>
                  <p className="font-mono text-xs text-muted leading-relaxed opacity-70">{b}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Encounters */}
        <section className="py-16 px-4 border-t border-charcoal/8">
          <div className="max-w-md mx-auto">
            <div className="ornament mb-8">Documented Encounters</div>
            <div className="space-y-3">
              {[
                {
                  from:'🇮🇳 Bengaluru', chair:'Mesh office chair missing one armrest',
                  to:'🇳🇬 Lagos', quote:'"The chair has traveled further than I have."',
                },
                {
                  from:'🇵🇱 Warsaw', chair:'Green plastic chair with a slight lean',
                  to:'🇧🇷 Recife', quote:'"I cried. The algorithm did not, but I felt it understood."',
                },
                {
                  from:'🇩🇪 Leipzig', chair:'Folding chair from a 1998 garden event',
                  to:'🇻🇳 Hanoi', quote:'"We have exchanged coordinates. The chairs speak for us."',
                },
              ].map(({ from, chair, to, quote }) => (
                <div key={from} className="border border-charcoal/10 rounded-lg p-4 space-y-1.5">
                  <div className="flex justify-between font-mono text-xs text-muted">
                    <span>{from}</span><span className="opacity-30">→</span><span>{to}</span>
                  </div>
                  <p className="font-mono text-xs text-muted opacity-50 italic">Chair: &ldquo;{chair}&rdquo;</p>
                  <p className="font-mono text-xs text-charcoal italic">{quote}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Gallery */}
        <Gallery />

        {/* Footer */}
        <footer className="border-t border-charcoal/8 py-10 px-4 text-center">
          <p className="font-serif text-2xl font-black mb-2">ChairMate</p>
          <p className="font-mono text-xs text-muted opacity-40">
            A global chair matching protocol. The chairs are speaking.
          </p>
          <p className="font-mono text-xs text-muted opacity-25 mt-3 max-w-xs mx-auto leading-relaxed">
            Not responsible for emotional attachment to furniture or unexpected international friendships.
          </p>
          <Link href="/credits" className="inline-block font-mono text-xs text-muted opacity-40 underline mt-3">Photo credits</Link>
        </footer>
      </main>
    </>
  )
}
