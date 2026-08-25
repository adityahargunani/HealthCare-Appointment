import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'
import { generatePreVisitSummary } from '@/lib/llm'
import { generateGoogleCalendarUrl, generateIcsCalendar } from '@/lib/calendar'
import {
  sendEmail,
  buildBookingConfirmationHtml,
  buildDoctorAppointmentNotificationHtml,
} from '@/lib/email'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status')
    const date = searchParams.get('date')

    const whereClause: any = {}

    if (auth.role === 'PATIENT') {
      whereClause.patientId = auth.userId
    } else if (auth.role === 'DOCTOR') {
      const doc = await prisma.doctorProfile.findUnique({
        where: { userId: auth.userId },
      })
      if (doc) {
        whereClause.doctorId = doc.id
      }
    }

    if (status && status !== 'ALL') {
      whereClause.status = status
    }
    if (date) {
      whereClause.date = date
    }

    const appointments = await prisma.appointment.findMany({
      where: whereClause,
      include: {
        doctor: {
          include: {
            user: {
              select: { name: true, email: true, phone: true, avatar: true },
            },
          },
        },
        patient: {
          select: { id: true, name: true, email: true, phone: true },
        },
        preVisitSummary: true,
        postVisitSummary: true,
        medicationReminders: true,
      },
      orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
    })

    return NextResponse.json({ appointments })
  } catch (error: any) {
    console.error('Error fetching appointments:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch appointments' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(req)
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required to book' }, { status: 401 })
    }

    const body = await req.json()
    const {
      doctorId,
      slotDate,
      startTime,
      endTime,
      symptoms,
      duration,
      severity,
      medicalHistory,
      holdId,
    } = body

    if (!doctorId || !slotDate || !startTime || !endTime || !symptoms) {
      return NextResponse.json(
        { error: 'Doctor, slot date, time, and symptoms are required' },
        { status: 400 }
      )
    }

    const bookingResult = await prisma.$transaction(async (tx) => {
      const existing = await tx.appointment.findFirst({
        where: {
          doctorId,
          date: slotDate,
          startTime,
          status: { in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
        },
      })

      if (existing) {
        throw new Error('This slot is already booked.')
      }

      if (holdId) {
        await tx.slotHold.updateMany({
          where: { id: holdId, patientId: auth.userId },
          data: { status: 'CONVERTED' },
        })
      } else {
        await tx.slotHold.updateMany({
          where: { doctorId, slotDate, startTime, status: 'ACTIVE' },
          data: { status: 'CONVERTED' },
        })
      }

      const randomSuffix = Math.floor(1000 + Math.random() * 9000)
      const dateCompact = slotDate.replace(/-/g, '').slice(0, 6)
      const referenceCode = `APT-${dateCompact}-${randomSuffix}`

      const newAppointment = await tx.appointment.create({
        data: {
          referenceCode,
          doctorId,
          patientId: auth.userId,
          date: slotDate,
          startTime,
          endTime,
          status: 'CONFIRMED',
        },
        include: {
          doctor: {
            include: { user: true },
          },
          patient: true,
        },
      })

      return newAppointment
    })

    const llmSummary = await generatePreVisitSummary(
      symptoms,
      duration,
      severity,
      medicalHistory
    )

    const savedPreSummary = await prisma.preVisitSummary.create({
      data: {
        appointmentId: bookingResult.id,
        symptomsRaw: symptoms,
        duration: duration || null,
        severity: severity || null,
        medicalHistory: medicalHistory || null,
        urgencyLevel: llmSummary.urgencyLevel,
        chiefComplaint: llmSummary.chiefComplaint,
        suggestedQuestions: JSON.stringify(llmSummary.suggestedQuestions),
        triageSummary: llmSummary.triageSummary,
        isFallback: llmSummary.isFallback,
        rawLLMResponse: llmSummary.rawResponse || null,
      },
    })

    const startDateTime = new Date(`${slotDate}T${startTime}:00`)
    const endDateTime = new Date(`${slotDate}T${endTime}:00`)

    const gcalUrl = generateGoogleCalendarUrl({
      appointmentId: bookingResult.id,
      referenceCode: bookingResult.referenceCode,
      title: `Consultation: Dr. ${bookingResult.doctor.user.name} & ${bookingResult.patient.name}`,
      description: `HealthSync Clinic Appointment\nReference: ${bookingResult.referenceCode}\nDoctor: Dr. ${bookingResult.doctor.user.name} (${bookingResult.doctor.specialisation})\nChief Complaint: ${llmSummary.chiefComplaint}\nUrgency: ${llmSummary.urgencyLevel}`,
      location: bookingResult.doctor.clinicAddress || 'HealthSync Clinic, Metro Medical Tower',
      startDateTime,
      endDateTime,
      patientName: bookingResult.patient.name,
      patientEmail: bookingResult.patient.email,
      doctorName: `Dr. ${bookingResult.doctor.user.name}`,
      doctorEmail: bookingResult.doctor.user.email,
    })

    await prisma.appointment.update({
      where: { id: bookingResult.id },
      data: { calendarHtmlLink: gcalUrl },
    })

    const patientEmailHtml = buildBookingConfirmationHtml({
      patientName: bookingResult.patient.name,
      doctorName: `Dr. ${bookingResult.doctor.user.name}`,
      specialisation: bookingResult.doctor.specialisation,
      date: slotDate,
      startTime,
      endTime,
      referenceCode: bookingResult.referenceCode,
      urgencyLevel: llmSummary.urgencyLevel,
      calendarLink: gcalUrl,
    })

    await sendEmail({
      to: bookingResult.patient.email,
      recipientName: bookingResult.patient.name,
      recipientRole: 'PATIENT',
      subject: `✅ Appointment Confirmed: Dr. ${bookingResult.doctor.user.name} on ${slotDate} (${bookingResult.referenceCode})`,
      html: patientEmailHtml,
      notificationType: 'BOOKING_CONFIRMATION',
      appointmentId: bookingResult.id,
    })

    const doctorEmailHtml = buildDoctorAppointmentNotificationHtml({
      doctorName: bookingResult.doctor.user.name,
      patientName: bookingResult.patient.name,
      date: slotDate,
      startTime,
      endTime,
      referenceCode: bookingResult.referenceCode,
      urgencyLevel: llmSummary.urgencyLevel,
      chiefComplaint: llmSummary.chiefComplaint,
      suggestedQuestions: llmSummary.suggestedQuestions,
    })

    await sendEmail({
      to: bookingResult.doctor.user.email,
      recipientName: bookingResult.doctor.user.name,
      recipientRole: 'DOCTOR',
      subject: `🩺 New Consultation: ${bookingResult.patient.name} on ${slotDate} at ${startTime} [Urgency: ${llmSummary.urgencyLevel}]`,
      html: doctorEmailHtml,
      notificationType: 'BOOKING_CONFIRMATION',
      appointmentId: bookingResult.id,
    })

    return NextResponse.json({
      success: true,
      appointment: {
        ...bookingResult,
        calendarHtmlLink: gcalUrl,
        preVisitSummary: savedPreSummary,
      },
    })
  } catch (error: any) {
    console.error('Booking failed:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to book appointment' },
      { status: 500 }
    )
  }
}
