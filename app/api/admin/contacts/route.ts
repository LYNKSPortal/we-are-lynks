import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sql } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const contacts = await sql`
      SELECT id, name, first_name, last_name, email, phone, company, trade_name, business_type, company_type, address, emails, phones, websites, message, submitted_at, status
      FROM contact_submissions
      ORDER BY name ASC
    `;

    return NextResponse.json({ data: contacts }, { status: 200 });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch contacts' },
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
    const { name, first_name, last_name, email, phone, company, trade_name, business_type, company_type, address, message, websites } = body;
    const fullName = name || [first_name, last_name].filter(Boolean).join(' ');

    if (!fullName || !email) {
      return NextResponse.json({ error: 'Name and email are required' }, { status: 400 });
    }

    const rows = await sql`
      INSERT INTO contact_submissions (name, first_name, last_name, email, phone, company, trade_name, business_type, company_type, address, emails, phones, websites, message, submitted_at, status)
      VALUES (${fullName}, ${first_name || null}, ${last_name || null}, ${email}, ${phone || null}, ${company || null}, ${trade_name || null}, ${business_type || null}, ${company_type || null}, ${address || null}, ${[email]}, ${phone ? [phone] : []}, ${websites || []}, ${message || ''}, NOW(), 'new')
      RETURNING id
    `;

    return NextResponse.json({ message: 'Contact created', id: rows[0].id }, { status: 201 });
  } catch (error) {
    console.error('Error creating contact:', error);
    return NextResponse.json(
      { error: 'Failed to create contact' },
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
    const { id, name, first_name, last_name, email, phone, company, trade_name, business_type, company_type, address, emails, phones, websites, message, status } = body;
    const fullName = name || [first_name, last_name].filter(Boolean).join(' ');

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    await sql`
      UPDATE contact_submissions SET
        name = ${fullName},
        first_name = ${first_name || null},
        last_name = ${last_name || null},
        email = ${email},
        phone = ${phone || null},
        company = ${company || null},
        trade_name = ${trade_name || null},
        business_type = ${business_type || null},
        company_type = ${company_type || null},
        address = ${address || null},
        emails = ${emails || [email]},
        phones = ${phones || (phone ? [phone] : [])},
        websites = ${websites || []},
        message = ${message || ''},
        status = ${status || 'new'}
      WHERE id = ${id}
    `;

    return NextResponse.json({ message: 'Contact updated successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error updating contact:', error);
    return NextResponse.json(
      { error: 'Failed to update contact' },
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

    await sql`DELETE FROM contact_submissions WHERE id = ${id}`;

    return NextResponse.json({ message: 'Contact deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting contact:', error);
    return NextResponse.json(
      { error: 'Failed to delete contact' },
      { status: 500 }
    );
  }
}
