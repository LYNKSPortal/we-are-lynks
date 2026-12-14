import { NextRequest, NextResponse } from 'next/server';
import { sendWebsiteFormEmail, sendSubmissionAutoReply } from '@/lib/email';
import { upsertContact, logQuery } from '@/lib/contacts';
import { sql } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email } = body;

    // Validate input
    if (typeof name !== 'string' || !name.trim() || name.length > 300 || typeof email !== 'string' || !email.trim() || email.length > 300) {
      return NextResponse.json(
        { error: 'Name and email are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Store the subscriber; re-activates if they resubscribe
    await sql`
      INSERT INTO newsletter_subscribers (name, email, subscribed_at, is_active)
      VALUES (${name.trim()}, ${email.trim()}, NOW(), true)
      ON CONFLICT (email) DO UPDATE SET name = ${name.trim()}, is_active = true
    `;
    await logQuery({
      type: 'newsletter',
      name: name.trim(),
      email: email.trim(),
      payload: { Name: name.trim(), Email: email.trim() },
    }).catch((err) => console.error('Query log failed:', err));
    await upsertContact({ name: name.trim(), email: email.trim(), source: 'newsletter sign-up' }).catch((err) =>
      console.error('Contact upsert failed:', err)
    );
    sendSubmissionAutoReply({ name: name.trim(), email: email.trim(), kind: 'newsletter' }).catch((err) =>
      console.error('Auto-reply failed:', err)
    );

    // Notification email is best-effort — the subscription is already stored
    sendWebsiteFormEmail('Newsletter sign-up', email.trim(), {
      Name: name.trim(),
      Email: email.trim(),
    }).catch((err) => console.error('Newsletter notification email failed:', err));

    return NextResponse.json(
      { message: 'Successfully subscribed to newsletter!' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Newsletter subscription error:', error);
    return NextResponse.json(
      { error: 'Failed to subscribe. Please try again later.' },
      { status: 500 }
    );
  }
}
