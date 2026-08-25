import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'
import { retryFailedNotifications } from '@/lib/email'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const limit = Number(searchParams.get('limit')) || 50

    const whereClause: any = {}
    if (status && status !== 'ALL') {
      whereClause.status = status
    }

    const notifications = await prisma.notificationLog.findMany({
      where: whereClause,
      include: {
        appointment: {
          select: { referenceCode: true, date: true, startTime: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })

    const stats = {
      total: await prisma.notificationLog.count(),
      sent: await prisma.notificationLog.count({ where: { status: 'SENT' } }),
      failed: await prisma.notificationLog.count({ where: { status: 'FAILED' } }),
      queued: await prisma.notificationLog.count({ where: { status: 'QUEUED' } }),
    }

    return NextResponse.json({ notifications, stats })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch notification logs' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const result = await retryFailedNotifications()
    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to retry notifications' }, { status: 500 })
  }
}
