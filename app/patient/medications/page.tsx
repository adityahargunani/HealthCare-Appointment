'use client'

import React, { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Pill,
  Clock,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Sparkles,
  Check,
  RefreshCw,
} from 'lucide-react'

function PatientMedicationsContent() {
  const searchParams = useSearchParams()
  const markTakenLogId = searchParams.get('markTakenLogId')

  const [reminders, setReminders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const loadReminders = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/reminders')
      const data = await res.json()
      if (data.reminders) {
        setReminders(data.reminders)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReminders()
  }, [])

  useEffect(() => {
    if (markTakenLogId) {
      fetch(`/api/reminders/direct/taken`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logId: markTakenLogId, notes: 'Confirmed via 1-click email link' }),
      })
        .then(() => {
          setSuccessMessage('Dose successfully marked as taken!')
          loadReminders()
        })
        .catch(console.error)
    }
  }, [markTakenLogId])

  const handleMarkTaken = async (reminderId: string, logId?: string) => {
    try {
      const res = await fetch(`/api/reminders/${reminderId}/taken`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ logId, notes: 'Confirmed by patient in Medication Hub' }),
      })
      if (res.ok) {
        setSuccessMessage('Dose logged as taken!')
        setTimeout(() => setSuccessMessage(null), 4000)
        loadReminders()
      }
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-semibold uppercase tracking-wider mb-2">
          <Pill className="w-3.5 h-3.5" />
          <span>Prescription Schedule Engine</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Medication Adherence & Dose Reminders
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Stay on track with your doctor-prescribed medications. Doses are calculated automatically from consultation clinical notes.
        </p>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading active medication schedules...</div>
      ) : reminders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <Pill className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">No active medication prescriptions</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            When your doctor completes a consultation and prescribes medications, your daily dose schedule and email reminders will automatically appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {reminders.map((rem) => {
            let reminderTimes: string[] = ['09:00', '21:00']
            try {
              reminderTimes = JSON.parse(rem.reminderTimes)
            } catch (e) {
              // fallback
            }

            return (
              <div key={rem.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">{rem.medicationName}</h3>
                      <span className="bg-teal-50 text-teal-700 border border-teal-100 text-xs font-bold px-2.5 py-0.5 rounded-full">
                        {rem.dosage}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Prescribed by <strong>Dr. {rem.appointment?.doctor?.user?.name}</strong> • {rem.frequency}
                    </div>
                  </div>

                  <div className="text-right self-start sm:self-auto">
                    <span className="text-[11px] text-slate-400 block">Course Duration</span>
                    <span className="text-xs font-bold text-slate-700">
                      {rem.startDate} to {rem.endDate} ({rem.durationDays} days)
                    </span>
                  </div>
                </div>

                {rem.instructions && (
                  <div className="p-3 bg-amber-50/60 border border-amber-200/60 rounded-xl text-xs text-amber-900">
                    <strong>Doctor's Special Instructions:</strong> {rem.instructions}
                  </div>
                )}

                {/* Scheduled Times & Logs */}
                <div className="space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                    Daily Dose Schedule & Intake Tracker
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {reminderTimes.map((timeStr, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2.5">
                          <Clock className="w-4 h-4 text-teal-600" />
                          <div>
                            <span className="text-xs font-bold text-slate-800">{timeStr}</span>
                            <span className="text-[10px] text-slate-400 block">Scheduled Dose</span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleMarkTaken(rem.id)}
                          className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Taken</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dose History Logs */}
                {rem.logs && rem.logs.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <span className="text-[11px] font-bold text-slate-400 block uppercase">Recent Intake History</span>
                    <div className="space-y-1.5">
                      {rem.logs.map((log: any) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between text-xs py-1.5 px-3 bg-slate-50 rounded-lg text-slate-600"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                log.status === 'TAKEN' ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                            ></span>
                            <span>{new Date(log.scheduledFor).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                            {log.notes && <span className="text-[11px] text-slate-400">({log.notes})</span>}
                          </div>
                          <span
                            className={`font-semibold text-[11px] ${
                              log.status === 'TAKEN' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {log.status === 'TAKEN' ? '✅ Taken' : log.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function PatientMedicationsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Loading medications hub...</div>}>
      <PatientMedicationsContent />
    </Suspense>
  )
}
