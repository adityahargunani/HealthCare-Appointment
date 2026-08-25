import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'
import { createDoctorLeave } from '@/lib/leave-manager'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const leaves = await prisma.doctorLeave.findMany({
      include: {
        doctor: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
      orderBy: { startDate: 'desc' },
    })

    return NextResponse.json({ leaves })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch leaves' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth || (auth.role !== 'ADMIN' && auth.role !== 'DOCTOR')) {
      return NextResponse.json({ error: 'Admin or Doctor authorization required' }, { status: 403 })
    }

    const { doctorId, startDate, endDate, reason } = await req.json()

    if (!doctorId || !startDate || !endDate || !reason) {
      return NextResponse.json(
        { error: 'doctorId, startDate, endDate, and reason are required' },
        { status: 400 }
      )
    }

    const result = await createDoctorLeave(doctorId, startDate, endDate, reason)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      leave: result.leave,
      affectedAppointmentsCount: result.affectedAppointmentsCount,
      affectedAppointments: result.affectedAppointments,
      message: `Doctor leave logged. ${result.affectedAppointmentsCount} conflicting appointments rescheduled and patients notified.`,
    })
  } catch (error: any) {
    console.error('Error creating leave:', error)
    return NextResponse.json({ error: error.message || 'Failed to create leave' }, { status: 500 })
  }
}
