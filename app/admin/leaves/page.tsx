'use client'

import React, { useState, useEffect } from 'react'
import {
  CalendarOff,
  AlertTriangle,
  CheckCircle2,
  Users,
  Plus,
  Mail,
  RotateCcw,
  Calendar,
  Clock,
} from 'lucide-react'

export default function AdminLeavesPage() {
  const [leaves, setLeaves] = useState<any[]>([])
  const [doctors, setDoctors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Leave Form
  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0])
  const [reason, setReason] = useState('Attending Medical Conference & Training')
  const [submitting, setSubmitting] = useState(false)
  const [resultNotice, setResultNotice] = useState<any>(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const [leaveRes, docRes] = await Promise.all([
        fetch('/api/admin/leaves'),
        fetch('/api/admin/doctors'),
      ])
      const leaveData = await leaveRes.json()
      const docData = await docRes.json()

      if (leaveData.leaves) setLeaves(leaveData.leaves)
      if (docData.doctors) {
        setDoctors(docData.doctors)
        if (!selectedDoctorId && docData.doctors.length > 0) {
          setSelectedDoctorId(docData.doctors[0].id)
        }
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleCreateLeave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDoctorId || !startDate || !endDate || !reason.trim()) return

    setSubmitting(true)
    setResultNotice(null)

    try {
      const res = await fetch('/api/admin/leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          doctorId: selectedDoctorId,
          startDate,
          endDate,
          reason,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setResultNotice(data)
        loadData()
      } else {
        setResultNotice({ error: data.error || 'Failed to record leave' })
      }
    } catch (err: any) {
      setResultNotice({ error: 'Leave creation encountered an error' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-semibold uppercase tracking-wider mb-2">
          <CalendarOff className="w-3.5 h-3.5" />
          <span>Doctor Absence & Conflict Engine</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Leave Management & Conflict Rescheduling
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          When a doctor is marked on leave, the system automatically detects all conflicting bookings, transitions them to <code>RESCHEDULE_REQUIRED</code>, and immediately dispatches priority reschedule notifications to affected patients.
        </p>
      </div>

      {/* Result Notice */}
      {resultNotice && (
        <div
          className={`p-5 rounded-2xl border text-xs sm:text-sm space-y-3 ${
            resultNotice.error
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {resultNotice.error ? (
              <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            )}
            <span>{resultNotice.message || resultNotice.error}</span>
          </div>

          {resultNotice.affectedAppointments && resultNotice.affectedAppointments.length > 0 && (
            <div className="bg-white/80 rounded-xl p-3 border border-emerald-100 space-y-2">
              <span className="font-bold text-slate-700 block text-xs">
                Affected Patients Automatically Notified via Email:
              </span>
              <div className="divide-y divide-slate-100 text-xs">
                {resultNotice.affectedAppointments.map((apt: any) => (
                  <div key={apt.id} className="py-1.5 flex items-center justify-between">
                    <div>
                      <strong>{apt.patientName}</strong> ({apt.patientEmail})
                      <span className="text-slate-400 ml-2">Ref: {apt.referenceCode}</span>
                    </div>
                    <span className="text-rose-600 font-semibold font-mono">
                      {apt.date} at {apt.startTime}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Grid: Form on Left, History on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Mark Leave Form */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Plus className="w-4 h-4 text-rose-600" />
            <span>Mark Doctor on Leave</span>
          </h2>

          <form onSubmit={handleCreateLeave} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Select Doctor</label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-800 font-medium outline-none"
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.user.name} ({doc.specialisation})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Leave Reason</label>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Annual Vacation, Attending Specialist CME Medical Workshop, Medical Leave"
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2"
            >
              <CalendarOff className="w-4 h-4" />
              <span>{submitting ? 'Resolving Conflicts & Notifying...' : 'Log Leave & Resolve Conflicts'}</span>
            </button>
          </form>
        </div>

        {/* Right: Existing Leave Records */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <CalendarOff className="w-4 h-4 text-slate-400" />
            <span>Logged Leave Records & Impacted Bookings</span>
          </h2>

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading leave records...</div>
          ) : leaves.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
              No leave records found.
            </div>
          ) : (
            <div className="space-y-3">
              {leaves.map((l) => (
                <div key={l.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-bold text-xs text-slate-900">{l.doctor?.user?.name}</span>
                      <span className="text-[11px] text-teal-600 font-semibold ml-2">({l.doctor?.specialisation})</span>
                      <div className="text-xs text-slate-500 mt-1">
                        📅 <strong>{l.startDate}</strong> to <strong>{l.endDate}</strong>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        l.affectedBookingsCount > 0 ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {l.affectedBookingsCount} Bookings Affected
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <strong>Reason:</strong> {l.reason}
                  </p>

                  <div className="text-[10px] text-slate-400">
                    Logged on {new Date(l.createdAt).toLocaleDateString()} • Notifications auto-queued
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
