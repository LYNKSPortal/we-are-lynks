'use client';

import { useEffect, useState } from 'react';
import { Trash2, Plus, FileText, FileDown, X, Eye, ChevronUp, ChevronDown, Send } from 'lucide-react';
import { fmtDate, openProposalPdf, type ProposalDoc } from '@/lib/documentPreview';

interface Proposal extends ProposalDoc {
  contact_id: number | null;
  status: string;
}

interface BodySection {
  title: string;
  body: string;
}

type FormState = {
  title: string;
  contactId: number | null;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  company: string;
  address: string;
  issueDate: string;
  validUntil: string;
  status: string;
  sections: BodySection[];
};

const emptyForm = (): FormState => ({
  title: '',
  contactId: null,
  clientName: '',
  clientEmail: '',
  clientPhone: '',
  company: '',
  address: '',
  issueDate: new Date().toISOString().slice(0, 10),
  validUntil: '',
  status: 'draft',
  sections: [{ title: '', body: '' }],
});

// Splits the stored body text back into title+body boxes using the same
// heading rules as the PDF renderer: "N. Title" or a short unpunctuated
// first line becomes the box title; everything else is the box body.
function isHeadingLine(line: string, next: string | undefined, singleLineBlock: boolean): boolean {
  if (/^[-•]\s+/.test(line)) return false;
  if (line.length > 80 || /[.!?,;:]$/.test(line)) return false;
  if (singleLineBlock) return true;
  if (!next) return false;
  return /^[-•]\s+/.test(next) || /[.!?]$/.test(next);
}

function parseBodyToSections(text: string): BodySection[] {
  const blocks = String(text || '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const sections: BodySection[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const first = lines[0];
    const numbered = /^\d+\.\s+/.test(first);
    const heading = numbered || isHeadingLine(first, lines[1], lines.length === 1);
    if (heading) {
      sections.push({ title: first, body: lines.slice(1).join('\n') });
    } else if (sections.length) {
      const last = sections[sections.length - 1];
      last.body = last.body ? `${last.body}\n\n${lines.join('\n')}` : lines.join('\n');
    } else {
      sections.push({ title: '', body: lines.join('\n') });
    }
  }
  return sections.length ? sections : [{ title: '', body: '' }];
}

function sectionsToBody(sections: BodySection[]): string {
  return sections
    .map((s) => (s.title.trim() ? `${s.title.trim()}\n\n${s.body.trim()}` : s.body.trim()))
    .filter((b) => b.length)
    .join('\n\n');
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
  accepted: 'bg-green-400/10 text-green-400',
  declined: 'bg-red-400/10 text-red-400',
  expired: 'bg-orange-400/10 text-orange-400',
};

const statusOptions = ['draft', 'sent', 'accepted', 'declined', 'expired'];

function toFormState(p: Proposal): FormState {
  return {
    title: p.title || '',
    contactId: p.contact_id,
    clientName: p.client_name,
    clientEmail: p.client_email || '',
    clientPhone: p.client_phone || '',
    company: p.company || '',
    address: p.address || '',
    issueDate: p.issue_date?.slice(0, 10) || '',
    validUntil: p.valid_until?.slice(0, 10) || '',
    status: p.status || 'draft',
    sections: parseBodyToSections(p.body),
  };
}

const input = 'w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]';
const label = 'text-xs text-gray-500 block mb-1';

export default function ProposalsPage() {
  const [docs, setDocs] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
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
      const r = await fetch('/api/admin/proposals');
      const d = await r.json();
      setDocs(d.data || []);
    } catch (err) {
      console.error('Error fetching proposals:', err);
    } finally {
      setLoading(false);
    }
  };

  const selectedDoc = docs.find((d) => d.id === selectedId) || null;
  const panelOpen = isCreating || !!selectedDoc;

  const selectDoc = (doc: Proposal) => {
    setIsCreating(false);
    setSelectedId(doc.id);
    setForm(toFormState(doc));
    setError('');
  };

  const startCreating = () => {
    setIsCreating(true);
    setSelectedId(null);
    setForm(emptyForm());
    setError('');
  };

  const cancelPanel = () => {
    setIsCreating(false);
    setSelectedId(null);
    setError('');
  };

  const handleSave = async (sendEmail = false) => {
    if (!form.clientName) {
      setError('Client name is required.');
      return;
    }
    if (!form.sections.some((s) => s.title.trim() || s.body.trim())) {
      setError('Proposal content is required.');
      return;
    }
    if (sendEmail && !form.clientEmail) {
      setError('Client email is required to send to the customer.');
      return;
    }
    if (sendEmail && !confirm(`Save and email this proposal to ${form.clientEmail}?`)) {
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title,
        contactId: form.contactId,
        clientName: form.clientName,
        clientEmail: form.clientEmail,
        clientPhone: form.clientPhone,
        company: form.company,
        address: form.address,
        bodyText: sectionsToBody(form.sections),
        issueDate: form.issueDate || null,
        validUntil: form.validUntil || null,
        status: form.status,
        sendEmail,
      };
      const r = await fetch('/api/admin/proposals', {
        method: isCreating ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isCreating ? payload : { id: selectedId, ...payload }),
      });
      if (!r.ok) throw new Error((await r.json()).error || 'Failed to save');
      if (sendEmail) alert(`Proposal emailed to ${form.clientEmail}`);
      await fetchDocs();
      cancelPanel();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this proposal?')) return;
    const r = await fetch(`/api/admin/proposals?id=${id}`, { method: 'DELETE' });
    if (r.ok) {
      setDocs(docs.filter((d) => d.id !== id));
      if (selectedId === id) cancelPanel();
    }
  };

  const formToDoc = (): Proposal => ({
    id: selectedId ?? 0,
    proposal_number: selectedDoc?.proposal_number || 'PRO-DRAFT',
    contact_id: form.contactId,
    title: form.title,
    client_name: form.clientName || 'Client name',
    client_email: form.clientEmail || null,
    client_phone: form.clientPhone || null,
    company: form.company || null,
    address: form.address || null,
    body: sectionsToBody(form.sections),
    issue_date: form.issueDate || null,
    valid_until: form.validUntil || null,
    status: form.status,
  });

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Proposals</h1>
          <p className="text-gray-400">Write a proposal for a customer and export it as a branded PDF</p>
        </div>
        <button
          onClick={startCreating}
          className="flex items-center gap-2 bg-[#dbf72c] text-[#0c0f17] px-5 py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300"
        >
          <Plus size={18} />
          New Proposal
        </button>
      </div>

      {!panelOpen && (
        <>
          {loading ? (
            <div className="text-white">Loading proposals...</div>
          ) : (
            <div className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
              {docs.length === 0 ? (
                <div className="p-12 text-center">
                  <FileText className="mx-auto mb-4 text-gray-600" size={40} />
                  <p className="text-gray-400">No proposals yet. Click &ldquo;New Proposal&rdquo; to create one.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-800/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Number</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Client</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Title</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Issued</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Valid until</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Status</th>
                        <th className="px-4 py-3 text-right text-sm font-semibold text-gray-300">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {docs.map((doc) => (
                        <tr
                          key={doc.id}
                          className={`hover:bg-gray-800/30 transition-colors cursor-pointer ${selectedId === doc.id ? 'bg-gray-800/50' : ''}`}
                          onClick={() => selectDoc(doc)}
                        >
                          <td className="px-4 py-3 text-white font-medium">{doc.proposal_number}</td>
                          <td className="px-4 py-3">
                            <div className="text-white font-medium">{doc.client_name}</div>
                            <div className="text-gray-400 text-sm">{doc.company || doc.client_email || ''}</div>
                          </td>
                          <td className="px-4 py-3 text-gray-300">{doc.title || '-'}</td>
                          <td className="px-4 py-3 text-gray-300">{fmtDate(doc.issue_date)}</td>
                          <td className="px-4 py-3 text-gray-300">{fmtDate(doc.valid_until)}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${statusColors[doc.status] || statusColors.draft}`}>
                              {doc.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex justify-end gap-3">
                              <button
                                onClick={(e) => { e.stopPropagation(); openProposalPdf(doc); }}
                                className="text-gray-400 hover:text-[#dbf72c] transition-colors"
                                title="Export PDF"
                              >
                                <FileDown size={18} />
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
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
          <div className="mt-4 text-gray-400 text-sm">Total proposals: {docs.length}</div>
        </>
      )}

      {panelOpen && (
        <div className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 text-sm mb-1">
                <button onClick={cancelPanel} className="text-gray-400 hover:text-[#dbf72c] transition-colors">Proposals</button>
                <span className="text-gray-600">/</span>
                <span className="text-[#dbf72c] font-medium">{isCreating ? 'New proposal' : form.clientName || selectedDoc?.proposal_number}</span>
              </div>
              <h3 className="text-xl font-bold text-white">{isCreating ? 'New Proposal' : `Edit ${selectedDoc?.proposal_number}`}</h3>
            </div>
            <button onClick={cancelPanel} className="text-gray-400 hover:text-white"><X size={20} /></button>
          </div>

          <div className="space-y-5">
            {/* Header card: client details left, document meta right */}
            <div className="bg-[#151924] rounded-xl border border-gray-800 p-6 flex gap-8">
              <div className="flex-1 space-y-4">
                <div className="text-[11px] font-bold tracking-wider text-[#dbf72c]">CUSTOMER DETAILS</div>
                <div>
                  <label className={label}>Client name *</label>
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
                              contactId: match.id,
                              clientEmail: match.email || form.clientEmail,
                              clientPhone: match.phone || form.clientPhone,
                              company: match.company || form.company,
                              address: match.address || form.address,
                            }
                          : {}),
                      });
                    }}
                    placeholder="Start typing to search saved contacts"
                    className={input}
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
                  <label className={label}>Company</label>
                  <input type="text" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className={input} />
                </div>
                <div>
                  <label className={label}>Email</label>
                  <input type="email" value={form.clientEmail} onChange={(e) => setForm({ ...form, clientEmail: e.target.value })} className={input} />
                </div>
                <div>
                  <label className={label}>Phone</label>
                  <input type="tel" value={form.clientPhone} onChange={(e) => setForm({ ...form, clientPhone: e.target.value })} className={input} />
                </div>
                <div>
                  <label className={label}>Customer address</label>
                  <textarea
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    rows={3}
                    placeholder="Leave blank to use the We Are LYNKS business address"
                    className={input}
                  />
                </div>
              </div>
              <div className="w-72 flex-shrink-0 space-y-4">
                <div className="text-[11px] font-bold tracking-wider text-[#dbf72c]">DOCUMENT</div>
                <div>
                  <label className={label}>Proposal title</label>
                  <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Website rebuild" className={input} />
                </div>
                {!isCreating && (
                  <div>
                    <label className={label}>Status</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={input}>
                      {statusOptions.map((s) => (
                        <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className={label}>Issue date</label>
                  <input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className={input} />
                </div>
                <div>
                  <label className={label}>Valid until</label>
                  <input type="date" value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} className={input} />
                </div>
              </div>
            </div>

            {/* Proposal body: title + description boxes */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-bold tracking-wider text-[#dbf72c]">PROPOSAL</div>
                <button
                  onClick={() => setForm({ ...form, sections: [...form.sections, { title: '', body: '' }] })}
                  className="flex items-center gap-2 text-sm text-gray-300 border border-gray-700 rounded-lg px-3 py-1.5 hover:bg-gray-800 hover:text-[#dbf72c] transition-colors"
                >
                  <Plus size={15} />
                  Add box
                </button>
              </div>
              {form.sections.map((section, i) => {
                const updateSection = (patch: Partial<BodySection>) =>
                  setForm({ ...form, sections: form.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
                const move = (dir: -1 | 1) => {
                  const target = i + dir;
                  if (target < 0 || target >= form.sections.length) return;
                  const next = [...form.sections];
                  [next[i], next[target]] = [next[target], next[i]];
                  setForm({ ...form, sections: next });
                };
                return (
                  <div key={i} className="bg-[#151924] rounded-xl border border-gray-800 p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 space-y-3">
                        <input
                          type="text"
                          value={section.title}
                          onChange={(e) => updateSection({ title: e.target.value })}
                          placeholder="Box title (e.g. 1. Project Overview)"
                          className={input + ' font-semibold'}
                        />
                        <textarea
                          value={section.body}
                          onChange={(e) => updateSection({ body: e.target.value })}
                          rows={Math.min(Math.max(section.body.split('\n').length + 1, 4), 30)}
                          placeholder="Description, paragraphs and '- ' bullets appear under this title on the PDF."
                          className={input + ' whitespace-pre-wrap leading-relaxed'}
                        />
                      </div>
                      <div className="flex flex-col gap-1 flex-shrink-0 pt-0.5">
                        <button
                          onClick={() => move(-1)}
                          disabled={i === 0}
                          title="Move up"
                          className="p-1.5 rounded-md text-gray-400 hover:text-[#dbf72c] hover:bg-gray-800 transition-colors disabled:opacity-30 disabled:hover:text-gray-400 disabled:hover:bg-transparent"
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          onClick={() => move(1)}
                          disabled={i === form.sections.length - 1}
                          title="Move down"
                          className="p-1.5 rounded-md text-gray-400 hover:text-[#dbf72c] hover:bg-gray-800 transition-colors disabled:opacity-30 disabled:hover:text-gray-400 disabled:hover:bg-transparent"
                        >
                          <ChevronDown size={16} />
                        </button>
                        <button
                          onClick={() => setForm({ ...form, sections: form.sections.filter((_, j) => j !== i) })}
                          title="Remove box"
                          className="p-1.5 rounded-md text-gray-400 hover:text-red-400 hover:bg-gray-800 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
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
                onClick={() => openProposalPdf(formToDoc())}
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
