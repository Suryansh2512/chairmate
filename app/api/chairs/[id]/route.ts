import { auth } from '@/auth'
import { NextResponse } from 'next/server'
import prisma from '@/lib/db'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const chairId = parseInt(id)
    const chair = await prisma.chair.findUnique({
      where: { id: chairId },
    })

    if (!chair) {
      return NextResponse.json({ error: 'Chair not found' }, { status: 404 })
    }

    return NextResponse.json(chair)
  } catch (error) {
    console.error('Error fetching chair:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
