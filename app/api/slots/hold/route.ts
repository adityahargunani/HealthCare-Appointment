import { NextRequest, NextResponse } from 'next/server'
import { acquireSlotHold, releaseSlotHold } from '@/lib/slots'
import { getAuthenticatedUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required to hold a slot' }, { status: 401 })
    }

    const { doctorId, slotDate, startTime, endTime } = await req.json()

    if (!doctorId || !slotDate || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'doctorId, slotDate, startTime, and endTime are required' },
        { status: 400 }
      )
    }

    const result = await acquireSlotHold(doctorId, auth.userId, slotDate, startTime, endTime)

    if (!result.success) {
      const status = result.code === 'COLLISION' ? 409 : 400
      return NextResponse.json(
        { error: result.error, code: result.code },
        { status }
      )
    }

    return NextResponse.json({
      success: true,
      hold: result.hold,
      message: 'Slot successfully reserved for 5 minutes',
    })
  } catch (error: any) {
    console.error('Error acquiring slot hold:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to acquire slot hold' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { holdId } = await req.json()
    if (!holdId) {
      return NextResponse.json({ error: 'holdId is required' }, { status: 400 })
    }

    const success = await releaseSlotHold(holdId, auth.userId)
    return NextResponse.json({ success })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to release hold' }, { status: 500 })
  }
}
