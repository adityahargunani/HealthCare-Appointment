'use client'

import React, { useState, useEffect } from 'react'
import { Mail, X, RefreshCw, CheckCircle2, AlertCircle, Clock, ExternalLink } from 'lucide-react'

interface OutboxModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function OutboxModal({ isOpen, onClose }: OutboxModalProps) {
  const [notifications, setNotifications] = useState<any[]>([])
  const [stats, setStats] = useState<any>(null)
  const [selectedNotif, setSelectedNotif] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [filter, setFilter] = useState('ALL')

  const fetchOutbox = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/notifications?status=${filter}`)
      const data = await res.json()
      if (data.notifications) {
        setNotifications(data.notifications)
        setStats(data.stats)
        if (!selectedNotif && data.notifications.length > 0) {
          setSelectedNotif(data.notifications[0])
        }
      }
    } catch (e) {
      console.error('Failed to load outbox:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      fetchOutbox()
    }
  }, [isOpen, filter])

  const handleRetry = async () => {
    setRetrying(true)
    try {
      await fetch('/api/admin/notifications', { method: 'POST' })
      await fetchOutbox()
    } catch (e) {
      console.error(e)
    } finally {
      setRetrying(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-sm flex justify-end">
      <div className="bg-white w-full max-w-4xl h-full shadow-2xl flex flex-col animate-slide-left">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-100 text-teal-700 rounded-lg">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                Live Email & Notification Outbox Inspector
                <span className="text-xs font-normal px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                  Real-time Queue
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Inspect every email dispatched or queued by the system (Booking, Doctor Leave Alerts, AI Briefings, Med Reminders)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
              <span>{retrying ? 'Retrying...' : 'Retry Queue'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats Row */}
        {stats && (
          <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/50 text-xs text-center divide-x divide-slate-200">
            <div className="py-2.5">
              <span className="text-slate-500 block text-[11px]">Total Logged</span>
              <span className="font-bold text-slate-800 text-sm">{stats.total}</span>
            </div>
            <div className="py-2.5">
              <span className="text-emerald-600 block text-[11px]">Delivered / Sent</span>
              <span className="font-bold text-emerald-700 text-sm">{stats.sent}</span>
            </div>
            <div className="py-2.5">
              <span className="text-amber-600 block text-[11px]">Queued</span>
              <span className="font-bold text-amber-700 text-sm">{stats.queued}</span>
            </div>
            <div className="py-2.5">
              <span className="text-rose-600 block text-[11px]">Failed / Retrying</span>
              <span className="font-bold text-rose-700 text-sm">{stats.failed}</span>
            </div>
          </div>
        )}

        {/* Content Split: Left List, Right Preview */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Column: Email List */}
          <div className="w-2/5 border-r border-slate-200 flex flex-col bg-slate-50">
            <div className="p-2 border-b border-slate-200 bg-white flex gap-1">
              {['ALL', 'SENT', 'FAILED', 'QUEUED'].map((st) => (
                <button
                  key={st}
                  onClick={() => setFilter(st)}
                  className={`flex-1 py-1 text-[11px] font-semibold rounded ${
                    filter === st
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {loading && notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">Loading notification logs...</div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">No notifications found.</div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedNotif(item)}
                    className={`p-3 cursor-pointer transition-colors text-left ${
                      selectedNotif?.id === item.id ? 'bg-teal-50 border-l-4 border-teal-600' : 'hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 uppercase">
                        {item.recipientRole}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="font-medium text-xs text-slate-900 truncate">{item.subject}</div>
                    <div className="text-[11px] text-slate-500 truncate">To: {item.recipientEmail}</div>
                    <div className="flex items-center gap-2 mt-2">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          item.status === 'SENT'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.status === 'FAILED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.status === 'SENT' && <CheckCircle2 className="w-2.5 h-2.5" />}
                        {item.status === 'FAILED' && <AlertCircle className="w-2.5 h-2.5" />}
                        {item.status === 'QUEUED' && <Clock className="w-2.5 h-2.5" />}
                        {item.status}
                      </span>
                      {item.retryCount > 0 && (
                        <span className="text-[10px] text-slate-400">Retries: {item.retryCount}/{item.maxRetries}</span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right Column: Rendered Email Preview */}
          <div className="w-3/5 flex flex-col bg-white overflow-hidden">
            {selectedNotif ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Meta Header */}
                <div className="p-4 border-b border-slate-100 bg-slate-50 text-xs">
                  <div className="grid grid-cols-2 gap-2 text-slate-600 mb-2">
                    <div><strong>To:</strong> {selectedNotif.recipientEmail} ({selectedNotif.recipientRole})</div>
                    <div><strong>Type:</strong> {selectedNotif.notificationType}</div>
                    <div><strong>Timestamp:</strong> {new Date(selectedNotif.createdAt).toLocaleString()}</div>
                    <div><strong>Status:</strong> <span className="font-semibold text-teal-700">{selectedNotif.status}</span></div>
                  </div>
                  {selectedNotif.errorDetails && (
                    <div className="bg-amber-50 border border-amber-200 text-amber-800 text-[11px] p-2 rounded">
                      <strong>Delivery Notice:</strong> {selectedNotif.errorDetails}
                    </div>
                  )}
                </div>

                {/* HTML Iframe Preview */}
                <div className="flex-1 p-4 overflow-y-auto bg-slate-100">
                  <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-2 min-h-full">
                    <iframe
                      srcDoc={selectedNotif.bodyHtml}
                      title="Email Preview"
                      className="w-full h-[550px] border-none rounded"
                      sandbox="allow-same-origin allow-popups"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
                Select an email log from the list to preview
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
