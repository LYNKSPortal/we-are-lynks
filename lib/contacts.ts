import { sql } from '@/lib/db';

type ContactInput = {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  source?: string;
};

export async function upsertContact({ name, email, phone, company, source }: ContactInput) {
  const existing = await sql`
    SELECT id, phone, company, message FROM contact_submissions
    WHERE LOWER(email) = LOWER(${email})
    LIMIT 1
  `;

  if (existing.length > 0) {
    const row = existing[0] as { id: number; phone: string | null; company: string | null; message: string };
    await sql`
      UPDATE contact_submissions SET
        name = ${name},
        phone = ${phone || row.phone},
        company = ${company || row.company}
      WHERE id = ${row.id}
    `;
    return;
  }

  await sql`
    INSERT INTO contact_submissions (name, email, phone, company, message, submitted_at, status)
    VALUES (${name}, ${email}, ${phone || null}, ${company || null}, ${source ? `Added via ${source}` : ''}, NOW(), 'new')
  `;
}
