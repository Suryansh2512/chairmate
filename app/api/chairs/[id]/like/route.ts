import { auth } from '@/auth'
import { NextResponse } from 'next/server'
import prisma from '@/lib/db'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const chairId = parseInt(id)
    const userId = session.user.id

    const existingLike = await prisma.like.findUnique({
      where: {
        userId_chairId: { userId, chairId },
      },
    })

    if (existingLike) {
      return NextResponse.json({ error: 'Already liked' }, { status: 400 })
    }

    await prisma.$transaction([
      prisma.like.create({
        data: { userId, chairId },
      }),
      prisma.chair.update({
        where: { id: chairId },
        data: { likesCount: { increment: 1 } },
      }),
    ])

    return NextResponse.json({ message: 'Liked successfully' })
  } catch (error) {
    console.error('Error liking chair:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const chairId = parseInt(id)
    const userId = session.user.id

    await prisma.$transaction([
      prisma.like.delete({
        where: {
          userId_chairId: { userId, chairId },
        },
      }),
      prisma.chair.update({
        where: { id: chairId },
        data: { likesCount: { decrement: 1 } },
      }),
    ])

    return NextResponse.json({ message: 'Unliked successfully' })
  } catch (error) {
    console.error('Error unliking chair:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
