import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sql } from '@/lib/db';

async function syncLeadToContact(lead: {
  name: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
}) {
  const { name, email, phone, company } = lead;
  if (!name) return;

  const existing = email
    ? await sql`SELECT id, phones FROM contact_submissions WHERE LOWER(email) = LOWER(${email}) LIMIT 1`
    : await sql`SELECT id, phones FROM contact_submissions WHERE LOWER(name) = LOWER(${name}) LIMIT 1`;

  if (existing.length === 0) {
    if (!email) return;
    const spaceIdx = name.indexOf(' ');
    await sql`
      INSERT INTO contact_submissions (name, first_name, last_name, email, phone, company, emails, phones, message, submitted_at, status)
      VALUES (
        ${name},
        ${spaceIdx === -1 ? name : name.slice(0, spaceIdx)},
        ${spaceIdx === -1 ? null : name.slice(spaceIdx + 1).trim()},
        ${email},
        ${phone || null},
        ${company || null},
        ${[email]},
        ${phone ? [phone] : []},
        'Added from Leads',
        NOW(),
        'new'
      )
    `;
  } else {
    const contact = existing[0];
    const phones: string[] = contact.phones || [];
    if (phone && !phones.includes(phone)) phones.push(phone);
    await sql`
      UPDATE contact_submissions SET
        name = ${name},
        phone = ${phone || null},
        company = ${company || null},
        phones = ${phones}
      WHERE id = ${contact.id}
    `;
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const leads = await sql`
      SELECT id, name, email, phone, company, service_interest, source, status,
             emails, phones, addresses, socials,
             estimated_value, next_follow_up, notes, created_at, updated_at
      FROM leads
      ORDER BY created_at DESC
    `;

    return NextResponse.json({ data: leads }, { status: 200 });
  } catch (error) {
    console.error('Error fetching leads:', error);
    return NextResponse.json({ error: 'Failed to fetch leads' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, email, phone, company, service_interest, source, status, estimated_value, next_follow_up, notes, emails, phones, addresses, socials } = body;

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const emailList = emails?.length ? emails : email ? [email] : [];
    const phoneList = phones?.length ? phones : phone ? [phone] : [];

    const rows = await sql`
      INSERT INTO leads (name, email, phone, company, service_interest, source, status, estimated_value, next_follow_up, notes, emails, phones, addresses, socials)
      VALUES (${name}, ${email || emailList[0] || null}, ${phone || phoneList[0] || null}, ${company || null}, ${service_interest || null}, ${source || null}, ${status || 'new'}, ${estimated_value || null}, ${next_follow_up || null}, ${notes || null}, ${emailList}, ${phoneList}, ${addresses || []}, ${JSON.stringify(socials || [])})
      RETURNING id
    `;

    await syncLeadToContact({ name, email: email || emailList[0], phone: phone || phoneList[0], company });

    return NextResponse.json({ message: 'Lead created', id: rows[0].id }, { status: 201 });
  } catch (error) {
    console.error('Error creating lead:', error);
    return NextResponse.json({ error: 'Failed to create lead' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, name, email, phone, company, service_interest, source, status, estimated_value, next_follow_up, notes, emails, phones, addresses, socials } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    const emailList = emails?.length ? emails : email ? [email] : [];
    const phoneList = phones?.length ? phones : phone ? [phone] : [];

    await sql`
      UPDATE leads SET
        name = ${name},
        email = ${email || emailList[0] || null},
        phone = ${phone || phoneList[0] || null},
        company = ${company || null},
        service_interest = ${service_interest || null},
        source = ${source || null},
        status = ${status || 'new'},
        estimated_value = ${estimated_value || null},
        next_follow_up = ${next_follow_up || null},
        notes = ${notes || null},
        emails = ${emailList},
        phones = ${phoneList},
        addresses = ${addresses || []},
        socials = ${JSON.stringify(socials || [])},
        updated_at = NOW()
      WHERE id = ${id}
    `;

    await syncLeadToContact({ name, email: email || emailList[0], phone: phone || phoneList[0], company });

    return NextResponse.json({ message: 'Lead updated successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error updating lead:', error);
    return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 });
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

    await sql`DELETE FROM leads WHERE id = ${id}`;

    return NextResponse.json({ message: 'Lead deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting lead:', error);
    return NextResponse.json({ error: 'Failed to delete lead' }, { status: 500 });
  }
}
