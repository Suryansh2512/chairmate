import { useEffect, useState } from 'react'
import Link from 'next/link'

interface GalleryChair {
  id: string
  image_url: string
  country: string
  country_flag: string
  chair_type: string
  credit?: string | null
}


export default function Gallery() {
  const [chairs, setChairs] = useState<GalleryChair[]>([])
  const [total, setTotal] = useState<number | null>(null)

  useEffect(() => {
    fetch('/api/chairs?limit=20')
      .then(r => r.json())
      .then(d => { if (d.chairs?.length > 0) setChairs(d.chairs) })
      .catch(() => {})
    fetch('/api/stats')
      .then(r => r.json())
      .then(d => { if (typeof d.total === 'number') setTotal(d.total) })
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
                <img src={c.image_url} alt={c.chair_type} title={c.credit ?? undefined}
                  className="w-24 h-24 object-cover rounded-lg border border-charcoal/8 bg-parchment" />
                <p className="font-mono text-xs text-muted text-center mt-1.5 truncate">
                  {c.country_flag} {c.country}
                </p>
              </div>
            ))}
          </div>
        </div>
        {chairs.some(c => c.credit) && (
          <p className="font-mono text-[10px] text-muted text-center opacity-50 -mt-5 mb-8">
            Some starter photos from Wikimedia Commons. <Link href="/credits" className="underline">Photo credits</Link>
          </p>
        )}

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

        {total !== null && total > 0 && (
          <>
            <p className="font-mono text-3xl font-bold text-center mt-10 mb-1">{total}</p>
            <p className="font-mono text-xs text-muted text-center opacity-50">chairs registered. The chairs are speaking.</p>
          </>
        )}
      </div>
    </section>
  )
}
