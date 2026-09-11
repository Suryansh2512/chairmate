import { Metadata } from 'next'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import prisma from '@/lib/db'
import ChairCard from '@/components/ChairCard'

export const metadata: Metadata = {
  title: 'My Collection — ChairMate',
  description: 'Your saved and liked chairs.',
}

export default async function CollectionPage() {
  const session = await auth()
  if (!session?.user?.id) {
    redirect('/api/auth/signin')
  }

  const userId = session.user.id
  const savedItems = await prisma.savedItem.findMany({
    where: { userId },
    include: { chair: true },
  })
  const likedItems = await prisma.like.findMany({
    where: { userId },
    include: { chair: true },
  })

  return (
    <div className="min-h-screen bg-[#111315] text-[#f0f1ed] p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold mb-12">My Collection</h1>
        
        <section className="mb-16">
          <h2 className="text-2xl font-semibold mb-6 text-[#aeb3ae]">Saved Chairs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {savedItems.map(item => (
              <ChairCard key={item.chairId} chair={item.chair} />
            ))}
            {savedItems.length === 0 && <p className="text-[#aeb3ae]">No saved chairs yet.</p>}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-6 text-[#aeb3ae]">Liked Chairs</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {likedItems.map(item => (
              <ChairCard key={item.chairId} chair={item.chair} />
            ))}
            {likedItems.length === 0 && <p className="text-[#aeb3ae]">No liked chairs yet.</p>}
          </div>
        </section>
      </div>
    </div>
  )
}
