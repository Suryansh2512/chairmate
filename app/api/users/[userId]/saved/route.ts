import { auth } from '@/auth'
import { NextResponse } from 'next/server'
import prisma from '@/lib/db'

/**
 * GET /api/users/[userId]/saved -> chairs the user has bookmarked.
 *
 * The route is scoped to the signed-in user; requesting another user's id is
 * rejected instead of silently returning the caller's own data.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { userId } = await params
    if (userId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const savedItems = await prisma.savedItem.findMany({
      where: { userId },
      include: { chair: true },
      orderBy: { chairId: 'asc' },
    })

    return NextResponse.json(savedItems.map((item) => item.chair))
  } catch (error) {
    console.error('Error fetching saved chairs:', error)
    return NextResponse.json(
      { error: 'Unable to load your saved chairs right now.' },
      { status: 500 },
    )
  }
}
