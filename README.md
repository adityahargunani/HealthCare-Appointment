# 🩺 HealthSync — Healthcare Appointment & Follow-up Manager

> A clinical appointment, AI triage, and medication follow-up platform with separate portals for **Patients**, **Doctors**, and **Clinic Administrators**. Features concurrency-safe 5-minute slot holding, automated doctor leave conflict resolution, AI pre-visit briefings and post-visit summaries, Google Calendar sync, and resilient email notification pipelines.

---

## 🌟 Key Features

1. **Role-Based Portals & Live Role Switcher**:
   - **Patient Portal**: Search specialists, live interactive slot availability, 5-minute atomic slot hold, symptom intake form, patient-friendly AI discharge summaries, medication adherence timeline, Google Calendar sync.
   - **Doctor Portal**: Daily schedule, pre-visit AI triage briefings (Urgency Badges: Low/Medium/High, Chief Complaint, 3 diagnostic questions), post-visit consultation notes & prescription builder, 1-click AI patient discharge generator.
   - **Admin Portal**: Doctor profile management (working hours, 30m slot duration, fees), leave management with automated conflict detection & patient notification dispatch, live Outbox Inspector.

2. **Concurrency Safety & Double-Booking Prevention**:
   - Atomic database transactions guarantee that simultaneous booking attempts are serialized safely.
   - Ephemeral **5-Minute Slot Hold** with live client countdown timer and background TTL sweeper.
   - Concurrency collision handling returning standard HTTP `409 Conflict`.

3. **Automated Doctor Leave Conflict Handling**:
   - When a doctor is marked on leave, the system scans for all overlapping appointments.
   - Conflicting bookings transition to `RESCHEDULE_REQUIRED`.
   - Priority reschedule email notifications are dispatched to affected patients with direct 1-click booking links.

4. **Resilient Clinical LLM Integration**:
   - **Pre-visit summary**: `"Analyse these symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor. Symptoms: <symptoms>"`
   - **Post-visit summary**: `"Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps: <notes>"`
   - **Intelligent Fallback Engine**: If Gemini LLM is offline or unconfigured, an intelligent clinical heuristic parser takes over, ensuring zero system disruption.

5. **Medication Reminders & Background Worker**:
   - Automatically parses doctor prescriptions into daily dose schedules (e.g., Morning 08:00 AM, Evening 08:00 PM).
   - Background worker evaluates active reminders, sends email alerts with 1-click "Mark as Taken" actions, and retries failed notifications with exponential backoff.

6. **Google Calendar & Email Integrations**:
   - Universal 1-click Google Calendar web event generator (`calendar.google.com/render?action=TEMPLATE...`).
   - RFC 5545 `.ics` file download for Apple Calendar, Outlook, and mobile devices.
   - Multi-transport email engine supporting real SMTP, Resend, SendGrid, and a built-in Live In-App Outbox Inspector.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm** or **pnpm** / **yarn**

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

| Variable | Description | Default |
| :--- | :--- | :--- |
| `DATABASE_URL` | SQLite or PostgreSQL connection string | `file:./dev.db` |
| `JWT_SECRET` | Secret key for signing session tokens | `healthcare-jwt-secret-key-...` |
| `NEXT_PUBLIC_APP_URL` | Application root URL | `http://localhost:3000` |
| `GEMINI_API_KEY` | *(Optional)* Google Gemini AI Studio API key | `""` (Uses Heuristic Fallback if blank) |
| `SMTP_HOST` | *(Optional)* Outgoing SMTP server hostname | `""` (Logged to in-app Outbox if blank) |
| `SMTP_PORT` | *(Optional)* SMTP server port | `587` |
| `SMTP_USER` / `PASS` | *(Optional)* SMTP credentials | `""` |
| `GOOGLE_CLIENT_ID` | *(Optional)* Google Calendar OAuth 2.0 Client ID | `""` (Web links & ICS work out of the box) |

### 3. Initialize Database & Seed Demo Data
```bash
# Push schema to SQLite database
npm run db:push

# Populate database with realistic doctors, patients, appointments, and prescriptions
npm run db:seed
```

### 4. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 👥 Demo Accounts (1-Click Switcher Available in UI)

| Role | Name / Specialisation | Email | Password |
| :--- | :--- | :--- | :--- |
| **Patient** | Johnathan Doe | `patient@healthsync.clinic` | `password123` |
| **Doctor (Cardiology)** | Dr. Sarah Jenkins | `dr.sarah@healthsync.clinic` | `password123` |
| **Doctor (Neurology)** | Dr. Rajesh Patel | `dr.rajesh@healthsync.clinic` | `password123` |
| **Doctor (Pediatrics)** | Dr. Emily Watson | `dr.emily@healthsync.clinic` | `password123` |
| **Admin** | Dr. Arthur Vance (Clinic Director) | `admin@healthsync.clinic` | `password123` |

*(You can also click any role at the top banner of the web application for instant role switching without typing credentials).*

---

## 🛠️ API Reference

### Authentication
- `POST /api/auth/login` — Authenticate with email/password; returns JWT and session cookie.
- `POST /api/auth/register` — Register a new patient account.
- `GET /api/auth/me` — Fetch currently authenticated user and profile.
- `POST /api/auth/demo-switch` — 1-click role switcher for evaluation and demoing.

### Doctors & Availability
- `GET /api/doctors` — List specialists with optional `?specialisation=` and `?search=` filters.
- `GET /api/doctors/[id]` — Fetch doctor profile, working hours, and clinic address.
- `GET /api/slots?doctorId=...&date=...` — Compute dynamic slot grid (Available, Held, Booked, On Leave).

### Slot Holds & Appointments
- `POST /api/slots/hold` — Atomically acquire a 5-minute hold on a slot. Returns `409 Conflict` on race collisions.
- `DELETE /api/slots/hold` — Manually release an active slot hold.
- `GET /api/appointments` — Fetch appointments scoped to the user's role (Patient, Doctor, or Admin).
- `POST /api/appointments` — Confirm booking, convert slot hold, execute LLM pre-visit analysis, generate Google Calendar link, and dispatch confirmation emails.
- `GET /api/appointments/[id]` — Fetch single appointment with AI pre/post summaries.
- `PATCH /api/appointments/[id]` — Update appointment status (Cancel, Reschedule).
- `POST /api/appointments/[id]/pre-summary` — Re-run or refresh AI pre-visit triage analysis.
- `POST /api/appointments/[id]/post-summary` — Doctor submits clinical notes & prescriptions; LLM creates patient-friendly summary and activates medication reminders.

### Medication Reminders
- `GET /api/reminders` — Fetch patient's active prescription schedules and dose history.
- `POST /api/reminders/[id]/taken` — Mark a scheduled dose as taken.

### Administration & Queue Management
- `GET /api/admin/doctors` — List all doctor records with schedule metrics.
- `POST /api/admin/doctors` — Create new doctor with custom working hours and slot durations.
- `PUT /api/admin/doctors` — Update doctor working hours, break times, and fees.
- `GET /api/admin/leaves` — List all doctor leaves.
- `POST /api/admin/leaves` — Record doctor leave, detect conflicting appointments, and auto-dispatch reschedule emails.
- `GET /api/admin/notifications` — View all outbound emails in the Live Outbox Inspector.
- `POST /api/admin/notifications` — Trigger immediate retry of failed notification queue.
- `GET /api/calendar/[id]/ics` — Download RFC 5545 standard `.ics` calendar invite.
- `POST /api/cron/trigger` — Execute background worker cycle (clean holds, send med reminders, retry emails).

---

## 🗄️ Database Schema Diagram

```mermaid
erDiagram
    User ||--o| DoctorProfile : "has profile"
    User ||--o{ Appointment : "patient books"
    User ||--o{ SlotHold : "holds slot"
    User ||--o{ MedicationReminder : "takes medications"

    DoctorProfile ||--o{ Appointment : "doctor attends"
    DoctorProfile ||--o{ DoctorLeave : "takes leave"
    DoctorProfile ||--o{ SlotHold : "has holds"

    Appointment ||--o| PreVisitSummary : "AI triage before visit"
    Appointment ||--o| PostVisitSummary : "AI summary after visit"
    Appointment ||--o{ MedicationReminder : "prescribes"
    Appointment ||--o{ NotificationLog : "generates notifications"

    MedicationReminder ||--o{ MedicationReminderLog : "tracks daily dose intake"
```

---

## 🤖 LLM Prompt Engineering & Resilience

### 1. Pre-Visit Triage Summary Prompt
```text
Analyse these symptoms and return: urgency level (Low / Medium / High), chief complaint, and three suggested questions for the doctor. Symptoms: <symptoms>
```
- **Output JSON Schema**:
  ```json
  {
    "urgencyLevel": "Low" | "Medium" | "High",
    "chiefComplaint": "Short description",
    "suggestedQuestions": ["Question 1", "Question 2", "Question 3"],
    "triageSummary": "Clinical summary"
  }
  ```

### 2. Post-Visit Summary & Prescription Prompt
```text
Convert these clinical notes into a patient-friendly summary with medication schedule and follow-up steps: <notes>
```
- **Output JSON Schema**:
  ```json
  {
    "patientFriendlySummary": "Clear plain-English overview",
    "followUpSteps": "1. Step 1\n2. Step 2",
    "medicationSchedule": [
      {
        "medicationName": "string",
        "dosage": "string",
        "frequency": "string",
        "durationDays": 7,
        "instructions": "string",
        "reminderTimes": ["08:00", "20:00"]
      }
    ]
  }
  ```

---

## 📅 Google Calendar Setup (OAuth 2.0)

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project and enable the **Google Calendar API**.
3. Navigate to **APIs & Services > Credentials** and create an **OAuth 2.0 Client ID** (Web application).
4. Set the Authorized Redirect URI to: `http://localhost:3000/api/auth/google/callback`.
5. Copy the Client ID and Client Secret into your `.env` file:
   ```env
   GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   ```
> **Note**: Even without API credentials, universal 1-click Google Calendar web links (`https://calendar.google.com/calendar/render?...`) and downloadable RFC 5545 `.ics` files work instantly out of the box!

---

## 🚢 Production Deployment

### Docker Deployment
```bash
# Build and start container
docker build -t healthsync-app .
docker run -p 3000:3000 healthsync-app
```

### Vercel / Render / Railway
1. Push repository to GitHub / GitLab.
2. Link repository to [Vercel](https://vercel.com) or [Render](https://render.com).
3. Set Environment Variables (`DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`).
4. Build command: `npm run build` | Start command: `npm start`.

---

## 📦 Automated Export Script

To package the complete source code into a clean, deployable `.zip` archive:
```bash
bash scripts/export-zip.sh
```
The output archive is generated as `healthcare-appointment-manager.zip`.
