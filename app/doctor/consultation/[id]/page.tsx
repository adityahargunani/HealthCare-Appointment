'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Stethoscope,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Clock,
  ArrowLeft,
  Pill,
  FileText,
  HelpCircle,
  RefreshCw,
} from 'lucide-react'

export default function DoctorConsultationPage() {
  const params = useParams()
  const router = useRouter()
  const appointmentId = params.id as string

  const [appointment, setAppointment] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isRefreshingAI, setIsRefreshingAI] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Clinical Consultation State
  const [diagnosis, setDiagnosis] = useState('')
  const [clinicalNotes, setClinicalNotes] = useState('')
  const [prescriptions, setPrescriptions] = useState<Array<{
    medicationName: string
    dosage: string
    frequency: string
    durationDays: number
    instructions: string
  }>>([
    {
      medicationName: '',
      dosage: '',
      frequency: 'Twice daily after food',
      durationDays: 7,
      instructions: 'Take with plenty of water',
    },
  ])

  const loadAppointment = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/appointments/${appointmentId}`)
      const data = await res.json()
      if (data.appointment) {
        setAppointment(data.appointment)
        if (data.appointment.postVisitSummary) {
          setDiagnosis(data.appointment.postVisitSummary.diagnosis)
          setClinicalNotes(data.appointment.postVisitSummary.clinicalNotesRaw)
          if (data.appointment.postVisitSummary.medicationScheduleRaw) {
            try {
              setPrescriptions(JSON.parse(data.appointment.postVisitSummary.medicationScheduleRaw))
            } catch (e) {}
          }
        }
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (appointmentId) {
      loadAppointment()
    }
  }, [appointmentId])

  const handleAddPrescriptionRow = () => {
    setPrescriptions([
      ...prescriptions,
      {
        medicationName: '',
        dosage: '',
        frequency: 'Once daily after breakfast',
        durationDays: 5,
        instructions: '',
      },
    ])
  }

  const handleRemovePrescriptionRow = (index: number) => {
    setPrescriptions(prescriptions.filter((_, i) => i !== index))
  }

  const handlePrescriptionChange = (index: number, field: string, value: any) => {
    const updated = [...prescriptions]
    updated[index] = { ...updated[index], [field]: value }
    setPrescriptions(updated)
  }

  const handleReanalyzeSymptoms = async () => {
    setIsRefreshingAI(true)
    try {
      const res = await fetch(`/api/appointments/${appointmentId}/pre-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await res.json()
      if (data.success) {
        loadAppointment()
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsRefreshingAI(false)
    }
  }

  const handleSubmitConsultation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!clinicalNotes.trim()) return

    setIsSubmitting(true)
    setSuccessMessage(null)

    const validPrescriptions = prescriptions.filter((p) => p.medicationName.trim().length > 0)

    try {
      const res = await fetch(`/api/appointments/${appointmentId}/post-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diagnosis: diagnosis || 'General Clinical Review',
          clinicalNotes,
          prescriptions: validPrescriptions,
        }),
      })

      const data = await res.json()
      if (data.success) {
        setSuccessMessage('Consultation saved & AI patient-friendly summary generated successfully!')
        loadAppointment()
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return <div className="p-12 text-center text-xs text-slate-400">Loading consultation room...</div>
  }

  if (!appointment) {
    return <div className="p-12 text-center text-rose-500 font-bold">Appointment not found.</div>
  }

  const preSummary = appointment.preVisitSummary
  let questions: string[] = []
  if (preSummary?.suggestedQuestions) {
    try {
      questions = JSON.parse(preSummary.suggestedQuestions)
    } catch (e) {}
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/doctor"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-slate-400">{appointment.referenceCode}</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  appointment.status === 'COMPLETED' ? 'bg-slate-100 text-slate-700' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {appointment.status}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Consultation Room: {appointment.patient?.name}
            </h1>
          </div>
        </div>

        <div className="text-right text-xs text-slate-500 hidden sm:block">
          <div>Date: <strong>{appointment.date}</strong></div>
          <div>Time: <strong>{appointment.startTime} - {appointment.endTime}</strong></div>
        </div>
      </div>

      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {/* Patient Intake & AI Pre-Visit Briefing Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">AI Pre-Visit Clinical Briefing</h2>
              <p className="text-[11px] text-slate-500">Automated triage generated prior to consultation</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {preSummary && (
              <span
                className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                  preSummary.urgencyLevel === 'HIGH'
                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                    : preSummary.urgencyLevel === 'MEDIUM'
                    ? 'bg-amber-100 text-amber-800 border border-amber-200'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}
              >
                Urgency Level: {preSummary.urgencyLevel}
              </span>
            )}
            <button
              onClick={handleReanalyzeSymptoms}
              disabled={isRefreshingAI}
              className="p-1.5 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-slate-50 transition-colors"
              title="Re-run AI Analysis"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshingAI ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {preSummary ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            {/* Left: Patient Symptoms */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <span className="font-bold text-slate-700 block uppercase tracking-wider text-[10px]">
                Patient-Reported Intake
              </span>
              <div>
                <strong>Chief Complaint:</strong>
                <p className="text-slate-800 mt-0.5 font-medium">{preSummary.chiefComplaint}</p>
              </div>
              <div>
                <strong>Raw Symptoms:</strong>
                <p className="text-slate-600 mt-0.5 italic">"{preSummary.symptomsRaw}"</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-slate-600">
                <div>
                  <span className="text-slate-400 block text-[10px]">Duration:</span>
                  <span className="font-semibold">{preSummary.duration || 'Not specified'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Reported Severity:</span>
                  <span className="font-semibold">{preSummary.severity || 'Not specified'}</span>
                </div>
                {preSummary.medicalHistory && (
                  <div className="col-span-2">
                    <span className="text-slate-400 block text-[10px]">Medical History:</span>
                    <span className="font-semibold">{preSummary.medicalHistory}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: AI Suggested Diagnostic Questions */}
            <div className="space-y-3 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
              <span className="font-bold text-indigo-900 block uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                Suggested Diagnostic Questions for Doctor
              </span>
              <ul className="space-y-2 text-indigo-950">
                {questions.map((q, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-white/80 p-2 rounded-lg border border-indigo-100/80">
                    <span className="w-4 h-4 rounded-full bg-indigo-600 text-white font-bold text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="text-xs">{q}</span>
                  </li>
                ))}
              </ul>
              {preSummary.triageSummary && (
                <div className="text-[11px] text-indigo-800/80 italic pt-1">
                  💡 {preSummary.triageSummary}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center text-xs text-slate-400 py-4">No pre-visit symptom data logged.</div>
        )}
      </div>

      {/* Doctor Consultation Notes & Prescription Form */}
      <form onSubmit={handleSubmitConsultation} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-teal-50 text-teal-600 rounded-lg">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Clinical Consultation & Prescriptions</h2>
              <p className="text-[11px] text-slate-500">
                Enter your medical notes and medicines. Gemini AI will convert them into a patient-friendly summary and schedule medication reminders.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Primary Diagnosis <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Acute Upper Respiratory Tract Infection, Essential Hypertension, Migraine"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Doctor's Clinical Notes <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              required
              placeholder="Enter clinical examination findings, vitals, auscultation notes, and treatment recommendations..."
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 outline-none resize-none"
            />
          </div>
        </div>

        {/* Prescription Table */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Pill className="w-4 h-4 text-teal-600" />
              <span>Prescribed Medications</span>
            </label>
            <button
              type="button"
              onClick={handleAddPrescriptionRow}
              className="px-3 py-1 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Medicine</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {prescriptions.map((rx, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl items-center text-xs"
              >
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    placeholder="Medicine Name (e.g. Amoxicillin)"
                    value={rx.medicationName}
                    onChange={(e) => handlePrescriptionChange(idx, 'medicationName', e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg outline-none font-medium"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    placeholder="Dosage (500mg)"
                    value={rx.dosage}
                    onChange={(e) => handlePrescriptionChange(idx, 'dosage', e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    placeholder="Frequency (Twice daily after food)"
                    value={rx.frequency}
                    onChange={(e) => handlePrescriptionChange(idx, 'frequency', e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    placeholder="Days (7)"
                    value={rx.durationDays}
                    onChange={(e) => handlePrescriptionChange(idx, 'durationDays', e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemovePrescriptionRow(idx)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !clinicalNotes.trim()}
          className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {isSubmitting
              ? 'Generating AI Patient Summary & Reminders...'
              : 'Generate AI Patient-Friendly Summary & Save Consultation'}
          </span>
        </button>
      </form>

      {/* Generated Post-Visit AI Summary Snapshot */}
      {appointment.postVisitSummary && (
        <div className="bg-teal-50 border border-teal-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-teal-900 font-bold text-sm">
            <CheckCircle2 className="w-5 h-5 text-teal-700" />
            <span>Generated Patient-Friendly Summary ({appointment.postVisitSummary.diagnosis})</span>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed bg-white p-4 rounded-xl border border-teal-100">
            {appointment.postVisitSummary.patientFriendlySummary}
          </p>

          {appointment.postVisitSummary.followUpSteps && (
            <div className="text-xs text-slate-700 bg-white p-4 rounded-xl border border-teal-100 space-y-1">
              <strong>Patient Follow-Up Steps:</strong>
              <div className="whitespace-pre-line text-slate-600 mt-1">
                {appointment.postVisitSummary.followUpSteps}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
