import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

/**
 * The curated chair catalogue.
 *
 * Seeding is idempotent: every chair is upserted on its (name, maker) pair so
 * re-running the seed never duplicates rows and never wipes user data
 * (likes / saved items) that was created after the first seed.
 */
const chairs = [
  {
    name: 'Plia Chair',
    maker: 'Giancarlo Piretti',
    place: 'Milan, Italy',
    era: '1960s',
    material: 'Chrome + acrylic',
    category: 'Modern',
    likesCount: 284,
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Wishbone Chair',
    maker: 'Hans Wegner',
    place: 'Copenhagen, Denmark',
    era: '1950s',
    material: 'Oak + paper cord',
    category: 'Scandinavian',
    likesCount: 192,
    image: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'LCW Lounge Chair',
    maker: 'Charles & Ray Eames',
    place: 'Los Angeles, USA',
    era: '1940s',
    material: 'Molded plywood',
    category: 'Mid-century',
    likesCount: 347,
    image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Cesca Chair',
    maker: 'Marcel Breuer',
    place: 'Berlin, Germany',
    era: '1920s',
    material: 'Cane + beech',
    category: 'Bauhaus',
    likesCount: 129,
    image: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Wassily Chair',
    maker: 'Marcel Breuer',
    place: 'Dessau, Germany',
    era: '1920s',
    material: 'Tubular steel + leather',
    category: 'Bauhaus',
    likesCount: 218,
    image: 'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Eames Lounge',
    maker: 'Charles & Ray Eames',
    place: 'Michigan, USA',
    era: '1950s',
    material: 'Walnut + leather',
    category: 'Mid-century',
    likesCount: 301,
    image: 'https://images.unsplash.com/photo-1550254478-ead40cc54513?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Cobra Chair',
    maker: 'Hille',
    place: 'Hertfordshire, UK',
    era: '1950s',
    material: 'Fibreglass + steel',
    category: 'Sculptural',
    likesCount: 165,
    image: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Rattan Peasant Chair',
    maker: 'Unknown',
    place: 'Java, Indonesia',
    era: '1900s',
    material: 'Rattan + cane',
    category: 'Rattan',
    likesCount: 143,
    image: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Acapulco Chair',
    maker: 'Pierre Matter',
    place: 'Acapulco, Mexico',
    era: '1950s',
    material: 'Steel + cord',
    category: 'Outdoor',
    likesCount: 276,
    image: 'https://images.unsplash.com/photo-1519947486511-46149fa0a254?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Lounge Chair 45',
    maker: 'Alvar Aalto',
    place: 'Helsinki, Finland',
    era: '1950s',
    material: 'Birch + leather',
    category: 'Scandinavian',
    likesCount: 198,
    image: 'https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Panton Chair',
    maker: 'Verner Panton',
    place: 'Copenhagen, Denmark',
    era: '1960s',
    material: 'Moulded plastic',
    category: 'Sculptural',
    likesCount: 254,
    image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Papa Bear Chair',
    maker: 'Børge Mogensen',
    place: 'Copenhagen, Denmark',
    era: '1960s',
    material: 'Teak + wool',
    category: 'Lounge',
    likesCount: 121,
    image: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Barcelona Chair',
    maker: 'Ludwig Mies van der Rohe',
    place: 'Barcelona, Spain',
    era: '1930s',
    material: 'Leather + chrome',
    category: 'Lounge',
    likesCount: 289,
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Tapestry Chair',
    maker: 'Pierre Paulin',
    place: 'Paris, France',
    era: '1960s',
    material: 'Foam + stretch fabric',
    category: 'Modern',
    likesCount: 176,
    image: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Shell Chair',
    maker: 'Hans J. Wegner',
    place: 'Copenhagen, Denmark',
    era: '1950s',
    material: 'Steam-bent oak + leather',
    category: 'Scandinavian',
    likesCount: 134,
    image: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=900&q=85',
  },
  {
    name: 'Deck Chair',
    maker: 'Unknown',
    place: 'Nice, France',
    era: '1940s',
    material: 'Canvas + teak',
    category: 'Outdoor',
    likesCount: 88,
    image: 'https://images.unsplash.com/photo-1519947486511-46149fa0a254?auto=format&fit=crop&w=900&q=85',
  },
]

async function seed() {
  try {
    for (const chair of chairs) {
      const { name, maker, likesCount, ...data } = chair
      await prisma.chair.upsert({
        where: { name_maker: { name, maker } },
        // `likesCount` is only seeded on insert; on update the real counter
        // (maintained by the like API) is left untouched.
        create: { ...data, name, maker, likesCount },
        update: { ...data },
      })
    }

    const total = await prisma.chair.count()
    console.log(`Seeding completed successfully. ${total} chairs in the catalogue.`)
  } catch (error) {
    console.error(error)
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

seed()
