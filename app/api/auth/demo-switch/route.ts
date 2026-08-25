import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { signToken } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const { targetRole } = await req.json()

    let email = ''
    if (targetRole === 'patient') {
      email = 'patient@healthsync.clinic'
    } else if (targetRole === 'doctor_cardio' || targetRole === 'doctor') {
      email = 'dr.sarah@healthsync.clinic'
    } else if (targetRole === 'doctor_neuro') {
      email = 'dr.rajesh@healthsync.clinic'
    } else if (targetRole === 'doctor_pedia') {
      email = 'dr.emily@healthsync.clinic'
    } else if (targetRole === 'admin') {
      email = 'admin@healthsync.clinic'
    } else {
      return NextResponse.json({ error: 'Invalid target demo role' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { doctorProfile: true },
    })

    if (!user) {
      return NextResponse.json({ error: `Demo account (${email}) not found. Please run seed script.` }, { status: 404 })
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      doctorId: user.doctorProfile?.id,
    })

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        doctorId: user.doctorProfile?.id,
      },
      token,
    })

    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    })

    return response
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Demo switch failed' }, { status: 500 })
  }
}
