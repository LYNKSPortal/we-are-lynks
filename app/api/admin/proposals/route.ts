import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sql } from '@/lib/db';
import { sendProposalEmail } from '@/lib/email';
import { fmtDate } from '@/lib/documentPreview';

async function nextProposalNumber(): Promise<string> {
  const rows = await sql`
    SELECT COALESCE(MAX((regexp_replace(proposal_number, '^PRO-', ''))::int), 0) AS max_num
    FROM proposals
    WHERE proposal_number ~ '^PRO-[0-9]+$'
  `;
  return `PRO-${(Number(rows[0]?.max_num) || 0) + 1}`;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rows = await sql`
      SELECT id, proposal_number, title, contact_id, client_name, client_email, client_phone,
             company, address, body, issue_date::text AS issue_date, valid_until::text AS valid_until,
             status, created_at, updated_at
      FROM proposals ORDER BY created_at DESC, id DESC
    `;
    return NextResponse.json({ data: rows }, { status: 200 });
  } catch (error) {
    console.error('Error fetching proposals:', error);
    return NextResponse.json({ error: 'Failed to fetch proposals' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { title, contactId, clientName, clientEmail, clientPhone, company, address, bodyText, issueDate, validUntil, sendEmail } = body;

    if (!clientName) {
      return NextResponse.json({ error: 'Client name is required' }, { status: 400 });
    }
    if (sendEmail && !clientEmail) {
      return NextResponse.json({ error: 'Client email is required to send' }, { status: 400 });
    }

    const proposalNumber = await nextProposalNumber();
    const rows = await sql`
      INSERT INTO proposals (proposal_number, contact_id, title, client_name, client_email, client_phone, company, address, body, issue_date, valid_until, status)
      VALUES (${proposalNumber}, ${contactId ?? null}, ${title || ''}, ${clientName}, ${clientEmail || null}, ${clientPhone || null},
              ${company || null}, ${address || null}, ${bodyText || ''}, ${issueDate || null}, ${validUntil || null}, ${sendEmail ? 'sent' : 'draft'})
      RETURNING id, proposal_number
    `;

    let emailSent = false;
    if (sendEmail) {
      await sendProposalEmail({
        number: proposalNumber,
        title: title || 'Proposal',
        clientName,
        clientEmail,
        issueDate: fmtDate(issueDate),
        validUntil: validUntil ? fmtDate(validUntil) : null,
        body: bodyText || '',
      });
      emailSent = true;
    }
    return NextResponse.json({ message: 'Proposal created', id: rows[0].id, proposalNumber, emailSent }, { status: 201 });
  } catch (error) {
    console.error('Error creating proposal:', error);
    return NextResponse.json({ error: 'Failed to create proposal' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, title, contactId, clientName, clientEmail, clientPhone, company, address, bodyText, issueDate, validUntil, status, sendEmail } = body;
    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }
    if (sendEmail && !clientEmail) {
      return NextResponse.json({ error: 'Client email is required to send' }, { status: 400 });
    }

    const allowed = ['draft', 'sent', 'accepted', 'declined', 'expired'];
    const nextStatus = sendEmail ? 'sent' : allowed.includes(status) ? status : 'draft';
    const rows = await sql`
      UPDATE proposals SET
        title = ${title ?? ''}, contact_id = ${contactId ?? null}, client_name = ${clientName},
        client_email = ${clientEmail || null}, client_phone = ${clientPhone || null},
        company = ${company || null}, address = ${address || null}, body = ${bodyText || ''},
        issue_date = ${issueDate || null}, valid_until = ${validUntil || null},
        status = ${nextStatus},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING proposal_number
    `;

    let emailSent = false;
    if (sendEmail) {
      await sendProposalEmail({
        number: rows[0]?.proposal_number || '',
        title: title || 'Proposal',
        clientName,
        clientEmail,
        issueDate: fmtDate(issueDate),
        validUntil: validUntil ? fmtDate(validUntil) : null,
        body: bodyText || '',
      });
      emailSent = true;
    }
    return NextResponse.json({ message: 'Proposal updated', emailSent }, { status: 200 });
  } catch (error) {
    console.error('Error updating proposal:', error);
    return NextResponse.json({ error: 'Failed to update proposal' }, { status: 500 });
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

    await sql`DELETE FROM proposals WHERE id = ${Number(id)}`;
    return NextResponse.json({ message: 'Proposal deleted' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting proposal:', error);
    return NextResponse.json({ error: 'Failed to delete proposal' }, { status: 500 });
  }
}
