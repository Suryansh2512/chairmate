import { useEffect, useState } from 'react'
import { LOADING_MESSAGES } from '../lib/types'

interface LoadingScreenProps {
  preview: string
}

export default function LoadingScreen({ preview }: LoadingScreenProps) {
  const [messageIndex, setMessageIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [dots, setDots] = useState('')

  useEffect(() => {
    const messageInterval = setInterval(() => {
      setMessageIndex(i => (i + 1) % LOADING_MESSAGES.length)
    }, 1800)

    const dotsInterval = setInterval(() => {
      setDots(d => d.length >= 3 ? '' : d + '.')
    }, 400)

    const progressInterval = setInterval(() => {
      setProgress(p => {
        if (p >= 95) return p
        return p + (Math.random() * 8)
      })
    }, 300)

    return () => {
      clearInterval(messageInterval)
      clearInterval(dotsInterval)
      clearInterval(progressInterval)
    }
  }, [])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg">

        {/* Header */}
        <div className="text-center mb-12">
          <p className="font-mono text-xs tracking-[0.3em] text-muted mb-4 uppercase">
            ChairMate Analysis Protocol
          </p>
          <div className="font-display text-2xl font-bold mb-2">
            Specimen Under Review
          </div>
          <p className="font-mono text-sm text-muted">
            Please do not disturb the algorithm.
          </p>
        </div>

        {/* Chair image preview */}
        <div className="relative mb-10">
          <div className="scanlines relative border border-charcoal/10 rounded-lg overflow-hidden aspect-[4/3] bg-parchment">
            <img
              src={preview}
              alt="Your chair"
              className="w-full h-full object-cover opacity-80"
            />
            {/* Scanning line effect */}
            <div className="absolute inset-0 pointer-events-none">
              <div
                className="absolute left-0 right-0 h-px bg-charcoal/20"
                style={{
                  top: `${(progress % 100)}%`,
                  transition: 'top 0.3s linear',
                }}
              />
            </div>
            {/* Corner brackets */}
            <div className="absolute top-3 left-3 w-6 h-6 border-t border-l border-charcoal/40" />
            <div className="absolute top-3 right-3 w-6 h-6 border-t border-r border-charcoal/40" />
            <div className="absolute bottom-3 left-3 w-6 h-6 border-b border-l border-charcoal/40" />
            <div className="absolute bottom-3 right-3 w-6 h-6 border-b border-r border-charcoal/40" />
          </div>

          {/* Status badge */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-charcoal text-cream text-xs font-mono px-4 py-1 rounded-full">
            ANALYZING
          </div>
        </div>

        {/* Current operation */}
        <div className="border border-charcoal/10 rounded-lg p-6 mb-6 bg-white/40">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-charcoal mt-1.5 animate-pulse flex-shrink-0" />
            <p
              key={messageIndex}
              className="font-mono text-sm text-charcoal message-type"
            >
              {LOADING_MESSAGES[messageIndex]}{dots}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <span className="font-mono text-xs text-muted">Global Chair Network Query</span>
            <span className="font-mono text-xs text-charcoal">{Math.round(Math.min(progress, 95))}%</span>
          </div>
          <div className="h-px bg-charcoal/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-charcoal rounded-full transition-all duration-300"
              style={{ width: `${Math.min(progress, 95)}%` }}
            />
          </div>
        </div>

        {/* Sub-operations */}
        <div className="space-y-2">
          {[
            { label: 'Image ingested', done: progress > 15 },
            { label: 'Embedding generated', done: progress > 35 },
            { label: 'Database queried', done: progress > 55 },
            { label: 'Matches ranked by chair kinship', done: progress > 75 },
            { label: 'Results prepared for emotional delivery', done: progress > 90 },
          ].map(({ label, done }) => (
            <div key={label} className="flex items-center gap-3">
              <div className={`w-4 h-4 border rounded-full flex items-center justify-center transition-all duration-500 ${
                done ? 'border-charcoal bg-charcoal' : 'border-charcoal/20'
              }`}>
                {done && (
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                    <path d="M1 4l2 2 4-4" stroke="#F5F2EC" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                )}
              </div>
              <span className={`font-mono text-xs transition-all duration-300 ${
                done ? 'text-charcoal' : 'text-muted opacity-50'
              }`}>
                {label}
              </span>
            </div>
          ))}
        </div>

        {/* Disclaimer */}
        <p className="font-mono text-xs text-muted text-center mt-10 opacity-50">
          The algorithm takes this very seriously.
        </p>
      </div>
    </div>
  )
}
