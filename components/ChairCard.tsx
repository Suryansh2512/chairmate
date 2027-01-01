'use client'

import { Heart, Bookmark } from 'lucide-react'
import Link from 'next/link'
import { useChairInteractions } from '@/components/use-chair-interactions'

interface Chair {
  id: number
  name: string
  maker: string
  image: string
  likesCount: number
}

export default function ChairCard({
  chair,
  initialLiked = false,
  initialSaved = false,
}: {
  chair: Chair
  initialLiked?: boolean
  initialSaved?: boolean
}) {
  const { liked, saved, likesCount, error, pending, toggleLike, toggleSave } =
    useChairInteractions(chair, initialLiked, initialSaved)

  return (
    <div className="group relative overflow-hidden rounded-3xl bg-[var(--card)] transition hover:bg-[var(--overlay)]">
      <Link href={`/chairs/${chair.id}`}>
        <div className="aspect-square overflow-hidden">
          <img
            src={chair.image}
            alt={chair.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        </div>
      </Link>
      <div className="p-5">
        <Link href={`/chairs/${chair.id}`}>
          <h3 className="truncate text-lg font-bold hover:underline">{chair.name}</h3>
        </Link>
        <p className="truncate text-sm text-[var(--muted-foreground)]">{chair.maker}</p>
        <div className="mt-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
            <Heart
              className={`size-3.5 ${
                liked ? 'fill-[var(--accent-ink)] text-[var(--accent-ink)]' : ''
              }`}
            />
            <span>{likesCount}</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void toggleLike()}
              disabled={pending !== null}
              aria-label={`Like ${chair.name}`}
              aria-pressed={liked}
              className={`rounded-full p-2 transition-colors disabled:opacity-60 ${
                liked ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--overlay)]'
              }`}
            >
              <Heart className="size-4" fill={liked ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => void toggleSave()}
              disabled={pending !== null}
              aria-label={`Save ${chair.name}`}
              aria-pressed={saved}
              className={`rounded-full p-2 transition-colors disabled:opacity-60 ${
                saved ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--overlay)]'
              }`}
            >
              <Bookmark className="size-4" fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
        {error && <p className="mt-3 text-xs text-[var(--muted-foreground)]">{error}</p>}
      </div>
    </div>
  )
}
