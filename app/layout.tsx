'use client'

import React, { useState } from 'react'
import './globals.css'
import RoleSwitcher from '@/components/RoleSwitcher'
import Navbar from '@/components/Navbar'
import OutboxModal from '@/components/OutboxModal'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [outboxOpen, setOutboxOpen] = useState(false)

  return (
    <html lang="en">
      <head>
        <title>HealthSync - Healthcare Appointment & Follow-up Manager</title>
        <meta name="description" content="AI-assisted clinical appointments, 5-minute atomic slot hold, leave conflict resolution, and medication follow-ups." />
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body className="bg-slate-50 text-slate-900 min-h-screen flex flex-col antialiased">
        {/* Top Live Demo Switcher */}
        <RoleSwitcher onOpenOutbox={() => setOutboxOpen(true)} />

        {/* Navigation Bar */}
        <Navbar onOpenOutbox={() => setOutboxOpen(true)} />

        {/* Page Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        {/* Global Footer */}
        <footer className="bg-white border-t border-slate-200 mt-auto py-8 text-center text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800">HealthSync Clinical Manager</span>
              <span>• Powered by Gemini AI & Concurrency Locking</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setOutboxOpen(true)}
                className="text-teal-600 hover:underline font-medium"
              >
                Inspect Live Outbox
              </button>
              <a href="https://calendar.google.com" target="_blank" rel="noreferrer" className="text-slate-600 hover:underline">
                Google Calendar
              </a>
              <span className="text-slate-300">|</span>
              <span>Version 2.0.0</span>
            </div>
          </div>
        </footer>

        {/* Slide-over Outbox Inspector Modal */}
        <OutboxModal isOpen={outboxOpen} onClose={() => setOutboxOpen(false)} />
      </body>
    </html>
  )
}
