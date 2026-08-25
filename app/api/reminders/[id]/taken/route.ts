import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const auth = await getAuthenticatedUser(req)

    const { logId, notes } = await req.json().catch(() => ({}))

    if (logId) {
      const updatedLog = await prisma.medicationReminderLog.update({
        where: { id: logId },
        data: {
          status: 'TAKEN',
          takenAt: new Date(),
          notes: notes || 'Confirmed by patient',
        },
      })
      return NextResponse.json({ success: true, log: updatedLog })
    }

    // Otherwise record a new dose taken log for this reminder
    const newLog = await prisma.medicationReminderLog.create({
      data: {
        reminderId: id,
        scheduledFor: new Date(),
        sentAt: new Date(),
        takenAt: new Date(),
        status: 'TAKEN',
        notes: notes || 'Dose recorded as taken by patient',
      },
    })

    return NextResponse.json({ success: true, log: newLog })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to mark reminder as taken' }, { status: 500 })
  }
}
