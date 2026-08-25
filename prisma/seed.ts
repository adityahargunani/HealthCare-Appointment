import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seeding...')

  // Clear existing data in reverse order of foreign keys
  await prisma.notificationLog.deleteMany()
  await prisma.medicationReminderLog.deleteMany()
  await prisma.medicationReminder.deleteMany()
  await prisma.postVisitSummary.deleteMany()
  await prisma.preVisitSummary.deleteMany()
  await prisma.appointment.deleteMany()
  await prisma.slotHold.deleteMany()
  await prisma.doctorLeave.deleteMany()
  await prisma.doctorProfile.deleteMany()
  await prisma.user.deleteMany()

  const defaultPasswordHash = await bcrypt.hash('password123', 10)

  // 1. Create Admin
  const admin = await prisma.user.create({
    data: {
      name: 'Dr. Arthur Vance (Clinic Director)',
      email: 'admin@healthsync.clinic',
      passwordHash: defaultPasswordHash,
      role: 'ADMIN',
      phone: '+1 (555) 019-2831',
    },
  })
  console.log('✅ Created Admin user:', admin.email)

  // 2. Create Doctors
  const doctorSarah = await prisma.user.create({
    data: {
      name: 'Dr. Sarah Jenkins',
      email: 'dr.sarah@healthsync.clinic',
      passwordHash: defaultPasswordHash,
      role: 'DOCTOR',
      phone: '+1 (555) 392-1049',
      doctorProfile: {
        create: {
          specialisation: 'Cardiology',
          bio: 'Board-certified cardiologist specializing in preventive cardiology, hypertension, arrhythmia management, and heart failure therapies.',
          experienceYears: 14,
          consultationFee: 85.0,
          slotDurationMinutes: 30,
          workingHoursStart: '09:00',
          workingHoursEnd: '17:00',
          workingDays: '[1,2,3,4,5]', // Mon-Fri
          breakStart: '13:00',
          breakEnd: '14:00',
          clinicAddress: 'Suite 401, Cardio Center, Metro Health Tower',
          isAvailable: true,
        },
      },
    },
    include: { doctorProfile: true },
  })

  const doctorRajesh = await prisma.user.create({
    data: {
      name: 'Dr. Rajesh Patel',
      email: 'dr.rajesh@healthsync.clinic',
      passwordHash: defaultPasswordHash,
      role: 'DOCTOR',
      phone: '+1 (555) 882-9012',
      doctorProfile: {
        create: {
          specialisation: 'Neurology',
          bio: 'Senior Neurologist with extensive expertise in chronic migraines, peripheral neuropathy, cognitive disorders, and sleep medicine.',
          experienceYears: 18,
          consultationFee: 110.0,
          slotDurationMinutes: 30,
          workingHoursStart: '09:00',
          workingHoursEnd: '17:00',
          workingDays: '[1,2,3,4,5]',
          breakStart: '12:30',
          breakEnd: '13:30',
          clinicAddress: 'Suite 502, Neuro Sciences Wing, Metro Health Tower',
          isAvailable: true,
        },
      },
    },
    include: { doctorProfile: true },
  })

  const doctorEmily = await prisma.user.create({
    data: {
      name: 'Dr. Emily Watson',
      email: 'dr.emily@healthsync.clinic',
      passwordHash: defaultPasswordHash,
      role: 'DOCTOR',
      phone: '+1 (555) 773-4411',
      doctorProfile: {
        create: {
          specialisation: 'Pediatrics',
          bio: 'Compassionate pediatric specialist caring for infants, children, and adolescents. Special focus on developmental milestones, asthma, and childhood wellness.',
          experienceYears: 9,
          consultationFee: 65.0,
          slotDurationMinutes: 30,
          workingHoursStart: '08:30',
          workingHoursEnd: '16:30',
          workingDays: '[1,2,3,4,5,6]', // Mon-Sat
          breakStart: '12:00',
          breakEnd: '13:00',
          clinicAddress: 'Suite 204, Pediatric Pavilion, Metro Health Tower',
          isAvailable: true,
        },
      },
    },
    include: { doctorProfile: true },
  })

  const doctorMichael = await prisma.user.create({
    data: {
      name: 'Dr. Michael Chen',
      email: 'dr.michael@healthsync.clinic',
      passwordHash: defaultPasswordHash,
      role: 'DOCTOR',
      phone: '+1 (555) 441-2900',
      doctorProfile: {
        create: {
          specialisation: 'General Medicine',
          bio: 'Primary care physician providing comprehensive diagnostic workups, preventive health checkups, diabetic care, and acute illness treatment.',
          experienceYears: 11,
          consultationFee: 50.0,
          slotDurationMinutes: 30,
          workingHoursStart: '09:00',
          workingHoursEnd: '18:00',
          workingDays: '[1,2,3,4,5]',
          breakStart: '13:00',
          breakEnd: '14:00',
          clinicAddress: 'Suite 101, Primary Care Clinic, Metro Health Tower',
          isAvailable: true,
        },
      },
    },
    include: { doctorProfile: true },
  })
  console.log('✅ Created Doctors:', [doctorSarah.name, doctorRajesh.name, doctorEmily.name, doctorMichael.name].join(', '))

  // 3. Create Patients
  const patientJohn = await prisma.user.create({
    data: {
      name: 'Johnathan Doe',
      email: 'patient@healthsync.clinic',
      passwordHash: defaultPasswordHash,
      role: 'PATIENT',
      phone: '+1 (555) 234-5678',
    },
  })

  const patientAlice = await prisma.user.create({
    data: {
      name: 'Alice Johnson',
      email: 'alice@example.com',
      passwordHash: defaultPasswordHash,
      role: 'PATIENT',
      phone: '+1 (555) 345-6789',
    },
  })
  console.log('✅ Created Patients:', patientJohn.name, patientAlice.name)

  // 4. Create sample upcoming & past appointments
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
  const tomorrowStr = tomorrow.toISOString().split('T')[0]

  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const yesterdayStr = yesterday.toISOString().split('T')[0]

  // Upcoming appointment with Dr. Sarah (Cardiologist)
  const apt1 = await prisma.appointment.create({
    data: {
      referenceCode: 'APT-202608-7741',
      doctorId: doctorSarah.doctorProfile!.id,
      patientId: patientJohn.id,
      date: tomorrowStr,
      startTime: '10:00',
      endTime: '10:30',
      status: 'CONFIRMED',
      calendarHtmlLink: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=Consultation+with+Dr.+Sarah+Jenkins`,
      preVisitSummary: {
        create: {
          symptomsRaw: 'Persistent chest tightness upon climbing stairs, accompanied by mild shortness of breath and occasional palpitation flutter.',
          duration: '4 days',
          severity: 'Moderate (6/10)',
          medicalHistory: 'Family history of coronary artery disease, mild hypertension.',
          urgencyLevel: 'HIGH',
          chiefComplaint: 'Exertional chest tightness with shortness of breath and palpitations',
          suggestedQuestions: JSON.stringify([
            'Does the chest tightness radiate down the left arm, jaw, or shoulder blade?',
            'Have you experienced any lightheadedness, cold sweating, or syncope during these episodes?',
            'Are you currently taking any antihypertensive or stimulant medications?',
          ]),
          triageSummary: 'High urgency triage: Exertional chest tightness and palpitations in a patient with family history of CAD. Recommended immediate resting ECG and cardiac enzyme evaluation.',
          isFallback: false,
        },
      },
    },
  })

  // Past completed appointment with Dr. Rajesh (Neurologist) with Post-Visit Summary & Active Medication Reminders
  const apt2 = await prisma.appointment.create({
    data: {
      referenceCode: 'APT-202608-3190',
      doctorId: doctorRajesh.doctorProfile!.id,
      patientId: patientJohn.id,
      date: yesterdayStr,
      startTime: '14:00',
      endTime: '14:30',
      status: 'COMPLETED',
      preVisitSummary: {
        create: {
          symptomsRaw: 'Throbbing left-sided headache with sensitivity to light and nausea.',
          duration: '2 days',
          severity: 'Severe (8/10)',
          urgencyLevel: 'MEDIUM',
          chiefComplaint: 'Unilateral throbbing headache with photophobia and nausea',
          suggestedQuestions: JSON.stringify([
            'Do you experience visual auras or zigzag lines prior to the headache onset?',
            'Have over-the-counter NSAIDs provided any relief?',
            'Are there specific triggers such as sleep deprivation, dehydration, or stress?',
          ]),
          triageSummary: 'Medium urgency: Classic migraine presentation with photophobia and autonomic symptoms.',
          isFallback: false,
        },
      },
      postVisitSummary: {
        create: {
          clinicalNotesRaw: 'Patient diagnosed with Acute Episodic Migraine with mild autonomic symptoms. Neurological examination cranial nerves II-XII intact, no focal deficits. Prescribed Sumatriptan 50mg for acute abortive therapy and Propranolol 40mg daily for prophylactic stabilization.',
          diagnosis: 'Acute Episodic Migraine with Photophobia',
          patientFriendlySummary: 'Your consultation confirmed that your recurring throbbing headaches and light sensitivity are caused by acute migraines. The neurological exam was completely normal. We have put together a targeted treatment plan to stop headache attacks quickly and prevent future episodes.',
          followUpSteps: '1. Take Sumatriptan immediately at the first sign of migraine aura or headache onset.\n2. Take Propranolol every morning with breakfast for prevention.\n3. Maintain a headache diary tracking triggers, sleep hours, and water intake.\n4. Follow-up consultation scheduled in 4 weeks.',
          medicationScheduleRaw: JSON.stringify([
            {
              medicationName: 'Sumatriptan',
              dosage: '50mg',
              frequency: 'As needed at migraine onset (max 2/day)',
              durationDays: 14,
              instructions: 'Take 1 tablet with water immediately at onset. May repeat once after 2 hours if headache recurs.',
              reminderTimes: ['10:00'],
            },
            {
              medicationName: 'Propranolol Prophylaxis',
              dosage: '40mg',
              frequency: 'Twice daily after meals',
              durationDays: 30,
              instructions: 'Take 1 tablet in the morning (08:00 AM) and 1 tablet in the evening (08:00 PM) after food.',
              reminderTimes: ['08:00', '20:00'],
            },
          ]),
          isFallback: false,
        },
      },
    },
  })

  // Create active medication reminders for John Doe
  const med1 = await prisma.medicationReminder.create({
    data: {
      appointmentId: apt2.id,
      patientId: patientJohn.id,
      medicationName: 'Propranolol (Migraine Prophylaxis)',
      dosage: '40mg',
      frequency: 'Twice daily after meals',
      durationDays: 30,
      instructions: 'Take 1 tablet in the morning and 1 tablet in the evening with food.',
      startDate: yesterdayStr,
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      reminderTimes: JSON.stringify(['08:00', '20:00']),
      status: 'ACTIVE',
      logs: {
        create: [
          {
            scheduledFor: new Date(`${yesterdayStr}T20:00:00`),
            sentAt: new Date(`${yesterdayStr}T20:00:00`),
            status: 'TAKEN',
            takenAt: new Date(`${yesterdayStr}T20:15:00`),
            notes: 'Taken on time after dinner',
          },
          {
            scheduledFor: new Date(`${todayStr}T08:00:00`),
            sentAt: new Date(`${todayStr}T08:00:00`),
            status: 'TAKEN',
            takenAt: new Date(`${todayStr}T08:10:00`),
            notes: 'Taken with morning breakfast',
          },
          {
            scheduledFor: new Date(`${todayStr}T20:00:00`),
            sentAt: new Date(`${todayStr}T20:00:00`),
            status: 'PENDING',
          },
        ],
      },
    },
  })

  // Create sample Doctor Leave for Dr. Michael Chen next week
  const leaveStart = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  const leaveEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  await prisma.doctorLeave.create({
    data: {
      doctorId: doctorMichael.doctorProfile!.id,
      startDate: leaveStart,
      endDate: leaveEnd,
      reason: 'Attending National Medical Specialists Annual Summit & CME Workshop',
      status: 'APPROVED',
      affectedBookingsCount: 0,
    },
  })

  // Create sample notification logs for live outbox inspector
  await prisma.notificationLog.create({
    data: {
      recipientEmail: 'patient@healthsync.clinic',
      recipientName: 'Johnathan Doe',
      recipientRole: 'PATIENT',
      notificationType: 'BOOKING_CONFIRMATION',
      subject: '✅ Appointment Confirmed: Dr. Sarah Jenkins on ' + tomorrowStr + ' (APT-202608-7741)',
      bodyHtml: `<h1>HealthSync Clinic</h1><p>Your appointment with Dr. Sarah Jenkins (Cardiology) is confirmed for ${tomorrowStr} at 10:00 AM.</p>`,
      status: 'SENT',
      appointmentId: apt1.id,
      retryCount: 0,
    },
  })

  await prisma.notificationLog.create({
    data: {
      recipientEmail: 'dr.sarah@healthsync.clinic',
      recipientName: 'Dr. Sarah Jenkins',
      recipientRole: 'DOCTOR',
      notificationType: 'BOOKING_CONFIRMATION',
      subject: '🩺 New Consultation: Johnathan Doe on ' + tomorrowStr + ' at 10:00 [Urgency: HIGH]',
      bodyHtml: `<h2>New Consultation</h2><p>Patient Johnathan Doe booked for ${tomorrowStr}. AI Urgency: HIGH. Chief Complaint: Exertional chest tightness.</p>`,
      status: 'SENT',
      appointmentId: apt1.id,
      retryCount: 0,
    },
  })

  console.log('✅ Seeding completed successfully!')
}

main()
  .catch((e) => {
    console.error('Seeding error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
