import { BUSINESS_TIME_ZONE, calendarDay, rateSuffix } from '@/lib/booking/pricing'
import { newYorkTime } from '@/lib/booking/calendar'

// Base email template wrapper
export function createEmailTemplate(content: string, title: string): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb; border-radius: 10px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; margin-bottom: 20px;">
        <h1 style="color: white; margin: 0; font-size: 24px; text-align: center;">${title}</h1>
      </div>
      
      <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        ${content}
        
        <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center;">
          <p style="margin: 0; color: #9ca3af; font-size: 14px;">
            Best regards,<br>
            <strong>The Borkin Industries Team</strong>
          </p>
        </div>
      </div>
    </div>
  `
}

const inNewYork = (options: Intl.DateTimeFormatOptions) => (value: string | number) =>
  new Date(value).toLocaleString('en-US', { timeZone: BUSINESS_TIME_ZONE, ...options })
const dayText = inNewYork({ weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
const clockText = inNewYork({ hour: 'numeric', minute: '2-digit', hour12: true })

/** When a message was sent, in New York time. */
export const formatSentTime = inNewYork({ dateStyle: 'medium', timeStyle: 'short' })

/** A visit's dates and times, in New York time. A bare date takes the booked time, or shows none. */
export function formatBookingDateRange(booking: {
  startDate: string
  endDate: string
  time?: { startTime?: string; endTime?: string }
}): string {
  if (!calendarDay(booking.startDate || '') || !calendarDay(booking.endDate || '')) return 'Date not set'
  const side = (value: string, time?: string) => {
    const bare = /^\d{4}-\d{2}-\d{2}$/.test(value)
    const at = bare || time ? newYorkTime(calendarDay(value), time || '12:00') : value
    return { day: dayText(at), clock: bare && !time ? '' : clockText(at) }
  }
  const start = side(booking.startDate, booking.time?.startTime)
  const end = side(booking.endDate, booking.time?.endTime)
  if (start.day === end.day) return start.clock && end.clock ? `${start.day} from ${start.clock} to ${end.clock}` : start.day
  const full = (s: typeof start) => (s.clock ? `${s.day} at ${s.clock}` : s.day)
  return `${full(start)} to ${full(end)}`
}

// Helper function to format services list
export function formatServicesList(services: Array<{ name: string; price: number; paymentType: 'one_time' | 'daily'; unit?: 'night' }>): string {
  return services.map(service => {
    const price = `$${(service.price / 100).toFixed(2)}`
    const frequency = rateSuffix(service)
    return `<li style="margin: 5px 0; color: #374151;">${service.name} - ${price}${frequency}</li>`
  }).join('')
} 