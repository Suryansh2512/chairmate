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

    const existingSave = await prisma.savedItem.findUnique({
      where: {
        userId_chairId: { userId, chairId },
      },
    })

    if (existingSave) {
      return NextResponse.json({ error: 'Already saved' }, { status: 400 })
    }

    await prisma.savedItem.create({
      data: { userId, chairId },
    })

    return NextResponse.json({ message: 'Saved successfully' })
  } catch (error) {
    console.error('Error saving chair:', error)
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

    await prisma.savedItem.delete({
      where: {
        userId_chairId: { userId, chairId },
      },
    })

    return NextResponse.json({ message: 'Unsaved successfully' })
  } catch (error) {
    console.error('Error unsaving chair:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
