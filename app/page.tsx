'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSession } from 'next-auth/react'
import {
  Bookmark,
  Compass,
  Heart,
  ImagePlus,
  Loader2,
  MapPin,
  Search,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react'

interface Chair {
  id: number
  name: string
  maker: string
  place: string
  era: string
  material: string
  category: string
  likesCount: number
  image: string
}

const ALL_CHAIRS = 'All chairs'

export default function Page() {
  const { data: session, status: sessionStatus } = useSession()
  const [chairs, setChairs] = useState<Chair[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [search, setSearch] = useState('')
  const [activeTrend, setActiveTrend] = useState(ALL_CHAIRS)
  const [liked, setLiked] = useState<number[]>([])
  const [saved, setSaved] = useState<number[]>([])
  const [sharedId, setSharedId] = useState<number | null>(null)

  const loadChairs = useCallback(async () => {
    setIsLoading(true)
    setLoadError('')
    try {
      const res = await fetch('/api/chairs')
      const data = await res.json().catch(() => null)
      if (!res.ok || !Array.isArray(data)) {
        throw new Error(data?.error || 'Unable to load chairs')
      }
      setChairs(data as Chair[])
    } catch (error) {
      console.error('Failed to fetch chairs:', error)
      setLoadError('Chairs are unavailable right now. Check the database connection and try again.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadChairs()
  }, [loadChairs])

  // Load the signed-in user's likes and saves so the UI reflects the database.
  const userId = session?.user?.id
  useEffect(() => {
    if (sessionStatus !== 'authenticated' || !userId) return

    let cancelled = false

    const loadUserState = async () => {
      try {
        const [likedRes, savedRes] = await Promise.all([
          fetch(`/api/users/${userId}/liked`),
          fetch(`/api/users/${userId}/saved`),
        ])
        if (cancelled) return
        if (likedRes.ok) {
          const items = (await likedRes.json()) as Chair[]
          setLiked(items.map((chair) => chair.id))
        }
        if (savedRes.ok) {
          const items = (await savedRes.json()) as Chair[]
          setSaved(items.map((chair) => chair.id))
        }
      } catch (error) {
        console.error('Failed to load your likes and saves:', error)
      }
    }

    void loadUserState()

    return () => {
      cancelled = true
    }
  }, [sessionStatus, userId])

  const trends = useMemo(() => {
    const counts = new Map<string, number>()
    for (const chair of chairs) {
      counts.set(chair.category, (counts.get(chair.category) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([category]) => category)
  }, [chairs])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return chairs.filter((chair) => {
      const haystack = [
        chair.name,
        chair.maker,
        chair.place,
        chair.category,
        chair.material,
        chair.era,
      ]
        .join(' ')
        .toLowerCase()
      const matchesSearch = query === '' || haystack.includes(query)
      const matchesTrend = activeTrend === ALL_CHAIRS || chair.category === activeTrend
      return matchesSearch && matchesTrend
    })
  }, [search, activeTrend, chairs])

  const requireSignIn = () => {
    setActionError('Please sign in to like and save chairs.')
    window.location.href = '/signin?callbackUrl=%2F'
  }

  const handleLike = async (id: number) => {
    if (sessionStatus !== 'authenticated') {
      requireSignIn()
      return
    }

    const wasLiked = liked.includes(id)
    setActionError('')
    setLiked((prev) => (wasLiked ? prev.filter((item) => item !== id) : [...prev, id]))
    setChairs((prev) =>
      prev.map((chair) =>
        chair.id === id
          ? { ...chair, likesCount: Math.max(0, chair.likesCount + (wasLiked ? -1 : 1)) }
          : chair,
      ),
    )

    try {
      const res = await fetch(`/api/chairs/${id}/like`, {
        method: wasLiked ? 'DELETE' : 'POST',
      })
      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || 'Unable to update the like')
      }
      const payload = (await res.json()) as { likesCount?: number }
      if (typeof payload.likesCount === 'number') {
        setChairs((prev) =>
          prev.map((chair) =>
            chair.id === id ? { ...chair, likesCount: payload.likesCount as number } : chair,
          ),
        )
      }
    } catch (error) {
      console.error('Like failed:', error)
      setLiked((prev) => (wasLiked ? [...prev, id] : prev.filter((item) => item !== id)))
      setChairs((prev) =>
        prev.map((chair) =>
          chair.id === id
            ? { ...chair, likesCount: Math.max(0, chair.likesCount + (wasLiked ? 1 : -1)) }
            : chair,
        ),
      )
      setActionError(
        error instanceof Error ? error.message : 'Unable to update the like right now.',
      )
    }
  }

  const handleSave = async (id: number) => {
    if (sessionStatus !== 'authenticated') {
      requireSignIn()
      return
    }

    const wasSaved = saved.includes(id)
    setActionError('')
    setSaved((prev) => (wasSaved ? prev.filter((item) => item !== id) : [...prev, id]))

    try {
      const res = await fetch(`/api/chairs/${id}/save`, {
        method: wasSaved ? 'DELETE' : 'POST',
      })
      if (!res.ok) {
        const payload = await res.json().catch(() => null)
        throw new Error(payload?.error || 'Unable to update the saved item')
      }
    } catch (error) {
      console.error('Save failed:', error)
      setSaved((prev) => (wasSaved ? [...prev, id] : prev.filter((item) => item !== id)))
      setActionError(
        error instanceof Error ? error.message : 'Unable to update the saved item right now.',
      )
    }
  }

  const handleShare = async (chair: Chair) => {
    const url = `${window.location.origin}/chairs/${chair.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: chair.name, text: `${chair.name} by ${chair.maker}`, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setSharedId(chair.id)
      window.setTimeout(() => setSharedId(null), 2000)
    } catch (error) {
      // The user dismissed the share sheet - nothing to report.
      console.info('Share cancelled:', error)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <main>
        <section className="mx-auto grid max-w-[1440px] gap-8 px-5 pb-12 pt-14 md:grid-cols-[1fr_0.8fr] md:items-end lg:px-10 lg:pb-20 lg:pt-24">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/35 px-3 py-1.5 text-xs font-medium text-[var(--accent-ink)]">
              <Sparkles className="size-3.5" /> A global community for chair people
            </div>
            <h1 className="max-w-3xl text-balance text-5xl font-semibold tracking-[-0.06em] md:text-7xl lg:text-[88px] lg:leading-[0.94]">
              Find your
              <br />
              <span className="text-[var(--accent-ink)]">chair twin.</span>
            </h1>
            <p className="mt-7 max-w-lg text-pretty text-base leading-7 text-[var(--muted-foreground)] md:text-lg">
              Discover beautiful chairs, share the ones you love, and connect with people who
              see the world from the same seat.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#explore"
                className="rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-foreground)]"
              >
                Explore chairs <span className="ml-2">↗</span>
              </a>
              <a
                href="#how-it-works"
                className="rounded-full border border-[var(--border)] px-5 py-3 text-sm font-semibold"
              >
                How it works
              </a>
            </div>
          </div>
          <div className="relative hidden h-72 overflow-hidden rounded-[2rem] bg-[var(--surface-3)] md:block lg:h-96">
            <img
              src="https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=1200&q=85"
              alt="Sculptural chair in a quiet interior"
              className="h-full w-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink)]">
                  Featured today
                </p>
                <p className="mt-1 text-xl font-medium">The quiet corner</p>
              </div>
              <span className="grid size-10 place-items-center rounded-full bg-[var(--foreground)] text-[var(--background)]">
                ↗
              </span>
            </div>
          </div>
        </section>

        <section id="explore" className="mx-auto max-w-[1440px] px-5 pb-24 lg:px-10">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink)]">
                The feed
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">
                Explore chairs
              </h2>
            </div>
            <label className="flex items-center gap-2 rounded-full bg-[var(--overlay)] px-4 py-2 text-sm text-[var(--muted-foreground)]">
              <Search className="size-4" />
              <input
                aria-label="Search chairs"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search chairs, makers..."
                className="w-44 bg-transparent outline-none placeholder:text-[var(--dim)]"
              />
            </label>
          </div>

          <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
            {[ALL_CHAIRS, ...trends].map((trend) => (
              <button
                key={trend}
                type="button"
                onClick={() => setActiveTrend(trend)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${
                  activeTrend === trend
                    ? 'bg-[var(--primary)] font-semibold text-[var(--primary-foreground)]'
                    : 'bg-[var(--overlay)] text-[var(--muted-foreground)] hover:bg-[var(--overlay-hover)]'
                }`}
              >
                {trend}
              </button>
            ))}
          </div>

          {actionError && (
            <p
              role="alert"
              className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--overlay)] px-4 py-3 text-sm text-[var(--foreground)]"
            >
              {actionError}
            </p>
          )}

          {isLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="size-8 animate-spin text-[var(--accent-ink)]" />
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((chair) => {
                const isLiked = liked.includes(chair.id)
                const isSaved = saved.includes(chair.id)
                return (
                  <article
                    key={chair.id}
                    className="group overflow-hidden rounded-[1.4rem] bg-[var(--card)]"
                  >
                    <div className="relative aspect-[1.05] overflow-hidden">
                      <Link href={`/chairs/${chair.id}`}>
                        <img
                          src={chair.image}
                          alt={`${chair.name} by ${chair.maker}`}
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                      </Link>
                      <div className="absolute left-4 top-4 rounded-full bg-[var(--chip)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-ink)]">
                        {chair.category}
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSave(chair.id)}
                        aria-label={`Save ${chair.name}`}
                        aria-pressed={isSaved}
                        className={`absolute right-4 top-4 grid size-9 place-items-center rounded-full backdrop-blur ${
                          isSaved
                            ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                            : 'bg-[var(--chip)] text-[var(--foreground)]'
                        }`}
                      >
                        <Bookmark className="size-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link href={`/chairs/${chair.id}`}>
                            <h3 className="text-lg font-semibold tracking-tight hover:underline">
                              {chair.name}
                            </h3>
                          </Link>
                          <p className="mt-1 text-sm text-[var(--muted-foreground)]">{chair.maker}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleLike(chair.id)}
                          aria-label={`Like ${chair.name}`}
                          aria-pressed={isLiked}
                          className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)]"
                        >
                          <Heart
                            className={`size-4 ${
                              isLiked ? 'fill-[var(--accent-ink)] text-[var(--accent-ink)]' : ''
                            }`}
                          />
                          {chair.likesCount}
                        </button>
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--dim)]">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="size-3.5" />
                          {chair.place}
                        </span>
                        <span>{chair.era}</span>
                      </div>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-xs text-[var(--dim)]">{chair.material}</span>
                        <button
                          type="button"
                          onClick={() => void handleShare(chair)}
                          aria-label={`Share ${chair.name}`}
                          className="text-[var(--muted-foreground)] hover:text-[var(--accent-ink)]"
                        >
                          {sharedId === chair.id ? 'Link copied' : <Share2 className="size-4" />}
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          {filtered.length === 0 && !isLoading && (
            <div className="rounded-2xl border border-dashed border-[var(--border)] py-16 text-center text-[var(--muted-foreground)]">
              {loadError ? (
                <>
                  <p>{loadError}</p>
                  <button
                    type="button"
                    onClick={() => void loadChairs()}
                    className="mt-5 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-foreground)]"
                  >
                    Try again
                  </button>
                </>
              ) : (
                'No chairs found. Try another search.'
              )}
            </div>
          )}
        </section>

        <section id="map" className="border-y border-[var(--border)] bg-[var(--surface-2)]">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-16 md:grid-cols-[0.7fr_1.3fr] md:items-center lg:px-10">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink)]">
                A world of seats
              </p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.05em]">
                Chairs have
                <br />
                no borders.
              </h2>
              <p className="mt-5 max-w-sm leading-7 text-[var(--muted-foreground)]">
                Every chair carries a story from somewhere. See what people are sitting with around
                the world.
              </p>
              <Link
                href="#explore"
                className="mt-7 inline-block rounded-full border border-[var(--border)] px-5 py-3 text-sm font-semibold"
              >
                Open world map <span className="ml-2">↗</span>
              </Link>
            </div>
            <div className="relative grid min-h-64 place-items-center overflow-hidden rounded-[1.5rem] bg-[var(--surface-3)] p-8">
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  backgroundImage: 'radial-gradient(var(--accent) 1px, transparent 1px)',
                  backgroundSize: '24px 24px',
                }}
              />
              <div className="relative flex flex-wrap justify-center gap-5">
                {[
                  { city: 'Copenhagen', count: 42, size: 'size-20', text: 'text-xs' },
                  { city: 'Milan', count: 28, size: 'size-14', text: 'text-[10px]' },
                  { city: 'New York', count: 61, size: 'size-24', text: 'text-xs' },
                  { city: 'Tokyo', count: 34, size: 'size-12', text: 'text-[10px]' },
                ].map((spot) => (
                  <span
                    key={spot.city}
                    className={`grid ${spot.size} place-items-center rounded-full border border-[var(--accent)]/50 bg-[var(--accent)]/10 text-center ${spot.text} text-[var(--accent-ink)]`}
                  >
                    {spot.city}
                    <br />
                    {spot.count} chairs
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-[1440px] px-5 py-20 lg:px-10">
          <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink)]">
                Make it yours
              </p>
              <h2 className="mt-3 max-w-xl text-4xl font-semibold tracking-[-0.05em] md:text-5xl">
                Your chair is
                <br />
                part of the story.
              </h2>
            </div>
            <Link
              href="/signin"
              className="flex w-fit items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-foreground)]"
            >
              <ImagePlus className="size-4" /> Add my chair
            </Link>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-[var(--primary)] p-6 text-[var(--primary-foreground)]">
              <Users className="size-6" />
              <p className="mt-12 text-3xl font-semibold">12.4k</p>
              <p className="mt-1 text-sm opacity-75">chair people worldwide</p>
            </div>
            <div className="rounded-2xl bg-[var(--card)] p-6">
              <Heart className="size-6 text-[var(--accent-ink)]" />
              <p className="mt-12 text-3xl font-semibold">8,291</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">chairs loved this week</p>
            </div>
            <div className="rounded-2xl bg-[var(--card)] p-6">
              <Compass className="size-6 text-[var(--accent-ink)]" />
              <p className="mt-12 text-3xl font-semibold">74</p>
              <p className="mt-1 text-sm text-[var(--muted-foreground)]">cities represented</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] px-5 py-8 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 text-sm text-[var(--dim)] sm:flex-row">
          <span className="font-mono text-[var(--foreground)]">CHAIRMATE</span>
          <span>Made for people who notice the seat.</span>
          <span>© {new Date().getFullYear()} ChairMate</span>
        </div>
      </footer>
    </div>
  )
}
