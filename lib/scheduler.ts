import { prisma } from './prisma'
import { cleanupExpiredHolds } from './slots'
import { sendEmail, retryFailedNotifications, buildMedicationReminderHtml } from './email'

export interface JobExecutionReport {
  timestamp: string
  expiredHoldsReleased: number
  medicationRemindersProcessed: number
  medicationRemindersSent: number
  emailRetried: number
  emailSucceeded: number
  emailFailed: number
}

/**
 * Evaluates active medication prescriptions and dispatches dose reminders
 */
export async function processMedicationReminders(): Promise<{ processed: number; sent: number }> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const todayStr = new Date().toISOString().split('T')[0]
  const now = new Date()
  const currentHours = now.getHours().toString().padStart(2, '0')
  const currentMinutes = now.getMinutes().toString().padStart(2, '0')
  const currentTime = `${currentHours}:${currentMinutes}`

  // Fetch active reminders valid for today
  const activeReminders = await prisma.medicationReminder.findMany({
    where: {
      status: 'ACTIVE',
      startDate: { lte: todayStr },
      endDate: { gte: todayStr },
    },
    include: {
      patient: true,
      appointment: true,
    },
  })

  let processed = 0
  let sent = 0

  for (const rem of activeReminders) {
    processed++
    let reminderTimes: string[] = ['08:00', '20:00']
    try {
      reminderTimes = JSON.parse(rem.reminderTimes)
    } catch (e) {
      reminderTimes = ['08:00', '20:00']
    }

    // Check if any reminder time is active or within tolerance
    for (const timeStr of reminderTimes) {
      // Check if a log entry was already generated for this reminder on this date and hour
      const scheduledDateObj = new Date(`${todayStr}T${timeStr}:00`)
      const existingLog = await prisma.medicationReminderLog.findFirst({
        where: {
          reminderId: rem.id,
          scheduledFor: scheduledDateObj,
        },
      })

      if (!existingLog) {
        // Create log and dispatch reminder
        const log = await prisma.medicationReminderLog.create({
          data: {
            reminderId: rem.id,
            scheduledFor: scheduledDateObj,
            sentAt: new Date(),
            status: 'SENT',
          },
        })

        const markTakenUrl = `${appUrl}/patient/medications?markTakenLogId=${log.id}`
        const html = buildMedicationReminderHtml({
          patientName: rem.patient.name,
          medicationName: rem.medicationName,
          dosage: rem.dosage,
          frequency: rem.frequency,
          instructions: rem.instructions || undefined,
          markTakenUrl,
        })

        await sendEmail({
          to: rem.patient.email,
          recipientName: rem.patient.name,
          recipientRole: 'PATIENT',
          subject: `💊 Reminder: Time for your ${rem.medicationName} (${rem.dosage})`,
          html,
          notificationType: 'MEDICATION_REMINDER',
          appointmentId: rem.appointmentId,
        })

        sent++
      }
    }
  }

  return { processed, sent }
}

/**
 * Runs all scheduled background tasks in a single cycle
 */
export async function runAllBackgroundTasks(): Promise<JobExecutionReport> {
  const timestamp = new Date().toISOString()

  // 1. Release expired slot holds
  const expiredHoldsReleased = await cleanupExpiredHolds()

  // 2. Process medication reminders
  const { processed: medicationRemindersProcessed, sent: medicationRemindersSent } =
    await processMedicationReminders()

  // 3. Retry failed notifications
  const {
    retried: emailRetried,
    succeeded: emailSucceeded,
    failed: emailFailed,
  } = await retryFailedNotifications()

  return {
    timestamp,
    expiredHoldsReleased,
    medicationRemindersProcessed,
    medicationRemindersSent,
    emailRetried,
    emailSucceeded,
    emailFailed,
  }
}
