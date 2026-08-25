'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Stethoscope,
  Calendar,
  Clock,
  User,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  FileText,
  Filter,
} from 'lucide-react'

export default function DoctorDashboard() {
  const [appointments, setAppointments] = useState<any[]>([])
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split('T')[0])
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)

  const loadSchedule = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/appointments?status=${statusFilter}`)
      const data = await res.json()
      if (data.appointments) {
        setAppointments(data.appointments)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSchedule()
  }, [statusFilter])

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white p-6 sm:p-8 rounded-3xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-teal-300 uppercase tracking-wider">Clinical Workspace</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Doctor Consultation Schedule</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Review patient triage briefings, conduct consultations, and generate AI discharge summaries & prescriptions.
          </p>
        </div>
        <div className="bg-slate-800/80 border border-slate-700 p-3 rounded-2xl flex items-center gap-3">
          <Stethoscope className="w-6 h-6 text-teal-400" />
          <div className="text-xs">
            <span className="text-slate-400 block">Total Scheduled</span>
            <span className="font-bold text-white text-base">{appointments.length} Consultations</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {['ALL', 'CONFIRMED', 'COMPLETED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                statusFilter === st
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st === 'ALL' ? 'All Appointments' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Appointment Cards List */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading daily schedule...</div>
      ) : appointments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-700">No appointments found</h3>
          <p className="text-xs text-slate-400">You have no booked consultations matching the selected filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {appointments.map((apt) => {
            const preSummary = apt.preVisitSummary
            let questions: string[] = []
            if (preSummary?.suggestedQuestions) {
              try {
                questions = JSON.parse(preSummary.suggestedQuestions)
              } catch (e) {}
            }

            return (
              <div
                key={apt.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between space-y-4 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-[10px] text-slate-400">{apt.referenceCode}</span>
                      <h3 className="text-base font-bold text-slate-900">{apt.patient?.name}</h3>
                      <div className="text-xs text-slate-500 font-medium flex items-center gap-2 mt-0.5">
                        <Clock className="w-3.5 h-3.5 text-teal-600" />
                        <span>{apt.date} • {apt.startTime} - {apt.endTime}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          apt.status === 'CONFIRMED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : apt.status === 'COMPLETED'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {apt.status}
                      </span>

                      {preSummary && (
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded ${
                            preSummary.urgencyLevel === 'HIGH'
                              ? 'bg-rose-600 text-white'
                              : preSummary.urgencyLevel === 'MEDIUM'
                              ? 'bg-amber-500 text-white'
                              : 'bg-teal-600 text-white'
                          }`}
                        >
                          Urgency: {preSummary.urgencyLevel}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* AI Pre-Visit Briefing */}
                  {preSummary && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                        <span>AI Pre-Visit Triage Briefing</span>
                      </div>
                      <div className="text-slate-700">
                        <strong>Chief Complaint:</strong> {preSummary.chiefComplaint}
                      </div>
                      {preSummary.symptomsRaw && (
                        <div className="text-slate-500 text-[11px] line-clamp-2 italic">
                          "{preSummary.symptomsRaw}"
                        </div>
                      )}
                    </div>
                  )}

                  {/* Post-Visit Result if completed */}
                  {apt.postVisitSummary && (
                    <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-3 text-xs text-teal-950 space-y-1">
                      <div className="font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                        <span>Consultation Completed • {apt.postVisitSummary.diagnosis}</span>
                      </div>
                      <p className="text-[11px] text-teal-900 line-clamp-2">
                        {apt.postVisitSummary.patientFriendlySummary}
                      </p>
                    </div>
                  )}
                </div>

                {/* Consultation Room Button */}
                <Link
                  href={`/doctor/consultation/${apt.id}`}
                  className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>
                    {apt.status === 'COMPLETED' ? 'View Consultation & Notes' : 'Open Consultation Room'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 ml-auto" />
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
