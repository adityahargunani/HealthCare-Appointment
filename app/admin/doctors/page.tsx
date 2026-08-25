'use client'

import React, { useState, useEffect } from 'react'
import {
  Users,
  Plus,
  Edit2,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  Stethoscope,
} from 'lucide-react'

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  // Form State
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [specialisation, setSpecialisation] = useState('Cardiology')
  const [bio, setBio] = useState('')
  const [experienceYears, setExperienceYears] = useState(5)
  const [consultationFee, setConsultationFee] = useState(60)
  const [slotDurationMinutes, setSlotDurationMinutes] = useState(30)
  const [workingHoursStart, setWorkingHoursStart] = useState('09:00')
  const [workingHoursEnd, setWorkingHoursEnd] = useState('17:00')
  const [breakStart, setBreakStart] = useState('13:00')
  const [breakEnd, setBreakEnd] = useState('14:00')

  const loadDoctors = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/doctors')
      const data = await res.json()
      if (data.doctors) setDoctors(data.doctors)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDoctors()
  }, [])

  const handleOpenAdd = () => {
    setEditingDoctor(null)
    setName('')
    setEmail('')
    setSpecialisation('Cardiology')
    setBio('')
    setExperienceYears(5)
    setConsultationFee(60)
    setSlotDurationMinutes(30)
    setWorkingHoursStart('09:00')
    setWorkingHoursEnd('17:00')
    setBreakStart('13:00')
    setBreakEnd('14:00')
    setIsModalOpen(true)
  }

  const handleOpenEdit = (doc: any) => {
    setEditingDoctor(doc)
    setName(doc.user.name)
    setEmail(doc.user.email)
    setSpecialisation(doc.specialisation)
    setBio(doc.bio || '')
    setExperienceYears(doc.experienceYears)
    setConsultationFee(doc.consultationFee)
    setSlotDurationMinutes(doc.slotDurationMinutes)
    setWorkingHoursStart(doc.workingHoursStart)
    setWorkingHoursEnd(doc.workingHoursEnd)
    setBreakStart(doc.breakStart || '13:00')
    setBreakEnd(doc.breakEnd || '14:00')
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    try {
      if (editingDoctor) {
        // PUT update
        const res = await fetch('/api/admin/doctors', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doctorId: editingDoctor.id,
            name,
            specialisation,
            bio,
            experienceYears,
            consultationFee,
            slotDurationMinutes,
            workingHoursStart,
            workingHoursEnd,
            breakStart,
            breakEnd,
          }),
        })
        const data = await res.json()
        if (data.success) {
          setMessage('Doctor profile updated successfully!')
          setIsModalOpen(false)
          loadDoctors()
        }
      } else {
        // POST create
        const res = await fetch('/api/admin/doctors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            email,
            specialisation,
            bio,
            experienceYears,
            consultationFee,
            slotDurationMinutes,
            workingHoursStart,
            workingHoursEnd,
            breakStart,
            breakEnd,
          }),
        })
        const data = await res.json()
        if (data.success) {
          setMessage('Doctor created successfully!')
          setIsModalOpen(false)
          loadDoctors()
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-teal-600" />
            <span>Doctor Profiles & Working Hours</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Configure specialist working schedules, consultation slot duration (e.g. 30 mins), and clinic details.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Doctor</span>
        </button>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="font-semibold">{message}</span>
        </div>
      )}

      {/* Doctor Cards */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading doctor directory...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {doctors.map((doc) => (
            <div key={doc.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-100 mb-1 inline-block">
                      {doc.specialisation}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{doc.user.name}</h3>
                    <div className="text-xs text-slate-500">{doc.user.email}</div>
                  </div>
                  <button
                    onClick={() => handleOpenEdit(doc)}
                    className="p-2 text-slate-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                    title="Edit Working Hours & Slots"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 bg-slate-50 p-3 rounded-xl mt-4">
                  <div>
                    <span className="text-slate-400 block">Hours:</span>
                    <span className="font-semibold">{doc.workingHoursStart} - {doc.workingHoursEnd}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Slot Duration:</span>
                    <span className="font-semibold">{doc.slotDurationMinutes} mins</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Break:</span>
                    <span className="font-semibold">{doc.breakStart || 'None'} - {doc.breakEnd || ''}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Fee:</span>
                    <span className="font-semibold text-slate-900">${doc.consultationFee}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
                <span>Bookings: <strong>{doc.appointments?.length || 0}</strong></span>
                <span>Active Leaves: <strong>{doc.leaves?.length || 0}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Doctor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-scale-up">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">
                {editingDoctor ? 'Edit Doctor Profile & Slots' : 'Create New Doctor Profile'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    disabled={editingDoctor !== null}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Specialisation</label>
                  <select
                    value={specialisation}
                    onChange={(e) => setSpecialisation(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                  >
                    <option value="Cardiology">Cardiology</option>
                    <option value="Neurology">Neurology</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="General Medicine">General Medicine</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Orthopedics">Orthopedics</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Working Start</label>
                  <input
                    type="time"
                    value={workingHoursStart}
                    onChange={(e) => setWorkingHoursStart(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Working End</label>
                  <input
                    type="time"
                    value={workingHoursEnd}
                    onChange={(e) => setWorkingHoursEnd(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Slot Duration</label>
                  <select
                    value={slotDurationMinutes}
                    onChange={(e) => setSlotDurationMinutes(Number(e.target.value))}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                  >
                    <option value={15}>15 mins</option>
                    <option value={30}>30 mins</option>
                    <option value={45}>45 mins</option>
                    <option value={60}>60 mins</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Break Start</label>
                  <input
                    type="time"
                    value={breakStart}
                    onChange={(e) => setBreakStart(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Break End</label>
                  <input
                    type="time"
                    value={breakEnd}
                    onChange={(e) => setBreakEnd(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Consultation Fee ($)</label>
                <input
                  type="number"
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(Number(e.target.value))}
                  className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-sm"
                >
                  {saving ? 'Saving...' : 'Save Doctor Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
