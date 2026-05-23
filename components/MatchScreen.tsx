import { useState } from 'react'
import Image from 'next/image'
import { Chair, getRarityLabel } from '../lib/types'

interface MatchScreenProps {
  uploadedChair: Chair & { analysis: any }
  matches: (Chair & { similarity: number })[]
  compatibility: number
  narrative: string
  connectionMessage: string
  onReset: () => void
}

export default function MatchScreen({
  uploadedChair,
  matches,
  compatibility,
  narrative,
  connectionMessage,
  onReset,
}: MatchScreenProps) {
  const [activeTab, setActiveTab] = useState<'match' | 'analysis' | 'relatives'>('match')
  const topMatch = matches[0]
  const analysis = uploadedChair.analysis

  const circumference = 2 * Math.PI * 54
  const strokeDashoffset = circumference - (compatibility / 100) * circumference

  return (
    <div className="min-h-screen px-4 py-12 max-w-2xl mx-auto">

      {/* Header */}
      <div className="text-center mb-10">
        <p className="font-mono text-xs tracking-[0.3em] text-muted mb-3 uppercase">
          Analysis Complete
        </p>
        <h1 className="font-display text-4xl md:text-5xl font-black mb-3">
          Match Found.
        </h1>
        <p className="font-mono text-sm text-muted">
          The chair network has spoken.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 mb-8 border border-charcoal/15 rounded-lg overflow-hidden">
        {[
          { key: 'match', label: 'Your Match' },
          { key: 'analysis', label: 'Chair Report' },
          { key: 'relatives', label: 'Chair Family' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`flex-1 py-3 font-mono text-xs tracking-wide transition-all duration-200 ${
              activeTab === tab.key
                ? 'bg-charcoal text-cream'
                : 'text-muted hover:text-charcoal'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* MATCH TAB */}
      {activeTab === 'match' && (
        <div className="animate-fade-in">

          {/* Compatibility score */}
          <div className="flex flex-col items-center mb-10">
            <div className="relative w-32 h-32 mb-4">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(26,26,26,0.08)" strokeWidth="4"/>
                <circle
                  cx="60" cy="60" r="54"
                  fill="none"
                  stroke="#1A1A1A"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 2s ease-out' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-3xl font-black">{compatibility}%</span>
              </div>
            </div>
            <p className="font-mono text-sm font-medium mb-1">Chair Compatibility</p>
            <p className="font-mono text-xs text-muted text-center max-w-xs italic">
              "{narrative}"
            </p>
          </div>

          {/* Chair comparison */}
          {topMatch ? (
            <>
              <div className="grid grid-cols-2 gap-4 mb-6">
                {/* Your chair */}
                <div className="space-y-2">
                  <p className="font-mono text-xs text-muted text-center">Your Chair</p>
                  <div className="aspect-square rounded-lg overflow-hidden border border-charcoal/10 bg-parchment">
                    <img
                      src={uploadedChair.image_url}
                      alt="Your chair"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-center">
                    <span className="font-mono text-xs bg-charcoal/5 px-2 py-1 rounded">
                      {uploadedChair.country_flag} {uploadedChair.country}
                    </span>
                  </div>
                </div>

                {/* Match chair */}
                <div className="space-y-2">
                  <p className="font-mono text-xs text-muted text-center">Their Chair</p>
                  <div className="aspect-square rounded-lg overflow-hidden border border-charcoal/10 bg-parchment">
                    <img
                      src={topMatch.image_url}
                      alt="Matched chair"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-center">
                    <span className="font-mono text-xs bg-charcoal/5 px-2 py-1 rounded">
                      {topMatch.country_flag} {topMatch.country}
                    </span>
                  </div>
                </div>
              </div>

              {/* Connection message */}
              <div className="border border-charcoal/10 rounded-lg p-5 text-center mb-6 bg-white/40">
                <p className="font-mono text-sm text-charcoal leading-relaxed">
                  {connectionMessage}
                </p>
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="stat-pill rounded-lg p-4 text-center">
                  <p className="font-mono text-xs text-muted mb-1">Chair Rarity</p>
                  <p className="font-mono text-xs font-medium">{getRarityLabel(analysis?.rarity_score || 50)}</p>
                </div>
                <div className="stat-pill rounded-lg p-4 text-center">
                  <p className="font-mono text-xs text-muted mb-1">Likely Owner</p>
                  <p className="font-mono text-xs font-medium leading-tight">{analysis?.likely_owner || 'Unknown'}</p>
                </div>
                <div className="stat-pill rounded-lg p-4 text-center">
                  <p className="font-mono text-xs text-muted mb-2">Student Probability</p>
                  <div className="w-full bg-charcoal/10 h-1 rounded-full">
                    <div
                      className="bg-charcoal h-1 rounded-full transition-all duration-1000"
                      style={{ width: `${analysis?.student_probability || 60}%` }}
                    />
                  </div>
                  <p className="font-mono text-xs mt-1">{analysis?.student_probability || 60}%</p>
                </div>
                <div className="stat-pill rounded-lg p-4 text-center">
                  <p className="font-mono text-xs text-muted mb-2">Emotional Resilience</p>
                  <div className="w-full bg-charcoal/10 h-1 rounded-full">
                    <div
                      className="bg-charcoal h-1 rounded-full transition-all duration-1000"
                      style={{ width: `${analysis?.emotional_weight || 45}%` }}
                    />
                  </div>
                  <p className="font-mono text-xs mt-1">{analysis?.emotional_weight || 45}%</p>
                </div>
              </div>
            </>
          ) : (
            <div className="border border-charcoal/10 rounded-lg p-10 text-center">
              <p className="font-mono text-sm text-muted mb-2">No match found yet.</p>
              <p className="font-mono text-xs text-muted opacity-60">
                Your chair is the first of its kind. A pioneer. A legend.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ANALYSIS TAB */}
      {activeTab === 'analysis' && analysis && (
        <div className="animate-fade-in space-y-4">
          <div className="border border-charcoal/10 rounded-lg overflow-hidden">
            <div className="bg-charcoal text-cream px-5 py-3">
              <p className="font-mono text-xs tracking-wide">OFFICIAL CHAIR REPORT</p>
            </div>
            <div className="divide-y divide-charcoal/8">
              {[
                { label: 'Scientific Classification', value: analysis.scientific_classification },
                { label: 'Chair Type', value: analysis.chair_type },
                { label: 'Estimated Era', value: analysis.era },
                { label: 'Rarity Score', value: `${analysis.rarity_score}/100 — ${getRarityLabel(analysis.rarity_score)}` },
                { label: 'Structural Integrity', value: `${analysis.structural_integrity}% — ${analysis.structural_integrity > 70 ? 'Still functional' : 'Spiritually compromised'}` },
                { label: 'Likely Owner', value: analysis.likely_owner },
              ].map(({ label, value }) => (
                <div key={label} className="px-5 py-4 grid grid-cols-2 gap-4">
                  <p className="font-mono text-xs text-muted">{label}</p>
                  <p className="font-mono text-xs text-charcoal">{value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-charcoal/10 rounded-lg p-5 text-center">
            <p className="font-mono text-xs text-muted italic">
              This report was generated by the ChairMate Analysis Protocol and should not be used
              for structural engineering, legal proceedings, or emotional support.
            </p>
          </div>
        </div>
      )}

      {/* RELATIVES TAB */}
      {activeTab === 'relatives' && (
        <div className="animate-fade-in">
          <p className="font-mono text-xs text-muted text-center mb-6">
            Other chairs sharing your chair's DNA.
          </p>
          {matches.length > 0 ? (
            <div className="space-y-3">
              {matches.map((match, i) => (
                <div key={match.id} className="flex items-center gap-4 border border-charcoal/10 rounded-lg p-4">
                  <div className="font-mono text-xs text-muted w-4 flex-shrink-0">{i + 1}</div>
                  <div className="w-16 h-16 rounded overflow-hidden flex-shrink-0 bg-parchment">
                    <img src={match.image_url} alt="Chair" className="w-full h-full object-cover"/>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-base">{match.country_flag}</span>
                      <span className="font-mono text-xs text-charcoal">{match.country}</span>
                    </div>
                    <p className="font-mono text-xs text-muted truncate">{match.chair_type}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-mono text-sm font-medium">{Math.round(match.similarity * 100)}%</p>
                    <p className="font-mono text-xs text-muted">kinship</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-charcoal/10 rounded-lg p-10 text-center">
              <p className="font-mono text-sm text-muted">No relatives found yet.</p>
              <p className="font-mono text-xs text-muted opacity-60 mt-2">Be the first in your chair family.</p>
            </div>
          )}
        </div>
      )}

      {/* Reset button */}
      <button
        onClick={onReset}
        className="w-full mt-10 py-4 btn-primary font-mono text-sm tracking-wide rounded-lg"
      >
        Upload Another Chair
      </button>

      <p className="font-mono text-xs text-muted text-center mt-4 opacity-50">
        Your chair has been added to the global registry.
      </p>
    </div>
  )
}
