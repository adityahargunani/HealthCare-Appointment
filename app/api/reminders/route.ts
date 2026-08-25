import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const patientId = auth.role === 'ADMIN' ? searchParams.get('patientId') || auth.userId : auth.userId

    const reminders = await prisma.medicationReminder.findMany({
      where: { patientId },
      include: {
        appointment: {
          include: {
            doctor: {
              include: { user: true },
            },
          },
        },
        logs: {
          orderBy: { scheduledFor: 'desc' },
          take: 10,
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ reminders })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch reminders' }, { status: 500 })
  }
}
