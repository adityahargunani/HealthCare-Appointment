import { NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, getUserWithProfile } from '@/lib/auth'

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ user: null })
    }

    const user = await getUserWithProfile(auth.userId)
    if (!user) {
      return NextResponse.json({ user: null })
    }

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        doctorProfile: user.doctorProfile,
      },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch user' }, { status: 500 })
  }
}
