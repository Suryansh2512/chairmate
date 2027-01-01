import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { parseChairId } from '@/lib/api'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const chairId = parseChairId(id)

  if (chairId === null) {
    return NextResponse.json({ error: 'Invalid chair id' }, { status: 400 })
  }

  try {
    const chair = await prisma.chair.findUnique({
      where: { id: chairId },
    })

    if (!chair) {
      return NextResponse.json({ error: 'Chair not found' }, { status: 404 })
    }

    return NextResponse.json(chair)
  } catch (error) {
    console.error('Error fetching chair:', error)
    return NextResponse.json(
      { error: 'Unable to load the chair right now.' },
      { status: 500 },
    )
  }
}
