'use client'

import { useMemo, useState, useEffect } from 'react'
import { useSession, signIn, signOut } from 'next-auth/react'
import { Bookmark, ChevronDown, Compass, Heart, ImagePlus, MapPin, Menu, Moon, Search, Share2, Sparkles, Sun, Users, X, Loader2 } from 'lucide-react'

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

const trends = ['Mid-century', 'Lounge chairs', 'Bauhaus', 'Rattan', 'Sculptural', 'Outdoor']

export default function Page() {
  const { data: session } = useSession()
  const [chairs, setChairs] = useState<Chair[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [activeTrend, setActiveTrend] = useState('All chairs')
  const [liked, setLiked] = useState<number[]>([])
  const [saved, setSaved] = useState<number[]>([])
  const [dark, setDark] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    async function fetchChairs() {
      try {
        const res = await fetch('/api/chairs')
        const data = await res.json()
        if (!res.ok || !Array.isArray(data)) {
          throw new Error(data?.error || 'Unable to load chairs')
        }
        setChairs(data)
      } catch (error) {
        console.error('Failed to fetch chairs:', error)
        setLoadError('Chairs are unavailable right now. Check the database connection and try again.')
      } finally {
        setIsLoading(false)
      }
    }
    fetchChairs()
  }, [])

  const filtered = useMemo(() => chairs.filter((chair) => {
    const query = search.toLowerCase()
    const matchesSearch = [chair.name, chair.maker, chair.place, chair.category].some((value) => value.toLowerCase().includes(query))
    const matchesTrend = activeTrend === 'All chairs' || chair.category === activeTrend || chair.name.toLowerCase().includes(activeTrend.toLowerCase())
    return matchesSearch && matchesTrend
  }), [search, activeTrend, chairs])

  const handleLike = async (id: number) => {
    if (!session) {
      alert('Please sign in to like chairs!')
      signIn()
      return
    }

    const isLiked = liked.includes(id)
    setLiked(prev => isLiked ? prev.filter(i => i !== id) : [...prev, id])
    setChairs(prev => prev.map(c => c.id === id ? { ...c, likesCount: isLiked ? c.likesCount - 1 : c.likesCount + 1 } : c))

    try {
      const method = isLiked ? 'DELETE' : 'POST'
      await fetch(`/api/chairs/${id}/like`, { method })
    } catch (error) {
      console.error('Like failed:', error)
      setLiked(prev => isLiked ? [...prev, id] : prev.filter(i => i !== id))
      setChairs(prev => prev.map(c => c.id === id ? { ...c, likesCount: isLiked ? c.likesCount + 1 : c.likesCount - 1 } : c))
    }
  }

  const handleSave = async (id: number) => {
    if (!session) {
      alert('Please sign in to save chairs!')
      signIn()
      return
    }

    const isSaved = saved.includes(id)
    setSaved(prev => isSaved ? prev.filter(i => i !== id) : [...prev, id])

    try {
      const method = isSaved ? 'DELETE' : 'POST'
      await fetch(`/api/chairs/${id}/save`, { method })
    } catch (error) {
      console.error('Save failed:', error)
      setSaved(prev => isSaved ? [...prev, id] : prev.filter(i => i !== id))
    }
  }

  return (
    <div className={dark ? 'min-h-screen bg-[#111315] text-[#f0f1ed]' : 'min-h-screen bg-[#f3f1eb] text-[#202321]'}>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#111315]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-5 py-4 lg:px-10">
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X /> : <Menu />}</button>
          <a href="#" className="flex items-center gap-2.5"><span className="grid size-9 place-items-center rounded-xl bg-[#d5f15a] text-[#111315]"><Compass className="size-5" /></span><span className="font-mono text-lg font-bold tracking-tight">CHAIRMATE</span></a>
          <nav className="hidden items-center gap-7 text-sm text-[#aeb3ae] lg:flex"><a className="font-medium text-[#f0f1ed]" href="#explore">Explore</a><a href="#map">World map</a><a href="#community">Community</a></nav>
          <div className="ml-auto flex items-center gap-3"><label className="hidden items-center gap-2 rounded-full bg-white/8 px-4 py-2 text-sm text-[#aeb3ae] sm:flex"><Search className="size-4" /><input aria-label="Search chairs" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search chairs, makers..." className="w-44 bg-transparent outline-none placeholder:text-[#737a74]" /></label><button aria-label="Toggle theme" onClick={() => setDark(!dark)} className="grid size-9 place-items-center rounded-full bg-white/8">{dark ? <Sun className="size-4" /> : <Moon className="size-4" />}</button><button
  onClick={() => session ? signOut() : signIn()}
  className="hidden rounded-full bg-[#d5f15a] px-4 py-2 text-sm font-semibold text-[#111315] sm:block"
>
  {session ? 'Sign out' : 'Sign in'}
</button></div>
        </div>
        {mobileOpen && <nav className="flex flex-col gap-4 border-t border-white/10 px-5 py-5 text-sm text-[#dfe4de] lg:hidden"><a href="#explore">Explore</a><a href="#map">World map</a><a href="#community">Community</a></nav>}
      </header>

      <main>
        <section className="mx-auto grid max-w-[1440px] gap-8 px-5 pb-12 pt-14 md:grid-cols-[1fr_0.8fr] md:items-end lg:px-10 lg:pb-20 lg:pt-24">
          <div><div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d5f15a]/35 px-3 py-1.5 text-xs font-medium text-[#d5f15a]"><Sparkles className="size-3.5" /> A global community for chair people</div><h1 className="max-w-3xl text-balance text-5xl font-semibold tracking-[-0.06em] md:text-7xl lg:text-[88px] lg:leading-[0.94]">Find your<br /><span className="text-[#d5f15a]">chair twin.</span></h1><p className="mt-7 max-w-lg text-pretty text-base leading-7 text-[#aeb3ae] md:text-lg">Discover beautiful chairs, share the ones you love, and connect with people who see the world from the same seat.</p><div className="mt-8 flex flex-wrap gap-3"><a href="#explore" className="rounded-full bg-[#d5f15a] px-5 py-3 text-sm font-semibold text-[#111315]">Explore chairs <span className="ml-2">↗</span></a><button className="rounded-full border border-white/15 px-5 py-3 text-sm font-semibold">How it works</button></div></div>
          <div className="relative hidden h-72 overflow-hidden rounded-[2rem] bg-[#222725] md:block lg:h-96"><img src="https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=1200&q=85" alt="Sculptural chair in a quiet interior" className="h-full w-full object-cover opacity-90" /><div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-transparent to-transparent" /><div className="absolute bottom-5 left-5 right-5 flex items-end justify-between"><div><p className="font-mono text-xs uppercase tracking-[0.2em] text-[#d5f15a]">Featured today</p><p className="mt-1 text-xl font-medium">The quiet corner</p></div><span className="grid size-10 place-items-center rounded-full bg-[#f0f1ed] text-[#111315]">↗</span></div></div>
        </section>

        <section id="explore" className="mx-auto max-w-[1440px] px-5 pb-24 lg:px-10"><div className="mb-7 flex items-end justify-between gap-4"><div><p className="font-mono text-xs uppercase tracking-[0.2em] text-[#d5f15a]">The feed</p><h2 className="mt-2 text-3xl font-semibold tracking-[-0.04em] md:text-4xl">Explore chairs</h2></div><button className="hidden items-center gap-1 text-sm text-[#aeb3ae] sm:flex">Sort by <ChevronDown className="size-4" /></button></div><div className="mb-8 flex gap-2 overflow-x-auto pb-2">{['All chairs', ...trends].map((trend) => <button key={trend} onClick={() => setActiveTrend(trend)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition ${activeTrend === trend ? 'bg-[#d5f15a] font-semibold text-[#111315]' : 'bg-white/8 text-[#aeb3ae] hover:bg-white/15'}`}>{trend}</button>)}</div>

        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="size-8 animate-spin text-[#d5f15a]" />
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((chair) => <article key={chair.id} className="group overflow-hidden rounded-[1.4rem] bg-[#1b1f1e]"><div className="relative aspect-[1.05] overflow-hidden"><img src={chair.image} alt={`${chair.name} by ${chair.maker}`} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /><div className="absolute left-4 top-4 rounded-full bg-[#111315]/75 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#d5f15a]">{chair.category}</div><button onClick={() => handleSave(chair.id)} aria-label={`Save ${chair.name}`} className={`absolute right-4 top-4 grid size-9 place-items-center rounded-full backdrop-blur ${saved.includes(chair.id) ? 'bg-[#d5f15a] text-[#111315]' : 'bg-[#111315]/75 text-[#f0f1ed]'}`}><Bookmark className="size-4" fill={saved.includes(chair.id) ? 'currentColor' : 'none'} /></button></div><div className="p-5"><div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-semibold tracking-tight">{chair.name}</h3><p className="mt-1 text-sm text-[#aeb3ae]">{chair.maker}</p></div><button onClick={() => handleLike(chair.id)} aria-label={`Like ${chair.name}`} className="flex items-center gap-1.5 text-sm text-[#aeb3ae]"><Heart className={`size-4 ${liked.includes(chair.id) ? 'fill-[#d5f15a] text-[#d5f15a]' : ''}`} />{chair.likesCount + (liked.includes(chair.id) ? 1 : 0)}</button></div><div className="mt-5 flex items-center justify-between border-t border-white/8 pt-4 text-xs text-[#89918a]"><span className="flex items-center gap-1.5"><MapPin className="size-3.5" />{chair.place}</span><span>{chair.era}</span></div><div className="mt-4 flex items-center justify-between"><span className="text-xs text-[#89918a]">{chair.material}</span><button aria-label={`Share ${chair.name}`} className="text-[#aeb3ae] hover:text-[#d5f15a]"><Share2 className="size-4" /></button></div></div></article>)}</div>
        )}
        {filtered.length === 0 && !isLoading && <div className="rounded-2xl border border-dashed border-white/15 py-16 text-center text-[#aeb3ae]">{loadError || 'No chairs found. Try another search.'}</div>}
        </section>

        <section id="map" className="border-y border-white/10 bg-[#171b1a]"><div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-16 md:grid-cols-[0.7fr_1.3fr] md:items-center lg:px-10"><div><p className="font-mono text-xs uppercase tracking-[0.2em] text-[#d5f15a]">A world of seats</p><h2 className="mt-3 text-4xl font-semibold tracking-[-0.05em]">Chairs have<br />no borders.</h2><p className="mt-5 max-w-sm leading-7 text-[#aeb3ae]">Every chair carries a story from somewhere. See what people are sitting with around the world.</p><button className="mt-7 rounded-full border border-white/15 px-5 py-3 text-sm font-semibold">Open world map <span className="ml-2">↗</span></button></div><div className="relative grid min-h-64 place-items-center overflow-hidden rounded-[1.5rem] bg-[#232a26] p-8"><div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(#d5f15a 1px, transparent 1px)', backgroundSize: '24px 24px' }} /><div className="relative flex flex-wrap justify-center gap-5"><span className="grid size-20 place-items-center rounded-full border border-[#d5f15a]/50 bg-[#d5f15a]/15 text-center text-xs text-[#d5f15a]">Copenhagen<br />42 chairs</span><span className="mt-8 grid size-14 place-items-center rounded-full border border-[#d5f15a]/40 bg-[#d5f15a]/10 text-center text-[10px] text-[#d5f15a]">Milan<br />28</span><span className="grid size-24 place-items-center rounded-full border border-[#d5f15a]/60 bg-[#d5f15a]/20 text-center text-xs text-[#d5f15a]">New York<br />61 chairs</span><span className="mt-10 grid size-12 place-items-center rounded-full border border-[#d5f15a]/40 bg-[#d5f15a]/10 text-center text-[10px] text-[#d5f15a]">Tokyo<br />34</span></div></div></div></section>

        <section id="community" className="mx-auto max-w-[1440px] px-5 py-20 lg:px-10"><div className="flex flex-col justify-between gap-7 md:flex-row md:items-end"><div><p className="font-mono text-xs uppercase tracking-[0.2em] text-[#d5f15a]">Make it yours</p><h2 className="mt-3 max-w-xl text-4xl font-semibold tracking-[-0.05em] md:text-5xl">Your chair is<br />part of the story.</h2></div><button className="flex w-fit items-center gap-2 rounded-full bg-[#d5f15a] px-5 py-3 text-sm font-semibold text-[#111315]"><ImagePlus className="size-4" /> Add my chair</button></div><div className="mt-10 grid gap-4 md:grid-cols-3"><div className="rounded-2xl bg-[#d5f15a] p-6 text-[#111315]"><Users className="size-6" /><p className="mt-12 text-3xl font-semibold">12.4k</p><p className="mt-1 text-sm opacity-75">chair people worldwide</p></div><div className="rounded-2xl bg-[#1b1f1e] p-6"><Heart className="size-6 text-[#d5f15a]" /><p className="mt-12 text-3xl font-semibold">8,291</p><p className="mt-1 text-sm text-[#aeb3ae]">chairs loved this week</p></div><div className="rounded-2xl bg-[#1b1f1e] p-6"><Compass className="size-6 text-[#d5f15a]" /><p className="mt-12 text-3xl font-semibold">74</p><p className="mt-1 text-sm text-[#aeb3ae]">cities represented</p></div></div></section>
      </main>
      <footer className="border-t border-white/10 px-5 py-8 lg:px-10"><div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 text-sm text-[#89918a] sm:flex-row"><span className="font-mono text-[#f0f1ed]">CHAIRMATE</span><span>Made for people who notice the seat.</span><span>© 2026 ChairMate</span></div></footer>
    </div>
  )
}
