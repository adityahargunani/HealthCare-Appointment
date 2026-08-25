import { prisma } from './prisma'
import { sendEmail, buildLeaveCancellationHtml } from './email'

export interface LeaveCreationResult {
  success: boolean
  leave: any
  affectedAppointmentsCount: number
  affectedAppointments: Array<{
    id: string
    referenceCode: string
    patientName: string
    patientEmail: string
    date: string
    startTime: string
  }>
  error?: string
}

/**
 * Creates a doctor leave, detects conflicting appointments, updates their status to RESCHEDULE_REQUIRED,
 * and automatically dispatches priority reschedule notifications to affected patients.
 */
export async function createDoctorLeave(
  doctorId: string,
  startDate: string, // YYYY-MM-DD
  endDate: string,   // YYYY-MM-DD
  reason: string
): Promise<LeaveCreationResult> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  try {
    const doctor = await prisma.doctorProfile.findUnique({
      where: { id: doctorId },
      include: { user: true },
    })

    if (!doctor) {
      return { success: false, leave: null, affectedAppointmentsCount: 0, affectedAppointments: [], error: 'Doctor not found' }
    }

    // Run transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Find conflicting confirmed appointments
      const conflictingAppointments = await tx.appointment.findMany({
        where: {
          doctorId,
          date: {
            gte: startDate,
            lte: endDate,
          },
          status: {
            in: ['CONFIRMED', 'IN_PROGRESS'],
          },
        },
        include: {
          patient: true,
        },
      })

      // 2. Invalidate active slot holds in that window
      await tx.slotHold.updateMany({
        where: {
          doctorId,
          slotDate: {
            gte: startDate,
            lte: endDate,
          },
          status: 'ACTIVE',
        },
        data: {
          status: 'RELEASED',
        },
      })

      // 3. Mark conflicting appointments as RESCHEDULE_REQUIRED
      const conflictSummaryList: Array<{
        id: string
        referenceCode: string
        patientName: string
        patientEmail: string
        date: string
        startTime: string
      }> = []

      for (const apt of conflictingAppointments) {
        await tx.appointment.update({
          where: { id: apt.id },
          data: {
            status: 'RESCHEDULE_REQUIRED',
            cancellationReason: `Doctor marked on leave: ${reason}`,
          },
        })

        conflictSummaryList.push({
          id: apt.id,
          referenceCode: apt.referenceCode,
          patientName: apt.patient.name,
          patientEmail: apt.patient.email,
          date: apt.date,
          startTime: apt.startTime,
        })
      }

      // 4. Create DoctorLeave record
      const newLeave = await tx.doctorLeave.create({
        data: {
          doctorId,
          startDate,
          endDate,
          reason,
          status: 'APPROVED',
          affectedBookingsCount: conflictingAppointments.length,
          conflictDetails: JSON.stringify(conflictSummaryList),
        },
      })

      return {
        leave: newLeave,
        conflictingAppointments,
        conflictSummaryList,
      }
    })

    // 5. Send automated notifications to all affected patients (outside TX)
    for (const apt of result.conflictingAppointments) {
      const rescheduleUrl = `${appUrl}/patient/book?doctorId=${doctor.id}&rescheduleAptId=${apt.id}`
      const emailHtml = buildLeaveCancellationHtml({
        patientName: apt.patient.name,
        doctorName: `Dr. ${doctor.user.name}`,
        specialisation: doctor.specialisation,
        originalDate: apt.date,
        originalTime: apt.startTime,
        referenceCode: apt.referenceCode,
        leaveReason: reason,
        rescheduleUrl,
      })

      await sendEmail({
        to: apt.patient.email,
        recipientName: apt.patient.name,
        recipientRole: 'PATIENT',
        subject: `⚠️ Urgent: Appointment Reschedule Required for Dr. ${doctor.user.name}`,
        html: emailHtml,
        notificationType: 'LEAVE_CANCELLATION_NOTICE',
        appointmentId: apt.id,
      })
    }

    return {
      success: true,
      leave: result.leave,
      affectedAppointmentsCount: result.conflictSummaryList.length,
      affectedAppointments: result.conflictSummaryList,
    }
  } catch (error: any) {
    console.error('Error creating doctor leave:', error)
    return {
      success: false,
      leave: null,
      affectedAppointmentsCount: 0,
      affectedAppointments: [],
      error: error.message || 'Failed to create doctor leave',
    }
  }
}
