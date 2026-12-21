import { useEffect, useState } from 'react'
import Link from 'next/link'

interface GalleryChair {
  id: string
  image_url: string
  country: string
  country_flag: string
  chair_type: string
  credit?: string | null
  owner_name?: string | null
}

interface Stats {
  total: number
  countries: number
  top_countries: { country: string; count: number; flag: string }[]
  top_types: { chair_type: string; count: number }[]
}

export default function Gallery() {
  const [chairs, setChairs] = useState<GalleryChair[]>([])
  const [stats, setStats] = useState<Stats | null>(null)

  useEffect(() => {
    fetch('/api/chairs?limit=20')
      .then(r => r.json())
      .then(d => { if (d.chairs?.length > 0) setChairs(d.chairs) })
      .catch(() => {})
    fetch('/api/stats')
      .then(r => r.json())
      .then(d => { if (typeof d.total === 'number') setStats(d as Stats) })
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
                {c.owner_name && (
                  <p className="font-mono text-xs text-charcoal/70 text-center truncate" title={c.owner_name}>
                    {c.owner_name}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
        {chairs.some(c => c.credit) && (
          <p className="font-mono text-[10px] text-muted text-center opacity-50 -mt-5 mb-8">
            Some starter photos from Wikimedia Commons. <Link href="/credits" className="underline">Photo credits</Link>
          </p>
        )}

        {/* Chair hall-of-fame, from the real registry */}
        {stats && stats.top_types.length > 0 && (
          <div className="space-y-2">
            {[
              { label: 'Most Registered Chair Type', val: stats.top_types[0].chair_type, note: `${stats.top_types[0].count} on record` },
              stats.top_types[1] && { label: 'Runner-Up', val: stats.top_types[1].chair_type, note: `${stats.top_types[1].count} on record` },
              stats.top_countries[0] && { label: 'Most Chairs From', val: `${stats.top_countries[0].flag} ${stats.top_countries[0].country}`, note: `${stats.countries} countries in the registry` },
            ].filter((x): x is { label: string; val: string; note: string } => Boolean(x)).map(({ label, val, note }) => (
              <div key={label} className="border border-charcoal/10 rounded-lg p-4">
                <p className="font-mono text-xs text-muted mb-0.5">{label}</p>
                <p className="font-mono text-xs font-medium text-charcoal">{val}</p>
                <p className="font-mono text-xs text-muted italic opacity-60 mt-0.5">{note}</p>
              </div>
            ))}
          </div>
        )}

        {stats && stats.total > 0 && (
          <>
            <p className="font-mono text-3xl font-bold text-center mt-10 mb-1">{stats.total}</p>
            <p className="font-mono text-xs text-muted text-center opacity-50">chairs registered. The chairs are speaking.</p>
          </>
        )}
      </div>
    </section>
  )
}
