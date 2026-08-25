'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { UserCheck, Stethoscope, ShieldCheck, RefreshCw, Sparkles, Mail } from 'lucide-react'

interface RoleSwitcherProps {
  onOpenOutbox?: () => void
}

export default function RoleSwitcher({ onOpenOutbox }: RoleSwitcherProps) {
  const router = useRouter()
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loadingRole, setLoadingRole] = useState<string | null>(null)
  const [isCronRunning, setIsCronRunning] = useState(false)
  const [cronMessage, setCronMessage] = useState<string | null>(null)

  const fetchCurrentUser = async () => {
    try {
      const res = await fetch('/api/auth/me')
      const data = await res.json()
      if (data.user) {
        setCurrentUser(data.user)
      } else {
        setCurrentUser(null)
      }
    } catch (e) {
      // ignore
    }
  }

  useEffect(() => {
    fetchCurrentUser()
  }, [])

  const handleRoleSwitch = async (roleKey: string, redirectPath: string) => {
    setLoadingRole(roleKey)
    try {
      const res = await fetch('/api/auth/demo-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetRole: roleKey }),
      })
      const data = await res.json()
      if (data.success) {
        setCurrentUser(data.user)
        router.push(redirectPath)
        router.refresh()
      }
    } catch (err) {
      console.error('Demo switch error:', err)
    } finally {
      setLoadingRole(null)
    }
  }

  const handleTriggerBackgroundJobs = async () => {
    setIsCronRunning(true)
    setCronMessage(null)
    try {
      const res = await fetch('/api/cron/trigger', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        const r = data.report
        setCronMessage(`Worker Executed: ${r.expiredHoldsReleased} holds expired, ${r.medicationRemindersSent} med reminders sent, ${r.emailSucceeded} emails dispatched`)
        setTimeout(() => setCronMessage(null), 6000)
      }
    } catch (err) {
      setCronMessage('Cron execution failed')
    } finally {
      setIsCronRunning(false)
    }
  }

  return (
    <div className="bg-slate-900 text-slate-200 border-b border-slate-800 text-xs py-2 px-4 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Left: Active Role Indicator */}
        <div className="flex items-center gap-2">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
          </span>
          <span className="font-semibold text-slate-300">Live Demo Portal:</span>
          {currentUser ? (
            <span className="bg-slate-800 text-teal-300 px-2 py-0.5 rounded font-mono font-medium border border-slate-700">
              {currentUser.name} ({currentUser.role})
            </span>
          ) : (
            <span className="text-slate-400 italic">Guest (Not logged in)</span>
          )}
        </div>

        {/* Center: Quick Switch Buttons */}
        <div className="flex items-center flex-wrap gap-1.5">
          <span className="text-slate-400 mr-1 hidden sm:inline">Switch Role:</span>

          <button
            onClick={() => handleRoleSwitch('patient', '/patient')}
            disabled={loadingRole !== null}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 font-medium ${
              currentUser?.role === 'PATIENT'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
            title="Switch to Patient: Johnathan Doe"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Patient</span>
          </button>

          <button
            onClick={() => handleRoleSwitch('doctor_cardio', '/doctor')}
            disabled={loadingRole !== null}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 font-medium ${
              currentUser?.email === 'dr.sarah@healthsync.clinic'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
            title="Dr. Sarah Jenkins (Cardiology)"
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Dr. Sarah (Cardio)</span>
          </button>

          <button
            onClick={() => handleRoleSwitch('doctor_neuro', '/doctor')}
            disabled={loadingRole !== null}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 font-medium ${
              currentUser?.email === 'dr.rajesh@healthsync.clinic'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
            title="Dr. Rajesh Patel (Neurology)"
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Dr. Rajesh (Neuro)</span>
          </button>

          <button
            onClick={() => handleRoleSwitch('admin', '/admin')}
            disabled={loadingRole !== null}
            className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 font-medium ${
              currentUser?.role === 'ADMIN'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
            title="Clinic Administrator"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Right: Background Worker Trigger & Outbox Drawer Button */}
        <div className="flex items-center gap-2">
          {cronMessage && (
            <span className="text-teal-300 font-mono text-[11px] animate-fade-in bg-teal-950/80 px-2 py-0.5 rounded border border-teal-800">
              {cronMessage}
            </span>
          )}

          <button
            onClick={handleTriggerBackgroundJobs}
            disabled={isCronRunning}
            className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-2 py-1 rounded flex items-center gap-1 border border-slate-700 transition-colors"
            title="Run Background Worker (Clean expired holds, send med reminders, retry failed emails)"
          >
            <RefreshCw className={`w-3 h-3 ${isCronRunning ? 'animate-spin text-teal-400' : ''}`} />
            <span>{isCronRunning ? 'Running Worker...' : 'Run BG Worker'}</span>
          </button>

          {onOpenOutbox && (
            <button
              onClick={onOpenOutbox}
              className="bg-teal-950 hover:bg-teal-900 text-teal-300 border border-teal-700 px-2 py-1 rounded flex items-center gap-1 transition-colors font-medium"
              title="Open Live Email & Notification Outbox Inspector"
            >
              <Mail className="w-3 h-3" />
              <span>Live Outbox</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
