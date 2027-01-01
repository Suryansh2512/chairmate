import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { auth } from '@/auth'
import prisma from '@/lib/db'
import ChairCard from '@/components/ChairCard'

export const metadata: Metadata = {
  title: 'My Collection — ChairMate',
  description: 'Your saved and liked chairs.',
}

export default async function CollectionPage() {
  const session = await auth()
  if (!session?.user?.id) {
    redirect('/signin?callbackUrl=%2Fcollection')
  }

  const userId = session.user.id

  const [savedItems, likedItems] = await Promise.all([
    prisma.savedItem.findMany({
      where: { userId },
      include: { chair: true },
      orderBy: { chairId: 'asc' },
    }),
    prisma.like.findMany({
      where: { userId },
      include: { chair: true },
      orderBy: { chairId: 'asc' },
    }),
  ])

  const likedIds = new Set(likedItems.map((item) => item.chairId))

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] p-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink)]">
              Your seats
            </p>
            <h1 className="mb-12 mt-3 text-4xl font-bold">My Collection</h1>
          </div>
          <Link
            href="/#explore"
            className="mb-12 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-foreground)]"
          >
            Explore more chairs
          </Link>
        </div>

        <section className="mb-16">
          <h2 className="mb-6 text-2xl font-semibold text-[var(--muted-foreground)]">Saved Chairs</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {savedItems.map((item) => (
              <ChairCard key={item.chairId} chair={item.chair} initialSaved />
            ))}
            {savedItems.length === 0 && (
              <p className="text-[var(--muted-foreground)]">
                No saved chairs yet. Tap the bookmark on any chair to keep it here.
              </p>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-6 text-2xl font-semibold text-[var(--muted-foreground)]">Liked Chairs</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {likedItems.map((item) => (
              <ChairCard
                key={item.chairId}
                chair={item.chair}
                initialLiked={likedIds.has(item.chairId)}
              />
            ))}
            {likedItems.length === 0 && (
              <p className="text-[var(--muted-foreground)]">No liked chairs yet.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
