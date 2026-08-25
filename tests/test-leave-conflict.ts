import { prisma } from '../lib/prisma'
import { createDoctorLeave } from '../lib/leave-manager'

async function runLeaveConflictTest() {
  console.log('🧪 Starting Doctor Leave Conflict & Auto-Reschedule Test...')

  const doctor = await prisma.doctorProfile.findFirst({
    include: { user: true },
  })
  const patient = await prisma.user.findFirst({
    where: { role: 'PATIENT' },
  })

  if (!doctor || !patient) {
    throw new Error('Doctor and Patient required for test. Run npm run db:seed first.')
  }

  const testDate = '2026-10-20'
  const testTime = '14:00'

  // Clean old test data
  await prisma.appointment.deleteMany({
    where: { doctorId: doctor.id, date: testDate },
  })
  await prisma.doctorLeave.deleteMany({
    where: { doctorId: doctor.id, startDate: testDate },
  })

  // 1. Create a confirmed appointment
  const apt = await prisma.appointment.create({
    data: {
      referenceCode: `TEST-LEAVE-${Date.now().toString().slice(-4)}`,
      doctorId: doctor.id,
      patientId: patient.id,
      date: testDate,
      startTime: testTime,
      endTime: '14:30',
      status: 'CONFIRMED',
    },
  })
  console.log(`Created test confirmed appointment: ${apt.referenceCode} on ${testDate} at ${testTime}`)

  // 2. Mark doctor on leave for that date
  console.log(`Marking Dr. ${doctor.user.name} on leave for ${testDate}...`)
  const result = await createDoctorLeave(
    doctor.id,
    testDate,
    testDate,
    'Emergency Medical Training Summit'
  )

  console.log('Leave creation result:', {
    success: result.success,
    affectedCount: result.affectedAppointmentsCount,
    leaveId: result.leave?.id,
  })

  // 3. Verify appointment status transitioned to RESCHEDULE_REQUIRED
  const updatedApt = await prisma.appointment.findUnique({
    where: { id: apt.id },
  })

  // 4. Verify notification log
  const notifLog = await prisma.notificationLog.findFirst({
    where: {
      appointmentId: apt.id,
      notificationType: 'LEAVE_CANCELLATION_NOTICE',
    },
  })

  if (updatedApt?.status === 'RESCHEDULE_REQUIRED' && notifLog) {
    console.log('🎉 PASS: Conflict resolution successfully detected the appointment, changed status to RESCHEDULE_REQUIRED, and dispatched a priority reschedule email notification!')
  } else {
    console.error('❌ FAIL: Leave conflict test failed.', { updatedApt, notifLog })
    process.exit(1)
  }
}

runLeaveConflictTest()
  .catch((e) => {
    console.error('Test error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
