import { auth } from '@/auth'
import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { isUniqueConstraintError, parseChairId } from '@/lib/api'

/**
 * POST   /api/chairs/[id]/like  -> like a chair
 * DELETE /api/chairs/[id]/like  -> remove a like
 *
 * Both verbs are idempotent: liking an already liked chair or unliking a
 * chair that was never liked keeps `likesCount` consistent instead of
 * failing with a 500.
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
      await prisma.$transaction([
        prisma.like.create({ data: { userId, chairId } }),
        prisma.chair.update({
          where: { id: chairId },
          data: { likesCount: { increment: 1 } },
        }),
      ])
    } catch (error) {
      // Already liked: keep the counter untouched.
      if (!isUniqueConstraintError(error)) throw error
    }

    const updated = await prisma.chair.findUnique({
      where: { id: chairId },
      select: { likesCount: true },
    })

    return NextResponse.json({
      liked: true,
      likesCount: updated?.likesCount ?? 0,
    })
  } catch (error) {
    console.error('Error liking chair:', error)
    return NextResponse.json(
      { error: 'Unable to like the chair right now.' },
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

    const chair = await prisma.chair.findUnique({
      where: { id: chairId },
      select: { id: true },
    })
    if (!chair) {
      return NextResponse.json({ error: 'Chair not found' }, { status: 404 })
    }

    const { count } = await prisma.like.deleteMany({
      where: { userId, chairId },
    })

    if (count > 0) {
      // `likesCount` also carries the curated baseline from the seed data,
      // so it must never drop below zero.
      const current = await prisma.chair.findUnique({
        where: { id: chairId },
        select: { likesCount: true },
      })
      if ((current?.likesCount ?? 0) > 0) {
        await prisma.chair.update({
          where: { id: chairId },
          data: { likesCount: { decrement: 1 } },
        })
      }
    }

    const updated = await prisma.chair.findUnique({
      where: { id: chairId },
      select: { likesCount: true },
    })

    return NextResponse.json({
      liked: false,
      likesCount: updated?.likesCount ?? 0,
    })
  } catch (error) {
    console.error('Error unliking chair:', error)
    return NextResponse.json(
      { error: 'Unable to unlike the chair right now.' },
      { status: 500 },
    )
  }
}
