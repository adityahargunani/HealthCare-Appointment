import { prisma } from '../lib/prisma'
import { acquireSlotHold } from '../lib/slots'

async function runConcurrencyTest() {
  console.log('🧪 Starting Concurrency & Slot Collision Stress Test...')

  // Get first doctor and two patients
  const doctor = await prisma.doctorProfile.findFirst({
    include: { user: true },
  })
  if (!doctor) {
    throw new Error('No doctor found in database. Run npm run db:seed first.')
  }

  const patients = await prisma.user.findMany({
    where: { role: 'PATIENT' },
    take: 2,
  })

  if (patients.length < 2) {
    throw new Error('At least 2 patients required for concurrency testing.')
  }

  const patientA = patients[0]
  const patientB = patients[1]

  const testDate = '2026-09-15'
  const testStartTime = '11:00'
  const testEndTime = '11:30'

  // Clean previous test holds on that slot
  await prisma.slotHold.deleteMany({
    where: {
      doctorId: doctor.id,
      slotDate: testDate,
      startTime: testStartTime,
    },
  })

  console.log(`Simulating concurrent hold requests on Dr. ${doctor.user.name} for ${testDate} at ${testStartTime}...`)
  console.log(`- Patient A: ${patientA.name} (${patientA.id})`)
  console.log(`- Patient B: ${patientB.name} (${patientB.id})`)

  // Execute simultaneous hold attempts via Promise.all
  const [resA, resB] = await Promise.all([
    acquireSlotHold(doctor.id, patientA.id, testDate, testStartTime, testEndTime),
    acquireSlotHold(doctor.id, patientB.id, testDate, testStartTime, testEndTime),
  ])

  console.log('Results:')
  console.log('Patient A Response:', resA)
  console.log('Patient B Response:', resB)

  const successCount = (resA.success ? 1 : 0) + (resB.success ? 1 : 0)
  const collisionCount = (resA.code === 'COLLISION' ? 1 : 0) + (resB.code === 'COLLISION' ? 1 : 0)

  if (successCount === 1 && collisionCount === 1) {
    console.log('🎉 PASS: Concurrency lock successfully prevented double-booking collision!')
    console.log('One patient acquired the hold, and the competing patient received a 409 COLLISION.')
  } else {
    console.error('❌ FAIL: Concurrency collision test failed. Expected 1 success and 1 collision.')
    process.exit(1)
  }
}

runConcurrencyTest()
  .catch((e) => {
    console.error('Test error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
