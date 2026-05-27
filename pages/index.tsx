import { useState, useRef } from 'react'
import Head from 'next/head'
import UploadZone from '../components/UploadZone'
import LoadingScreen from '../components/LoadingScreen'
import MatchScreen from '../components/MatchScreen'
import Gallery from '../components/Gallery'
import { COUNTRIES, UploadResponse } from '../lib/types'

type Stage = 'landing' | 'loading' | 'result'

// ── Mock result for demo / when API is unavailable ────────────
function mockResult(previewUrl: string, country: string): UploadResponse {
  const c = COUNTRIES.find(x => x.name === country) ?? COUNTRIES[0]
  const match = COUNTRIES[3]
  return {
    chair: {
      id: 'demo',
      image_url: previewUrl,
      country: c.name,
      country_flag: c.flag,
      chair_type: 'Standard Academic Plastic',
      rarity_score: 72,
      structural_score: 61,
      emotional_score: 44,
      student_prob: 83,
      era: 'Post-IKEA Democratization Era (2003–present)',
      scientific_name: 'Sedia vulgaris domesticus',
      likely_owner: 'Engineering student, 3rd year',
      uploaded_at: new Date().toISOString(),
    },
    matches: [{
      id: 'demo-m1',
      image_url: 'https://picsum.photos/seed/matchchair/400/400',
      country: match.name,
      country_flag: match.flag,
      chair_type: 'Standard Academic Plastic',
      rarity_score: 68,
      structural_score: 55,
      emotional_score: 40,
      student_prob: 79,
      era: 'Post-IKEA Democratization Era (2003–present)',
      scientific_name: 'Sedia vulgaris domesticus',
      likely_owner: 'PhD candidate (Year 7)',
      uploaded_at: new Date(Date.now() - 86400000).toISOString(),
      similarity: 0.91,
    }],
    compatibility: 91,
    narrative: "An almost impossible match. The chairs share a soul.",
    connection_msg: `You and someone in ${match.name} have unknowingly attended the same chair meeting.`,
  }
}

// ── Convert File to base64 ────────────────────────────────────
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload  = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function Home() {
  const [stage,    setStage]    = useState<Stage>('landing')
  const [preview,  setPreview]  = useState('')
  const [result,   setResult]   = useState<UploadResponse | null>(null)
  const [country,  setCountry]  = useState('')
  const uploadRef = useRef<HTMLDivElement>(null)

  async function handleFile(file: File) {
    const previewUrl = URL.createObjectURL(file)
    setPreview(previewUrl)
    setStage('loading')

    try {
      const base64 = await fileToBase64(file)
      const resp = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type,
          country: country || undefined,
        }),
      })

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}))
        console.error('Upload failed:', err)
        // Fall back to demo mode rather than crashing
        setResult(mockResult(previewUrl, country || COUNTRIES[0].name))
      } else {
        const data = await resp.json()
        setResult(data)
      }
    } catch (e) {
      console.error('Network error, showing demo result:', e)
      setResult(mockResult(previewUrl, country || COUNTRIES[0].name))
    }

    setStage('result')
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
        <section className="min-h-[90vh] flex flex-col items-center justify-center px-4 text-center">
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
        </footer>
      </main>
    </>
  )
}
