'use client';

import { useEffect, useMemo, useState } from 'react';
import { Trash2, Plus, FileText, FileDown, X, Eye, Send, BellRing } from 'lucide-react';
import { type InvoiceDoc, type LineItem, money, fmtDate, docTotal, openPrintPdf } from '@/lib/documentPreview';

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
    docType: doc.doc_type === 'quote' ? 'quote' : 'invoice',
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

export default function InvoicesPage() {
  const [docs, setDocs] = useState<InvoiceDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [contacts, setContacts] = useState<ContactOption[]>([]);
  const [reminderDoc, setReminderDoc] = useState<InvoiceDoc | null>(null);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderError, setReminderError] = useState('');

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

  const visibleDocs = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return docs
      .filter((d) => d.doc_type !== 'proposal')
      .map((d) =>
        d.doc_type === 'invoice' && d.status === 'sent' && d.due_date && d.due_date.slice(0, 10) < today
          ? { ...d, status: 'overdue' }
          : d
      );
  }, [docs]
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

  const handleSave = async (sendEmail = false) => {
    if (!form.clientName || !form.issueDate) {
      setError('Client name and issue date are required.');
      return;
    }
    const items = form.items.filter((i) => i.description.trim());
    if (items.length === 0) {
      setError('Add at least one line item with a description.');
      return;
    }
    if (sendEmail && !form.clientEmail) {
      setError('Client email is required to send to the customer.');
      return;
    }
    if (sendEmail && !confirm(`Save and email this ${form.docType} to ${form.clientEmail}?`)) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = { ...form, items, sendEmail };
      const response = await fetch('/api/admin/invoices', {
        method: isCreating ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isCreating ? payload : { id: selectedId, ...payload }),
      });
      if (!response.ok) throw new Error((await response.json()).error || 'Failed to save');
      const result = await response.json();
      if (sendEmail) {
        if (result.emailSent) {
          alert(`${form.docType === 'quote' ? 'Quote' : 'Invoice'} emailed to ${form.clientEmail}`);
        } else {
          setError(`Saved, but the email was NOT sent to the customer. ${result.emailError || 'Email delivery failed.'} The document remains in draft — try Send again once email is working.`);
          await fetchDocs();
          return;
        }
      }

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

  const handleSendReminder = async () => {
    if (!reminderDoc || sendingReminder) return;
    setSendingReminder(true);
    setReminderError('');
    try {
      const response = await fetch('/api/admin/invoices', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reminderDoc.id, action: 'reminder' }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Reminder failed to send');
      alert(`Payment reminder emailed to ${reminderDoc.client_email}`);
      setReminderDoc(null);
    } catch (err) {
      setReminderError(err instanceof Error ? err.message : 'Reminder failed to send');
    } finally {
      setSendingReminder(false);
    }
  };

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
      {loading ? (
        <div className="text-white">Loading documents...</div>
      ) : visibleDocs.length === 0 ? (
        <div className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
          <div className="p-12 text-center">
            <FileText className="mx-auto mb-4 text-gray-600" size={40} />
            <p className="text-gray-400">No documents yet. Click &ldquo;New Invoice&rdquo; or &ldquo;New Quote&rdquo; to create one.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {['draft', 'sent', 'paid', 'overdue', 'accepted', 'declined', 'expired']
            .map((s) => ({ status: s, rows: visibleDocs.filter((d) => d.status === s) }))
            .filter((g) => g.rows.length > 0 || ['draft', 'sent', 'paid', 'overdue'].includes(g.status))
            .map((g) => (
              <div key={g.status} className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
                <div className="px-4 py-3 bg-gray-800/50 flex items-center justify-between">
                  <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[g.status] || statusColors.draft}`}>
                    {g.status}
                  </span>
                  <span className="text-xs text-gray-500">{g.rows.length}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full table-fixed">
                    <colgroup>
                      <col className="w-[12%]" />
                      <col className="w-[9%]" />
                      <col className="w-[29%]" />
                      <col className="w-[13%]" />
                      <col className="w-[13%]" />
                      <col className="w-[13%]" />
                      <col className="w-[11%]" />
                    </colgroup>
                    <thead className="bg-gray-800/30">
                      <tr>
                        <th className="px-4 py-2.5 text-left text-sm font-semibold text-gray-300">Number</th>
                        <th className="px-4 py-2.5 text-left text-sm font-semibold text-gray-300">Type</th>
                        <th className="px-4 py-2.5 text-left text-sm font-semibold text-gray-300">Client</th>
                        <th className="px-4 py-2.5 text-left text-sm font-semibold text-gray-300">Issued</th>
                        <th className="px-4 py-2.5 text-left text-sm font-semibold text-gray-300">Due</th>
                        <th className="px-4 py-2.5 text-right text-sm font-semibold text-gray-300">Total</th>
                        <th className="px-4 py-2.5 text-right text-sm font-semibold text-gray-300">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {g.rows.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-4 py-6 text-center text-gray-600 text-sm">
                            No {g.status} documents
                          </td>
                        </tr>
                      )}
                      {g.rows.map((doc) => (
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
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-3">
                              {doc.doc_type === 'invoice' && (doc.status === 'sent' || doc.status === 'overdue') && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setReminderError('');
                                    setReminderDoc(doc);
                                  }}
                                  className={`transition-colors ${doc.client_email ? 'text-gray-400 hover:text-[#dbf72c]' : 'text-gray-700 cursor-not-allowed'}`}
                                  title={doc.client_email ? 'Send payment reminder' : 'Add a client email to send a reminder'}
                                  disabled={!doc.client_email}
                                >
                                  <BellRing size={18} />
                                </button>
                              )}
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
                    <tfoot className="bg-gray-800/30">
                      <tr>
                        <td colSpan={5} className="px-4 py-3 text-right text-sm font-semibold text-gray-300">
                          Total {g.status}
                        </td>
                        <td className="px-4 py-3 text-right text-sm font-bold text-[#dbf72c]">
                          {money(g.rows.reduce((sum, doc) => sum + docTotal(doc.items || []), 0))}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            ))}
        </div>
      )}

      <div className="mt-4 text-gray-400 text-sm">
        Total documents: {visibleDocs.length}
      </div>
      </>)}

      {reminderDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => !sendingReminder && setReminderDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reminder-title"
            className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="reminder-title" className="text-xl font-semibold text-white mb-3">Send Payment Reminder</h2>
            <p className="text-gray-400 text-sm mb-2">
              Email a payment reminder to the customer, with the invoice PDF attached:
            </p>
            <div className="bg-gray-800/60 rounded-lg p-4 mb-4 text-sm space-y-1">
              <div className="text-white font-medium">{reminderDoc.doc_number}</div>
              <div className="text-gray-300">{reminderDoc.client_name}</div>
              <div className="text-[#dbf72c]">{reminderDoc.client_email}</div>
              <div className="text-gray-400">Balance due: <span className="text-white font-semibold">{money(docTotal(reminderDoc.items || []))}</span></div>
            </div>
            {reminderError && <p role="alert" className="text-red-400 text-sm mb-4">{reminderError}</p>}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReminderDoc(null)}
                disabled={sendingReminder}
                className="text-gray-300 px-4 py-2 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendReminder}
                disabled={sendingReminder}
                className="flex items-center gap-2 bg-[#dbf72c] text-[#0c0f17] font-semibold rounded-lg px-5 py-2 disabled:opacity-50"
              >
                <Send size={16} />
                {sendingReminder ? 'Sending…' : 'Send Reminder'}
              </button>
            </div>
          </div>
        </div>
      )}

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
              {/* Header card: client details left, document meta right */}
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
                          {c.email}{c.company ? ` · ${c.company}` : ''}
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

              {/* Items card: lime header like the invoice table */}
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
                          placeholder="Description, each line becomes a bullet point on the PDF"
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
                  onClick={() => handleSave(false)}
                  disabled={saving}
                  className="flex-1 bg-[#dbf72c] text-[#0c0f17] px-4 py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : isCreating ? 'Create' : 'Save'}
                </button>
                <button
                  onClick={() => handleSave(true)}
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-3 rounded-lg font-semibold text-[#dbf72c] border border-[#dbf72c]/50 hover:bg-[#dbf72c]/10 transition-colors disabled:opacity-50"
                  title={form.clientEmail ? `Save and email to ${form.clientEmail}` : 'Add a client email to enable sending'}
                >
                  <Send size={16} />
                  Save &amp; Send to Customer
                </button>
                <button
                  onClick={() => openPrintPdf(formToDoc())}
                  className="flex items-center gap-2 px-4 py-3 rounded-lg font-semibold text-gray-300 border border-gray-700 hover:bg-gray-800 transition-colors"
                >
                  <Eye size={18} />
                  Preview &amp; PDF
                </button>
                {!isCreating && form.docType === 'invoice' && (
                  <button
                    onClick={() => {
                      setReminderError('');
                      setReminderDoc(selectedDoc);
                    }}
                    disabled={!form.clientEmail}
                    className="flex items-center gap-2 px-4 py-3 rounded-lg font-semibold text-gray-300 border border-gray-700 hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    title={form.clientEmail ? `Send payment reminder to ${form.clientEmail}` : 'Add a client email to send a reminder'}
                  >
                    <BellRing size={18} />
                    Send Reminder
                  </button>
                )}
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
