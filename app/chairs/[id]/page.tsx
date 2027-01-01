import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { auth } from '@/auth'
import prisma from '@/lib/db'
import { parseChairId } from '@/lib/api'
import ChairActions from '@/components/chair-actions'

async function getChair(id: string) {
  const chairId = parseChairId(id)
  if (chairId === null) {
    notFound()
  }

  const chair = await prisma.chair.findUnique({
    where: { id: chairId },
  })
  if (!chair) {
    notFound()
  }
  return chair
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const chair = await getChair(id)

  return {
    title: `${chair.name} by ${chair.maker} — ChairMate`,
    description: `Explore the ${chair.name}, a ${chair.era} masterpiece made of ${chair.material}.`,
    openGraph: {
      title: `${chair.name} by ${chair.maker}`,
      description: `A ${chair.era} masterpiece made of ${chair.material}, from ${chair.place}.`,
      images: [{ url: chair.image }],
    },
  }
}

export default async function ChairPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const chair = await getChair(id)

  const session = await auth()
  const userId = session?.user?.id

  const [like, save] = userId
    ? await Promise.all([
        prisma.like.findUnique({
          where: { userId_chairId: { userId, chairId: chair.id } },
        }),
        prisma.savedItem.findUnique({
          where: { userId_chairId: { userId, chairId: chair.id } },
        }),
      ])
    : [null, null]

  const details = [
    { label: 'Era', value: chair.era },
    { label: 'Material', value: chair.material },
    { label: 'Origin', value: chair.place },
    { label: 'Category', value: chair.category },
  ]

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] p-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/#explore"
          className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
        >
          ← Back to the feed
        </Link>

        <div className="mt-8 grid grid-cols-1 gap-12 md:grid-cols-2">
          <div className="aspect-square overflow-hidden rounded-3xl bg-[var(--card)]">
            <img
              src={chair.image}
              alt={`${chair.name} by ${chair.maker}`}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-center gap-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink)]">
                {chair.category}
              </p>
              <h1 className="mt-2 text-5xl font-bold tracking-tight">{chair.name}</h1>
              <p className="mt-2 text-xl text-[var(--muted-foreground)]">{chair.maker}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              {details.map((detail) => (
                <div key={detail.label} className="rounded-2xl bg-[var(--card)] p-4">
                  <span className="mb-1 block text-[var(--muted-foreground)]">{detail.label}</span>
                  <span className="font-medium">{detail.value}</span>
                </div>
              ))}
            </div>

            <ChairActions
              chair={chair}
              initialLiked={Boolean(like)}
              initialSaved={Boolean(save)}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
