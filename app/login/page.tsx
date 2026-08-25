'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  HeartPulse,
  Lock,
  Mail,
  User,
  ShieldCheck,
  Stethoscope,
  ArrowRight,
  Sparkles,
} from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()

      if (data.success) {
        if (data.user.role === 'DOCTOR') {
          router.push('/doctor')
        } else if (data.user.role === 'ADMIN') {
          router.push('/admin')
        } else {
          router.push('/patient')
        }
        router.refresh()
      } else {
        setError(data.error || 'Login failed')
      }
    } catch (err: any) {
      setError('An error occurred during login')
    } finally {
      setLoading(false)
    }
  }

  const handleQuickDemo = async (roleKey: string, redirect: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/demo-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetRole: roleKey }),
      })
      const data = await res.json()
      if (data.success) {
        router.push(redirect)
        router.refresh()
      } else {
        setError(data.error || 'Quick demo login failed')
      }
    } catch (err) {
      setError('Quick demo login error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-12 space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-teal-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-md">
          <HeartPulse className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Sign in to HealthSync</h1>
        <p className="text-xs text-slate-500">Access your healthcare portal and appointments</p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
          {error}
        </div>
      )}

      {/* Login Form */}
      <form onSubmit={handleLogin} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-1">Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md transition-colors text-xs flex items-center justify-center gap-2"
        >
          <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* 1-Click Quick Demo Switcher Card */}
      <div className="bg-slate-900 text-slate-200 p-5 rounded-3xl border border-slate-800 shadow-md space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-teal-400 uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          <span>1-Click Demo Accounts</span>
        </div>
        <p className="text-[11px] text-slate-400">
          Click any role below to instantly log in as a pre-configured demo user:
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            onClick={() => handleQuickDemo('patient', '/patient')}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-left font-medium text-slate-200 transition-colors"
          >
            <span className="block font-bold text-white">Patient</span>
            <span className="text-[10px] text-slate-400">Johnathan Doe</span>
          </button>

          <button
            onClick={() => handleQuickDemo('doctor_cardio', '/doctor')}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-left font-medium text-slate-200 transition-colors"
          >
            <span className="block font-bold text-white">Dr. Sarah</span>
            <span className="text-[10px] text-teal-400">Cardiology</span>
          </button>

          <button
            onClick={() => handleQuickDemo('doctor_neuro', '/doctor')}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-left font-medium text-slate-200 transition-colors"
          >
            <span className="block font-bold text-white">Dr. Rajesh</span>
            <span className="text-[10px] text-teal-400">Neurology</span>
          </button>

          <button
            onClick={() => handleQuickDemo('admin', '/admin')}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-left font-medium text-slate-200 transition-colors"
          >
            <span className="block font-bold text-white">Admin Suite</span>
            <span className="text-[10px] text-amber-400">Clinic Director</span>
          </button>
        </div>
      </div>

      <div className="text-center text-xs text-slate-500">
        Don't have an account?{' '}
        <Link href="/register" className="text-teal-600 font-bold hover:underline">
          Register here
        </Link>
      </div>
    </div>
  )
}
