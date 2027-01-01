'use client'

import { Bookmark, Heart, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useChairInteractions } from '@/components/use-chair-interactions'

export default function ChairActions({
  chair,
  initialLiked = false,
  initialSaved = false,
}: {
  chair: { id: number; name: string; maker: string; likesCount: number }
  initialLiked?: boolean
  initialSaved?: boolean
}) {
  const { liked, saved, likesCount, error, pending, toggleLike, toggleSave } =
    useChairInteractions(chair, initialLiked, initialSaved)
  const [shared, setShared] = useState(false)

  const share = async () => {
    const url = `${window.location.origin}/chairs/${chair.id}`
    try {
      if (navigator.share) {
        await navigator.share({
          title: chair.name,
          text: `${chair.name} by ${chair.maker}`,
          url,
        })
        return
      }
      await navigator.clipboard.writeText(url)
      setShared(true)
      window.setTimeout(() => setShared(false), 2000)
    } catch (caught) {
      console.info('Share cancelled:', caught)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => void toggleLike()}
        disabled={pending !== null}
        aria-label={liked ? `Unlike ${chair.name}` : `Like ${chair.name}`}
        aria-pressed={liked}
        className={`flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition disabled:opacity-60 ${
          liked
            ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
            : 'border border-[var(--border)]'
        }`}
      >
        <Heart className="size-4" fill={liked ? 'currentColor' : 'none'} />
        {liked ? 'Liked' : 'Like'} · {likesCount}
      </button>

      <button
        type="button"
        onClick={() => void toggleSave()}
        disabled={pending !== null}
        aria-label={saved ? `Unsave ${chair.name}` : `Save ${chair.name}`}
        aria-pressed={saved}
        className={`flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition disabled:opacity-60 ${
          saved
            ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
            : 'border border-[var(--border)]'
        }`}
      >
        <Bookmark className="size-4" fill={saved ? 'currentColor' : 'none'} />
        {saved ? 'Saved' : 'Save'}
      </button>

      <button
        type="button"
        onClick={() => void share()}
        className="flex items-center gap-2 rounded-full border border-[var(--border)] px-5 py-3 text-sm font-semibold"
      >
        <Share2 className="size-4" />
        {shared ? 'Link copied' : 'Share'}
      </button>

      {error && (
        <p role="alert" className="w-full text-sm text-[var(--muted-foreground)]">
          {error}
        </p>
      )}
    </div>
  )
}
