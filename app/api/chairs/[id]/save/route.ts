import { auth } from '@/auth'
import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { isUniqueConstraintError, parseChairId } from '@/lib/api'

/**
 * POST   /api/chairs/[id]/save  -> bookmark a chair
 * DELETE /api/chairs/[id]/save  -> remove a bookmark
 *
 * Both verbs are idempotent.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const chairId = parseChairId(id)
    if (chairId === null) {
      return NextResponse.json({ error: 'Invalid chair id' }, { status: 400 })
    }

    const userId = session.user.id

    const chair = await prisma.chair.findUnique({
      where: { id: chairId },
      select: { id: true },
    })
    if (!chair) {
      return NextResponse.json({ error: 'Chair not found' }, { status: 404 })
    }

    try {
      await prisma.savedItem.create({ data: { userId, chairId } })
    } catch (error) {
      // Already saved - nothing to do.
      if (!isUniqueConstraintError(error)) throw error
    }

    return NextResponse.json({ saved: true })
  } catch (error) {
    console.error('Error saving chair:', error)
    return NextResponse.json(
      { error: 'Unable to save the chair right now.' },
      { status: 500 },
    )
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const chairId = parseChairId(id)
    if (chairId === null) {
      return NextResponse.json({ error: 'Invalid chair id' }, { status: 400 })
    }

    const userId = session.user.id

    await prisma.savedItem.deleteMany({ where: { userId, chairId } })

    return NextResponse.json({ saved: false })
  } catch (error) {
    console.error('Error unsaving chair:', error)
    return NextResponse.json(
      { error: 'Unable to unsave the chair right now.' },
      { status: 500 },
    )
  }
}
