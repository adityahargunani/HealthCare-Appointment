import { prisma } from './prisma'

export interface SlotInfo {
  startTime: string // "09:00"
  endTime: string   // "09:30"
  status: 'AVAILABLE' | 'HELD' | 'BOOKED' | 'ON_LEAVE' | 'BREAK' | 'PAST'
  holdId?: string
  heldByMe?: boolean
  holdExpiresAt?: string
  holdSecondsRemaining?: number
  appointmentId?: string
}

/**
 * Parses "HH:mm" to minutes from midnight
 */
export function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number)
  return h * 60 + m
}

/**
 * Converts minutes from midnight back to "HH:mm"
 */
export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
}

/**
 * Cleans up expired slot holds
 */
export async function cleanupExpiredHolds(): Promise<number> {
  const now = new Date()
  const result = await prisma.slotHold.updateMany({
    where: {
      status: 'ACTIVE',
      holdExpiresAt: { lt: now },
    },
    data: {
      status: 'EXPIRED',
    },
  })
  return result.count
}

/**
 * Computes all slots for a doctor on a given date
 */
export async function getDoctorSlotsForDate(
  doctorId: string,
  dateStr: string, // YYYY-MM-DD
  currentUserId?: string
): Promise<{
  doctor: any
  isOnLeave: boolean
  leaveReason?: string
  isWorkingDay: boolean
  slots: SlotInfo[]
}> {
  await cleanupExpiredHolds()

  const doctor = await prisma.doctorProfile.findUnique({
    where: { id: doctorId },
    include: { user: true },
  })

  if (!doctor) {
    throw new Error('Doctor not found')
  }

  // 1. Check working days
  const dateObj = new Date(dateStr + 'T00:00:00')
  const dayOfWeek = dateObj.getDay() // 0=Sun, 1=Mon, ..., 6=Sat
  let workingDays: number[] = [1, 2, 3, 4, 5]
  try {
    workingDays = JSON.parse(doctor.workingDays)
  } catch (e) {
    workingDays = [1, 2, 3, 4, 5]
  }

  const isWorkingDay = workingDays.includes(dayOfWeek)

  // 2. Check Doctor Leave
  const leave = await prisma.doctorLeave.findFirst({
    where: {
      doctorId: doctor.id,
      status: 'APPROVED',
      startDate: { lte: dateStr },
      endDate: { gte: dateStr },
    },
  })

  if (leave) {
    return {
      doctor,
      isOnLeave: true,
      leaveReason: leave.reason,
      isWorkingDay,
      slots: [],
    }
  }

  if (!isWorkingDay) {
    return {
      doctor,
      isOnLeave: false,
      isWorkingDay: false,
      slots: [],
    }
  }

  // 3. Fetch confirmed appointments for this date
  const appointments = await prisma.appointment.findMany({
    where: {
      doctorId: doctor.id,
      date: dateStr,
      status: {
        in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'],
      },
    },
  })

  const bookedSlotsMap = new Map<string, string>()
  appointments.forEach((apt) => {
    bookedSlotsMap.set(apt.startTime, apt.id)
  })

  // 4. Fetch active slot holds
  const now = new Date()
  const activeHolds = await prisma.slotHold.findMany({
    where: {
      doctorId: doctor.id,
      slotDate: dateStr,
      status: 'ACTIVE',
      holdExpiresAt: { gt: now },
    },
  })

  const holdsMap = new Map<string, typeof activeHolds[0]>()
  activeHolds.forEach((hold) => {
    holdsMap.set(hold.startTime, hold)
  })

  // 5. Generate slots
  const startMin = timeToMinutes(doctor.workingHoursStart || '09:00')
  const endMin = timeToMinutes(doctor.workingHoursEnd || '17:00')
  const duration = doctor.slotDurationMinutes || 30
  const breakStartMin = doctor.breakStart ? timeToMinutes(doctor.breakStart) : -1
  const breakEndMin = doctor.breakEnd ? timeToMinutes(doctor.breakEnd) : -1

  const slots: SlotInfo[] = []
  const todayStr = new Date().toISOString().split('T')[0]
  const currentMinutesToday = new Date().getHours() * 60 + new Date().getMinutes()

  for (let current = startMin; current + duration <= endMin; current += duration) {
    const slotStart = minutesToTime(current)
    const slotEnd = minutesToTime(current + duration)

    // Check if slot falls into break time
    if (
      breakStartMin !== -1 &&
      breakEndMin !== -1 &&
      current >= breakStartMin &&
      current < breakEndMin
    ) {
      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        status: 'BREAK',
      })
      continue
    }

    // Check if slot is in the past (if date is today)
    if (dateStr === todayStr && current <= currentMinutesToday) {
      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        status: 'PAST',
      })
      continue
    }

    // Check if booked
    if (bookedSlotsMap.has(slotStart)) {
      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        status: 'BOOKED',
        appointmentId: bookedSlotsMap.get(slotStart),
      })
      continue
    }

    // Check if held
    if (holdsMap.has(slotStart)) {
      const hold = holdsMap.get(slotStart)!
      const heldByMe = currentUserId ? hold.patientId === currentUserId : false
      const remainingMs = hold.holdExpiresAt.getTime() - now.getTime()
      const remainingSec = Math.max(0, Math.floor(remainingMs / 1000))

      slots.push({
        startTime: slotStart,
        endTime: slotEnd,
        status: 'HELD',
        holdId: hold.id,
        heldByMe,
        holdExpiresAt: hold.holdExpiresAt.toISOString(),
        holdSecondsRemaining: remainingSec,
      })
      continue
    }

    // Available slot
    slots.push({
      startTime: slotStart,
      endTime: slotEnd,
      status: 'AVAILABLE',
    })
  }

  return {
    doctor,
    isOnLeave: false,
    isWorkingDay: true,
    slots,
  }
}

/**
 * Atomically acquires a 5-minute hold on a slot
 */
export async function acquireSlotHold(
  doctorId: string,
  patientId: string,
  slotDate: string,
  startTime: string,
  endTime: string
): Promise<{
  success: boolean
  hold?: any
  error?: string
  code?: 'COLLISION' | 'BOOKED' | 'INVALID'
}> {
  return await prisma.$transaction(async (tx) => {
    const now = new Date()

    // 1. Check if an active appointment already exists
    const existingApt = await tx.appointment.findFirst({
      where: {
        doctorId,
        date: slotDate,
        startTime,
        status: { in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETED'] },
      },
    })

    if (existingApt) {
      return {
        success: false,
        code: 'BOOKED',
        error: 'This slot has already been booked by another patient.',
      }
    }

    // 2. Check if doctor is on leave
    const leave = await tx.doctorLeave.findFirst({
      where: {
        doctorId,
        status: 'APPROVED',
        startDate: { lte: slotDate },
        endDate: { gte: slotDate },
      },
    })

    if (leave) {
      return {
        success: false,
        code: 'INVALID',
        error: `Doctor is on leave on ${slotDate} (${leave.reason}).`,
      }
    }

    // 3. Check for existing active hold
    const existingHold = await tx.slotHold.findFirst({
      where: {
        doctorId,
        slotDate,
        startTime,
        status: 'ACTIVE',
        holdExpiresAt: { gt: now },
      },
    })

    const holdDurationMinutes = 5
    const expiresAt = new Date(now.getTime() + holdDurationMinutes * 60 * 1000)

    if (existingHold) {
      // If held by current patient, refresh the hold TTL
      if (existingHold.patientId === patientId) {
        const refreshedHold = await tx.slotHold.update({
          where: { id: existingHold.id },
          data: {
            holdExpiresAt: expiresAt,
            endTime,
          },
        })
        return { success: true, hold: refreshedHold }
      }

      // Held by another patient -> Concurrency Collision!
      return {
        success: false,
        code: 'COLLISION',
        error: 'This slot was just selected and held by another patient. Please choose another time.',
      }
    }

    // 4. Release any other active holds the same patient might have for this doctor
    await tx.slotHold.updateMany({
      where: {
        patientId,
        doctorId,
        status: 'ACTIVE',
      },
      data: {
        status: 'RELEASED',
      },
    })

    // 5. Create new atomic hold
    const newHold = await tx.slotHold.create({
      data: {
        doctorId,
        patientId,
        slotDate,
        startTime,
        endTime,
        holdExpiresAt: expiresAt,
        status: 'ACTIVE',
      },
    })

    return { success: true, hold: newHold }
  })
}

/**
 * Releases a slot hold manually
 */
export async function releaseSlotHold(holdId: string, patientId: string): Promise<boolean> {
  const result = await prisma.slotHold.updateMany({
    where: {
      id: holdId,
      patientId,
      status: 'ACTIVE',
    },
    data: {
      status: 'RELEASED',
    },
  })
  return result.count > 0
}
