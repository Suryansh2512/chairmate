import { useEffect, useState } from 'react'

interface GalleryChair {
  id: string
  image_url: string
  country: string
  country_flag: string
  chair_type: string
}

const DEMO: GalleryChair[] = [
  { id:'d1', image_url:'https://picsum.photos/seed/ch1/200/200', country:'Poland',      country_flag:'🇵🇱', chair_type:'Standard Academic Plastic' },
  { id:'d2', image_url:'https://picsum.photos/seed/ch2/200/200', country:'India',       country_flag:'🇮🇳', chair_type:'Stackable Event Chair' },
  { id:'d3', image_url:'https://picsum.photos/seed/ch3/200/200', country:'Brazil',      country_flag:'🇧🇷', chair_type:'Bureaucratic Office Swivel' },
  { id:'d4', image_url:'https://picsum.photos/seed/ch4/200/200', country:'Nigeria',     country_flag:'🇳🇬', chair_type:'Folding Chair (Resilient)' },
  { id:'d5', image_url:'https://picsum.photos/seed/ch5/200/200', country:'Germany',     country_flag:'🇩🇪', chair_type:'Mesh Back Professional' },
  { id:'d6', image_url:'https://picsum.photos/seed/ch6/200/200', country:'Philippines', country_flag:'🇵🇭', chair_type:'Vintage Wooden Institution' },
  { id:'d7', image_url:'https://picsum.photos/seed/ch7/200/200', country:'Mexico',      country_flag:'🇲🇽', chair_type:'Dining Chair (Aspirational)' },
  { id:'d8', image_url:'https://picsum.photos/seed/ch8/200/200', country:'Vietnam',     country_flag:'🇻🇳', chair_type:'Standard Academic Plastic' },
]

export default function Gallery() {
  const [chairs, setChairs] = useState<GalleryChair[]>(DEMO)

  useEffect(() => {
    fetch('/api/chairs?limit=20')
      .then(r => r.json())
      .then(d => { if (d.chairs?.length > 0) setChairs(d.chairs) })
      .catch(() => {})
  }, [])

  const doubled = [...chairs, ...chairs]

  return (
    <section className="py-16 border-t border-charcoal/8">
      <div className="max-w-md mx-auto px-4">
        <div className="ornament mb-8">The Global Chair Registry</div>

        {/* Scrolling strip */}
        <div className="overflow-hidden -mx-4 mb-8">
          <div className="gallery-track">
            {doubled.map((c, i) => (
              <div key={`${c.id}-${i}`} className="flex-shrink-0 w-24 mx-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.image_url} alt={c.country}
                  className="w-24 h-24 object-cover rounded-lg border border-charcoal/8 bg-parchment" />
                <p className="font-mono text-xs text-muted text-center mt-1.5 truncate">
                  {c.country_flag} {c.country}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Chair hall-of-fame */}
        <div className="space-y-2">
          {[
            { label:'Most Uploaded Chair Worldwide',    val:'Standard Academic Plastic',     note:'78 nations, one chair' },
            { label:'Most Emotionally Significant',     val:'Vintage Wooden Institution',     note:'Has witnessed many important naps' },
            { label:'Most Dangerous-Looking',           val:'Unknown Origin, Southeast Asia', note:'Third leg status: unconfirmed' },
          ].map(({ label, val, note }) => (
            <div key={label} className="border border-charcoal/10 rounded-lg p-4">
              <p className="font-mono text-xs text-muted mb-0.5">{label}</p>
              <p className="font-mono text-xs font-medium text-charcoal">{val}</p>
              <p className="font-mono text-xs text-muted italic opacity-60 mt-0.5">{note}</p>
            </div>
          ))}
        </div>

        <p className="font-mono text-3xl font-bold text-center mt-10 mb-1">{chairs.length}+</p>
        <p className="font-mono text-xs text-muted text-center opacity-50">chairs registered. More are uploaded every day. The chairs are speaking.</p>
      </div>
    </section>
  )
}
