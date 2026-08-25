'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  HeartPulse,
  Search,
  Calendar,
  Sparkles,
  ShieldCheck,
  Clock,
  Pill,
  ArrowRight,
  Stethoscope,
  CheckCircle2,
  AlertTriangle,
  Users,
  Activity,
} from 'lucide-react'

export default function HomePage() {
  const [doctors, setDoctors] = useState<any[]>([])
  const [specialisation, setSpecialisation] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchDoctors = async () => {
    setLoading(true)
    try {
      const url = `/api/doctors?specialisation=${specialisation}&search=${encodeURIComponent(searchQuery)}`
      const res = await fetch(url)
      const data = await res.json()
      if (data.doctors) {
        setDoctors(data.doctors)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDoctors()
  }, [specialisation])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchDoctors()
  }

  const specialisations = ['ALL', 'Cardiology', 'Neurology', 'Pediatrics', 'General Medicine']

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white p-8 sm:p-12 shadow-xl border border-teal-900/40">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold uppercase tracking-wider mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Gen Healthcare Workflow Platform</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-6">
            Intelligent Appointments, <span className="text-teal-400">AI Triage</span> & Seamless Follow-ups
          </h1>

          <p className="text-slate-300 text-base sm:text-lg mb-8 leading-relaxed">
            Eliminate double-booking with atomic 5-minute slot holds. Empower doctors with AI pre-visit briefings, provide patients with plain-English discharge plans, and automate medication schedules and leave conflict rescheduling.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/patient/book"
              className="px-6 py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm shadow-lg shadow-teal-500/20 flex items-center gap-2 transition-all transform hover:-translate-y-0.5"
            >
              <Calendar className="w-4 h-4" />
              <span>Book Appointment Now</span>
            </Link>

            <Link
              href="/patient"
              className="px-6 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 hover:text-white font-semibold text-sm border border-slate-700 transition-colors flex items-center gap-2"
            >
              <Activity className="w-4 h-4 text-teal-400" />
              <span>Patient Portal</span>
            </Link>

            <Link
              href="/doctor"
              className="px-6 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 hover:text-white font-semibold text-sm border border-slate-700 transition-colors flex items-center gap-2"
            >
              <Stethoscope className="w-4 h-4 text-teal-400" />
              <span>Doctor Portal</span>
            </Link>
          </div>
        </div>

        {/* Decorative Background Glow */}
        <div className="absolute top-0 right-0 -mr-24 -mt-24 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>
      </section>

      {/* 4 Core Pillars Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-2">5-Min Slot Hold</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Atomic concurrency locking reserves the chosen slot for 5 minutes with live countdown, eliminating double-booking collisions safely.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-2">AI Pre-Visit Briefing</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Analyzes symptoms into Urgency Level (Low/Med/High), Chief Complaint, and 3 diagnostic questions before consultation starts.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <Pill className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-2">Post-Visit & Meds</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Converts clinical notes into patient-friendly summaries and automatically generates daily dosage reminder timelines.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-2">Leave Conflict Resolver</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            When a doctor takes leave, all conflicting bookings are automatically flagged and affected patients get instant priority reschedule emails.
          </p>
        </div>
      </section>

      {/* Doctor Search & Booking Section */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Find & Book a Specialist</h2>
            <p className="text-sm text-slate-500">Browse verified clinical specialists and reserve your consultation slot</p>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search doctor name or expertise..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
            >
              Search
            </button>
          </form>
        </div>

        {/* Specialisation Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {specialisations.map((spec) => (
            <button
              key={spec}
              onClick={() => setSpecialisation(spec)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                specialisation === spec
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {spec === 'ALL' ? 'All Specialisations' : spec}
            </button>
          ))}
        </div>

        {/* Doctors Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 py-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 animate-pulse space-y-4">
                <div className="h-6 bg-slate-200 rounded w-2/3"></div>
                <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                <div className="h-16 bg-slate-100 rounded"></div>
              </div>
            ))}
          </div>
        ) : doctors.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Stethoscope className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-800">No doctors match your criteria</h3>
            <p className="text-xs text-slate-500 mt-1">Try searching for a different specialization or clear the search query.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-100 mb-1.5">
                        {doc.specialisation}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-600 transition-colors">
                        {doc.user.name}
                      </h3>
                    </div>
                    <span className="text-base font-extrabold text-slate-800 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-100">
                      ${doc.consultationFee}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 mb-4 leading-relaxed">
                    {doc.bio || 'Experienced clinical specialist dedicated to evidence-based compassionate care.'}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 bg-slate-50 p-3 rounded-xl mb-6">
                    <div>
                      <span className="block text-slate-400">Experience:</span>
                      <span className="font-semibold text-slate-700">{doc.experienceYears} Years</span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Hours:</span>
                      <span className="font-semibold text-slate-700">{doc.workingHoursStart} - {doc.workingHoursEnd}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="block text-slate-400">Slot Duration:</span>
                      <span className="font-semibold text-slate-700">{doc.slotDurationMinutes} mins / appointment</span>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/patient/book?doctorId=${doc.id}`}
                  className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Select & Book Slot</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-auto" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
