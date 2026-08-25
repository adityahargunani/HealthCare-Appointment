import { runAllBackgroundTasks } from '../lib/scheduler'

console.log('🔄 HealthSync Background Worker Daemon initialized.')
console.log('Monitoring: Expired slot holds (5-min TTL), Medication reminders, Email retry queue.')

async function loop() {
  try {
    const report = await runAllBackgroundTasks()
    console.log(`[${new Date().toLocaleTimeString()}] Worker Cycle Report:`, {
      expiredHoldsCleaned: report.expiredHoldsReleased,
      medRemindersSent: report.medicationRemindersSent,
      emailRetried: report.emailRetried,
      emailSucceeded: report.emailSucceeded,
    })
  } catch (err) {
    console.error('Background worker error:', err)
  }
}

// Run immediately on boot
loop()

// Schedule every 60 seconds
setInterval(loop, 60000)
