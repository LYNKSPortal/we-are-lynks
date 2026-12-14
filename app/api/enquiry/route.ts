import { NextResponse } from 'next/server';
import { sendWebsiteFormEmail } from '@/lib/email';
import { upsertContact } from '@/lib/contacts';

const forms = {
  contact: {
    subject: 'Contact message',
    required: ['name', 'email', 'service', 'message'],
    fields: { name: 'Name', email: 'Email', company: 'Company', service: 'Service', message: 'Message' },
  },
  quote: {
    subject: 'Quote request',
    required: ['name', 'email', 'service', 'budget', 'timeline', 'message'],
    fields: { name: 'Name', email: 'Email', phone: 'Phone', company: 'Company', service: 'Service', budget: 'Budget', timeline: 'Timeline', message: 'Project description' },
  },
  online: {
    subject: 'Online meeting request',
    required: ['name', 'email', 'phone', 'preferredDate', 'preferredTime', 'platform'],
    fields: { name: 'Name', email: 'Email', phone: 'Phone', preferredDate: 'Preferred date', preferredTime: 'Preferred time', platform: 'Platform', message: 'Message' },
  },
  callback: {
    subject: 'Callback request',
    required: ['name', 'email', 'phone', 'preferredDate', 'preferredTime', 'timezone'],
    fields: { name: 'Name', email: 'Email', phone: 'Phone', preferredDate: 'Preferred date', preferredTime: 'Preferred time', timezone: 'Timezone', message: 'Message' },
  },
};

export async function POST(request: Request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || typeof body.type !== 'string' || !Object.hasOwn(forms, body.type)) {
    return NextResponse.json({ error: 'Invalid form type' }, { status: 400 });
  }

  const form = forms[body.type as keyof typeof forms];
  const fields: Record<string, string> = {};
  for (const [key, label] of Object.entries(form.fields)) {
    const value = body[key];
    if ((value !== undefined && typeof value !== 'string') || (typeof value === 'string' && value.length > (key === 'message' ? 10000 : 300))) {
      return NextResponse.json({ error: 'Invalid or overly long form field' }, { status: 400 });
    }
    fields[label] = typeof value === 'string' ? value.trim() : '';
  }

  if (form.required.some((key) => typeof body[key] !== 'string' || !body[key].trim()) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.Email)) {
    return NextResponse.json({ error: 'Please fill in all required fields with a valid email address' }, { status: 400 });
  }

  try {
    try {
      await upsertContact({
        name: fields.Name,
        email: fields.Email,
        phone: fields.Phone || null,
        company: fields.Company || null,
        source: `${form.subject.toLowerCase()} form`,
      });
    } catch (err) {
      console.error('Contact upsert failed:', err);
    }
    await sendWebsiteFormEmail(form.subject, fields.Email, fields);
    return NextResponse.json({ message: 'Your request has been sent successfully. We will be in touch shortly.' });
  } catch (err) {
    console.error('Enquiry email failed:', err);
    return NextResponse.json({ error: 'Unable to send your request. Please try again or email support@wearelynks.com.' }, { status: 502 });
  }
}
