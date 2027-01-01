'use client'

import { useSession } from 'next-auth/react'
import { usePathname } from 'next/navigation'
import { useCallback, useState } from 'react'

type ToggleState = 'like' | 'save'

/**
 * Shared like / save behaviour for the chair cards and the chair detail page.
 *
 * The API calls are idempotent, so the optimistic update is reconciled with
 * the counter returned by the server instead of guessing.
 */
export function useChairInteractions(
  chair: { id: number; likesCount: number },
  initialLiked = false,
  initialSaved = false,
) {
  const { status } = useSession()
  const pathname = usePathname()

  const [liked, setLiked] = useState(initialLiked)
  const [saved, setSaved] = useState(initialSaved)
  const [likesCount, setLikesCount] = useState(chair.likesCount)
  const [error, setError] = useState('')
  const [pending, setPending] = useState<ToggleState | null>(null)

  const requireSignIn = useCallback(() => {
    window.location.href = `/signin?callbackUrl=${encodeURIComponent(pathname ?? '/')}`
  }, [pathname])

  const toggleLike = useCallback(async () => {
    if (status !== 'authenticated') {
      requireSignIn()
      return
    }

    const wasLiked = liked
    setError('')
    setPending('like')
    setLiked(!wasLiked)
    setLikesCount((count) => Math.max(0, count + (wasLiked ? -1 : 1)))

    try {
      const res = await fetch(`/api/chairs/${chair.id}/like`, {
        method: wasLiked ? 'DELETE' : 'POST',
      })
      const payload = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(payload?.error || 'Unable to update the like')
      }
      if (typeof payload?.likesCount === 'number') {
        setLikesCount(payload.likesCount)
      }
    } catch (caught) {
      console.error('Like failed:', caught)
      setLiked(wasLiked)
      setLikesCount((count) => Math.max(0, count + (wasLiked ? 1 : -1)))
      setError(caught instanceof Error ? caught.message : 'Unable to update the like right now.')
    } finally {
      setPending(null)
    }
  }, [chair.id, liked, requireSignIn, status])

  const toggleSave = useCallback(async () => {
    if (status !== 'authenticated') {
      requireSignIn()
      return
    }

    const wasSaved = saved
    setError('')
    setPending('save')
    setSaved(!wasSaved)

    try {
      const res = await fetch(`/api/chairs/${chair.id}/save`, {
        method: wasSaved ? 'DELETE' : 'POST',
      })
      const payload = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(payload?.error || 'Unable to update the saved item')
      }
    } catch (caught) {
      console.error('Save failed:', caught)
      setSaved(wasSaved)
      setError(
        caught instanceof Error ? caught.message : 'Unable to update the saved item right now.',
      )
    } finally {
      setPending(null)
    }
  }, [chair.id, requireSignIn, saved, status])

  return { liked, saved, likesCount, error, pending, toggleLike, toggleSave }
}
