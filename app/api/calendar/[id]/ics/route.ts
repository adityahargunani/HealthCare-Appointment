import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateIcsCalendar } from '@/lib/calendar'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: {
        doctor: { include: { user: true } },
        patient: true,
        preVisitSummary: true,
      },
    })

    if (!appointment) {
      return new NextResponse('Appointment not found', { status: 404 })
    }

    const startDateTime = new Date(`${appointment.date}T${appointment.startTime}:00`)
    const endDateTime = new Date(`${appointment.date}T${appointment.endTime}:00`)

    const icsContent = generateIcsCalendar({
      appointmentId: appointment.id,
      referenceCode: appointment.referenceCode,
      title: `Consultation with Dr. ${appointment.doctor.user.name} (${appointment.doctor.specialisation})`,
      description: `HealthSync Clinic Appointment\nReference: ${appointment.referenceCode}\nChief Complaint: ${appointment.preVisitSummary?.chiefComplaint || 'Consultation'}\nStatus: ${appointment.status}`,
      location: appointment.doctor.clinicAddress || 'HealthSync Clinic, Metro Medical Tower',
      startDateTime,
      endDateTime,
      patientName: appointment.patient.name,
      patientEmail: appointment.patient.email,
      doctorName: `Dr. ${appointment.doctor.user.name}`,
      doctorEmail: appointment.doctor.user.email,
    })

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="appointment-${appointment.referenceCode}.ics"`,
      },
    })
  } catch (error: any) {
    return new NextResponse('Failed to generate calendar invite', { status: 500 })
  }
}
