import { compatNarrative } from '../lib/types'
import RarityReveal from './RarityReveal'

// A real result from the registry, shown on the landing page so visitors see
// what they get before they upload. Both chairs are starter photos from
// data/starter-chairs.json; the 83% is what lib/matchSpace.ts gives this pair.
// The rarity, type and scientific name are that chair's stored report.
const YOURS = {
  image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Stanislaw_August_Poniatowski_throne_in_Versailles.JPG/500px-Stanislaw_August_Poniatowski_throne_in_Versailles.JPG',
  credit: 'Photo: TCY, CC BY-SA 3.0, via Wikimedia Commons',
  credit_url: 'https://commons.wikimedia.org/wiki/File:Stanislaw_August_Poniatowski_throne_in_Versailles.JPG',
  flag: '🇯🇵', country: 'Japan',
}
const MATCH = {
  image_url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Warsaw_Throne_chair_of_Stanislaus_Augustus.jpg/500px-Warsaw_Throne_chair_of_Stanislaus_Augustus.jpg',
  credit: 'Photo: Anonymous, public domain, via Wikimedia Commons',
  credit_url: 'https://commons.wikimedia.org/wiki/File:Warsaw_Throne_chair_of_Stanislaus_Augustus.jpg',
  flag: '🇺🇸', country: 'United States',
}
const COMPATIBILITY = 83
const RARITY = 58
const CHAIR_TYPE = 'Throne (Delusions of Grandeur)'
const SCIENTIFIC_NAME = 'Solium magnificum'

export default function ExampleMatch({ onStart }: { onStart: () => void }) {
  return (
    <section className="py-16 px-4 border-t border-charcoal/8 bg-parchment/40">
      <div className="max-w-md mx-auto">
        <div className="ornament mb-3">A Real Result</div>
        <p className="font-mono text-xs text-muted text-center mb-6">
          One chair from the registry and its closest relative.
        </p>

        <div className="border border-charcoal/10 rounded-lg p-4 bg-cream">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-3 items-center mb-3">
            <ExampleChair chair={YOURS} label="This chair" />
            <div className="text-center">
              <p className="font-serif text-xl font-black">{COMPATIBILITY}%</p>
              <p className="font-mono text-[10px] text-muted tracking-widest">MATCH</p>
            </div>
            <ExampleChair chair={MATCH} label="Its match" />
          </div>

          <p className="font-mono text-xs text-muted italic text-center mb-4">
            &ldquo;{compatNarrative(COMPATIBILITY)}&rdquo;
          </p>

          <div className="grid grid-cols-2 gap-2.5 mb-3">
            <div className="border border-charcoal/10 rounded-lg p-3 bg-parchment/30">
              <p className="font-mono text-xs text-muted mb-1">Chair Type</p>
              <p className="font-mono text-xs text-charcoal leading-snug">{CHAIR_TYPE}</p>
            </div>
            <div className="border border-charcoal/10 rounded-lg p-3 bg-parchment/30">
              <p className="font-mono text-xs text-muted mb-1">Scientific Name</p>
              <p className="font-mono text-xs text-charcoal leading-snug italic">{SCIENTIFIC_NAME}</p>
            </div>
          </div>

          <RarityReveal score={RARITY} />
        </div>

        <button onClick={onStart} className="btn-dark w-full mt-6 py-3.5 rounded-lg font-mono text-sm tracking-wide">
          Find Out What Your Chair Is →
        </button>
      </div>
    </section>
  )
}

function ExampleChair({ chair, label }: { chair: typeof YOURS; label: string }) {
  return (
    <div className="min-w-0">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={chair.image_url} alt={`${label}: a throne`} loading="lazy"
        className="aspect-square w-full object-cover rounded-lg border border-charcoal/10 bg-parchment" />
      <p className="font-mono text-xs text-muted text-center mt-1.5 truncate">{chair.flag} {chair.country}</p>
      <a href={chair.credit_url} target="_blank" rel="noopener noreferrer"
        className="block font-mono text-[10px] text-muted opacity-60 truncate underline decoration-dotted text-center">
        {chair.credit}
      </a>
    </div>
  )
}
