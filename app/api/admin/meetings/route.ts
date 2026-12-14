import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sql } from '@/lib/db';
import { sendMeetingConfirmationEmail } from '@/lib/email';
import { upsertContact, logQuery } from '@/lib/contacts';
import { sendDueMeetingReminders } from '@/lib/reminders';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Belt-and-braces fallback: the Vercel cron hits the same check, but
    // opening the meetings dashboard also fires any reminders that are due.
    sendDueMeetingReminders().catch((err) => console.error('Reminder check failed:', err));

    const meetings = await sql`
      SELECT id, type, name, email, phone, platform, timezone, location_name, location_address,
             preferred_date, preferred_time, message, status, created_at
      FROM meeting_requests
      ORDER BY preferred_date ASC, preferred_time ASC
    `;

    return NextResponse.json({ data: meetings }, { status: 200 });
  } catch (error) {
    console.error('Error fetching meetings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch meetings' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { type, name, email, phone, platform, timezone, locationName, locationAddress, preferredDate, preferredTime, message, sendEmail } = body;

    if (!type || !name || !email || !phone || !preferredDate || !preferredTime) {
      return NextResponse.json(
        { error: 'Type, name, email, phone, date, and time are required' },
        { status: 400 }
      );
    }

    await sql`
      INSERT INTO meeting_requests (
        type, name, email, phone, platform, timezone, location_name, location_address, preferred_date, preferred_time, message, status, created_at
      )
      VALUES (
        ${type}, ${name}, ${email}, ${phone}, ${platform || null}, ${timezone || null},
        ${locationName || null}, ${locationAddress || null},
        ${preferredDate}, ${preferredTime}, ${message || ''}, 'confirmed', NOW()
      )
    `;

    await upsertContact({ name, email, phone, source: 'meeting booking' });
    await logQuery({
      type: `meeting-${type}`,
      name, email, phone,
      payload: {
        Type: type, Platform: platform || '', Timezone: timezone || '',
        Location: [locationName, locationAddress].filter(Boolean).join(', '),
        'Preferred date': preferredDate, 'Preferred time': preferredTime, Message: message || '',
      },
    });

    if (sendEmail) {
      await sendMeetingConfirmationEmail({
        name, email, phone, type, platform, timezone, locationName, locationAddress, preferredDate, preferredTime, message,
      });
    }

    return NextResponse.json({ message: 'Meeting booked successfully' }, { status: 201 });
  } catch (error) {
    console.error('Error creating meeting:', error);
    return NextResponse.json(
      { error: 'Failed to book meeting' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, name, email, phone, platform, timezone, locationName, locationAddress, preferredDate, preferredTime, message, status, type, sendEmail } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await sql`
      UPDATE meeting_requests SET
        type = ${type},
        name = ${name},
        email = ${email},
        phone = ${phone},
        platform = ${platform || null},
        timezone = ${timezone || null},
        location_name = ${locationName || null},
        location_address = ${locationAddress || null},
        preferred_date = ${preferredDate},
        preferred_time = ${preferredTime},
        message = ${message || ''},
        status = ${status}
      WHERE id = ${id}
    `;

    if (name && email) {
      await upsertContact({ name, email, phone, source: 'meeting booking' });
    }

    if (sendEmail && status === 'confirmed') {
      await sendMeetingConfirmationEmail({
        name, email, phone, type, platform, timezone, locationName, locationAddress, preferredDate, preferredTime, message,
      });
    }

    return NextResponse.json({ message: 'Meeting updated successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error updating meeting:', error);
    return NextResponse.json(
      { error: 'Failed to update meeting' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await sql`DELETE FROM meeting_requests WHERE id = ${id}`;

    return NextResponse.json({ message: 'Meeting deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting meeting:', error);
    return NextResponse.json(
      { error: 'Failed to delete meeting' },
      { status: 500 }
    );
  }
}
