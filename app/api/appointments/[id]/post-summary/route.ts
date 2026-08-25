import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser } from '@/lib/auth'
import { generatePostVisitSummary } from '@/lib/llm'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const auth = await getAuthenticatedUser(req)
    if (!auth || (auth.role !== 'DOCTOR' && auth.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Doctor or Admin authorization required' }, { status: 403 })
    }

    const { clinicalNotes, diagnosis, prescriptions } = await req.json()

    if (!clinicalNotes) {
      return NextResponse.json({ error: 'Clinical notes are required' }, { status: 400 })
    }

    const appointment = await prisma.appointment.findUnique({
      where: { id },
      include: { patient: true, doctor: { include: { user: true } } },
    })

    if (!appointment) {
      return NextResponse.json({ error: 'Appointment not found' }, { status: 404 })
    }

    // 1. Generate LLM Post-Visit Summary & structured medication schedule
    const llmResult = await generatePostVisitSummary(
      clinicalNotes,
      diagnosis,
      prescriptions
    )

    // 2. Save or update PostVisitSummary in DB
    const postSummary = await prisma.postVisitSummary.upsert({
      where: { appointmentId: id },
      create: {
        appointmentId: id,
        clinicalNotesRaw: clinicalNotes,
        diagnosis: diagnosis || 'General Clinical Consultation',
        patientFriendlySummary: llmResult.patientFriendlySummary,
        followUpSteps: llmResult.followUpSteps,
        medicationScheduleRaw: JSON.stringify(llmResult.medicationSchedule),
        isFallback: llmResult.isFallback,
        rawLLMResponse: llmResult.rawResponse || null,
      },
      update: {
        clinicalNotesRaw: clinicalNotes,
        diagnosis: diagnosis || 'General Clinical Consultation',
        patientFriendlySummary: llmResult.patientFriendlySummary,
        followUpSteps: llmResult.followUpSteps,
        medicationScheduleRaw: JSON.stringify(llmResult.medicationSchedule),
        isFallback: llmResult.isFallback,
        rawLLMResponse: llmResult.rawResponse || null,
      },
    })

    // 3. Update appointment status to COMPLETED
    await prisma.appointment.update({
      where: { id },
      data: { status: 'COMPLETED' },
    })

    // 4. Create active MedicationReminder items for the patient
    const todayStr = new Date().toISOString().split('T')[0]
    const createdReminders = []

    // Clear old reminders for this appointment if any
    await prisma.medicationReminder.deleteMany({
      where: { appointmentId: id },
    })

    for (const med of llmResult.medicationSchedule) {
      const duration = Number(med.durationDays) || 7
      const endDate = new Date(Date.now() + duration * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0]

      const reminder = await prisma.medicationReminder.create({
        data: {
          appointmentId: id,
          patientId: appointment.patientId,
          medicationName: med.medicationName,
          dosage: med.dosage,
          frequency: med.frequency,
          durationDays: duration,
          instructions: med.instructions,
          startDate: todayStr,
          endDate,
          reminderTimes: JSON.stringify(med.reminderTimes || ['09:00', '21:00']),
          status: 'ACTIVE',
        },
      })
      createdReminders.push(reminder)
    }

    return NextResponse.json({
      success: true,
      postVisitSummary: postSummary,
      medicationReminders: createdReminders,
    })
  } catch (error: any) {
    console.error('Error creating post-visit summary:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to submit post-visit consultation' },
      { status: 500 }
    )
  }
}
