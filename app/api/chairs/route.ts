import { NextResponse } from 'next/server'
import prisma from '@/lib/db'

export async function GET() {
  try {
    const chairs = await prisma.chair.findMany({
      orderBy: { id: 'asc' },
    })
    return NextResponse.json(chairs)
  } catch (error) {
    console.error('Error fetching chairs:', error)
    return NextResponse.json(
      { error: 'Unable to load chairs right now.' },
      { status: 500 },
    )
  }
}
