import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    const doctor = await prisma.doctorProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            phone: true,
          },
        },
        leaves: {
          where: {
            status: 'APPROVED',
            endDate: { gte: new Date().toISOString().split('T')[0] },
          },
        },
      },
    })

    if (!doctor) {
      return NextResponse.json({ error: 'Doctor profile not found' }, { status: 404 })
    }

    return NextResponse.json({ doctor })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch doctor' }, { status: 500 })
  }
}
