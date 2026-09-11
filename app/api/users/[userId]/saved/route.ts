import { auth } from '@/auth'
import { NextResponse } from 'next/server'
import prisma from '@/lib/db'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const savedItems = await prisma.savedItem.findMany({
      where: { userId },
      include: { chair: true },
    })

    return NextResponse.json(savedItems.map(item => item.chair))
  } catch (error) {
    console.error('Error fetching saved chairs:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
