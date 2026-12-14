import { sql } from '@/lib/db';

type ContactInput = {
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  source?: string;
};

const digits = (s: string) => s.replace(/\D/g, '');

export async function upsertContact({ name, email, phone, company, source }: ContactInput) {
  // One contact per person: match on email, or on phone when it differs.
  const phoneDigits = phone ? digits(phone) : '';
  const existing = await sql`
    SELECT id, name, email, phone, company, address, emails, phones
    FROM contact_submissions
    WHERE LOWER(email) = LOWER(${email})
       OR (${phoneDigits} <> '' AND ${phoneDigits} = ANY(SELECT regexp_replace(p, '\\D', '', 'g') FROM unnest(phones) AS p))
       OR (${phoneDigits} <> '' AND regexp_replace(COALESCE(phone, ''), '\\D', '', 'g') = ${phoneDigits})
    LIMIT 1
  `;

  if (existing.length > 0) {
    const row = existing[0] as {
      id: number; name: string; email: string; phone: string | null;
      company: string | null; address: string | null;
      emails: string[]; phones: string[];
    };
    const phones = row.phones || [];
    if (phone && !phones.includes(phone)) phones.push(phone);
    const emails = row.emails || [];
    if (!emails.map((e) => e.toLowerCase()).includes(email.toLowerCase())) emails.push(email);

    await sql`
      UPDATE contact_submissions SET
        name = ${name},
        company = ${company || row.company},
        emails = ${emails},
        phones = ${phones},
        phone = ${phone || row.phone}
      WHERE id = ${row.id}
    `;
    return;
  }

  await sql`
    INSERT INTO contact_submissions (name, email, phone, company, emails, phones, message, submitted_at, status)
    VALUES (${name}, ${email}, ${phone || null}, ${company || null},
            ${[email]}, ${phone ? [phone] : []},
            ${source ? `Added via ${source}` : ''}, NOW(), 'new')
  `;
}

export async function logQuery({ type, name, email, phone, company, payload }: {
  type: string;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  payload: Record<string, string>;
}) {
  await sql`
    INSERT INTO queries (type, name, email, phone, company, payload, submitted_at, status)
    VALUES (${type}, ${name}, ${email}, ${phone || null}, ${company || null}, ${JSON.stringify(payload)}, NOW(), 'new')
  `;
}
