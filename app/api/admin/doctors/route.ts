import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser, hashPassword } from '@/lib/auth'

export async function GET(req: NextRequest) {
  try {
    const doctors = await prisma.doctorProfile.findMany({
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        leaves: true,
        appointments: { select: { id: true, status: true, date: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json({ doctors })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch doctors' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth || auth.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 })
    }

    const {
      name,
      email,
      password,
      specialisation,
      bio,
      experienceYears,
      consultationFee,
      slotDurationMinutes,
      workingHoursStart,
      workingHoursEnd,
      workingDays,
      breakStart,
      breakEnd,
      clinicAddress,
    } = await req.json()

    if (!name || !email || !specialisation) {
      return NextResponse.json({ error: 'Name, email, and specialisation are required' }, { status: 400 })
    }

    const cleanEmail = email.toLowerCase().trim()
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } })
    if (existing) {
      return NextResponse.json({ error: 'User with this email already exists' }, { status: 409 })
    }

    const passwordHash = await hashPassword(password || 'doctor123')

    const user = await prisma.user.create({
      data: {
        name,
        email: cleanEmail,
        passwordHash,
        role: 'DOCTOR',
        doctorProfile: {
          create: {
            specialisation,
            bio: bio || `Specialist in ${specialisation}`,
            experienceYears: Number(experienceYears) || 5,
            consultationFee: Number(consultationFee) || 50,
            slotDurationMinutes: Number(slotDurationMinutes) || 30,
            workingHoursStart: workingHoursStart || '09:00',
            workingHoursEnd: workingHoursEnd || '17:00',
            workingDays: JSON.stringify(workingDays || [1, 2, 3, 4, 5]),
            breakStart: breakStart || '13:00',
            breakEnd: breakEnd || '14:00',
            clinicAddress: clinicAddress || 'HealthSync Clinic, Suite 402',
            isAvailable: true,
          },
        },
      },
      include: { doctorProfile: true },
    })

    return NextResponse.json({ success: true, doctor: user.doctorProfile, user })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create doctor' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth || auth.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 })
    }

    const body = await req.json()
    const {
      doctorId,
      name,
      specialisation,
      bio,
      experienceYears,
      consultationFee,
      slotDurationMinutes,
      workingHoursStart,
      workingHoursEnd,
      workingDays,
      breakStart,
      breakEnd,
      isAvailable,
      clinicAddress,
    } = body

    if (!doctorId) {
      return NextResponse.json({ error: 'doctorId is required' }, { status: 400 })
    }

    const updatedProfile = await prisma.doctorProfile.update({
      where: { id: doctorId },
      data: {
        specialisation,
        bio,
        experienceYears: experienceYears ? Number(experienceYears) : undefined,
        consultationFee: consultationFee ? Number(consultationFee) : undefined,
        slotDurationMinutes: slotDurationMinutes ? Number(slotDurationMinutes) : undefined,
        workingHoursStart,
        workingHoursEnd,
        workingDays: workingDays ? JSON.stringify(workingDays) : undefined,
        breakStart,
        breakEnd,
        isAvailable,
        clinicAddress,
      },
      include: { user: true },
    })

    if (name) {
      await prisma.user.update({
        where: { id: updatedProfile.userId },
        data: { name },
      })
    }

    return NextResponse.json({ success: true, doctor: updatedProfile })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update doctor' }, { status: 500 })
  }
}
