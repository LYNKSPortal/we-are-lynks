import { NextRequest, NextResponse } from 'next/server';
import { sendDueMeetingReminders } from '@/lib/reminders';

export async function GET(request: NextRequest) {
  // If CRON_SECRET is configured, require Vercel's cron bearer token
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const sent = await sendDueMeetingReminders();
    return NextResponse.json({ sent });
  } catch (error) {
    console.error('Meeting reminders job failed:', error);
    return NextResponse.json({ error: 'Reminders job failed' }, { status: 500 });
  }
}
