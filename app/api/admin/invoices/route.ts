import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sql } from '@/lib/db';
import { sendDocumentEmail, sendInvoiceReminderEmail } from '@/lib/email';
import { fmtDate } from '@/lib/documentPreview';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const docType = searchParams.get('type');

    const invoices = docType
      ? await sql`
          SELECT id, doc_type, doc_number, client_name, client_email, client_phone, company, address,
                 issue_date::text AS issue_date, due_date::text AS due_date,
                 status, notes, items, created_at, updated_at
          FROM invoices WHERE doc_type = ${docType}
          ORDER BY invoices.issue_date DESC, id DESC
        `
      : await sql`
          SELECT id, doc_type, doc_number, client_name, client_email, client_phone, company, address,
                 issue_date::text AS issue_date, due_date::text AS due_date,
                 status, notes, items, created_at, updated_at
          FROM invoices ORDER BY issue_date DESC, id DESC
        `;

    return NextResponse.json({ data: invoices }, { status: 200 });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    return NextResponse.json(
      { error: 'Failed to fetch invoices' },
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
    const {
      docType, clientName, clientEmail, clientPhone, company, address,
      issueDate, dueDate, status, notes, items,
    } = body;

    if (!clientName || !issueDate || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Client name, issue date, and at least one item are required' },
        { status: 400 }
      );
    }
    if (body.sendEmail && !clientEmail) {
      return NextResponse.json({ error: 'Client email is required to send' }, { status: 400 });
    }

    const type = docType === 'quote' ? 'quote' : docType === 'proposal' ? 'proposal' : 'invoice';
    const prefix = type === 'quote' ? 'QUO' : type === 'proposal' ? 'PRO' : 'INV';

    // Continue the existing numeric sequence (e.g. INV-35640 -> INV-35641).
    // Only considers doc numbers whose suffix is purely numeric, so older
    // formats like INV-2026-0001 are ignored.
    const maxRows = await sql`
      SELECT COALESCE(MAX((regexp_replace(doc_number, ${'^' + prefix + '-'}, ''))::int), 0) AS max_num
      FROM invoices
      WHERE doc_number ~ ${'^' + prefix + '-[0-9]+$'}
    `;
    const docNumber = `${prefix}-${(Number(maxRows[0]?.max_num) || 0) + 1}`;

    const rows = await sql`
      INSERT INTO invoices (
        doc_type, doc_number, client_name, client_email, client_phone, company, address,
        issue_date, due_date, status, notes, items
      )
      VALUES (
        ${type}, ${docNumber}, ${clientName}, ${clientEmail || null}, ${clientPhone || null},
        ${company || null}, ${address || null}, ${issueDate}, ${dueDate || null},
        ${body.sendEmail ? 'sent' : status || 'draft'}, ${notes || ''}, ${JSON.stringify(items)}::jsonb
      )
      RETURNING id
    `;
    await sql`UPDATE invoices SET doc_number = ${docNumber} WHERE id = ${rows[0].id}`;

    let emailSent = false;
    let emailError: string | null = null;
    if (body.sendEmail) {
      try {
        await sendDocumentEmail({
          docType: type,
          docNumber,
          clientName,
          clientEmail,
          clientPhone,
          company,
          address,
          issueDate: fmtDate(issueDate),
          dueDate: dueDate ? fmtDate(dueDate) : null,
          items,
          notes,
        });
        emailSent = true;
      } catch (err) {
        console.error('Document email failed:', err);
        emailError = err instanceof Error ? err.message : 'Email failed to send';
        await sql`UPDATE invoices SET status = ${status || 'draft'} WHERE id = ${rows[0].id}`;
      }
    }
    return NextResponse.json({ message: 'Document created', id: rows[0].id, docNumber, emailSent, emailError }, { status: 201 });
  } catch (error) {
    console.error('Error creating invoice:', error);
    return NextResponse.json(
      { error: 'Failed to create document' },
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
    const {
      id, docType, clientName, clientEmail, clientPhone, company, address,
      issueDate, dueDate, status, notes, items, sendEmail,
    } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    if (body.action === 'reminder') {
      const docRows = await sql`
        SELECT doc_type, doc_number, client_name, client_email, client_phone, company, address,
               issue_date::text AS issue_date, due_date::text AS due_date, items, notes
        FROM invoices WHERE id = ${id}
      `;
      const doc = docRows[0];
      if (!doc) {
        return NextResponse.json({ error: 'Document not found' }, { status: 404 });
      }
      if (doc.doc_type !== 'invoice') {
        return NextResponse.json({ error: 'Reminders only apply to invoices' }, { status: 400 });
      }
      if (!doc.client_email) {
        return NextResponse.json({ error: 'Client email is required to send a reminder' }, { status: 400 });
      }
      try {
        await sendInvoiceReminderEmail({
          docNumber: doc.doc_number,
          clientName: doc.client_name,
          clientEmail: doc.client_email,
          clientPhone: doc.client_phone,
          company: doc.company,
          address: doc.address,
          issueDate: fmtDate(doc.issue_date),
          dueDate: doc.due_date ? fmtDate(doc.due_date) : null,
          items: doc.items || [],
          notes: doc.notes,
        });
        return NextResponse.json({ message: 'Reminder sent', reminderSent: true }, { status: 200 });
      } catch (err) {
        console.error('Reminder email failed:', err);
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Reminder failed to send', reminderSent: false },
          { status: 500 }
        );
      }
    }
    if (sendEmail && !clientEmail) {
      return NextResponse.json({ error: 'Client email is required to send' }, { status: 400 });
    }

    const type = docType === 'quote' ? 'quote' : docType === 'proposal' ? 'proposal' : 'invoice';
    const docRows = await sql`
      UPDATE invoices SET
        doc_type = ${type},
        client_name = ${clientName},
        client_email = ${clientEmail || null},
        client_phone = ${clientPhone || null},
        company = ${company || null},
        address = ${address || null},
        issue_date = ${issueDate},
        due_date = ${dueDate || null},
        status = ${sendEmail ? 'sent' : status || 'draft'},
        notes = ${notes || ''},
        items = ${JSON.stringify(items || [])}::jsonb,
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING doc_number
    `;

    let emailSent = false;
    let emailError: string | null = null;
    if (sendEmail) {
      try {
        await sendDocumentEmail({
          docType: type,
          docNumber: docRows[0]?.doc_number || '',
          clientName,
          clientEmail,
          clientPhone,
          company,
          address,
          issueDate: fmtDate(issueDate),
          dueDate: dueDate ? fmtDate(dueDate) : null,
          items: items || [],
          notes,
        });
        emailSent = true;
      } catch (err) {
        console.error('Document email failed:', err);
        emailError = err instanceof Error ? err.message : 'Email failed to send';
        await sql`UPDATE invoices SET status = ${status || 'draft'} WHERE id = ${id}`;
      }
    }
    return NextResponse.json({ message: 'Document updated', emailSent, emailError }, { status: 200 });
  } catch (error) {
    console.error('Error updating invoice:', error);
    return NextResponse.json(
      { error: 'Failed to update document' },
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

    await sql`DELETE FROM invoices WHERE id = ${id}`;

    return NextResponse.json({ message: 'Document deleted' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting invoice:', error);
    return NextResponse.json(
      { error: 'Failed to delete document' },
      { status: 500 }
    );
  }
}
