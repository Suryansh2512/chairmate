import { useEffect, useState } from 'react'
import { LOADING_MSGS } from '../lib/types'

const STEPS = [
  'Image ingested into analysis pipeline',
  'Embedding generated from visual data',
  'Global chair database queried',
  'Matches ranked by chair kinship score',
  'Results prepared for emotional delivery',
]
const STEP_DELAYS = [700, 1500, 2500, 3300, 4000]

interface Props { preview: string }

export default function LoadingScreen({ preview }: Props) {
  const [msgIdx,    setMsgIdx]    = useState(0)
  const [doneSteps, setDoneSteps] = useState<number[]>([])
  const [dots,      setDots]      = useState('')
  const [slow,      setSlow]      = useState(false)

  useEffect(() => {
    const mi = setInterval(() => setMsgIdx(i => (i + 1) % LOADING_MSGS.length), 1700)
    const di = setInterval(() => setDots(d => d.length >= 3 ? '' : d + '.'), 400)

    const timers = STEP_DELAYS.map((delay, idx) =>
      setTimeout(() => setDoneSteps(s => [...s, idx]), delay)
    )
    // The first upload after a quiet spell loads the AI models (8-10 s)
    timers.push(setTimeout(() => setSlow(true), 6000))

    return () => {
      clearInterval(mi)
      clearInterval(di)
      timers.forEach(clearTimeout)
    }
  }, [])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16 bg-cream">
      <div className="w-full max-w-sm">

        <div className="text-center mb-10">
          <p className="font-mono text-xs tracking-[.3em] text-muted mb-3 uppercase">
            ChairMate Analysis Protocol
          </p>
          <h1 className="font-serif text-3xl font-black mb-2">Specimen Under Review</h1>
          <p className="font-mono text-xs text-muted">Please do not disturb the algorithm.</p>
        </div>

        {/* Image with scanline */}
        <div className="relative rounded-lg overflow-hidden border border-charcoal/10 bg-parchment aspect-[4/3] mb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Your chair" className="w-full h-full object-cover opacity-75" />
          <div className="scan-line" />
          {/* Corner brackets */}
          {['top-3 left-3 border-t border-l','top-3 right-3 border-t border-r',
            'bottom-3 left-3 border-b border-l','bottom-3 right-3 border-b border-r'].map(cls => (
            <div key={cls} className={`absolute w-5 h-5 border-charcoal/40 ${cls}`} />
          ))}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-charcoal text-cream text-xs font-mono px-3 py-0.5 rounded-full tracking-widest">
            ANALYZING
          </div>
        </div>

        {/* Current message */}
        <div className="border border-charcoal/10 rounded-lg p-4 mb-5 flex items-start gap-3 bg-white/40">
          <span className="w-1.5 h-1.5 rounded-full bg-charcoal mt-1.5 flex-shrink-0 animate-pulse" />
          <p key={msgIdx} className="font-mono text-xs text-charcoal msg-in leading-relaxed">
            {LOADING_MSGS[msgIdx]}{dots}
          </p>
        </div>

        {/* Progress bar */}
        <div className="mb-5">
          <div className="h-px bg-charcoal/10 rounded overflow-hidden">
            <div className="h-full bg-charcoal rounded prog-fill" />
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-2.5">
          {STEPS.map((step, i) => {
            const done = doneSteps.includes(i)
            return (
              <div key={step} className={`flex items-center gap-3 transition-opacity duration-500 ${done ? 'opacity-100' : 'opacity-30'}`}>
                <div className={`step-circle w-4 h-4 rounded-full flex items-center justify-center text-xs flex-shrink-0 transition-all duration-300 ${done ? 'bg-charcoal text-cream' : 'border border-charcoal/20'}`}>
                  {done && '✓'}
                </div>
                <span className="font-mono text-xs text-charcoal">{step}</span>
              </div>
            )
          })}
        </div>

        {slow && (
          <p className="font-mono text-xs text-muted text-center mt-8 msg-in">
            Waking up the chair network. The first chair after a quiet spell takes a few extra seconds.
          </p>
        )}

        <p className="font-mono text-xs text-muted text-center mt-10 opacity-40 italic">
          The algorithm takes this very seriously.
        </p>
      </div>
    </div>
  )
}
