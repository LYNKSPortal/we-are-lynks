'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Trash2, Plus, FileText, FileDown, X, Eye } from 'lucide-react';

interface LineItem {
  description: string;
  quantity: number;
  unit_price: number;
}

interface InvoiceDoc {
  id: number;
  doc_type: 'invoice' | 'quote';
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

type FormState = {
  docType: 'invoice' | 'quote';
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  company: string;
  address: string;
  issueDate: string;
  dueDate: string;
  status: string;
  notes: string;
  items: LineItem[];
};

const emptyItem: LineItem = { description: '', quantity: 1, unit_price: 0 };

const emptyForm: FormState = {
  docType: 'invoice',
  clientName: '',
  clientEmail: '',
  clientPhone: '',
  company: '',
  address: '',
  issueDate: new Date().toISOString().slice(0, 10),
  dueDate: '',
  status: 'draft',
  notes: '',
  items: [{ ...emptyItem }],
};

function toFormState(doc: InvoiceDoc): FormState {
  return {
    docType: doc.doc_type,
    clientName: doc.client_name,
    clientEmail: doc.client_email || '',
    clientPhone: doc.client_phone || '',
    company: doc.company || '',
    address: doc.address || '',
    issueDate: doc.issue_date?.slice(0, 10) || '',
    dueDate: doc.due_date?.slice(0, 10) || '',
    status: doc.status,
    notes: doc.notes || '',
    items: (doc.items || []).map((i) => ({
      description: i.description,
      quantity: Number(i.quantity) || 1,
      unit_price: Number(i.unit_price) || 0,
    })),
  };
}

const money = (n: number) => `£${n.toFixed(2)}`;
// DD/MM/YYYY for documents
const fmtDate = (d: string | null | undefined) => {
  if (!d) return '—';
  const [y, m, day] = d.slice(0, 10).split('-');
  return y && m && day ? `${day}/${m}/${y}` : d;
};
const docTotal = (items: LineItem[]) =>
  items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0);

interface ContactOption {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  address: string | null;
}

const statusColors: Record<string, string> = {
  draft: 'bg-gray-400/10 text-gray-400',
  sent: 'bg-blue-400/10 text-blue-400',
  paid: 'bg-green-400/10 text-green-400',
  overdue: 'bg-red-400/10 text-red-400',
  accepted: 'bg-green-400/10 text-green-400',
  declined: 'bg-red-400/10 text-red-400',
  expired: 'bg-orange-400/10 text-orange-400',
};

// Renders the document as branded HTML using the site's actual fonts —
// the same layout as the pdfmake version, but the browser renders it, so
// fonts always resolve. Exported via the browser's print-to-PDF.
function buildPreviewHtml(doc: InvoiceDoc, logoUrl: string): string {
  const total = docTotal(doc.items || []);
  const title = doc.doc_type === 'quote' ? 'QUOTE' : 'INVOICE';

  const itemRows = (doc.items || [])
    .map((i, idx) => {
      const lines = String(i.description).split('\n').map((l) => l.trim()).filter(Boolean);
      const [heading, ...bullets] = lines.length ? lines : [''];
      const bulletHtml = bullets.length
        ? `<ul style="margin:12px 0 0 20px;padding:0;color:#9ca3af;font-size:10pt;line-height:1.7;">${bullets
            .map((b) => `<li style="margin-bottom:6px;">${b}</li>`)
            .join('')}</ul>`
        : '';
      return `<tr style="background:${idx % 2 === 0 ? '#0f131c' : '#1a2030'};">
        <td style="padding:18px 20px;">
          <div style="font-weight:700;font-size:11pt;color:#e5e7eb;margin-bottom:${bullets.length ? '2px' : '0'};">${heading}</div>${bulletHtml}
        </td>
        <td style="padding:18px 20px;text-align:right;font-size:11pt;color:#ffffff;">${money(
          Number(i.quantity) * Number(i.unit_price)
        )}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${doc.doc_number}</title>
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
    <span style="font-family:'Syne','Syne Fallback','Instrument Sans',sans-serif;font-weight:700;color:#dbf72c;font-size:11pt;">${title} ${doc.doc_number} — Preview</span>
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
        <div style="font-size:15pt;font-weight:700;color:#e5e7eb;letter-spacing:1px;margin:6px 0 24px;">${doc.doc_number}</div>
        <div class="muted">Balance Due</div>
        <div style="font-size:18pt;font-weight:700;color:#dbf72c;margin:4px 0 18px;">${money(total)}</div>
        <div class="muted">Issue Date</div>
        <div style="margin:4px 0 16px;">${fmtDate(doc.issue_date)}</div>
        <div class="muted">${doc.doc_type === 'quote' ? 'Valid Until' : 'Due Date'}</div>
        <div style="font-size:12pt;font-weight:700;margin-top:4px;">${fmtDate(doc.due_date)}</div>
      </div>
    </div>

    <div class="card" style="display:flex;gap:40px;">
      <div style="flex:1;">
        <div class="label" style="margin-bottom:12px;">CUSTOMER DETAILS</div>
        <div style="font-size:13pt;font-weight:700;color:#fff;margin-bottom:8px;">${doc.client_name}</div>
        <div class="muted" style="line-height:1.7;">
          ${doc.company || ''}
        </div>
      </div>
      <div style="flex:1;">
        <div class="label" style="margin-bottom:12px;">${doc.address ? 'CUSTOMER ADDRESS' : 'BUSINESS ADDRESS'}</div>
        <div class="muted" style="line-height:1.7;">${(doc.address || 'Unit 02, Hills Meadow Industrial Estate,\nPeel Road, Douglas, Isle of Man, IM1 5EA').replace(/\n/g, '<br/>')}</div>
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
        <span style="font-size:10pt;font-weight:700;color:#9ca3af;letter-spacing:1px;">${doc.doc_type === 'quote' ? 'TOTAL' : 'BALANCE DUE'}</span>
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
              <tr><td style="color:#9ca3af;padding-right:24px;vertical-align:top;">Reference</td><td style="color:#dbf72c;font-weight:700;">${doc.doc_number}</td></tr>
            </table>
          </div>`
        : ''
    }

    ${
      doc.notes
        ? `<div class="card"><div class="label" style="margin-bottom:12px;">NOTES</div><div class="muted" style="line-height:1.7;">${doc.notes.replace(/\n/g, '<br/>')}</div></div>`
        : ''
    }

    <div style="margin-top:40px;padding-top:24px;border-top:1px solid #2a3040;text-align:center;font-size:8pt;color:#6b7280;line-height:1.8;">
      <div style="margin-bottom:10px;">
        We Are LYNKS is a trading name of YELLOWBUSH LIMITED, a company incorporated in the Isle of Man under the Companies Acts 1931–2004 (Company No. 132894C).<br/>
        Registered Office: Unit 02, Hills Meadow Industrial Estate, Peel Road, Douglas, IM1 5EA, Isle of Man.
      </div>
      <div style="margin-bottom:10px;">
        <span style="font-weight:700;color:#9ca3af;">IOM Data Protection:</span> The content of this invoice is confidential and intended for the recipient specified in the message only. It is strictly forbidden to share any part of this invoice with any third party, without the written consent of the sender. If you received this message by mistake, please reply to this message and follow with its deletion, so we can ensure such a mistake does not occur.
      </div>
      <div>
        <span style="font-weight:700;color:#9ca3af;">Terms &amp; Conditions:</span> <span style="font-style:italic;">All deposits are non-refundable.</span>
      </div>
    </div>
  </div>
  </body></html>`;
}

function openPrintPdf(doc: InvoiceDoc) {
  const win = window.open('', '_blank', 'width=900,height=1200');
  if (!win) return;
  win.document.write(buildPreviewHtml(doc, `${window.location.origin}/new-logo.png`));
  win.document.close();
}

export default function InvoicesPage() {
  const [docs, setDocs] = useState<InvoiceDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'invoice' | 'quote'>('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [contacts, setContacts] = useState<ContactOption[]>([]);

  useEffect(() => {
    fetchDocs();
    fetch('/api/admin/contacts')
      .then((r) => r.json())
      .then((d) => setContacts(d.data || []))
      .catch(() => {});
  }, []);

  const fetchDocs = async () => {
    try {
      const response = await fetch('/api/admin/invoices');
      const data = await response.json();
      setDocs(data.data || []);
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  const visibleDocs = useMemo(
    () => docs.filter((d) => filter === 'all' || d.doc_type === filter),
    [docs, filter]
  );

  const selectedDoc = docs.find((d) => d.id === selectedId) || null;
  const panelOpen = isCreating || !!selectedDoc;

  const selectDoc = (doc: InvoiceDoc) => {
    setIsCreating(false);
    setSelectedId(doc.id);
    setForm(toFormState(doc));
    setError('');
  };

  const startCreating = (type: 'invoice' | 'quote' = 'invoice') => {
    setIsCreating(true);
    setSelectedId(null);
    setForm({ ...emptyForm, docType: type, items: [{ ...emptyItem }] });
    setError('');
  };

  const cancelPanel = () => {
    setIsCreating(false);
    setSelectedId(null);
    setError('');
  };

  const setItem = (idx: number, patch: Partial<LineItem>) => {
    const items = form.items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    setForm({ ...form, items });
  };

  const handleSave = async () => {
    if (!form.clientName || !form.issueDate) {
      setError('Client name and issue date are required.');
      return;
    }
    const items = form.items.filter((i) => i.description.trim());
    if (items.length === 0) {
      setError('Add at least one line item with a description.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = { ...form, items };
      const response = await fetch('/api/admin/invoices', {
        method: isCreating ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isCreating ? payload : { id: selectedId, ...payload }),
      });
      if (!response.ok) throw new Error((await response.json()).error || 'Failed to save');

      await fetchDocs();
      cancelPanel();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this document?')) return;

    try {
      const response = await fetch(`/api/admin/invoices?id=${id}`, { method: 'DELETE' });
      if (response.ok) {
        setDocs(docs.filter((d) => d.id !== id));
        if (selectedId === id) cancelPanel();
      }
    } catch (err) {
      console.error('Error deleting document:', err);
    }
  };

  // Builds an InvoiceDoc-shaped object from the current form so the
  // preview reflects edits before they're saved.
  const formToDoc = (): InvoiceDoc => ({
    id: selectedId ?? 0,
    doc_type: form.docType,
    doc_number: selectedDoc?.doc_number || (form.docType === 'quote' ? 'QUO-DRAFT' : 'INV-DRAFT'),
    client_name: form.clientName || 'Client name',
    client_email: form.clientEmail || null,
    client_phone: form.clientPhone || null,
    company: form.company || null,
    address: form.address || null,
    issue_date: form.issueDate,
    due_date: form.dueDate || null,
    status: form.status,
    notes: form.notes || null,
    items: form.items,
    created_at: '',
  });

  const statusOptions = form.docType === 'invoice'
    ? ['draft', 'sent', 'paid', 'overdue']
    : ['draft', 'sent', 'accepted', 'declined', 'expired'];

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Invoices &amp; Quotes</h1>
          <p className="text-gray-400">Create invoices and quotes, track their status, and export PDFs</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => startCreating('quote')}
            className="flex items-center gap-2 text-gray-300 border border-gray-700 px-5 py-3 rounded-lg font-semibold hover:bg-gray-800 transition-colors"
          >
            <Plus size={18} />
            New Quote
          </button>
          <button
            onClick={() => startCreating('invoice')}
            className="flex items-center gap-2 bg-[#dbf72c] text-[#0c0f17] px-5 py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300"
          >
            <Plus size={18} />
            New Invoice
          </button>
        </div>
      </div>

      {!panelOpen && (<>
      <div className="flex gap-2 mb-4">
        {(['all', 'invoice', 'quote'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === f
                ? 'bg-[#dbf72c] text-[#0c0f17]'
                : 'text-gray-400 border border-gray-700 hover:bg-gray-800'
            }`}
          >
            {f === 'all' ? 'All' : f === 'invoice' ? 'Invoices' : 'Quotes'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-white">Loading documents...</div>
      ) : (
        <div className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
          {visibleDocs.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="mx-auto mb-4 text-gray-600" size={40} />
              <p className="text-gray-400">No documents yet. Click &ldquo;New Invoice&rdquo; or &ldquo;New Quote&rdquo; to create one.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-800/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Number</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Client</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Issued</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Due</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-300">Total</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Status</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {visibleDocs.map((doc) => (
                    <tr
                      key={doc.id}
                      className={`hover:bg-gray-800/30 transition-colors cursor-pointer ${
                        selectedId === doc.id ? 'bg-gray-800/50' : ''
                      }`}
                      onClick={() => selectDoc(doc)}
                    >
                      <td className="px-4 py-3 text-white font-medium">{doc.doc_number}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          doc.doc_type === 'invoice' ? 'bg-[#dbf72c]/15 text-[#dbf72c]' : 'bg-purple-400/10 text-purple-400'
                        }`}>
                          {doc.doc_type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-white font-medium">{doc.client_name}</div>
                        <div className="text-gray-400 text-sm">{doc.company || doc.client_email || ''}</div>
                      </td>
                      <td className="px-4 py-3 text-gray-300">{fmtDate(doc.issue_date)}</td>
                      <td className="px-4 py-3 text-gray-300">{fmtDate(doc.due_date)}</td>
                      <td className="px-4 py-3 text-right text-white font-medium">{money(docTotal(doc.items || []))}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${statusColors[doc.status] || statusColors.draft}`}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openPrintPdf(doc);
                            }}
                            className="text-gray-400 hover:text-[#dbf72c] transition-colors"
                            title="Export PDF"
                          >
                            <FileDown size={18} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(doc.id);
                            }}
                            className="text-red-400 hover:text-red-300 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 text-gray-400 text-sm">
        Total documents: {visibleDocs.length}
      </div>
      </>)}

      {panelOpen && (
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 text-sm mb-1">
                  <button
                    onClick={cancelPanel}
                    className="text-gray-400 hover:text-[#dbf72c] transition-colors"
                  >
                    {form.docType === 'quote' ? 'Quotes' : 'Invoices'}
                  </button>
                  <span className="text-gray-600">/</span>
                  <span className="text-[#dbf72c] font-medium">
                    {isCreating ? 'New document' : form.clientName || selectedDoc?.doc_number}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white">
                  {isCreating ? `New ${form.docType === 'quote' ? 'Quote' : 'Invoice'}` : `Edit ${selectedDoc?.doc_number}`}
                </h3>
              </div>
              <button onClick={cancelPanel} className="text-gray-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5">
              {/* Header card — client details left, document meta right, like the invoice */}
              <div className="bg-[#151924] rounded-xl border border-gray-800 p-6 flex gap-8">
                <div className="flex-1 space-y-4">
                  <div className="text-[11px] font-bold tracking-wider text-[#dbf72c]">CUSTOMER DETAILS</div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Client name *</label>
                    <input
                      type="text"
                      list="contact-suggestions"
                      value={form.clientName}
                      onChange={(e) => {
                        const name = e.target.value;
                        const match = contacts.find((c) => c.name.toLowerCase() === name.toLowerCase());
                        setForm({
                          ...form,
                          clientName: name,
                          ...(match
                            ? {
                                clientEmail: match.email || form.clientEmail,
                                clientPhone: match.phone || form.clientPhone,
                                company: match.company || form.company,
                                address: match.address || form.address,
                              }
                            : {}),
                        });
                      }}
                      placeholder="Start typing to search saved contacts"
                      className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    />
                    <datalist id="contact-suggestions">
                      {contacts.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.email}{c.company ? ` — ${c.company}` : ''}
                        </option>
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Company</label>
                    <input
                      type="text"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Email</label>
                    <input
                      type="email"
                      value={form.clientEmail}
                      onChange={(e) => setForm({ ...form, clientEmail: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Phone</label>
                    <input
                      type="tel"
                      value={form.clientPhone}
                      onChange={(e) => setForm({ ...form, clientPhone: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Billing address</label>
                    <textarea
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      rows={3}
                      placeholder="Leave blank to use the We Are LYNKS business address"
                      className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    />
                  </div>
                </div>
                <div className="w-72 flex-shrink-0 space-y-4">
                  <div className="text-[11px] font-bold tracking-wider text-[#dbf72c]">DOCUMENT</div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Document type</label>
                    <select
                      value={form.docType}
                      onChange={(e) => setForm({ ...form, docType: e.target.value as 'invoice' | 'quote', status: 'draft' })}
                      className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    >
                      <option value="invoice">Invoice</option>
                      <option value="quote">Quote</option>
                    </select>
                  </div>
                  {!isCreating && (
                    <div>
                      <label className="text-xs text-gray-500 block mb-1">Status</label>
                      <select
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                      >
                        {statusOptions.map((s) => (
                          <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">Issue date *</label>
                    <input
                      type="date"
                      value={form.issueDate}
                      onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 block mb-1">{form.docType === 'quote' ? 'Valid until' : 'Due date'}</label>
                    <input
                      type="date"
                      value={form.dueDate}
                      onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    />
                  </div>
                  <div className="pt-2 border-t border-gray-800">
                    <div className="text-xs text-gray-500">Balance Due</div>
                    <div className="text-2xl font-bold text-[#dbf72c]">{money(docTotal(form.items))}</div>
                  </div>
                </div>
              </div>

              {/* Items card — lime header like the invoice table */}
              <div className="bg-[#151924] rounded-xl border border-gray-800 overflow-hidden">
                <div className="bg-[#dbf72c] px-5 py-2.5 flex items-center justify-between">
                  <div className="grid grid-cols-[1fr_80px_110px_100px_28px] gap-2 w-full text-[11px] font-bold tracking-wider text-[#0c0f17]">
                    <span>DESCRIPTION</span>
                    <span className="text-center">QTY</span>
                    <span className="text-right">PRICE</span>
                    <span className="text-right">AMOUNT</span>
                    <span />
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  {form.items.map((item, idx) => {
                    const [itemTitle, ...itemBody] = String(item.description).split('\n');
                    return (
                    <div key={idx} className="grid grid-cols-[1fr_80px_110px_100px_28px] gap-2 items-start">
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={itemTitle}
                          onChange={(e) =>
                            setItem(idx, { description: [e.target.value, ...itemBody].join('\n') })
                          }
                          placeholder="Item title (bold on the PDF)"
                          className="w-full px-3 py-2 rounded-lg bg-gray-800/60 border border-gray-700 text-white text-sm font-semibold focus:outline-none focus:border-[#dbf72c]"
                        />
                        <textarea
                          value={itemBody.join('\n')}
                          onChange={(e) =>
                            setItem(idx, { description: [itemTitle, ...e.target.value.split('\n')].join('\n') })
                          }
                          placeholder="Description — each line becomes a bullet point on the PDF"
                          className="w-full min-h-[300px] px-3 py-2 rounded-lg bg-gray-800/60 border border-gray-700 text-white text-sm focus:outline-none focus:border-[#dbf72c]"
                        />
                      </div>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => setItem(idx, { quantity: Number(e.target.value) })}
                        min={0}
                        step="any"
                        className="px-3 py-2 rounded-lg bg-gray-800/60 border border-gray-700 text-white text-sm text-center focus:outline-none focus:border-[#dbf72c]"
                      />
                      <input
                        type="number"
                        value={item.unit_price}
                        onChange={(e) => setItem(idx, { unit_price: Number(e.target.value) })}
                        min={0}
                        step="any"
                        placeholder="Price"
                        className="px-3 py-2 rounded-lg bg-gray-800/60 border border-gray-700 text-white text-sm text-right focus:outline-none focus:border-[#dbf72c]"
                      />
                      <div className="py-2 text-right text-sm font-medium text-white">
                        {money((Number(item.quantity) || 0) * (Number(item.unit_price) || 0))}
                      </div>
                      <button
                        onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}
                        className="py-2 text-red-400 hover:text-red-300 flex justify-center"
                        disabled={form.items.length === 1}
                      >
                        <X size={16} />
                      </button>
                    </div>
                    );
                  })}
                  <button
                    onClick={() => setForm({ ...form, items: [...form.items, { ...emptyItem }] })}
                    className="flex items-center gap-1 text-sm text-[#dbf72c] hover:text-white transition-colors pt-1"
                  >
                    <Plus size={14} /> Add item
                  </button>
                </div>
                <div className="px-5 py-3 border-t border-gray-800 flex justify-end items-center gap-4">
                  <span className="text-[11px] font-bold tracking-wider text-gray-400">{form.docType === 'quote' ? 'TOTAL' : 'BALANCE DUE'}</span>
                  <span className="text-lg font-bold text-[#dbf72c]">{money(docTotal(form.items))}</span>
                </div>
              </div>

              {/* Notes card */}
              <div className="bg-[#151924] rounded-xl border border-gray-800 p-6">
                <div className="text-[11px] font-bold tracking-wider text-[#dbf72c] mb-4">NOTES</div>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  placeholder="e.g. Payment terms, bank details"
                  className="w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                />
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 bg-[#dbf72c] text-[#0c0f17] px-4 py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : isCreating ? 'Create' : 'Save Changes'}
                </button>
                <button
                  onClick={() => openPrintPdf(formToDoc())}
                  className="flex items-center gap-2 px-4 py-3 rounded-lg font-semibold text-gray-300 border border-gray-700 hover:bg-gray-800 transition-colors"
                >
                  <Eye size={18} />
                  Preview &amp; PDF
                </button>
                <button
                  onClick={cancelPanel}
                  className="px-4 py-3 rounded-lg font-semibold text-gray-300 border border-gray-700 hover:bg-gray-800 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
      )}
    </div>
  );
}
