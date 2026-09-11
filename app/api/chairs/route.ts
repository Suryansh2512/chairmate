import { NextResponse } from 'next/server'
import prisma from '@/lib/db'

export async function GET() {
  try {
    const chairs = await prisma.chair.findMany()
    return NextResponse.json(chairs)
  } catch (error) {
    console.error('Error fetching chairs:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
