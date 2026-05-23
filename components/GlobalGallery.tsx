import { useEffect, useState } from 'react'
import { Chair } from '../lib/types'

// Demo chairs for when the DB is empty
const DEMO_CHAIRS: Partial<Chair>[] = [
  { id: '1', image_url: 'https://picsum.photos/seed/chair1/300/300', country: 'Poland', country_flag: '🇵🇱', chair_type: 'Standard Academic Plastic', rarity_score: 95 },
  { id: '2', image_url: 'https://picsum.photos/seed/chair2/300/300', country: 'India', country_flag: '🇮🇳', chair_type: 'Stackable Event Chair', rarity_score: 88 },
  { id: '3', image_url: 'https://picsum.photos/seed/chair3/300/300', country: 'Brazil', country_flag: '🇧🇷', chair_type: 'Bureaucratic Office Swivel', rarity_score: 72 },
  { id: '4', image_url: 'https://picsum.photos/seed/chair4/300/300', country: 'Nigeria', country_flag: '🇳🇬', chair_type: 'Folding Chair (Resilient)', rarity_score: 60 },
  { id: '5', image_url: 'https://picsum.photos/seed/chair5/300/300', country: 'Germany', country_flag: '🇩🇪', chair_type: 'Mesh Back Professional', rarity_score: 45 },
  { id: '6', image_url: 'https://picsum.photos/seed/chair6/300/300', country: 'Philippines', country_flag: '🇵🇭', chair_type: 'Vintage Wooden Institution', rarity_score: 30 },
  { id: '7', image_url: 'https://picsum.photos/seed/chair7/300/300', country: 'Mexico', country_flag: '🇲🇽', chair_type: 'Dining Chair (Aspirational)', rarity_score: 55 },
  { id: '8', image_url: 'https://picsum.photos/seed/chair8/300/300', country: 'Vietnam', country_flag: '🇻🇳', chair_type: 'Standard Academic Plastic', rarity_score: 90 },
]

export default function GlobalGallery() {
  const [chairs, setChairs] = useState<Partial<Chair>[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/chairs?limit=20')
      .then(r => r.json())
      .then(data => {
        setChairs(data.chairs?.length > 0 ? data.chairs : DEMO_CHAIRS)
      })
      .catch(() => setChairs(DEMO_CHAIRS))
      .finally(() => setLoading(false))
  }, [])

  const displayChairs = chairs.length > 0 ? chairs : DEMO_CHAIRS

  return (
    <section className="py-16 border-t border-charcoal/8">
      <div className="max-w-2xl mx-auto px-4">

        {/* Section header */}
        <div className="divider-ornament mb-10">
          The Global Chair Registry
        </div>

        {/* Scrolling strip */}
        <div className="overflow-hidden mb-10 -mx-4">
          <div className="flex gap-3 chair-scroll-track px-4">
            {[...displayChairs, ...displayChairs].map((chair, i) => (
              <div
                key={`${chair.id}-${i}`}
                className="flex-shrink-0 w-28 space-y-2"
              >
                <div className="aspect-square rounded-lg overflow-hidden bg-parchment border border-charcoal/8">
                  <img
                    src={chair.image_url}
                    alt={`Chair from ${chair.country}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <p className="font-mono text-xs text-muted text-center truncate">
                  {chair.country_flag} {chair.country}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Chair records */}
        <div className="space-y-2 mb-10">
          {[
            {
              label: 'Most Uploaded Chair Worldwide',
              value: 'Standard Academic Plastic',
              note: '78 nations, one chair',
            },
            {
              label: 'Most Emotionally Significant Chair',
              value: 'Vintage Wooden Institution (Est. 1987)',
              note: 'Has witnessed many important naps',
            },
            {
              label: 'Most Dangerous-Looking Chair',
              value: 'Unknown Origin, Southeast Asia',
              note: 'Third leg status: unconfirmed',
            },
            {
              label: 'Rarest Chair on Record',
              value: displayChairs.sort((a, b) => (a.rarity_score || 99) - (b.rarity_score || 99))[0]?.chair_type || 'Unknown',
              note: 'One upload. One legend.',
            },
          ].map(({ label, value, note }) => (
            <div key={label} className="border border-charcoal/10 rounded-lg p-5 flex justify-between items-start gap-4">
              <div>
                <p className="font-mono text-xs text-muted mb-1">{label}</p>
                <p className="font-mono text-sm text-charcoal font-medium">{value}</p>
                <p className="font-mono text-xs text-muted opacity-60 italic mt-1">{note}</p>
              </div>
              <div className="w-12 h-12 flex-shrink-0 bg-parchment rounded border border-charcoal/8 flex items-center justify-center">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="opacity-30">
                  <rect x="6" y="3" width="12" height="8" rx="1" stroke="#1A1A1A" strokeWidth="1"/>
                  <rect x="6" y="11" width="12" height="3" rx="0.5" stroke="#1A1A1A" strokeWidth="1"/>
                  <line x1="7.5" y1="14" x2="7" y2="21" stroke="#1A1A1A" strokeWidth="1" strokeLinecap="round"/>
                  <line x1="16.5" y1="14" x2="17" y2="21" stroke="#1A1A1A" strokeWidth="1" strokeLinecap="round"/>
                </svg>
              </div>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="text-center">
          <p className="font-mono text-3xl font-bold mb-2">{displayChairs.length}+</p>
          <p className="font-mono text-xs text-muted">chairs registered in the global network</p>
          <p className="font-mono text-xs text-muted opacity-50 mt-1">
            More are uploaded every day. The chairs are speaking.
          </p>
        </div>
      </div>
    </section>
  )
}
