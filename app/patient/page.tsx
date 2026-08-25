'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Calendar,
  Clock,
  Pill,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  CalendarDays,
  ExternalLink,
  Download,
  RotateCcw,
  User,
  HeartPulse,
} from 'lucide-react'

export default function PatientDashboard() {
  const [appointments, setAppointments] = useState<any[]>([])
  const [reminders, setReminders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    setLoading(true)
    try {
      const [aptRes, remRes] = await Promise.all([
        fetch('/api/appointments'),
        fetch('/api/reminders'),
      ])
      const aptData = await aptRes.json()
      const remData = await remRes.json()

      if (aptData.appointments) setAppointments(aptData.appointments)
      if (remData.reminders) setReminders(remData.reminders)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleMarkTaken = async (reminderId: string, logId?: string) => {
    try {
      const res = await fetch(`/api/reminders/${reminderId}/taken`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logId, notes: 'Marked taken via dashboard' }),
      })
      if (res.ok) {
        loadData()
      }
    } catch (err) {
      console.error(err)
    }
  }

  const upcomingApts = appointments.filter((a) => a.status === 'CONFIRMED' || a.status === 'RESCHEDULE_REQUIRED')
  const pastApts = appointments.filter((a) => a.status === 'COMPLETED' || a.status === 'CANCELLED')

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-teal-700 to-teal-900 text-white p-6 sm:p-8 rounded-3xl shadow-md">
        <div>
          <span className="text-xs font-semibold text-teal-200 uppercase tracking-wider">Patient Care Hub</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">My Health & Appointments</h1>
          <p className="text-xs sm:text-sm text-teal-100 mt-1">
            Track your upcoming clinic visits, access AI clinical discharge summaries, and stay on schedule with daily medications.
          </p>
        </div>
        <Link
          href="/patient/book"
          className="px-5 py-3 bg-white text-teal-900 hover:bg-teal-50 font-bold text-xs rounded-xl shadow-sm transition-all whitespace-nowrap self-start sm:self-auto flex items-center gap-2"
        >
          <Calendar className="w-4 h-4 text-teal-700" />
          <span>Book New Visit</span>
        </Link>
      </div>

      {/* Medication Reminder Active Bar */}
      {reminders.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-teal-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Pill className="w-4 h-4 text-teal-600" />
              <span>Active Prescription Schedule & Reminders</span>
            </h3>
            <Link
              href="/patient/medications"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 hover:underline flex items-center gap-1"
            >
              <span>View Full Medication Hub</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reminders.map((rem) => (
              <div key={rem.id} className="bg-teal-50/50 border border-teal-100 rounded-xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between">
                    <span className="font-bold text-xs text-slate-900">{rem.medicationName}</span>
                    <span className="text-[10px] font-bold bg-teal-100 text-teal-800 px-2 py-0.5 rounded">
                      {rem.dosage}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1">{rem.frequency}</div>
                  {rem.instructions && (
                    <div className="text-[10px] text-slate-500 italic mt-1">{rem.instructions}</div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-teal-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">Duration: {rem.durationDays} days</span>
                  <button
                    onClick={() => handleMarkTaken(rem.id)}
                    className="px-2.5 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[10px] font-semibold flex items-center gap-1 shadow-sm transition-colors"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Mark Taken</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: Upcoming & Past Appointments */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900">Upcoming Consultations</h2>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading your health records...</div>
        ) : upcomingApts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h4 className="text-sm font-semibold text-slate-700">No upcoming appointments</h4>
            <p className="text-xs text-slate-400 mt-1">Select a doctor to book your next consultation.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {upcomingApts.map((apt) => (
              <div
                key={apt.id}
                className={`bg-white rounded-2xl border p-6 shadow-sm transition-all ${
                  apt.status === 'RESCHEDULE_REQUIRED'
                    ? 'border-rose-300 bg-rose-50/30'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {apt.referenceCode}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          apt.status === 'CONFIRMED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {apt.status === 'RESCHEDULE_REQUIRED' ? '⚠️ Reschedule Needed (Doctor on Leave)' : 'Confirmed'}
                      </span>
                      {apt.preVisitSummary && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            apt.preVisitSummary.urgencyLevel === 'HIGH'
                              ? 'bg-rose-100 text-rose-800'
                              : apt.preVisitSummary.urgencyLevel === 'MEDIUM'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-teal-100 text-teal-800'
                          }`}
                        >
                          Urgency: {apt.preVisitSummary.urgencyLevel}
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900">
                      Dr. {apt.doctor.user.name} ({apt.doctor.specialisation})
                    </h3>

                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1 font-medium text-slate-700">
                        <CalendarDays className="w-3.5 h-3.5 text-teal-600" />
                        {apt.date}
                      </span>
                      <span className="flex items-center gap-1 font-medium text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-teal-600" />
                        {apt.startTime} - {apt.endTime}
                      </span>
                    </div>

                    {apt.preVisitSummary && (
                      <p className="text-xs text-slate-600 mt-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                        <strong>Chief Complaint:</strong> {apt.preVisitSummary.chiefComplaint}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
                    {apt.status === 'RESCHEDULE_REQUIRED' ? (
                      <Link
                        href={`/patient/book?doctorId=${apt.doctor.id}&rescheduleAptId=${apt.id}`}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Priority Reschedule Slot</span>
                      </Link>
                    ) : (
                      <>
                        {apt.calendarHtmlLink && (
                          <a
                            href={apt.calendarHtmlLink}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1 border border-teal-200"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Add to G-Cal</span>
                          </a>
                        )}
                        <a
                          href={`/api/calendar/${apt.id}/ics`}
                          download
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg transition-colors flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.ICS</span>
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Past Completed Consultations */}
      {pastApts.length > 0 && (
        <div className="space-y-6 pt-6 border-t border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">Past Consultations & AI Discharge Summaries</h2>

          <div className="space-y-4">
            {pastApts.map((apt) => (
              <div key={apt.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-[10px] text-slate-400">{apt.referenceCode}</span>
                    <h3 className="text-base font-bold text-slate-900">
                      Dr. {apt.doctor.user.name} • {apt.doctor.specialisation}
                    </h3>
                    <div className="text-xs text-slate-500">
                      Consultation Date: <strong>{apt.date}</strong> at {apt.startTime}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {apt.status}
                  </span>
                </div>

                {apt.postVisitSummary && (
                  <div className="bg-teal-50/60 border border-teal-100 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-teal-900">
                      <Sparkles className="w-4 h-4 text-teal-600" />
                      <span>Doctor's AI Patient-Friendly Summary ({apt.postVisitSummary.diagnosis})</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {apt.postVisitSummary.patientFriendlySummary}
                    </p>
                    {apt.postVisitSummary.followUpSteps && (
                      <div className="text-xs text-slate-700">
                        <strong>Follow-up Instructions:</strong>
                        <div className="whitespace-pre-line text-[11px] mt-1 text-slate-600">
                          {apt.postVisitSummary.followUpSteps}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
