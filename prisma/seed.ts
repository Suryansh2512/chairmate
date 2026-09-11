import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function seed() {
  try {
    await prisma.chair.deleteMany()
    const chairs = [
      { name: 'Plia Chair', maker: 'Giancarlo Piretti', place: 'Milan, Italy', era: '1960s', material: 'Chrome + acrylic', category: 'Modern', likesCount: 284, image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85' },
      { name: 'Wishbone Chair', maker: 'Hans Wegner', place: 'Copenhagen, Denmark', era: '1950s', material: 'Oak + paper cord', category: 'Scandinavian', likesCount: 192, image: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=900&q=85' },
      { name: 'LCW Lounge Chair', maker: 'Charles & Ray Eames', place: 'Los Angeles, USA', era: '1940s', material: 'Molded plywood', category: 'Mid-century', likesCount: 347, image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85' },
      { name: 'Cesca Chair', maker: 'Marcel Breuer', place: 'Berlin, Germany', era: '1920s', material: 'Cane + beech', category: 'Bauhaus', likesCount: 129, image: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=85' },
      { name: 'Wassily Chair', maker: 'Marcel Breuer', place: 'Dessau, Germany', era: '1920s', material: 'Tubular steel + leather', category: 'Bauhaus', likesCount: 218, image: 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=900&q=85' },
      { name: 'Eames Lounge', maker: 'Charles & Ray Eames', place: 'Michigan, USA', era: '1950s', material: 'Walnut + leather', category: 'Mid-century', likesCount: 301, image: 'https://images.unsplash.com/photo-1550254478-ead40cc54513?auto=format&fit=crop&w=900&q=85' },
    ]
    await prisma.chair.createMany({
      data: chairs,
    })
    console.log('Seeding completed successfully.')
  } catch (e) {
    console.error(e)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

seed()
