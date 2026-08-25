import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const specialisation = searchParams.get('specialisation')
    const search = searchParams.get('search')

    const whereClause: any = {
      isAvailable: true,
    }

    if (specialisation && specialisation !== 'ALL') {
      whereClause.specialisation = {
        contains: specialisation,
      }
    }

    const doctors = await prisma.doctorProfile.findMany({
      where: whereClause,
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
      orderBy: { experienceYears: 'desc' },
    })

    let filtered = doctors
    if (search && search.trim().length > 0) {
      const q = search.toLowerCase().trim()
      filtered = doctors.filter(
        (doc) =>
          doc.user.name.toLowerCase().includes(q) ||
          doc.specialisation.toLowerCase().includes(q) ||
          (doc.bio && doc.bio.toLowerCase().includes(q))
      )
    }

    return NextResponse.json({ doctors: filtered })
  } catch (error: any) {
    console.error('Error fetching doctors:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch doctors' }, { status: 500 })
  }
}
