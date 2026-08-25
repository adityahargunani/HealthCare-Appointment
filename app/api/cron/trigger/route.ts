import { NextRequest, NextResponse } from 'next/server'
import { runAllBackgroundTasks } from '@/lib/scheduler'

export async function POST(req: NextRequest) {
  try {
    const report = await runAllBackgroundTasks()
    return NextResponse.json({ success: true, report })
  } catch (error: any) {
    console.error('Error running cron tasks:', error)
    return NextResponse.json(
      { error: error.message || 'Cron task execution failed' },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  // Allow GET for simple webhook or browser pinging
  return POST(req)
}
