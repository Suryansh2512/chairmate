import { useState } from 'react'
import { UploadResponse, rarityLabel, weakMatchNote, WEAK_MATCH_BELOW } from '../lib/types'
import RarityReveal from './RarityReveal'

interface Props extends UploadResponse {
  onReset: () => void
}

type Tab = 'match' | 'report' | 'family'

export default function MatchScreen({ chair, matches, compatibility, narrative, connection_msg, onReset }: Props) {
  const [tab, setTab] = useState<Tab>('match')
  const top = matches[0]
  const C = 2 * Math.PI * 48
  const offset = C - (compatibility / 100) * C

  return (
    <div className="min-h-screen bg-cream px-4 py-12">
      <div className="max-w-md mx-auto">

        {/* Header */}
        <div className="text-center mb-8">
          <p className="font-mono text-xs tracking-[.3em] text-muted mb-3 uppercase">Analysis Complete</p>
          <h1 className="font-serif text-4xl font-black mb-2">{!top ? 'Chair Registered.' : compatibility >= 45 ? 'Match Found.' : 'Nearest Chair Found.'}</h1>
          <p className="font-mono text-xs text-muted">The chair network has spoken.</p>
        </div>

        {/* Tabs */}
        <div className="flex border border-charcoal/15 rounded-lg overflow-hidden mb-6">
          {(['match', 'report', 'family'] as Tab[]).map((t, i) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 font-mono text-xs tracking-wide transition-all duration-150
                ${tab === t ? 'tab-active' : 'tab-inactive'}
                ${i < 2 ? 'border-r border-charcoal/10' : ''}`}
            >
              {t === 'match' ? 'Your Match' : t === 'report' ? 'Chair Report' : 'Chair Family'}
            </button>
          ))}
        </div>

        {/* ── MATCH TAB ── */}
        {tab === 'match' && (
          <div className="animate-fade-in">
            {/* Compatibility ring */}
            <div className="flex flex-col items-center mb-8">
              {top && <svg width="120" height="120" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="48" fill="none" stroke="rgba(26,26,26,0.08)" strokeWidth="5"/>
                <circle
                  cx="60" cy="60" r="48" fill="none"
                  stroke="#1A1A1A" strokeWidth="5" strokeLinecap="round"
                  strokeDasharray={C} strokeDashoffset={offset}
                  transform="rotate(-90 60 60)"
                  style={{ transition: 'stroke-dashoffset 1.8s ease-out' }}
                />
                <text x="60" y="56" textAnchor="middle" fontFamily="Playfair Display,serif" fontSize="24" fontWeight="900" fill="#1A1A1A">{compatibility}%</text>
                <text x="60" y="70" textAnchor="middle" fontFamily="IBM Plex Mono,monospace" fontSize="8" fill="#6B6B6B">COMPATIBILITY</text>
              </svg>}
              <p className="font-mono text-xs text-muted italic text-center max-w-xs mt-2">
                &ldquo;{narrative}&rdquo;
              </p>
            </div>

            {/* Chair pair */}
            {top ? (
              <>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 items-center mb-4">
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={chair.image_url} alt="Your chair"
                      className="aspect-square w-full object-cover rounded-lg border border-charcoal/10 bg-parchment" />
                    <p className="font-mono text-xs text-muted text-center mt-1.5 truncate" title={chair.owner_name ?? undefined}>
                      {chair.country_flag} {chair.owner_name ? `${chair.owner_name} (you)` : 'You'}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-muted">↔</span>
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={top.image_url} alt="Match"
                      className="aspect-square w-full object-cover rounded-lg border border-charcoal/10 bg-parchment" />
                    <p className="font-mono text-xs text-muted text-center mt-1.5 truncate" title={whoFrom(top)}>{top.country_flag} {whoFrom(top)}</p>
                    <PhotoCredit chair={top} className="text-center" />
                  </div>
                </div>

                <div className="bg-white/50 border border-charcoal/10 rounded-lg p-4 text-center font-mono text-xs leading-relaxed mb-5">
                  {connection_msg}
                </div>

                {compatibility < WEAK_MATCH_BELOW && (
                  <div role="note" className="border border-dashed border-charcoal/25 rounded-lg p-4 mb-5 font-mono text-xs leading-relaxed">
                    <p className="tracking-[.2em] text-muted uppercase mb-2">A note from the analysts</p>
                    <p className="text-charcoal mb-2">{weakMatchNote(chair.id)}</p>
                    <p className="text-muted">
                      The match above is the closest chair in the registry today. ChairMate is new and the
                      registry is still small, so matches get closer as more people upload their chairs.
                      Share yours and recruit some chairs.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="border border-charcoal/10 rounded-lg p-8 text-center mb-5">
                <p className="font-mono text-xs text-muted">No matches yet. Your chair is a pioneer.</p>
              </div>
            )}

            {/* Rarity is the punchline, so it gets its own big card */}
            <div className="mb-2.5">
              <RarityReveal score={chair.rarity_score} />
            </div>

            {/* Stat grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2 border border-charcoal/10 rounded-lg p-3 bg-parchment/30">
                <p className="font-mono text-xs text-muted mb-1">Likely Owner</p>
                <p className="font-mono text-xs text-charcoal leading-snug">{chair.likely_owner}</p>
              </div>
              {[
                { label: 'Student Probability', val: chair.student_prob },
                { label: 'Emotional Resilience', val: chair.emotional_score },
              ].map(s => (
                <div key={s.label} className="border border-charcoal/10 rounded-lg p-3 bg-parchment/30">
                  <p className="font-mono text-xs text-muted mb-2">{s.label}</p>
                  <div className="h-0.5 bg-charcoal/10 rounded mb-1">
                    <div className="h-full bg-charcoal rounded transition-all duration-1000" style={{ width: `${s.val}%` }} />
                  </div>
                  <p className="font-mono text-xs text-charcoal">{s.val}%</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── REPORT TAB ── */}
        {tab === 'report' && (
          <div className="animate-fade-in border border-charcoal/10 rounded-lg overflow-hidden">
            <div className="bg-charcoal text-cream px-4 py-3 font-mono text-xs tracking-widest">
              OFFICIAL CHAIR REPORT
            </div>
            {[
              ['Scientific Classification', chair.scientific_name],
              ['Chair Type',               chair.chair_type],
              ['Estimated Era',            chair.era],
              ['Rarity Score',             `${chair.rarity_score}/100 — ${rarityLabel(chair.rarity_score)}`],
              ['Structural Integrity',     `${chair.structural_score}% — ${chair.structural_score > 65 ? 'Functional' : 'Spiritually compromised'}`],
              ['Likely Owner',             chair.likely_owner],
              ...(chair.owner_name ? [['Registered Sitter', chair.owner_name]] : []),
              ['Country of Record',        `${chair.country_flag} ${chair.country}`],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-2 gap-4 px-4 py-3 border-t border-charcoal/6 text-xs font-mono">
                <span className="text-muted">{k}</span>
                <span className="text-charcoal">{v}</span>
              </div>
            ))}
            <div className="px-4 py-3 border-t border-charcoal/6 font-mono text-xs text-muted italic opacity-60">
              This report should not be used for structural engineering or legal proceedings.
            </div>
          </div>
        )}

        {/* ── FAMILY TAB ── */}
        {tab === 'family' && (
          <div className="animate-fade-in space-y-3">
            <p className="font-mono text-xs text-muted text-center mb-4">
              Other chairs sharing your chair&apos;s DNA.
            </p>
            {matches.length === 0 && (
              <div className="border border-charcoal/10 rounded-lg p-8 text-center">
                <p className="font-mono text-xs text-muted">No relatives found. Be the first in your chair family.</p>
              </div>
            )}
            {matches.map((m, i) => (
              <div key={m.id} className="flex items-center gap-3 border border-charcoal/10 rounded-lg p-3">
                <span className="font-mono text-xs text-muted w-4 text-center">{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.image_url} alt="Chair" className="w-12 h-12 object-cover rounded flex-shrink-0 bg-parchment" />
                <div className="flex-1 min-w-0">
                  <p className="font-mono text-xs text-charcoal mb-0.5 truncate">{m.country_flag} {whoFrom(m)}</p>
                  <p className="font-mono text-xs text-muted truncate">{m.chair_type}</p>
                  <PhotoCredit chair={m} />
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-medium">{Math.round(m.similarity * 100)}%</p>
                  <p className="font-mono text-xs text-muted">kinship</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <ShareButton
          text={top
            ? `My chair is a ${chair.chair_type} and it matched ${top.owner_name ? `${top.owner_name}'s chair` : 'a chair'} from ${top.country_flag} ${top.country} (${compatibility}% compatible). Find your chair's soulmate:`
            : `My chair is a ${chair.chair_type}. Find your chair's soulmate:`}
        />

        <button onClick={onReset} className="btn-dark w-full mt-3 py-4 rounded-lg font-mono text-sm tracking-wide">
          Upload Another Chair
        </button>
        <p className="font-mono text-xs text-muted text-center mt-3 opacity-40">
          Your chair has been added to the global registry.
        </p>
      </div>
    </div>
  )
}

/** Credit line for starter chairs from Wikimedia Commons (their licenses require it) */
function PhotoCredit({ chair, className = '' }: { chair: { credit?: string | null; credit_url?: string | null }; className?: string }) {
  if (!chair.credit) return null
  return chair.credit_url ? (
    <a href={chair.credit_url} target="_blank" rel="noopener noreferrer"
      className={`block font-mono text-[10px] text-muted opacity-60 truncate underline decoration-dotted ${className}`}>
      {chair.credit}
    </a>
  ) : (
    <p className={`font-mono text-[10px] text-muted opacity-60 truncate ${className}`}>{chair.credit}</p>
  )
}

/** Share the result (phone share sheet), or copy it when sharing isn't available */
/** "Priya, India" when the uploader left a name, otherwise just "India" */
function whoFrom(c: { country: string; owner_name?: string | null }): string {
  return c.owner_name ? `${c.owner_name}, ${c.country}` : c.country
}

function ShareButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  async function share() {
    const url = window.location.origin
    if (navigator.share) {
      try { await navigator.share({ title: 'ChairMate', text, url }); return } catch { /* closed or blocked: fall back to copying */ }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch { /* clipboard blocked: nothing more we can do */ }
  }
  return (
    <button onClick={share}
      className="w-full mt-8 py-4 rounded-lg font-mono text-sm tracking-wide border border-charcoal/30 hover:bg-charcoal/5 transition-colors">
      {copied ? 'Copied. Paste it anywhere.' : 'Share Your Match'}
    </button>
  )
}
