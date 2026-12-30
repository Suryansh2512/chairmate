import { rarityLabel } from '../lib/types'

// The rarity verdict, shown big. It is the punchline of the report, so it gets
// its own card instead of sitting in the stat grid with the other scores.
// Higher rarity_score means a more common chair (see rarityLabel).
export default function RarityReveal({ score }: { score: number }) {
  return (
    <div className="border border-charcoal/15 rounded-lg px-4 py-5 text-center bg-white/60">
      <p className="font-mono text-xs tracking-[.3em] text-muted uppercase mb-2">Rarity Verdict</p>
      <p className="font-serif text-3xl font-black leading-tight mb-1.5">{rarityLabel(score)}</p>
      <p className="font-mono text-xs text-muted">Rarity score {score}/100</p>
    </div>
  )
}
