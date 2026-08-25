import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        doctor: {
          include: {
            user: { select: { id: true, name: true, email: true, phone: true, avatar: true } },
          },
        },
        patient: {
          select: { id: true, name: true, email: true, phone: true },
        },
        preVisitSummary: true,
        postVisitSummary: true,
        medicationReminders: {
          include: { logs: true },
        },
      },
    })

    if (!appointment) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })
    }

    return NextResponse.json({ appointment })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch appointment' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { status, cancellationReason, date, startTime, endTime } = await req.json()

    const updateData: any = {}
    if (status) updateData.status = status
    if (cancellationReason) updateData.cancellationReason = cancellationReason
    if (date) updateData.date = date
    if (startTime) updateData.startTime = startTime
    if (endTime) updateData.endTime = endTime

    const updated = await prisma.appointment.update({
      where: { id },
      data: updateData,
      include: {
        doctor: { include: { user: true } },
        patient: true,
      },
    })

    return NextResponse.json({ success: true, appointment: updated })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to update appointment' },
      { status: 500 }
    )
  }
}
