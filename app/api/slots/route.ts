import { NextRequest, NextResponse } from 'next/server'
import { getDoctorSlotsForDate } from '@/lib/slots'
import { getAuthenticatedUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const doctorId = searchParams.get('doctorId')
    const date = searchParams.get('date')

    if (!doctorId || !date) {
      return NextResponse.json(
        { error: 'doctorId and date parameters are required' },
        { status: 400 }
      )
    }

    const auth = await getAuthenticatedUser(req)
    const data = await getDoctorSlotsForDate(doctorId, date, auth?.userId)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching slots:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch slots' },
      { status: 500 }
    )
  }
}
