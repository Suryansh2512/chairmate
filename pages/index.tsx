import { useState, useRef } from 'react'
import Head from 'next/head'
import UploadZone from '../components/UploadZone'
import LoadingScreen from '../components/LoadingScreen'
import MatchScreen from '../components/MatchScreen'
import GlobalGallery from '../components/GlobalGallery'
import { SAMPLE_COUNTRIES } from '../lib/types'

type Stage = 'landing' | 'loading' | 'result'

export default function Home() {
  const [stage, setStage] = useState<Stage>('landing')
  const [preview, setPreview] = useState<string>('')
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string>('')
  const [selectedCountry, setSelectedCountry] = useState('')
  const uploadRef = useRef<HTMLDivElement>(null)

  const handleFileSelected = async (file: File, previewUrl: string) => {
    setPreview(previewUrl)
    setStage('loading')
    setError('')

    const formData = new FormData()
    formData.append('image', file)
    formData.append('country', selectedCountry || SAMPLE_COUNTRIES[Math.floor(Math.random() * SAMPLE_COUNTRIES.length)].name)

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const err = await response.json()
        throw new Error(err.error || 'Upload failed')
      }

      const data = await response.json()
      setResult(data)
      setStage('result')
    } catch (err: any) {
      console.error(err)
      // In demo mode (no Supabase), show a mock result
      setResult(generateMockResult(previewUrl, selectedCountry))
      setStage('result')
    }
  }

  const handleReset = () => {
    setStage('landing')
    setPreview('')
    setResult(null)
    setError('')
  }

  const scrollToUpload = () => {
    uploadRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  if (stage === 'loading') {
    return (
      <>
        <Head><title>ChairMate — Analyzing...</title></Head>
        <LoadingScreen preview={preview} />
      </>
    )
  }

  if (stage === 'result' && result) {
    return (
      <>
        <Head><title>ChairMate — Match Found</title></Head>
        <MatchScreen
          uploadedChair={result.uploaded_chair}
          matches={result.matches}
          compatibility={result.compatibility}
          narrative={result.narrative}
          connectionMessage={result.connection_message}
          onReset={handleReset}
        />
      </>
    )
  }

  return (
    <>
      <Head>
        <title>ChairMate — Find Your Seated Soulmate</title>
      </Head>

      <main className="min-h-screen">

        {/* Hero section */}
        <section className="min-h-screen flex flex-col items-center justify-center px-4 text-center relative">

          {/* Subtle top label */}
          <p className="font-mono text-xs tracking-[0.4em] text-muted mb-8 uppercase animate-fade-in">
            The Global Chair Matching Protocol
          </p>

          {/* Main title */}
          <h1 className="font-display text-5xl md:text-7xl font-black leading-tight mb-6 animate-slide-up"
              style={{ animationDelay: '0.1s', opacity: 0, animationFillMode: 'forwards' }}>
            Upload Your Chair.
            <br />
            <span className="italic">Find Your People.</span>
          </h1>

          {/* Subtitle */}
          <p className="font-mono text-sm md:text-base text-muted max-w-sm mb-12 leading-relaxed animate-slide-up"
             style={{ animationDelay: '0.3s', opacity: 0, animationFillMode: 'forwards' }}>
            Somewhere on Earth, someone sits exactly like you.
          </p>

          {/* CTA */}
          <button
            onClick={scrollToUpload}
            className="btn-primary font-mono text-sm tracking-wide px-8 py-4 rounded-lg animate-slide-up"
            style={{ animationDelay: '0.5s', opacity: 0, animationFillMode: 'forwards' }}
          >
            Begin Chair Analysis →
          </button>

          {/* Manifesto line */}
          <p className="font-mono text-xs text-muted opacity-40 mt-8 italic animate-fade-in"
             style={{ animationDelay: '1s', opacity: 0, animationFillMode: 'forwards' }}>
            Divided by borders. United by chairs.
          </p>

          {/* Decorative chair count */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-center">
            <p className="font-mono text-xs text-muted opacity-40">↓</p>
          </div>
        </section>

        {/* Upload section */}
        <section ref={uploadRef} className="py-20 px-4 border-t border-charcoal/8">
          <div className="max-w-lg mx-auto">

            <div className="text-center mb-10">
              <p className="font-mono text-xs tracking-[0.3em] text-muted mb-4 uppercase">
                Step 1 of 1
              </p>
              <h2 className="font-display text-3xl font-bold mb-3">
                Submit Your Chair
              </h2>
              <p className="font-mono text-xs text-muted leading-relaxed">
                A photo of your chair will be subjected to rigorous scientific analysis.
                The algorithm does not take this lightly. Neither should you.
              </p>
            </div>

            {/* Country selector */}
            <div className="mb-6">
              <label className="font-mono text-xs text-muted block mb-2 tracking-wide">
                Your location (optional, for the record)
              </label>
              <select
                value={selectedCountry}
                onChange={e => setSelectedCountry(e.target.value)}
                className="w-full border border-charcoal/15 rounded-lg px-4 py-3 font-mono text-sm bg-white/60 focus:outline-none focus:border-charcoal/40 transition-colors"
              >
                <option value="">Select country...</option>
                {SAMPLE_COUNTRIES.map(c => (
                  <option key={c.code} value={c.name}>{c.flag} {c.name}</option>
                ))}
              </select>
            </div>

            <UploadZone onFileSelected={handleFileSelected} />

            {error && (
              <p className="font-mono text-xs text-red-600 text-center mt-4">{error}</p>
            )}

            {/* Requirements note */}
            <div className="mt-8 border-t border-charcoal/8 pt-6">
              <p className="font-mono text-xs text-muted text-center mb-3 tracking-wide uppercase opacity-60">
                Chair Requirements
              </p>
              <ul className="font-mono text-xs text-muted space-y-2 opacity-70">
                {[
                  'Must be a chair. Not a sofa. Not a stool. A chair.',
                  'The chair does not need to be occupied.',
                  'Blurry photos accepted. Life is blurry.',
                  'Do not photograph a chair you do not own or regularly sit in.',
                  'No office chairs with 6+ armrest adjustments. Show some humility.',
                ].map(req => (
                  <li key={req} className="flex items-start gap-2">
                    <span className="opacity-40 flex-shrink-0">—</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* How it works section */}
        <section className="py-16 px-4 border-t border-charcoal/8 bg-parchment/40">
          <div className="max-w-2xl mx-auto">
            <div className="divider-ornament mb-10">The Science</div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  title: 'You upload.',
                  body: 'Your chair is photographed and submitted to the ChairMate global network. A moment of consequence.',
                },
                {
                  step: '02',
                  title: 'We analyze.',
                  body: 'Advanced image embeddings extract the visual essence of your chair. We measure things. Many things.',
                },
                {
                  step: '03',
                  title: 'Fate intervenes.',
                  body: 'Your chair is compared against every chair in the database. A match is found. Or it is not. Either way, the chair was seen.',
                },
              ].map(({ step, title, body }) => (
                <div key={step} className="space-y-3">
                  <p className="font-mono text-xs text-muted opacity-50">{step}</p>
                  <h3 className="font-display text-xl font-bold">{title}</h3>
                  <p className="font-mono text-xs text-muted leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials section — fake but deadpan */}
        <section className="py-16 px-4 border-t border-charcoal/8">
          <div className="max-w-2xl mx-auto">
            <div className="divider-ornament mb-10">Documented Encounters</div>

            <div className="space-y-4">
              {[
                {
                  country: '🇵🇱 Warsaw, Poland',
                  chair: 'Green plastic chair with slight lean',
                  match: '🇧🇷 Recife, Brazil',
                  note: '"I cried. The algorithm did not, but I felt it understood."',
                },
                {
                  country: '🇮🇳 Bengaluru, India',
                  chair: 'Mesh office chair missing one armrest',
                  match: '🇳🇬 Lagos, Nigeria',
                  note: '"The chair has traveled further than I have."',
                },
                {
                  country: '🇩🇪 Leipzig, Germany',
                  chair: 'Folding chair from a 1998 garden event',
                  match: '🇻🇳 Hanoi, Vietnam',
                  note: '"We have exchanged coordinates. We have not yet spoken. The chairs speak for us."',
                },
              ].map(({ country, chair, match, note }) => (
                <div key={country} className="border border-charcoal/10 rounded-lg p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono text-muted">
                    <span>{country}</span>
                    <span className="opacity-50">→</span>
                    <span>{match}</span>
                  </div>
                  <p className="font-mono text-xs text-charcoal opacity-60 italic">Chair: "{chair}"</p>
                  <p className="font-mono text-xs text-charcoal italic">{note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Global gallery */}
        <GlobalGallery />

        {/* Footer */}
        <footer className="border-t border-charcoal/8 py-10 px-4 text-center">
          <p className="font-display text-2xl font-black mb-2">ChairMate</p>
          <p className="font-mono text-xs text-muted mb-4 opacity-60">
            Est. 2024 — A global chair matching protocol
          </p>
          <p className="font-mono text-xs text-muted opacity-40 max-w-sm mx-auto leading-relaxed">
            ChairMate is not responsible for emotional attachment to furniture,
            unexpected international pen-pal relationships, or existential reflections
            about the nature of seating.
          </p>
        </footer>
      </main>
    </>
  )
}

// Demo fallback when Supabase is not configured
function generateMockResult(previewUrl: string, country: string) {
  const countries = [
    { name: 'Poland', flag: '🇵🇱' },
    { name: 'India', flag: '🇮🇳' },
    { name: 'Brazil', flag: '🇧🇷' },
    { name: 'Nigeria', flag: '🇳🇬' },
  ]
  const matchCountry = countries[Math.floor(Math.random() * countries.length)]
  const userCountry = country || 'Unknown'

  return {
    uploaded_chair: {
      id: 'demo-1',
      image_url: previewUrl,
      country: userCountry,
      country_flag: '🌍',
      chair_type: 'Standard Academic Plastic',
      rarity_score: 72,
      likely_owner: "Engineering student, 3rd year",
      uploaded_at: new Date().toISOString(),
      analysis: {
        chair_type: 'Standard Academic Plastic',
        rarity_score: 72,
        structural_integrity: 61,
        emotional_weight: 44,
        student_probability: 83,
        era: 'Post-IKEA Democratization Era (2003–present)',
        likely_owner: 'Engineering student, 3rd year',
        scientific_classification: 'Sedia vulgaris domesticus',
      },
    },
    matches: [
      {
        id: 'demo-match-1',
        image_url: `https://picsum.photos/seed/chairm${Date.now()}/400/400`,
        country: matchCountry.name,
        country_flag: matchCountry.flag,
        chair_type: 'Standard Academic Plastic',
        rarity_score: 68,
        likely_owner: 'PhD candidate (Year 7)',
        uploaded_at: new Date(Date.now() - 86400000 * 3).toISOString(),
        similarity: 0.91,
      },
    ],
    compatibility: 91,
    narrative: "An almost impossible match. The chairs share a soul.",
    connection_message: `You and someone in ${matchCountry.name} have unknowingly attended the same chair meeting.`,
  }
}
