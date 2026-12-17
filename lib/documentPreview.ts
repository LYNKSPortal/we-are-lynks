// Shared branded document preview for invoices, quotes and proposals —
// rendered by the browser so fonts always resolve, exported via print-to-PDF.

export interface LineItem {
  description: string;
  quantity: number;
  unit_price: number;
}

export interface InvoiceDoc {
  id: number;
  doc_type: 'invoice' | 'quote' | 'proposal';
  doc_number: string;
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  company: string | null;
  address: string | null;
  issue_date: string;
  due_date: string | null;
  status: string;
  notes: string | null;
  items: LineItem[];
  created_at: string;
}

export const money = (n: number) => `£${n.toFixed(2)}`;
// DD/MM/YYYY for documents
export const fmtDate = (d: string | null | undefined) => {
  if (!d) return '-';
  const [y, m, day] = d.slice(0, 10).split('-');
  return y && m && day ? `${day}/${m}/${y}` : d;
};
export const docTotal = (items: LineItem[]) =>
  items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0);

const esc = (v: string | null | undefined) =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const docTitle = (doc: InvoiceDoc) =>
  doc.doc_type === 'quote' ? 'QUOTE' : doc.doc_type === 'proposal' ? 'PROPOSAL' : 'INVOICE';
const dueLabel = (doc: InvoiceDoc) =>
  doc.doc_type === 'invoice' ? 'Due Date' : 'Valid Until';
const totalLabel = (doc: InvoiceDoc) => (doc.doc_type === 'invoice' ? 'BALANCE DUE' : 'TOTAL');

function buildPreviewHtml(doc: InvoiceDoc, logoUrl: string): string {
  const total = docTotal(doc.items || []);
  const title = docTitle(doc);

  const itemRows = (doc.items || [])
    .map((i, idx) => {
      const lines = String(i.description).split('\n').map((l) => l.trim()).filter(Boolean);
      const [heading, ...bullets] = lines.length ? lines : [''];
      const bulletHtml = bullets.length
        ? `<ul style="margin:12px 0 0 20px;padding:0;color:#9ca3af;font-size:10pt;line-height:1.7;">${bullets
            .map((b) => `<li style="margin-bottom:6px;">${esc(b)}</li>`)
            .join('')}</ul>`
        : '';
      return `<tr style="background:${idx % 2 === 0 ? '#0f131c' : '#1a2030'};">
        <td style="padding:18px 20px;">
          <div style="font-weight:700;font-size:11pt;color:#e5e7eb;margin-bottom:${bullets.length ? '2px' : '0'};">${esc(heading)}</div>${bulletHtml}
        </td>
        <td style="padding:18px 20px;text-align:right;font-size:11pt;color:#ffffff;">${money(
          Number(i.quantity) * Number(i.unit_price)
        )}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(doc.doc_number)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;700&family=Syne:wght@700;800&display=swap" rel="stylesheet">
  <style>
    @font-face { font-family:'Instrument Sans Fallback'; src:url('${window.location.origin}/fonts/InstrumentSans-Regular.ttf'); font-weight:400; }
    @font-face { font-family:'Instrument Sans Fallback'; src:url('${window.location.origin}/fonts/InstrumentSans-Bold.ttf'); font-weight:700; }
    @font-face { font-family:'Syne Fallback'; src:url('${window.location.origin}/fonts/Syne-Bold.ttf'); font-weight:700; }
    @font-face { font-family:'Syne Fallback'; src:url('${window.location.origin}/fonts/Syne-ExtraBold.ttf'); font-weight:800; }
    * { margin:0; padding:0; box-sizing:border-box; }
    html { background:#0c0f17; }
    body { background:#0c0f17; color:#e5e7eb; font-family:'Instrument Sans','Instrument Sans Fallback',sans-serif; font-size:10.5pt;
           -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    .card { background:#151924; border-radius:12px; padding:28px; margin-bottom:26px; border:1px solid #2a3040; }
    .label { font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif; font-weight:700; font-size:9pt; letter-spacing:1px; color:#dbf72c; }
    .muted { color:#9ca3af; }
    @page { margin: 0; }
    @media print { body { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
      .toolbar { display:none !important; } }
  </style></head><body>
  <div class="toolbar" style="position:sticky;top:0;z-index:10;background:#1a2030;padding:12px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #2a3040;">
    <span style="font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif;font-weight:700;color:#dbf72c;font-size:11pt;">${title} ${esc(doc.doc_number)} Preview</span>
    <button onclick="document.fonts.ready.then(()=>window.print())" style="background:#dbf72c;color:#0c0f17;border:0;border-radius:8px;padding:10px 20px;font-weight:700;font-family:'Instrument Sans','Instrument Sans Fallback',sans-serif;font-size:10pt;cursor:pointer;">Export PDF</button>
  </div>
  <div style="padding:44px;min-height:297mm;position:relative;background:#0c0f17;">
    <div class="card" style="display:flex;justify-content:space-between;gap:40px;">
      <div>
        <img src="${logoUrl}" alt="We Are LYNKS" style="width:250px;margin-bottom:20px;" onerror="this.outerHTML='<div style=&quot;font-family:Syne,sans-serif;font-weight:800;font-size:22pt;color:#dbf72c;margin-bottom:20px;&quot;>We Are LYNKS</div>'"/>
        <div class="muted" style="line-height:1.6;margin-bottom:16px;">Unit 02, Hills Meadow Industrial Estate, Peel Road,<br/>Douglas, Isle of Man, IM1 5EA</div>
        <table style="border-collapse:collapse;line-height:1.9;">
          <tr>
            <td style="color:#dbf72c;font-weight:700;padding-right:16px;vertical-align:top;">Call Us:</td>
            <td style="color:#e5e7eb;">0044 7624 217466</td>
          </tr>
          <tr>
            <td style="color:#dbf72c;font-weight:700;padding-right:16px;vertical-align:top;">Email Us:</td>
            <td style="color:#e5e7eb;">support@wearelynks.com</td>
          </tr>
          <tr>
            <td style="color:#dbf72c;font-weight:700;padding-right:16px;vertical-align:top;">Our Website:</td>
            <td style="color:#e5e7eb;">www.wearelynks.com</td>
          </tr>
        </table>
      </div>
      <div style="text-align:right;flex-shrink:0;">
        <div style="font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif;font-weight:800;font-size:28pt;color:#dbf72c;">${title}</div>
        <div style="font-size:15pt;font-weight:700;color:#e5e7eb;letter-spacing:1px;margin:6px 0 24px;">${esc(doc.doc_number)}</div>
        <div class="muted">${doc.doc_type === 'invoice' ? 'Balance Due' : 'Total'}</div>
        <div style="font-size:18pt;font-weight:700;color:#dbf72c;margin:4px 0 18px;">${money(total)}</div>
        <div class="muted">Issue Date</div>
        <div style="margin:4px 0 16px;">${fmtDate(doc.issue_date)}</div>
        <div class="muted">${dueLabel(doc)}</div>
        <div style="font-size:12pt;font-weight:700;margin-top:4px;">${fmtDate(doc.due_date)}</div>
      </div>
    </div>

    <div class="card" style="display:flex;gap:40px;">
      <div style="flex:1;">
        <div class="label" style="margin-bottom:12px;">CUSTOMER DETAILS</div>
        <div style="font-size:13pt;font-weight:700;color:#fff;margin-bottom:8px;">${esc(doc.client_name)}</div>
        <div class="muted" style="line-height:1.7;">
          ${esc(doc.company)}
        </div>
      </div>
      <div style="flex:1;">
        <div class="label" style="margin-bottom:12px;">${doc.address ? 'CUSTOMER ADDRESS' : 'BUSINESS ADDRESS'}</div>
        <div class="muted" style="line-height:1.7;">${esc(doc.address || 'Unit 02, Hills Meadow Industrial Estate,\nPeel Road, Douglas, Isle of Man, IM1 5EA').replace(/\n/g, '<br/>')}</div>
      </div>
    </div>

    <div class="card" style="padding:0;overflow:hidden;">
      <table style="width:100%;border-collapse:collapse;">
        <thead><tr style="background:#dbf72c;">
          <th style="padding:14px 20px;text-align:left;font-size:9pt;font-weight:700;color:#0c0f17;letter-spacing:1px;">DESCRIPTION</th>
          <th style="padding:14px 20px;text-align:right;font-size:9pt;font-weight:700;color:#0c0f17;letter-spacing:1px;">AMOUNT</th>
        </tr></thead>
        <tbody>${itemRows}</tbody>
      </table>
    </div>

    <div style="display:flex;justify-content:flex-end;margin-bottom:26px;">
      <div class="card" style="margin-bottom:0;padding:16px 26px;display:flex;align-items:center;gap:24px;">
        <span style="font-size:10pt;font-weight:700;color:#9ca3af;letter-spacing:1px;">${totalLabel(doc)}</span>
        <span style="font-size:16pt;font-weight:700;color:#dbf72c;">${money(total)}</span>
      </div>
    </div>

    ${
      doc.doc_type === 'invoice'
        ? `<div class="card">
            <div class="label" style="margin-bottom:14px;">PAYMENT DETAILS</div>
            <table style="border-collapse:collapse;line-height:2;">
              <tr><td style="color:#9ca3af;padding-right:24px;vertical-align:top;">Trading Name</td><td style="color:#e5e7eb;font-weight:700;">We Are LYNKS</td></tr>
              <tr><td style="color:#9ca3af;padding-right:24px;vertical-align:top;">Bank Name</td><td style="color:#e5e7eb;">Revolut Business</td></tr>
              <tr><td style="color:#9ca3af;padding-right:24px;vertical-align:top;">Account Name</td><td style="color:#e5e7eb;">Yellowbush Limited</td></tr>
              <tr><td style="color:#9ca3af;padding-right:24px;vertical-align:top;">Account Number</td><td style="color:#e5e7eb;">1763 3621</td></tr>
              <tr><td style="color:#9ca3af;padding-right:24px;vertical-align:top;">Sort Code</td><td style="color:#e5e7eb;">23-01-20</td></tr>
              <tr><td style="color:#9ca3af;padding-right:24px;vertical-align:top;">Reference</td><td style="color:#dbf72c;font-weight:700;">${esc(doc.doc_number)}</td></tr>
            </table>
          </div>`
        : ''
    }

    ${
      doc.notes
        ? `<div class="card"><div class="label" style="margin-bottom:12px;">NOTES</div><div class="muted" style="line-height:1.7;">${esc(doc.notes).replace(/\n/g, '<br/>')}</div></div>`
        : ''
    }

    <div style="margin-top:40px;padding-top:16px;border-top:1px solid #2a3040;text-align:center;font-size:7.5pt;color:#4b5563;line-height:1.7;">
      We Are LYNKS is a trading name of YELLOWBUSH LIMITED, a company incorporated in the Isle of Man under the Companies Acts 1931-2004 (Company No. 132894C). Registered Office: Unit 02, Hills Meadow Industrial Estate, Peel Road, Douglas, IM1 5EA, Isle of Man. IOM Data Protection: The content of this ${doc.doc_type} is confidential and intended for the recipient specified in the message only. It is strictly forbidden to share any part of this ${doc.doc_type} with any third party, without the written consent of the sender. If you received this message by mistake, please reply to this message and follow with its deletion, so we can ensure such a mistake does not occur. Terms &amp; Conditions: All deposits are non-refundable.
    </div>
  </div>
  </body></html>`;
}

export function openPrintPdf(doc: InvoiceDoc) {
  const win = window.open('', '_blank', 'width=900,height=1200');
  if (!win) return;
  win.document.write(buildPreviewHtml(doc, `${window.location.origin}/new-logo.png`));
  win.document.close();
}

// ---------------------------------------------------------------------------
// Simple proposals — client details + one big body of text
// ---------------------------------------------------------------------------

export interface ProposalDoc {
  id: number;
  proposal_number: string;
  title: string;
  client_name: string;
  client_email: string | null;
  client_phone: string | null;
  company: string | null;
  address: string | null;
  body: string;
  issue_date: string | null;
  valid_until: string | null;
}

// Turns the pasted proposal text into structured blocks:
//   "N. Heading"          → section heading
//   short line, no "."    → sub-heading
//   "- text"              → bullet list item
//   everything else       → paragraph
function renderProposalBody(text: string): string {
  const blocks = text.split(/\n{2,}/);
  const html: string[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (bullets.length) {
      html.push(`<ul style="margin:10px 0 0 18px;padding:0;color:#9ca3af;line-height:1.8;">${bullets
        .map((b) => `<li style="margin-bottom:6px;">${b}</li>`)
        .join('')}</ul>`);
      bullets = [];
    }
  };

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const next = lines[i + 1];
      if (/^\d+\.\s+/.test(line)) {
        flush();
        html.push(`<h2 style="font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif;font-weight:800;font-size:13.5pt;color:#dbf72c;margin:26px 0 8px;">${esc(line)}</h2>`);
      } else if (/^[-•]\s+/.test(line)) {
        bullets.push(esc(line.replace(/^[-•]\s+/, '')));
      } else {
        flush();
        const short = line.length <= 80 && !/[.!?,;:]$/.test(line);
        const isSub = short && (lines.length === 1 || (next && (/^[-•]\s+/.test(next) || /[.!?]$/.test(next))));
        if (isSub) {
          html.push(`<h3 style="font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif;font-weight:700;font-size:11pt;color:#e5e7eb;margin:18px 0 6px;letter-spacing:0.5px;">${esc(line)}</h3>`);
        } else {
          html.push(`<div style="color:#9ca3af;line-height:1.85;margin-bottom:10px;">${esc(line)}</div>`);
        }
      }
    }
  }
  flush();
  return html.join('');
}

function buildProposalHtml(doc: ProposalDoc, logoUrl: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(doc.proposal_number)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;700&family=Syne:wght@700;800&display=swap" rel="stylesheet">
  <style>
    @font-face { font-family:'Instrument Sans Fallback'; src:url('${window.location.origin}/fonts/InstrumentSans-Regular.ttf'); font-weight:400; }
    @font-face { font-family:'Instrument Sans Fallback'; src:url('${window.location.origin}/fonts/InstrumentSans-Bold.ttf'); font-weight:700; }
    @font-face { font-family:'Syne Fallback'; src:url('${window.location.origin}/fonts/Syne-Bold.ttf'); font-weight:700; }
    @font-face { font-family:'Syne Fallback'; src:url('${window.location.origin}/fonts/Syne-ExtraBold.ttf'); font-weight:800; }
    * { margin:0; padding:0; box-sizing:border-box; }
    html { background:#0c0f17; }
    body { background:#0c0f17; color:#e5e7eb; font-family:'Instrument Sans','Instrument Sans Fallback',sans-serif; font-size:10.5pt;
           -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    .card { background:#151924; border-radius:12px; padding:28px; margin-bottom:26px; border:1px solid #2a3040; }
    .label { font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif; font-weight:700; font-size:9pt; letter-spacing:1px; color:#dbf72c; }
    .muted { color:#9ca3af; }
    @page { margin: 0; }
    @media print { body { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
      .toolbar { display:none !important; } }
  </style></head><body>
  <div class="toolbar" style="position:sticky;top:0;z-index:10;background:#1a2030;padding:12px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #2a3040;">
    <span style="font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif;font-weight:700;color:#dbf72c;font-size:11pt;">PROPOSAL ${esc(doc.proposal_number)} Preview</span>
    <button onclick="document.fonts.ready.then(()=>window.print())" style="background:#dbf72c;color:#0c0f17;border:0;border-radius:8px;padding:10px 20px;font-weight:700;font-family:'Instrument Sans','Instrument Sans Fallback',sans-serif;font-size:10pt;cursor:pointer;">Export PDF</button>
  </div>
  <div style="padding:44px;min-height:297mm;position:relative;background:#0c0f17;">
    <div class="card" style="display:flex;justify-content:space-between;gap:40px;">
      <div>
        <img src="${logoUrl}" alt="We Are LYNKS" style="width:250px;margin-bottom:20px;" onerror="this.outerHTML='<div style=&quot;font-family:Syne,sans-serif;font-weight:800;font-size:22pt;color:#dbf72c;margin-bottom:20px;&quot;>We Are LYNKS</div>'"/>
        <div class="muted" style="line-height:1.6;margin-bottom:16px;">Unit 02, Hills Meadow Industrial Estate, Peel Road,<br/>Douglas, Isle of Man, IM1 5EA</div>
        <table style="border-collapse:collapse;line-height:1.9;">
          <tr><td style="color:#dbf72c;font-weight:700;padding-right:16px;vertical-align:top;">Call Us:</td><td style="color:#e5e7eb;">0044 7624 217466</td></tr>
          <tr><td style="color:#dbf72c;font-weight:700;padding-right:16px;vertical-align:top;">Email Us:</td><td style="color:#e5e7eb;">support@wearelynks.com</td></tr>
          <tr><td style="color:#dbf72c;font-weight:700;padding-right:16px;vertical-align:top;">Our Website:</td><td style="color:#e5e7eb;">www.wearelynks.com</td></tr>
        </table>
      </div>
      <div style="text-align:right;flex-shrink:0;">
        <div style="font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif;font-weight:800;font-size:19pt;color:#dbf72c;line-height:1.1;">
          ${esc(((doc.title || '').replace(/\bproposal\b/gi, '').trim().split(/\s+/)[0] || 'WEBSITE').toUpperCase())}<br/>PROPOSAL
        </div>
        <div style="font-size:12pt;font-weight:700;color:#e5e7eb;letter-spacing:1px;margin:6px 0 24px;">${esc(doc.proposal_number)}</div>
        <div class="muted">Issue Date</div>
        <div style="margin:4px 0 16px;">${fmtDate(doc.issue_date)}</div>
        <div class="muted">Valid Until</div>
        <div style="font-size:12pt;font-weight:700;margin-top:4px;">${fmtDate(doc.valid_until)}</div>
      </div>
    </div>

    <div class="card" style="display:flex;gap:40px;">
      <div style="flex:1;">
        <div class="label" style="margin-bottom:12px;">CUSTOMER DETAILS</div>
        <div style="font-size:13pt;font-weight:700;color:#fff;margin-bottom:8px;">${esc(doc.client_name)}</div>
        <div class="muted" style="line-height:1.7;">
          ${esc(doc.company || '')}${doc.client_email ? `<br/>${esc(doc.client_email)}` : ''}${doc.client_phone ? `<br/>${esc(doc.client_phone)}` : ''}
        </div>
      </div>
      <div style="flex:1;">
        <div class="label" style="margin-bottom:12px;">${doc.address ? 'CUSTOMER ADDRESS' : 'BUSINESS ADDRESS'}</div>
        <div class="muted" style="line-height:1.7;">${esc(doc.address || 'Unit 02, Hills Meadow Industrial Estate,\nPeel Road, Douglas, Isle of Man, IM1 5EA')
          .split(/\n/)
          .flatMap((line) => line.split(/,\s*/))
          .map((part) => part.trim())
          .filter(Boolean)
          .join(',\n')
          .replace(/\n/g, '<br/>')}</div>
      </div>
    </div>

    <div class="card">
      ${renderProposalBody(doc.body)}
    </div>

    <div style="margin-top:40px;padding-top:16px;border-top:1px solid #2a3040;text-align:center;font-size:7.5pt;color:#4b5563;line-height:1.7;">
      We Are LYNKS is a trading name of YELLOWBUSH LIMITED, a company incorporated in the Isle of Man under the Companies Acts 1931-2004 (Company No. 132894C). Registered Office: Unit 02, Hills Meadow Industrial Estate, Peel Road, Douglas, IM1 5EA, Isle of Man. IOM Data Protection: The content of this proposal is confidential and intended for the recipient specified in the message only. It is strictly forbidden to share any part of this proposal with any third party, without the written consent of the sender. If you received this message by mistake, please reply to this message and follow with its deletion, so we can ensure such a mistake does not occur. Terms &amp; Conditions: All deposits are non-refundable.
    </div>
  </div>
  </body></html>`;
}

export function openProposalPdf(doc: ProposalDoc) {
  const win = window.open('', '_blank', 'width=900,height=1200');
  if (!win) return;
  win.document.write(buildProposalHtml(doc, `${window.location.origin}/new-logo.png`));
  win.document.close();
}
