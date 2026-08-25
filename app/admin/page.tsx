'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ShieldCheck,
  Users,
  Calendar,
  CalendarOff,
  Mail,
  RefreshCw,
  Activity,
  ArrowRight,
  Stethoscope,
  CheckCircle2,
} from 'lucide-react'

export default function AdminDashboard() {
  const [doctors, setDoctors] = useState<any[]>([])
  const [appointments, setAppointments] = useState<any[]>([])
  const [leaves, setLeaves] = useState<any[]>([])
  const [notificationStats, setNotificationStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const loadAdminMetrics = async () => {
    setLoading(true)
    try {
      const [docRes, aptRes, leaveRes, notifRes] = await Promise.all([
        fetch('/api/admin/doctors'),
        fetch('/api/appointments'),
        fetch('/api/admin/leaves'),
        fetch('/api/admin/notifications'),
      ])

      const docData = await docRes.json()
      const aptData = await aptRes.json()
      const leaveData = await leaveRes.json()
      const notifData = await notifRes.json()

      if (docData.doctors) setDoctors(docData.doctors)
      if (aptData.appointments) setAppointments(aptData.appointments)
      if (leaveData.leaves) setLeaves(leaveData.leaves)
      if (notifData.stats) setNotificationStats(notifData.stats)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAdminMetrics()
  }, [])

  return (
    <div className="space-y-8 pb-12">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-6 sm:p-8 rounded-3xl shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-indigo-300 uppercase tracking-wider">Practice Operations Suite</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">Clinic Administration Hub</h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Manage doctor profiles, schedule leave dates with automated conflict resolution, and inspect notification pipelines.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/leaves"
            className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
          >
            <CalendarOff className="w-4 h-4" />
            <span>Mark Doctor Leave</span>
          </Link>
          <Link
            href="/admin/doctors"
            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Users className="w-4 h-4" />
            <span>Manage Doctors</span>
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Doctors</span>
            <div className="p-2 bg-teal-50 text-teal-600 rounded-xl">
              <Stethoscope className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-3">{doctors.length}</div>
          <span className="text-xs text-slate-500 mt-1 block">Active Medical Specialists</span>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Bookings</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-3">{appointments.length}</div>
          <span className="text-xs text-slate-500 mt-1 block">Scheduled Consultations</span>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Doctor Leaves</span>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
              <CalendarOff className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-3">{leaves.length}</div>
          <span className="text-xs text-slate-500 mt-1 block">Logged Leave Periods</span>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Dispatched Emails</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <Mail className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-3">
            {notificationStats?.total || 0}
          </div>
          <span className="text-xs text-emerald-600 font-semibold mt-1 block">
            {notificationStats?.sent || 0} Sent Successfully
          </span>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          href="/admin/doctors"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white transition-colors">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Doctor Profile Manager</h3>
          <p className="text-xs text-slate-500 mt-1">
            Configure working hours, slot durations (30m), active days, break times, and consultation fees.
          </p>
          <span className="text-xs font-bold text-teal-600 flex items-center gap-1 mt-4">
            Manage Profiles <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link
          href="/admin/leaves"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4 group-hover:bg-rose-600 group-hover:text-white transition-colors">
            <CalendarOff className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Doctor Leave & Conflicts</h3>
          <p className="text-xs text-slate-500 mt-1">
            Log doctor absences with automatic conflict detection and instant patient reschedule email notifications.
          </p>
          <span className="text-xs font-bold text-rose-600 flex items-center gap-1 mt-4">
            View & Log Leaves <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link
          href="/admin/outbox"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
            <Mail className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Live Outbox Inspector</h3>
          <p className="text-xs text-slate-500 mt-1">
            Inspect all outbound emails, HTML templates, delivery status, and trigger the retry queue engine.
          </p>
          <span className="text-xs font-bold text-indigo-600 flex items-center gap-1 mt-4">
            Inspect Outbox <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>
    </div>
  )
}
