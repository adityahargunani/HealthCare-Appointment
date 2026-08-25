# Healthcare Appointment & Follow-up Manager — System Design

**Author:** DeepMind Agentic Engineering  
**Scope:** Concurrency, Slot Locking, Absence Resolution, and Resilient Notification Architecture

---

## 1. Concurrency Control & Double-Booking Prevention

### The Problem
When hundreds of patients simultaneously browse and attempt to book high-demand doctor slots, standard read-then-write application flows suffer from race conditions ("time-of-check to time-of-use" or TOCTOU). Without strict transactional guarantees, two concurrent booking requests at \(T_0\) could both perceive slot `10:00 - 10:30` as available, resulting in catastrophic double-booking.

### Architectural Solution
We employ a multi-layered concurrency defense utilizing **ACID Database Transactions** and **Atomic State Transitions**:

1. **Transactional Isolation**: All slot hold and booking operations execute inside `prisma.$transaction()` blocks.
2. **Deterministic Pre-Check**: Within the transaction, an immediate query inspects existing confirmed appointments and active holds for the compound tuple `(doctorId, slotDate, startTime)`.
3. **Atomic Write & Lock**: If free, the database inserts a `SlotHold` or `Appointment` in the same atomic operation.
4. **Collision Response**: Any competing transaction attempting to acquire the same slot fails the atomic check and receives an immediate HTTP `409 Conflict` response (`"Slot was just held by another patient. Please choose another time."`).

```
Patient A ──[POST /api/slots/hold]──► [ BEGIN TX ] ──► (Check Slot Free? YES) ──► [ Create Hold ] ──► [ COMMIT ] (200 OK)
Patient B ──[POST /api/slots/hold]──► [ BEGIN TX ] ──► (Check Slot Free? NO)  ──► [ ROLLBACK  ] ──► (409 Conflict)
```

---

## 2. 5-Minute Slot Hold Mechanism

### Lifecycle & Mechanics
To grant patients sufficient time to complete their symptom questionnaire without holding inventory indefinitely, we implement an ephemeral slot-locking mechanism with a 5-minute Time-To-Live (TTL):

1. **Acquisition**: When a patient clicks an available slot, a `SlotHold` record is created with `holdExpiresAt = NOW() + 5 minutes` and status `ACTIVE`.
2. **Client Countdown**: The UI establishes a 300-second synchronized timer.
3. **Atomic Conversion**: Upon symptom submission, the booking transaction converts `SlotHold.status` to `CONVERTED` and commits the `Appointment`.
4. **Automatic Expiration & Cleanup**:
   - **Lazy Invalidation**: Any availability query (`GET /api/slots`) checks `holdExpiresAt < NOW()` and lazily marks expired records as `EXPIRED`.
   - **Eager Background Sweeper**: A scheduled background worker (`lib/scheduler.ts`) sweeps active holds every 60 seconds, releasing stale slots back to the public pool.
5. **Idempotent Re-acquisition**: If the same authenticated patient re-clicks their held slot before expiration, the backend refreshes the TTL rather than throwing a collision error.

---

## 3. Doctor Leave & Automated Conflict Resolution

### Conflict Detection Engine
When a clinic administrator marks a doctor on leave for date range \([D_{start}, D_{end}]\):

1. **Atomic Conflict Scan**: The system queries all active bookings (`CONFIRMED`, `IN_PROGRESS`) for that `doctorId` within the date range.
2. **Cascade State Transition**:
   - All conflicting appointments transition immediately to `RESCHEDULE_REQUIRED`.
   - Any active temporary slot holds in the date window are transitioned to `RELEASED`.
   - The `DoctorLeave` record is persisted alongside an audit log of impacted appointments (`conflictDetails`).
3. **Automated Patient Notification Pipeline**:
   - For every affected patient, the system formats a priority notification email containing the doctor's name, cancellation reason, original reference code, and a signed priority 1-click reschedule link (`/patient/book?doctorId=...&rescheduleAptId=...`).
   - The reschedule URL bypasses normal queueing and pre-populates patient details for zero friction.

---

## 4. Notification Failure & Retry Architecture

### Fault-Tolerant Delivery Pipeline
Email notifications (booking confirmations, calendar syncs, emergency leave alerts, medication reminders) interact with external networks and third-party SMTP/API providers which may encounter transient outages.

```mermaid
flowchart LR
    Event[Booking / Leave / Meds] --> Dispatcher[Notification Engine]
    Dispatcher --> SMTP{External SMTP / Provider}
    SMTP -- Success --> LogSent[NotificationLog: SENT]
    SMTP -- Network/API Failure --> LogFail[NotificationLog: FAILED / QUEUED]
    LogFail --> Worker[Background Retry Worker]
    Worker --> Backoff{Retry Count < 3?}
    Backoff -- Yes --> SMTP
    Backoff -- No --> DeadLetter[Dead-Letter Manual Review]
```

1. **Idempotent Outbox Logging**: Every notification payload is persisted to `NotificationLog` with status (`SENT`, `QUEUED`, `FAILED`), `retryCount = 0`, and full HTML payload.
2. **Exponential Backoff Worker**: A cron scheduler scans for `status == 'FAILED'` with `retryCount < 3`. Retries execute with exponential backoff intervals (\(2^n \times 60\)s).
3. **Dead-Letter Logging**: Notifications failing all 3 retries transition to `FAILED` with captured error stack traces for administrator inspection in the live In-App Outbox Inspector.
4. **Graceful Offline Simulator**: In environments without live SMTP credentials, the dispatcher records messages to the live in-app outbox, allowing continuous functional validation.
