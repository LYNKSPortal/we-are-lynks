import { Resend } from 'resend';

// Created lazily so importing this module doesn't throw during Next.js's
// build-time page data collection in environments where RESEND_API_KEY
// isn't set yet.
let resend: Resend | null = null;

function getResend(): Resend {
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

const fromEmail = process.env.RESEND_FROM_EMAIL || 'We Are LYNKS Admin <support@wearelynks.com>';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function sendWebsiteFormEmail(subject: string, replyTo: string, fields: Record<string, string>) {
  const entries = Object.entries(fields);
  const rows = entries
    .map(([label, value], i) => {
      const border = i < entries.length - 1 ? ' border-bottom: 1px solid #2a3040;' : '';
      return `<tr>
        <td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;${border} vertical-align: top; white-space: nowrap;">${esc(label)}</td>
        <td style="padding: 12px 16px; color: #e5e7eb;${border} white-space: pre-wrap;">${esc(value || 'Not provided')}</td>
      </tr>`;
    })
    .join('');

  const { data, error } = await getResend().emails.send({
    from: fromEmail,
    to: 'support@wearelynks.com',
    replyTo,
    subject: `We Are LYNKS website: ${subject}`,
    text: entries.map(([label, value]) => `${label}: ${value || 'Not provided'}`).join('\n\n'),
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">${esc(subject)}</h2>
        <p style="margin: 0; color: #9ca3af;">New submission from the website. Hit reply to respond to the sender directly.</p>
        <table style="border-collapse: collapse; width: 100%; margin: 20px 0; background-color: #0c0f17; border-radius: 12px;">
          ${rows}
        </table>
    `),
  });

  if (error || !data?.id) {
    throw new Error(`Form email delivery failed: ${JSON.stringify(error)}`);
  }
}

const LYNKS_LOGO_URL = 'https://www.wearelynks.com/new-logo.png';

function brandedEmailShell(content: string) {
  return `<!DOCTYPE html>
<html><body style="margin: 0; padding: 0; background-color: #0c0f17;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#0c0f17" style="background-color: #0c0f17;">
      <tr>
        <td align="center" bgcolor="#0c0f17" style="padding: 40px 16px; font-family: 'Helvetica Neue', Arial, sans-serif;">
          <table role="presentation" width="800" cellpadding="0" cellspacing="0" border="0" bgcolor="#151924" style="max-width: 800px; width: 100%; background-color: #151924; border: 1px solid #2a3040; border-radius: 16px;">
            <tr>
              <td bgcolor="#0c0f17" style="background-color: #0c0f17; padding: 28px 32px; border-bottom: 1px solid #2a3040; border-radius: 16px 16px 0 0;">
                <img src="${LYNKS_LOGO_URL}" alt="We Are LYNKS" width="250" style="display: block; height: auto;" />
              </td>
            </tr>
            <tr>
              <td bgcolor="#151924" style="background-color: #151924; padding: 32px; color: #e5e7eb;">
                ${content}
              </td>
            </tr>
            <tr>
              <td bgcolor="#151924" style="background-color: #151924; padding: 20px 32px; border-top: 1px solid #2a3040; color: #6b7280; font-size: 12px; border-radius: 0 0 16px 16px;">
                We Are LYNKS &middot; <a href="mailto:support@wearelynks.com" style="color: #dbf72c; text-decoration: none;">support@wearelynks.com</a>
              </td>
            </tr>
          </table>
          <table role="presentation" width="800" cellpadding="0" cellspacing="0" border="0" style="max-width: 800px; width: 100%;">
            <tr>
              <td bgcolor="#0c0f17" align="center" style="background-color: #0c0f17; padding: 16px 8px 0; color: #4b5563; font-size: 11px; line-height: 1.6;">
                &copy; 2026 We Are LYNKS. All rights reserved. Proud Manx Business.<br/>
                We Are LYNKS is a trading name of YELLOWBUSH LIMITED, a company incorporated in the Isle of Man under the Companies Acts 1931-2004 (Company No. 132894C). Registered Office: Unit 02, Hills Meadow Industrial Estate, Peel Road, Douglas, IM1 5EA, Isle of Man.<br/>
                <a href="https://www.wearelynks.com/terms" style="color: #4b5563;">Terms &amp; Conditions</a> &middot;
                <a href="https://www.wearelynks.com/privacy" style="color: #4b5563;">Privacy Policy</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
</body></html>`;
}

const customerContactFooter = `
    <div style="margin-top: 28px; padding-top: 24px; border-top: 1px solid #2a3040;">
      <h3 style="margin: 0 0 12px; color: #dbf72c; font-size: 15px;">Get In Touch</h3>
      <table style="border-collapse: collapse; width: 100%; margin-bottom: 20px;">
        <tr>
          <td style="padding: 4px 0; color: #9ca3af; font-size: 13px;">Email</td>
          <td style="padding: 4px 0;"><a href="mailto:support@wearelynks.com" style="color: #e5e7eb; text-decoration: none;">support@wearelynks.com</a></td>
        </tr>
        <tr>
          <td style="padding: 4px 0; color: #9ca3af; font-size: 13px;">Phone / WhatsApp</td>
          <td style="padding: 4px 0;"><a href="https://wa.me/447624217466" style="color: #e5e7eb; text-decoration: none;">+44 7624 217466</a></td>
        </tr>
        <tr>
          <td style="padding: 4px 0; color: #9ca3af; font-size: 13px;">Business hours</td>
          <td style="padding: 4px 0; color: #e5e7eb;">Mon-Fri: 9AM - 6PM &middot; Serving clients worldwide</td>
        </tr>
      </table>

    </div>`;

export async function sendMeetingConfirmationEmail(meeting: {
  name: string;
  email: string;
  phone: string;
  type: string;
  platform?: string | null;
  timezone?: string | null;
  locationName?: string | null;
  locationAddress?: string | null;
  preferredDate: string;
  preferredTime: string;
  message?: string;
}) {
  const when = `${meeting.preferredDate} at ${meeting.preferredTime}`;
  const where =
    meeting.type === 'online'
      ? `Online via ${meeting.platform || 'video call'}`
      : meeting.type === 'in-person'
      ? `In person${meeting.locationName ? ` at ${meeting.locationName}` : ''}${meeting.locationAddress ? `, ${meeting.locationAddress}` : ''}`
      : `Phone callback${meeting.timezone ? ` (${meeting.timezone})` : ''}`;

  const detailsHtml = `
    <table style="border-collapse: collapse; width: 100%; margin: 20px 0; background-color: #0c0f17; border-radius: 12px;">
      <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">Date &amp; time</td><td style="padding: 12px 16px; color: #dbf72c; font-weight: 600; border-bottom: 1px solid #2a3040;">${when}</td></tr>
      <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">Format</td><td style="padding: 12px 16px; color: #e5e7eb; border-bottom: 1px solid #2a3040;">${where}</td></tr>
      <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">Name</td><td style="padding: 12px 16px; color: #e5e7eb; border-bottom: 1px solid #2a3040;">${meeting.name}</td></tr>
      <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">Email</td><td style="padding: 12px 16px; color: #e5e7eb; border-bottom: 1px solid #2a3040;">${meeting.email}</td></tr>
      <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;${meeting.message ? ' border-bottom: 1px solid #2a3040;' : ''}">Phone</td><td style="padding: 12px 16px; color: #e5e7eb;${meeting.message ? ' border-bottom: 1px solid #2a3040;' : ''}">${meeting.phone}</td></tr>
      ${meeting.message ? `<tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; vertical-align: top;">Notes</td><td style="padding: 12px 16px; color: #e5e7eb;">${meeting.message}</td></tr>` : ''}
    </table>`;

  // Calendar artefacts: a Google Calendar deep-link plus an .ics attachment
  // (covers Apple Calendar, Outlook, etc.). Meetings default to 1 hour.
  const toStamp = (date: Date) =>
    `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}00`;
  const startDate = new Date(`${meeting.preferredDate}T${meeting.preferredTime}:00`);
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
  const startStamp = toStamp(startDate);
  const endStamp = toStamp(endDate);

  const summary = `Meeting with Tobias, We Are LYNKS`;
  const gcalUrl =
    `https://calendar.google.com/calendar/render?action=TEMPLATE` +
    `&text=${encodeURIComponent(summary)}` +
    `&dates=${startStamp}/${endStamp}` +
    `&details=${encodeURIComponent(`${where}${meeting.message ? `\n\nNotes: ${meeting.message}` : ''}`)}` +
    `&location=${encodeURIComponent(meeting.type === 'in-person' ? `${meeting.locationName || ''} ${meeting.locationAddress || ''}`.trim() : where)}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//We Are LYNKS//Meeting Confirmation//EN',
    'BEGIN:VEVENT',
    `UID:meeting-${startStamp}-${meeting.email}@wearelynks.com`,
    `DTSTAMP:${toStamp(new Date())}`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${where}`,
    `LOCATION:${meeting.type === 'in-person' ? `${meeting.locationName || ''} ${meeting.locationAddress || ''}`.trim() : where}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const addToCalendarHtml = `
    <div style="margin: 24px 0; text-align: center;">
      <a href="${gcalUrl}" style="display: inline-block; background: #dbf72c; color: #0c0f17; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 15px;">
        Add to Calendar
      </a>
      <p style="margin: 10px 0 0; color: #6b7280; font-size: 12px;">
        Opens Google Calendar, or open the attached meeting.ics for Apple Calendar / Outlook
      </p>
    </div>`;

  // Customer confirmation — failures here surface to the caller
  const { error } = await getResend().emails.send({
    from: fromEmail,
    to: meeting.email,
    replyTo: 'support@wearelynks.com',
    subject: 'Your We Are LYNKS meeting is confirmed',
    attachments: [
      {
        filename: 'meeting.ics',
        content: Buffer.from(ics).toString('base64'),
      },
    ],
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">Meeting confirmed</h2>
        <p style="margin: 0 0 4px; color: #9ca3af;">Hi ${meeting.name},</p>
        <p style="margin: 0; color: #9ca3af;">Your meeting with Tobias from We Are LYNKS has been confirmed:</p>
        ${detailsHtml}
        ${addToCalendarHtml}
        <p style="margin: 0; color: #9ca3af;">If you need to reschedule, just reply to this email.</p>
        <p style="margin: 24px 0 0; color: #e5e7eb;">Tobias - We Are LYNKS</p>
        ${customerContactFooter}
    `),
  });

  if (error) {
    throw new Error('Customer confirmation email failed');
  }

  // Internal notification — logged but doesn't fail the booking
  const { error: internalError } = await getResend().emails.send({
    from: fromEmail,
    to: 'support@wearelynks.com',
    replyTo: meeting.email,
    subject: `Meeting confirmed: ${meeting.name}, ${when}`,
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">Meeting booked &amp; confirmed</h2>
        <p style="margin: 0; color: #9ca3af;">A confirmation email has been sent to the customer.</p>
        ${detailsHtml}
    `),
  });

  if (internalError) {
    console.error('Failed to send internal meeting notification:', internalError);
  }
}

export async function sendMeetingReminderEmail(meeting: {
  name: string;
  email: string;
  phone?: string | null;
  type: string;
  platform?: string | null;
  timezone?: string | null;
  locationName?: string | null;
  locationAddress?: string | null;
  preferredDate: string;
  preferredTime: string;
}) {
  const when = `${meeting.preferredDate} at ${meeting.preferredTime}`;
  const where =
    meeting.type === 'online'
      ? `Online via ${meeting.platform || 'video call'}`
      : meeting.type === 'in-person'
      ? `In person${meeting.locationName ? ` at ${meeting.locationName}` : ''}${meeting.locationAddress ? `, ${meeting.locationAddress}` : ''}`
      : `Phone callback${meeting.timezone ? ` (${meeting.timezone})` : ''}`;

  const detailsHtml = `
    <table style="border-collapse: collapse; width: 100%; margin: 20px 0; background-color: #0c0f17; border-radius: 12px;">
      <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">Date &amp; time</td><td style="padding: 12px 16px; color: #dbf72c; font-weight: 600; border-bottom: 1px solid #2a3040;">${when}</td></tr>
      <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;${meeting.type === 'in-person' ? ' border-bottom: 1px solid #2a3040;' : ''}">Format</td><td style="padding: 12px 16px; color: #e5e7eb;${meeting.type === 'in-person' ? ' border-bottom: 1px solid #2a3040;' : ''}">${where}</td></tr>
      ${meeting.type === 'in-person' ? `<tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;">Location</td><td style="padding: 12px 16px; color: #e5e7eb;">${esc([meeting.locationName, meeting.locationAddress].filter(Boolean).join(', '))}</td></tr>` : ''}
    </table>`;

  // Customer reminder — failures surface to the caller
  const { error } = await getResend().emails.send({
    from: fromEmail,
    to: meeting.email,
    replyTo: 'support@wearelynks.com',
    subject: 'Reminder: your We Are LYNKS meeting is in 2 hours',
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">Meeting reminder</h2>
        <p style="margin: 0 0 4px; color: #9ca3af;">Hi ${esc(meeting.name)},</p>
        <p style="margin: 0; color: #9ca3af;">Just a reminder that your meeting with Tobias from We Are LYNKS is in <strong style="color: #dbf72c;">2 hours</strong>:</p>
        ${detailsHtml}
        <p style="margin: 0; color: #9ca3af;">If you need to reschedule, just reply to this email.</p>
        <p style="margin: 24px 0 0; color: #e5e7eb;">Tobias - We Are LYNKS</p>
        ${customerContactFooter}
    `),
  });

  if (error) {
    throw new Error('Customer reminder email failed');
  }

  // Internal reminder — logged but doesn't fail the job
  const { error: internalError } = await getResend().emails.send({
    from: fromEmail,
    to: 'support@wearelynks.com',
    replyTo: meeting.email,
    subject: `Reminder: meeting with ${meeting.name} in 2 hours`,
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">Meeting in 2 hours</h2>
        <p style="margin: 0; color: #9ca3af;">Reminder: your meeting with ${esc(meeting.name)} starts in 2 hours:</p>
        ${detailsHtml}
    `),
  });

  if (internalError) {
    console.error('Failed to send internal meeting reminder:', internalError);
  }
}

export async function sendProposalEmail(proposal: {
  number: string;
  title: string;
  clientName: string;
  clientEmail: string;
  issueDate: string;
  validUntil?: string | null;
  body: string;
}) {
  const lines = proposal.body.split('\n');
  const bodyHtml = lines
    .map((raw) => {
      const line = raw.trim();
      if (!line) return '';
      if (/^\d+\.\s+/.test(line)) {
        return `<h3 style="margin: 22px 0 6px; color: #dbf72c; font-size: 15px;">${esc(line)}</h3>`;
      }
      if (/^[-•]\s+/.test(line)) {
        return `<div style="margin: 3px 0 3px 16px; color: #9ca3af; font-size: 14px; line-height: 1.7;">&bull; ${esc(line.replace(/^[-•]\s+/, ''))}</div>`;
      }
      return `<p style="margin: 8px 0; color: #9ca3af; font-size: 14px; line-height: 1.8;">${esc(line)}</p>`;
    })
    .join('');

  const { error } = await getResend().emails.send({
    from: fromEmail,
    to: proposal.clientEmail,
    replyTo: 'support@wearelynks.com',
    subject: `${proposal.title} ${proposal.number} | We Are LYNKS`,
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">${esc(proposal.title)}</h2>
        <p style="margin: 0 0 4px; color: #9ca3af;">Hi ${esc(proposal.clientName)},</p>
        <p style="margin: 0; color: #9ca3af;">Please find your proposal from We Are LYNKS below.</p>
        <table style="border-collapse: collapse; width: 100%; margin: 20px 0; background-color: #0c0f17; border-radius: 12px;">
          <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">Proposal</td><td style="padding: 12px 16px; color: #dbf72c; font-weight: 600; border-bottom: 1px solid #2a3040;">${esc(proposal.number)}</td></tr>
          <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;${proposal.validUntil ? ' border-bottom: 1px solid #2a3040;' : ''}">Issue date</td><td style="padding: 12px 16px; color: #e5e7eb;${proposal.validUntil ? ' border-bottom: 1px solid #2a3040;' : ''}">${esc(proposal.issueDate)}</td></tr>
          ${proposal.validUntil ? `<tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;">Valid until</td><td style="padding: 12px 16px; color: #e5e7eb;">${esc(proposal.validUntil)}</td></tr>` : ''}
        </table>
        <div style="margin: 24px 0;">${bodyHtml}</div>
        <p style="margin: 24px 0 0; color: #9ca3af;">If you have any questions or would like to discuss anything, just reply to this email.</p>
        <p style="margin: 24px 0 0; color: #e5e7eb;">Tobias - We Are LYNKS</p>
        ${customerContactFooter}
    `),
  });

  if (error) {
    throw new Error('Proposal email failed');
  }
}

export async function sendDocumentEmail(doc: {
  docType: string;
  docNumber: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string | null;
  company?: string | null;
  address?: string | null;
  issueDate: string;
  dueDate?: string | null;
  items: { description: string; details?: string[]; quantity: number; unitPrice?: number; unit_price?: number }[];
  notes?: string | null;
}) {
  const isQuote = doc.docType === 'quote';
  const label = isQuote ? 'quote' : 'invoice';
  const priceOf = (i: { unitPrice?: number; unit_price?: number }) => i.unitPrice ?? i.unit_price ?? 0;
  const total = doc.items.reduce((s, i) => s + (i.quantity || 0) * priceOf(i), 0);
  const money = (n: number) => `£${n.toFixed(2)}`;

  const itemRows = doc.items
    .map(
      (i) => `<tr>
        <td style="padding: 12px 16px; border-bottom: 1px solid #2a3040;">
          <div style="color: #e5e7eb; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${esc(i.description)}</div>
          ${(i.details || []).filter(Boolean).map((d) => `<div style="color: #6b7280; font-size: 12px;">&bull; ${esc(d)}</div>`).join('')}
          <div style="color: #9ca3af; font-size: 12px; margin-top: 8px;">${i.quantity} &times; ${money(priceOf(i))}</div>
          <div style="color: #e5e7eb; font-size: 15px; font-weight: 700; margin-top: 2px;">${money((i.quantity || 0) * priceOf(i))}</div>
        </td>
      </tr>`
    )
    .join('');

  let pdf: Buffer | null = null;
  try {
    const { buildDocumentPdf } = await import('./documentPdf');
    pdf = await buildDocumentPdf({
      docType: doc.docType,
      docNumber: doc.docNumber,
      clientName: doc.clientName,
      clientEmail: doc.clientEmail,
      clientPhone: doc.clientPhone,
      company: doc.company,
      address: doc.address,
      issueDate: doc.issueDate,
      dueDate: doc.dueDate,
      items: doc.items,
      notes: doc.notes,
    });
  } catch (err) {
    console.error('PDF generation failed, sending without attachment:', err);
  }

  const { error } = await getResend().emails.send({
    from: fromEmail,
    to: doc.clientEmail,
    replyTo: 'support@wearelynks.com',
    subject: `${isQuote ? 'Quote' : 'Invoice'} ${doc.docNumber} | We Are LYNKS`,
    attachments: pdf
      ? [{ filename: `${doc.docNumber}.pdf`, content: pdf.toString('base64') }]
      : undefined,
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">Your ${label} from We Are LYNKS</h2>
        <p style="margin: 0 0 4px; color: #9ca3af;">Hi ${esc(doc.clientName)},</p>
        <p style="margin: 0; color: #9ca3af;">Please find your ${label} below.</p>
        <table style="border-collapse: collapse; width: 100%; margin: 20px 0; background-color: #0c0f17; border-radius: 12px;">
          <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">${isQuote ? 'Quote' : 'Invoice'}</td><td style="padding: 12px 16px; color: #dbf72c; font-weight: 600; border-bottom: 1px solid #2a3040;">${esc(doc.docNumber)}</td></tr>
          <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;${doc.dueDate ? ' border-bottom: 1px solid #2a3040;' : ''}">Issue date</td><td style="padding: 12px 16px; color: #e5e7eb;${doc.dueDate ? ' border-bottom: 1px solid #2a3040;' : ''}">${esc(doc.issueDate)}</td></tr>
          ${doc.dueDate ? `<tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;">${isQuote ? 'Valid until' : 'Due date'}</td><td style="padding: 12px 16px; color: #e5e7eb;">${esc(doc.dueDate)}</td></tr>` : ''}
        </table>
        <table style="border-collapse: collapse; width: 100%; margin: 20px 0; background-color: #0c0f17; border-radius: 12px;" width="100%">
          <tr>
            <td style="padding: 10px 16px; color: #dbf72c; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; border-bottom: 1px solid #2a3040;">ITEMS</td>
          </tr>
          ${itemRows}
          <tr>
            <td style="padding: 14px 16px; text-align: right;">
              <span style="color: #9ca3af; font-size: 13px; font-weight: 700;">${isQuote ? 'TOTAL' : 'BALANCE DUE'}</span>
              <span style="color: #dbf72c; font-size: 16px; font-weight: 800; margin-left: 16px;">${money(total)}</span>
            </td>
          </tr>
        </table>
        ${doc.notes ? `<p style="margin: 16px 0 0; color: #9ca3af; font-size: 14px; white-space: pre-wrap;">${esc(doc.notes)}</p>` : ''}
        <p style="margin: 24px 0 0; color: #9ca3af;">If you have any questions, just reply to this email.</p>
        <p style="margin: 24px 0 0; color: #e5e7eb;">Tobias - We Are LYNKS</p>
        ${customerContactFooter}
    `),
  });

  if (error) {
    throw new Error(`${label} email failed: ${error.message || JSON.stringify(error)}`);
  }
}

export async function sendInvoiceReminderEmail(doc: {
  docNumber: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string | null;
  company?: string | null;
  address?: string | null;
  issueDate: string;
  dueDate?: string | null;
  items: { description: string; quantity: number; unitPrice?: number; unit_price?: number }[];
  notes?: string | null;
}) {
  const priceOf = (i: { unitPrice?: number; unit_price?: number }) => i.unitPrice ?? i.unit_price ?? 0;
  const total = doc.items.reduce((s, i) => s + (i.quantity || 0) * priceOf(i), 0);
  const money = (n: number) => `£${n.toFixed(2)}`;

  let pdf: Buffer | null = null;
  try {
    const { buildDocumentPdf } = await import('./documentPdf');
    pdf = await buildDocumentPdf({
      docType: 'invoice',
      docNumber: doc.docNumber,
      clientName: doc.clientName,
      clientEmail: doc.clientEmail,
      clientPhone: doc.clientPhone,
      company: doc.company,
      address: doc.address,
      issueDate: doc.issueDate,
      dueDate: doc.dueDate,
      items: doc.items,
      notes: doc.notes,
    });
  } catch (err) {
    console.error('PDF generation failed, sending reminder without attachment:', err);
  }

  const { error } = await getResend().emails.send({
    from: fromEmail,
    to: doc.clientEmail,
    replyTo: 'support@wearelynks.com',
    subject: `Payment reminder: Invoice ${doc.docNumber} | We Are LYNKS`,
    attachments: pdf
      ? [{ filename: `${doc.docNumber}.pdf`, content: pdf.toString('base64') }]
      : undefined,
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">Payment reminder</h2>
        <p style="margin: 0 0 4px; color: #9ca3af;">Hi ${esc(doc.clientName)},</p>
        <p style="margin: 0; color: #9ca3af;">This is a friendly reminder that the following invoice ${doc.dueDate ? 'was due' : 'has a balance due'}${doc.dueDate ? ` on <strong style="color: #e5e7eb;">${esc(doc.dueDate)}</strong>` : ''} and is still outstanding. A copy is attached for your reference.</p>
        <table style="border-collapse: collapse; width: 100%; margin: 20px 0; background-color: #0c0f17; border-radius: 12px;">
          <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">Invoice</td><td style="padding: 12px 16px; color: #dbf72c; font-weight: 600; border-bottom: 1px solid #2a3040;">${esc(doc.docNumber)}</td></tr>
          ${doc.dueDate ? `<tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px; border-bottom: 1px solid #2a3040;">Due date</td><td style="padding: 12px 16px; color: #e5e7eb; border-bottom: 1px solid #2a3040;">${esc(doc.dueDate)}</td></tr>` : ''}
          <tr><td style="padding: 12px 16px; color: #9ca3af; font-size: 13px;">Balance due</td><td style="padding: 12px 16px; color: #dbf72c; font-weight: 800; font-size: 16px;">${money(total)}</td></tr>
        </table>
        <p style="margin: 0; color: #9ca3af;">If payment is already on its way, please disregard this message. Otherwise we'd appreciate settlement at your earliest convenience.</p>
        <p style="margin: 24px 0 0; color: #9ca3af;">If you have any questions, just reply to this email.</p>
        <p style="margin: 24px 0 0; color: #e5e7eb;">Tobias - We Are LYNKS</p>
        ${customerContactFooter}
    `),
  });

  if (error) {
    throw new Error(`Reminder email failed: ${error.message || JSON.stringify(error)}`);
  }
}

export async function sendSubmissionAutoReply({ name, email, kind }: { name: string; email: string; kind: 'enquiry' | 'quote' | 'meeting' | 'newsletter' }) {
  const intros: Record<typeof kind, { title: string; body: string }> = {
    enquiry: {
      title: 'Thanks for getting in touch',
      body: 'We\u2019ve received your message and a member of our team will be in touch within 24\u201348 hours.',
    },
    quote: {
      title: 'Thanks for your quote request',
      body: 'We\u2019ve received your project details and a member of our team will be in touch within 24\u201348 hours.',
    },
    meeting: {
      title: 'Thanks for requesting a meeting',
      body: 'We\u2019ve received your meeting request and a member of our team will confirm the details with you within 24\u201348 hours.',
    },
    newsletter: {
      title: 'You\u2019re on the list',
      body: 'Thanks for subscribing to the We Are LYNKS newsletter. You\u2019ll hear from us with updates, insights and news.',
    },
  };
  const copy = intros[kind];

  const { error } = await getResend().emails.send({
    from: fromEmail,
    to: email,
    replyTo: 'support@wearelynks.com',
    subject: kind === 'newsletter' ? 'You\u2019re subscribed \u2014 We Are LYNKS' : 'We\u2019ve received your enquiry \u2014 We Are LYNKS',
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">${copy.title}</h2>
        <p style="margin: 0 0 4px; color: #9ca3af;">Hi ${esc(name)},</p>
        <p style="margin: 0; color: #9ca3af;">${copy.body}</p>
        <p style="margin: 24px 0 0; color: #e5e7eb;">The We Are LYNKS Team</p>
        ${customerContactFooter}
    `),
  });

  if (error) {
    console.error('Auto-reply email failed:', error);
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  await getResend().emails.send({
    from: fromEmail,
    to,
    subject: 'Reset your We Are LYNKS admin password',
    html: brandedEmailShell(`
        <h2 style="margin: 0 0 8px; color: #ffffff; font-size: 22px;">Reset your password</h2>
        <p style="margin: 0 0 20px; color: #9ca3af;">We received a request to reset the password for your We Are LYNKS admin account.</p>
        <div style="margin: 24px 0; text-align: center;">
          <a href="${resetUrl}" style="display: inline-block; background: #dbf72c; color: #0c0f17; padding: 14px 32px; border-radius: 10px; text-decoration: none; font-weight: 700; font-size: 15px;">
            Reset Password
          </a>
        </div>
        <p style="margin: 0; color: #9ca3af;">This link will expire in 1 hour. If you didn't request this, you can safely ignore this email.</p>
    `),
  });
}
