'use client'

import React, { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import {
  Calendar as CalendarIcon,
  Clock,
  Sparkles,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  ArrowRight,
  User,
  Activity,
  HeartPulse,
  Download,
  ExternalLink,
  ChevronLeft,
} from 'lucide-react'

function BookAppointmentContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialDoctorId = searchParams.get('doctorId') || ''
  const rescheduleAptId = searchParams.get('rescheduleAptId')

  const [doctors, setDoctors] = useState<any[]>([])
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(initialDoctorId)
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date()
    d.setDate(d.getDate() + 1) // default tomorrow
    return d.toISOString().split('T')[0]
  })

  const [slotData, setSlotData] = useState<any>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [activeHold, setActiveHold] = useState<any>(null)
  const [holdTimer, setHoldTimer] = useState<number>(300) // 5 minutes (300s)
  const [collisionError, setCollisionError] = useState<string | null>(null)

  // Symptom Form State
  const [symptoms, setSymptoms] = useState('')
  const [duration, setDuration] = useState('2 days')
  const [severity, setSeverity] = useState('Moderate (5/10)')
  const [medicalHistory, setMedicalHistory] = useState('')
  const [isBooking, setIsBooking] = useState(false)

  // Confirmed Appointment Result
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null)

  // Load doctors list
  useEffect(() => {
    fetch('/api/doctors')
      .then((res) => res.json())
      .then((data) => {
        if (data.doctors) {
          setDoctors(data.doctors)
          if (!selectedDoctorId && data.doctors.length > 0) {
            setSelectedDoctorId(data.doctors[0].id)
          }
        }
      })
      .catch(console.error)
  }, [])

  // Load slots whenever doctor or date changes
  const fetchSlots = async () => {
    if (!selectedDoctorId || !selectedDate) return
    setLoadingSlots(true)
    setCollisionError(null)
    try {
      const res = await fetch(`/api/slots?doctorId=${selectedDoctorId}&date=${selectedDate}`)
      const data = await res.json()
      setSlotData(data)

      // If there's an existing hold held by current user
      const myHoldSlot = data.slots?.find((s: any) => s.status === 'HELD' && s.heldByMe)
      if (myHoldSlot) {
        setActiveHold({
          doctorId: selectedDoctorId,
          slotDate: selectedDate,
          startTime: myHoldSlot.startTime,
          endTime: myHoldSlot.endTime,
          holdId: myHoldSlot.holdId,
        })
        setHoldTimer(myHoldSlot.holdSecondsRemaining || 300)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingSlots(false)
    }
  }

  useEffect(() => {
    fetchSlots()
  }, [selectedDoctorId, selectedDate])

  // Countdown timer for active hold
  useEffect(() => {
    if (!activeHold) return
    const interval = setInterval(() => {
      setHoldTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          setActiveHold(null)
          fetchSlots()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [activeHold])

  // Handle slot hold click
  const handleSelectSlot = async (slot: any) => {
    if (slot.status !== 'AVAILABLE' && !(slot.status === 'HELD' && slot.heldByMe)) {
      return
    }

    setCollisionError(null)
    try {
      const res = await fetch('/api/slots/hold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId: selectedDoctorId,
          slotDate: selectedDate,
          startTime: slot.startTime,
          endTime: slot.endTime,
        }),
      })

      const data = await res.json()
      if (res.status === 409) {
        setCollisionError('⚠️ Concurrency Collision: This slot was just selected by another patient milliseconds ago. Please select another slot.')
        fetchSlots()
        return
      }

      if (data.success) {
        setActiveHold({
          doctorId: selectedDoctorId,
          slotDate: selectedDate,
          startTime: slot.startTime,
          endTime: slot.endTime,
          holdId: data.hold.id,
        })
        setHoldTimer(300)
        fetchSlots()
      } else {
        setCollisionError(data.error || 'Unable to hold slot')
      }
    } catch (err: any) {
      setCollisionError('Error reserving slot')
    }
  }

  // Handle final appointment confirmation
  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeHold || !symptoms.trim()) return

    setIsBooking(true)
    setCollisionError(null)

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId: activeHold.doctorId,
          slotDate: activeHold.slotDate,
          startTime: activeHold.startTime,
          endTime: activeHold.endTime,
          holdId: activeHold.holdId,
          symptoms,
          duration,
          severity,
          medicalHistory,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setConfirmedBooking(data.appointment)
        setActiveHold(null)

        if (rescheduleAptId) {
          fetch(`/api/appointments/${rescheduleAptId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              status: 'CANCELLED',
              cancellationReason: `Rescheduled to ${data.appointment.referenceCode}`,
            }),
          }).catch(console.error)
        }
      } else {
        setCollisionError(data.error || 'Booking failed')
      }
    } catch (err: any) {
      setCollisionError('Booking transaction encountered an error')
    } finally {
      setIsBooking(false)
    }
  }

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId)

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
            <span>Book Consultation</span>
            {rescheduleAptId && (
              <span className="text-xs bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full font-semibold">
                Priority Reschedule
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Choose your doctor, pick a live slot with 5-minute atomic hold lock, and share your symptoms for AI pre-visit briefing.
          </p>
        </div>
      </div>

      {collisionError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Booking Notice</div>
            <div>{collisionError}</div>
          </div>
        </div>
      )}

      {/* Confirmation Success Card */}
      {confirmedBooking ? (
        <div className="bg-white rounded-3xl border border-teal-200 shadow-xl p-8 sm:p-10 text-center space-y-6 animate-scale-up">
          <div className="w-16 h-16 bg-teal-100 text-teal-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">Booking Confirmed</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Consultation Successfully Booked!
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Reference Code: <strong className="font-mono text-slate-800">{confirmedBooking.referenceCode}</strong>
            </p>
          </div>

          {/* AI Pre-visit Triage Snapshot */}
          {confirmedBooking.preVisitSummary && (
            <div className="max-w-xl mx-auto bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  AI Pre-Visit Triage Summary
                </span>
                <span
                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${
                    confirmedBooking.preVisitSummary.urgencyLevel === 'HIGH'
                      ? 'bg-rose-100 text-rose-800'
                      : confirmedBooking.preVisitSummary.urgencyLevel === 'MEDIUM'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  Urgency: {confirmedBooking.preVisitSummary.urgencyLevel}
                </span>
              </div>
              <p className="text-xs text-slate-700 font-medium">
                <strong>Chief Complaint:</strong> {confirmedBooking.preVisitSummary.chiefComplaint}
              </p>
              <div className="text-[11px] text-slate-500">
                Email confirmation dispatched to both patient and doctor with calendar sync invites.
              </div>
            </div>
          )}

          {/* Calendar Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {confirmedBooking.calendarHtmlLink && (
              <a
                href={confirmedBooking.calendarHtmlLink}
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-xl flex items-center gap-2 shadow-sm transition-colors"
              >
                <CalendarIcon className="w-4 h-4" />
                <span>📅 Add to Google Calendar</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            <a
              href={`/api/calendar/${confirmedBooking.id}/ics`}
              download
              className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download .ICS Invite</span>
            </a>

            <button
              onClick={() => router.push('/patient')}
              className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
            >
              View in Patient Dashboard
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left 2 Columns: Doctor & Slot Selection */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. Doctor Selector */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Select Doctor
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {doctors.map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedDoctorId(doc.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                      selectedDoctorId === doc.id
                        ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-xs text-slate-900">{doc.user.name}</div>
                        <div className="text-[11px] text-teal-600 font-semibold">{doc.specialisation}</div>
                      </div>
                      <span className="text-[11px] font-bold text-slate-700">${doc.consultationFee}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-2">
                      {doc.workingHoursStart} - {doc.workingHoursEnd} ({doc.slotDurationMinutes}m slots)
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Date Picker & Slot Grid */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  2. Select Consultation Date & Slot
                </label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>

              {/* Slot Grid */}
              {loadingSlots ? (
                <div className="py-12 text-center text-xs text-slate-400">Computing real-time doctor availability...</div>
              ) : slotData?.isOnLeave ? (
                <div className="p-6 rounded-xl bg-amber-50 border border-amber-200 text-center space-y-2">
                  <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
                  <h4 className="text-sm font-bold text-amber-900">Doctor on Approved Leave</h4>
                  <p className="text-xs text-amber-700">
                    Dr. {selectedDoctor?.user.name} is on leave on {selectedDate} ({slotData.leaveReason}). Please select another date.
                  </p>
                </div>
              ) : !slotData?.isWorkingDay ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  Doctor does not hold clinic consultations on this day of the week.
                </div>
              ) : slotData?.slots?.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                  No slots available for this date.
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Legend */}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 border-b border-slate-100 pb-3">
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span> Available
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Your 5-Min Hold
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300"></span> Booked / Locked
                    </span>
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {slotData.slots.map((slot: any) => {
                      const isSelected = activeHold?.startTime === slot.startTime
                      const isHeldByMe = slot.status === 'HELD' && slot.heldByMe
                      const isLocked = slot.status === 'BOOKED' || (slot.status === 'HELD' && !slot.heldByMe) || slot.status === 'PAST' || slot.status === 'BREAK'

                      let btnClass = 'bg-white border-slate-200 text-slate-700 hover:border-teal-500 hover:bg-teal-50/50'
                      if (isSelected || isHeldByMe) {
                        btnClass = 'bg-teal-600 text-white border-teal-600 ring-2 ring-teal-500/30 font-bold'
                      } else if (isLocked) {
                        btnClass = 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed line-through opacity-60'
                      }

                      return (
                        <button
                          key={slot.startTime}
                          type="button"
                          disabled={isLocked}
                          onClick={() => handleSelectSlot(slot)}
                          className={`p-2.5 rounded-xl border text-xs font-medium transition-all flex flex-col items-center justify-center ${btnClass}`}
                        >
                          <span>{slot.startTime}</span>
                          {slot.status === 'HELD' && !slot.heldByMe && (
                            <span className="text-[9px] text-rose-500 font-normal no-underline">Holding</span>
                          )}
                          {isHeldByMe && (
                            <span className="text-[9px] text-teal-100 font-normal">Held ({formatTimer(holdTimer)})</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: 5-Minute Hold Checkout & Symptom Intake */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5 sticky top-28">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-teal-600" />
                  <span>3. Slot Hold & Symptoms</span>
                </h3>

                {activeHold && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 text-[11px] px-2.5 py-1 rounded-full font-mono font-bold flex items-center gap-1.5 animate-pulse">
                    <Clock className="w-3 h-3" />
                    <span>Expires in {formatTimer(holdTimer)}</span>
                  </div>
                )}
              </div>

              {!activeHold ? (
                <div className="py-8 text-center space-y-2 text-slate-400">
                  <Clock className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-xs font-medium">Select an available time slot on the left to activate your 5-minute atomic lock.</p>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="space-y-4 text-xs">
                  <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-teal-900 space-y-1">
                    <div className="font-bold flex items-center justify-between">
                      <span>{selectedDoctor?.user.name}</span>
                      <span>${selectedDoctor?.consultationFee}</span>
                    </div>
                    <div className="text-[11px] text-teal-700 font-mono">
                      📅 {activeHold.slotDate} • {activeHold.startTime} - {activeHold.endTime}
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Symptoms Description <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="e.g. Mild chest tightness while climbing stairs, occasional dizzy spells, lasting 3 days."
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none resize-none"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      🤖 Analyzed by Gemini AI to produce triage urgency & doctor briefing.
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Duration</label>
                      <input
                        type="text"
                        placeholder="e.g. 3 days"
                        value={duration}
                        onChange={(e) => setDuration(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Severity</label>
                      <select
                        value={severity}
                        onChange={(e) => setSeverity(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 outline-none"
                      >
                        <option value="Mild (1-3/10)">Mild (1-3/10)</option>
                        <option value="Moderate (4-7/10)">Moderate (4-7/10)</option>
                        <option value="Severe (8-10/10)">Severe (8-10/10)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Relevant Medical History</label>
                    <input
                      type="text"
                      placeholder="e.g. Asthma, High Blood Pressure, Penicillin allergy"
                      value={medicalHistory}
                      onChange={(e) => setMedicalHistory(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isBooking || !symptoms.trim()}
                    className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isBooking ? 'Processing AI Triage & Booking...' : 'Confirm & Book Appointment'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function BookAppointmentPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Loading booking portal...</div>}>
      <BookAppointmentContent />
    </Suspense>
  )
}
