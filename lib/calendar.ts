import ical, { ICalCalendarMethod } from 'ical-generator'
import { google } from 'googleapis'

export interface CalendarEventDetails {
  appointmentId: string
  referenceCode: string
  title: string
  description: string
  location: string
  startDateTime: Date
  endDateTime: Date
  patientName: string
  patientEmail: string
  doctorName: string
  doctorEmail: string
}

/**
 * Generates direct Google Calendar Web URL (Universal 1-click add)
 */
export function generateGoogleCalendarUrl(details: CalendarEventDetails): string {
  const pad = (n: number) => n.toString().padStart(2, '0')
  
  const formatDateUtc = (date: Date) => {
    return (
      date.getUTCFullYear().toString() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      'T' +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      'Z'
    )
  }

  const startUtc = formatDateUtc(details.startDateTime)
  const endUtc = formatDateUtc(details.endDateTime)

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: details.title,
    dates: `${startUtc}/${endUtc}`,
    details: details.description,
    location: details.location,
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/**
 * Generates an RFC 5545 standard .ics file string
 */
export function generateIcsCalendar(details: CalendarEventDetails): string {
  const calendar = ical({
    name: 'HealthSync Clinic Appointments',
    method: ICalCalendarMethod.REQUEST,
  })

  calendar.createEvent({
    id: `apt-${details.appointmentId}@healthsync.clinic`,
    start: details.startDateTime,
    end: details.endDateTime,
    summary: details.title,
    description: details.description,
    location: details.location,
    organizer: {
      name: 'HealthSync Clinic',
      email: 'appointments@healthsync.clinic',
    },
    attendees: [
      {
        name: details.patientName,
        email: details.patientEmail,
        rsvp: true,
      },
      {
        name: details.doctorName,
        email: details.doctorEmail,
        rsvp: true,
      },
    ],
  })

  return calendar.toString()
}

/**
 * Creates Google Calendar event via Google Calendar API OAuth2
 */
export async function createGoogleCalendarEvent(
  details: CalendarEventDetails,
  accessToken?: string
): Promise<{ eventId?: string; htmlLink?: string }> {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const redirectUri = process.env.GOOGLE_REDIRECT_URI

  // If OAuth tokens are configured
  if (clientId && clientSecret && accessToken) {
    try {
      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri)
      oauth2Client.setCredentials({ access_token: accessToken })

      const calendar = google.calendar({ version: 'v3', auth: oauth2Client })

      const res = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: {
          summary: details.title,
          description: details.description,
          location: details.location,
          start: {
            dateTime: details.startDateTime.toISOString(),
          },
          end: {
            dateTime: details.endDateTime.toISOString(),
          },
          attendees: [
            { email: details.patientEmail, displayName: details.patientName },
            { email: details.doctorEmail, displayName: details.doctorName },
          ],
          reminders: {
            useDefault: false,
            overrides: [
              { method: 'email', minutes: 24 * 60 },
              { method: 'popup', minutes: 30 },
            ],
          },
        },
      })

      return {
        eventId: res.data.id || undefined,
        htmlLink: res.data.htmlLink || undefined,
      }
    } catch (err) {
      console.warn('Google Calendar API event creation failed, falling back to direct URL generator:', err)
    }
  }

  // Fallback to direct web link
  const directLink = generateGoogleCalendarUrl(details)
  return {
    eventId: `local-${details.appointmentId}`,
    htmlLink: directLink,
  }
}

/**
 * Deletes / cancels Google Calendar event
 */
export async function deleteGoogleCalendarEvent(
  eventId: string,
  accessToken?: string
): Promise<boolean> {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const redirectUri = process.env.GOOGLE_REDIRECT_URI

  if (clientId && clientSecret && accessToken && eventId && !eventId.startsWith('local-')) {
    try {
      const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri)
      oauth2Client.setCredentials({ access_token: accessToken })
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client })
      await calendar.events.delete({
        calendarId: 'primary',
        eventId,
      })
      return true
    } catch (err) {
      console.warn('Google Calendar API event deletion failed:', err)
    }
  }
  return false
}
