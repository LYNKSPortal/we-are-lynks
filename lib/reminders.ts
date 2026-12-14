import { sql } from '@/lib/db';
import { sendMeetingReminderEmail } from '@/lib/email';

// Isle of Man keeps Europe/London time (GMT/BST).
function nowInIOM(): string {
  return new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Isle_of_Man' });
}

export async function sendDueMeetingReminders(): Promise<number> {
  const now = nowInIOM();

  const due = await sql`
    SELECT id, type, name, email, phone, platform, timezone, location_name, location_address,
           TO_CHAR(preferred_date, 'YYYY-MM-DD') AS preferred_date,
           TO_CHAR(preferred_time, 'HH24:MI') AS preferred_time
    FROM meeting_requests
    WHERE status = 'confirmed'
      AND reminder_sent_at IS NULL
      AND (preferred_date + preferred_time) - INTERVAL '2 hours' <= ${now}::timestamp
      AND (preferred_date + preferred_time) > ${now}::timestamp
  `;

  let sent = 0;
  for (const m of due as any[]) {
    try {
      await sendMeetingReminderEmail({
        name: m.name,
        email: m.email,
        phone: m.phone,
        type: m.type,
        platform: m.platform,
        timezone: m.timezone,
        locationName: m.location_name,
        locationAddress: m.location_address,
        preferredDate: m.preferred_date,
        preferredTime: m.preferred_time,
      });
      await sql`UPDATE meeting_requests SET reminder_sent_at = NOW() WHERE id = ${m.id}`;
      sent++;
    } catch (err) {
      console.error(`Failed to send reminder for meeting ${m.id}:`, err);
    }
  }
  return sent;
}
