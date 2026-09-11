import { Metadata } from 'next'
import prisma from '@/lib/db'
import { notFound } from 'next/navigation'
import ChairCard from '@/components/ChairCard' // Assuming this component exists or will be created

async function getChair(id: string) {
  const chair = await prisma.chair.findUnique({
    where: { id: parseInt(id) },
  })
  if (!chair) notFound()
  return chair
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const chair = await getChair(id)
  return {
    title: `${chair.name} by ${chair.maker} — ChairMate`,
    description: `Explore the ${chair.name}, a ${chair.era} masterpiece made of ${chair.material}.`,
  }
}

export default async function ChairPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const chair = await getChair(id)

  return (
    <div className="min-h-screen bg-[#111315] text-[#f0f1ed] p-8">
      <div className="max-w-4xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="aspect-square rounded-3xl overflow-hidden bg-white/5">
            <img src={chair.image} alt={chair.name} className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col justify-center gap-6">
            <div>
              <h1 className="text-5xl font-bold tracking-tight">{chair.name}</h1>
              <p className="text-xl text-[#aeb3ae]">{chair.maker}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-2xl bg-white/5">
                <span className="block text-[#aeb3ae] mb-1">Era</span>
                <span className="font-medium">{chair.era}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white/5">
                <span className="block text-[#aeb3ae] mb-1">Material</span>
                <span className="font-medium">{chair.material}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white/5">
                <span className="block text-[#aeb3ae] mb-1">Origin</span>
                <span className="font-medium">{chair.place}</span>
              </div>
              <div className="p-4 rounded-2xl bg-white/5">
                <span className="block text-[#aeb3ae] mb-1">Category</span>
                <span className="font-medium">{chair.category}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
