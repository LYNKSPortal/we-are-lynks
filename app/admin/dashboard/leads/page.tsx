'use client';

import { useEffect, useState } from 'react';
import { Trash2, Plus, X } from 'lucide-react';

interface SocialLink {
  platform: string;
  url: string;
}

interface Lead {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  service_interest: string | null;
  source: string | null;
  status: string;
  emails: string[] | null;
  phones: string[] | null;
  addresses: string[] | null;
  socials: SocialLink[] | null;
  estimated_value: number | null;
  next_follow_up: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

type LeadForm = {
  name: string;
  emails: string[];
  phones: string[];
  addresses: string[];
  socials: SocialLink[];
  company: string;
  service_interest: string;
  source: string;
  status: string;
  estimated_value: string;
  next_follow_up: string;
  notes: string;
};

const emptyForm: LeadForm = {
  name: '',
  emails: [''],
  phones: [''],
  addresses: [''],
  socials: [],
  company: '',
  service_interest: '',
  source: '',
  status: 'new',
  estimated_value: '',
  next_follow_up: '',
  notes: '',
};

const SOCIAL_PLATFORMS = ['Facebook', 'Instagram', 'Google', 'LinkedIn', 'TikTok', 'Best Business Guide (BBG)', 'Website', 'Other'];

const STATUSES = ['new', 'yellow', 'green', 'red'];

const COLUMNS: { status: string; label: string; dot: string; header: string }[] = [
  { status: 'new', label: 'New', dot: 'bg-gray-400', header: 'text-gray-300' },
  { status: 'yellow', label: 'In Progress', dot: 'bg-yellow-400', header: 'text-yellow-300' },
  { status: 'green', label: 'Interested', dot: 'bg-[#dbf72c]', header: 'text-[#dbf72c]' },
  { status: 'red', label: 'Not Interested', dot: 'bg-red-500', header: 'text-red-400' },
];

const statusLabel = (s: string) =>
  ({ new: 'New', yellow: 'In Progress', green: 'Interested', red: 'Not Interested' }[s] || s);

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<LeadForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLeads();
    const channel = new BroadcastChannel('lynks-leads');
    channel.onmessage = () => fetchLeads();
    return () => channel.close();
  }, []);

  const broadcastChange = () => {
    try {
      new BroadcastChannel('lynks-leads').postMessage('updated');
    } catch {
      // BroadcastChannel unsupported — skip cross-tab sync
    }
  };

  const fetchLeads = async () => {
    try {
      const response = await fetch('/api/admin/leads');
      const data = await response.json();
      setLeads(data.data || []);
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectLead = (lead: Lead) => {
    setIsCreating(false);
    setSelectedId(lead.id);
    const emails = lead.emails?.length ? lead.emails : lead.email ? [lead.email] : [''];
    const phones = lead.phones?.length ? lead.phones : lead.phone ? [lead.phone] : [''];
    const addresses = lead.addresses?.length ? lead.addresses : [''];
    setForm({
      name: lead.name,
      emails,
      phones,
      addresses,
      socials: lead.socials || [],
      company: lead.company || '',
      service_interest: lead.service_interest || '',
      source: lead.source || '',
      status: lead.status,
      estimated_value: lead.estimated_value != null ? String(lead.estimated_value) : '',
      next_follow_up: lead.next_follow_up ? lead.next_follow_up.slice(0, 10) : '',
      notes: lead.notes || '',
    });
    setError('');
  };

  const startCreating = () => {
    setIsCreating(true);
    setSelectedId(null);
    setForm(emptyForm);
    setError('');
  };

  const closeModal = () => {
    setIsCreating(false);
    setSelectedId(null);
    setError('');
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setError('Name is required.');
      return;
    }

    setSaving(true);
    setError('');

    const emails = form.emails.map((e) => e.trim()).filter(Boolean);
    const phones = form.phones.map((p) => p.trim()).filter(Boolean);
    const addresses = form.addresses.map((a) => a.trim()).filter(Boolean);
    const socials = form.socials.filter((s) => s.url.trim());

    const payload = {
      ...form,
      email: emails[0] || null,
      phone: phones[0] || null,
      emails,
      phones,
      addresses,
      socials,
      estimated_value: form.estimated_value ? parseFloat(form.estimated_value) : null,
      next_follow_up: form.next_follow_up || null,
    };

    try {
      const response = await fetch('/api/admin/leads', {
        method: isCreating ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isCreating ? payload : { id: selectedId, ...payload }),
      });
      if (!response.ok) throw new Error((await response.json()).error || 'Failed to save');
      await fetchLeads();
      broadcastChange();
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this lead?')) return;

    try {
      const response = await fetch(`/api/admin/leads?id=${id}`, { method: 'DELETE' });
      if (response.ok) {
        setLeads(leads.filter((l) => l.id !== id));
        broadcastChange();
        if (selectedId === id) closeModal();
      }
    } catch (error) {
      console.error('Error deleting lead:', error);
    }
  };

  const modalOpen = isCreating || selectedId !== null;
  const inputClass = 'w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]';

  const num = (i: number, total: number) => (total > 1 ? ` ${String(i + 1).padStart(2, '0')}` : '');

  const Field = ({ label, value, valueClass = 'text-gray-300' }: { label: string; value: string; valueClass?: string }) => (
    <div className="truncate">
      <span className="text-gray-500">{label}: </span>
      <span className={valueClass}>{value}</span>
    </div>
  );

  const renderCards = (status: string) =>
    leads
      .filter((l) => l.status === status)
      .map((lead) => {
        const emails = lead.emails?.length ? lead.emails : lead.email ? [lead.email] : [];
        const phones = lead.phones?.length ? lead.phones : lead.phone ? [lead.phone] : [];
        const addresses = lead.addresses?.filter(Boolean) || [];
        const socials = lead.socials?.filter((s) => s.url) || [];
        return (
          <div
            key={lead.id}
            onClick={() => selectLead(lead)}
            className={`bg-gray-900/70 border rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:border-[#dbf72c]/50 hover:shadow-lg hover:shadow-[#dbf72c]/5 ${
              selectedId === lead.id ? 'border-[#dbf72c]/60' : 'border-gray-800'
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="text-[#dbf72c] font-semibold truncate">{lead.company || lead.name}</div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(lead.id);
                }}
                className="text-gray-600 hover:text-red-400 transition-colors shrink-0"
              >
                <Trash2 size={16} />
              </button>
            </div>
            <div className="space-y-1.5 text-sm">
              <Field label="Name" value={lead.name} valueClass="text-white font-medium" />
              {emails.map((e, i) => (
                <Field key={e} label={`Email${num(i, emails.length)}`} value={e} />
              ))}
              {phones.map((p, i) => (
                <Field key={p} label={`Number${num(i, phones.length)}`} value={p} />
              ))}
              {lead.company && <Field label="Company Name" value={lead.company} />}
              {lead.service_interest && <Field label="Service Interest" value={lead.service_interest} />}
              {lead.source && <Field label="Source" value={lead.source} />}
              {lead.estimated_value != null && (
                <Field
                  label="Est. Value"
                  value={`£${Number(lead.estimated_value).toLocaleString()}`}
                  valueClass="text-[#dbf72c]"
                />
              )}
              {lead.next_follow_up && (
                <Field
                  label="Next Follow-Up"
                  value={new Date(lead.next_follow_up).toLocaleDateString('en-GB')}
                />
              )}
              {addresses.map((a, i) => (
                <div key={a} className="line-clamp-2">
                  <span className="text-gray-500">Address{num(i, addresses.length)}: </span>
                  <span className="text-gray-400">{a}</span>
                </div>
              ))}
              {socials.map((s, i) => (
                <Field key={`${s.platform}-${i}`} label={s.platform} value={s.url} valueClass="text-[#dbf72c]/70" />
              ))}
            </div>
          </div>
        );
      });

  const renderTable = (status: string, label: string, dot: string, headerClass: string) => {
    const count = leads.filter((l) => l.status === status).length;
    return (
      <div key={status} className="bg-gray-900/40 rounded-2xl border border-gray-800 overflow-hidden">
        <div className="px-4 py-3 bg-gray-800/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${dot}`} />
            <h2 className={`font-semibold ${headerClass}`}>{label}</h2>
          </div>
          <span className="text-xs text-gray-500">{count}</span>
        </div>
        {count === 0 ? (
          <div className="py-8 text-center text-gray-600 text-sm">No leads</div>
        ) : (
          <div className="p-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {renderCards(status)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Project Leads</h1>
          <p className="text-gray-400">Track potential customers from first contact through to won or lost</p>
        </div>
        <button
          onClick={startCreating}
          className="flex items-center gap-2 bg-[#dbf72c] text-[#0c0f17] px-5 py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300"
        >
          <Plus size={18} />
          Add Lead
        </button>
      </div>

      {loading ? (
        <div className="text-white">Loading leads...</div>
      ) : (
        <div className="space-y-6">
          {COLUMNS.map((c) => renderTable(c.status, c.label, c.dot, c.header))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={closeModal}
        >
          <div
            className="bg-gray-900 rounded-2xl border border-gray-800 p-6 w-full max-w-[800px] max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">{isCreating ? 'New Lead' : 'Edit Lead'}</h3>
              <div className="flex items-center gap-3">
                {!isCreating && (
                  <button
                    onClick={() => selectedId !== null && handleDelete(selectedId)}
                    className="text-red-400 hover:text-red-300 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
                <button onClick={closeModal} className="text-gray-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 block mb-1">Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Emails</label>
                  <div className="space-y-2">
                    {form.emails.map((email, i) => (
                      <div key={i} className="flex gap-2">
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            const emails = [...form.emails];
                            emails[i] = e.target.value;
                            setForm({ ...form, emails });
                          }}
                          className={inputClass}
                        />
                        {form.emails.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, emails: form.emails.filter((_, x) => x !== i) })}
                            className="text-gray-500 hover:text-red-400 shrink-0"
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, emails: [...form.emails, ''] })}
                      className="text-xs text-[#dbf72c] hover:underline"
                    >
                      + Add another email
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Phone Numbers</label>
                  <div className="space-y-2">
                    {form.phones.map((phone, i) => (
                      <div key={i} className="flex gap-2">
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            const phones = [...form.phones];
                            phones[i] = e.target.value;
                            setForm({ ...form, phones });
                          }}
                          className={inputClass}
                        />
                        {form.phones.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, phones: form.phones.filter((_, x) => x !== i) })}
                            className="text-gray-500 hover:text-red-400 shrink-0"
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, phones: [...form.phones, ''] })}
                      className="text-xs text-[#dbf72c] hover:underline"
                    >
                      + Add another number
                    </button>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Social Profiles</label>
                <div className="space-y-2">
                  {form.socials.map((social, i) => (
                    <div key={i} className="flex gap-2">
                      <select
                        value={social.platform}
                        onChange={(e) => {
                          const socials = [...form.socials];
                          socials[i] = { ...socials[i], platform: e.target.value };
                          setForm({ ...form, socials });
                        }}
                        className="w-44 shrink-0 px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                      >
                        {SOCIAL_PLATFORMS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                      <input
                        type="url"
                        value={social.url}
                        onChange={(e) => {
                          const socials = [...form.socials];
                          socials[i] = { ...socials[i], url: e.target.value };
                          setForm({ ...form, socials });
                        }}
                        placeholder="https://..."
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, socials: form.socials.filter((_, x) => x !== i) })}
                        className="text-gray-500 hover:text-red-400 shrink-0"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, socials: [...form.socials, { platform: 'Facebook', url: '' }] })}
                    className="text-xs text-[#dbf72c] hover:underline"
                  >
                    + Add social profile
                  </button>
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Company</label>
                <input
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Business Addresses</label>
                <div className="space-y-2">
                  {form.addresses.map((address, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => {
                          const addresses = [...form.addresses];
                          addresses[i] = e.target.value;
                          setForm({ ...form, addresses });
                        }}
                        placeholder="e.g. Barrule House, Main Road, Higher Foxdale, IM4 3ER"
                        className={inputClass}
                      />
                      {form.addresses.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, addresses: form.addresses.filter((_, x) => x !== i) })}
                          className="text-gray-500 hover:text-red-400 shrink-0"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, addresses: [...form.addresses, ''] })}
                    className="text-xs text-[#dbf72c] hover:underline"
                  >
                    + Add another address
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Service Interest</label>
                  <input
                    type="text"
                    value={form.service_interest}
                    onChange={(e) => setForm({ ...form, service_interest: e.target.value })}
                    placeholder="e.g. Web Development"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Source</label>
                  <input
                    type="text"
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                    placeholder="e.g. Referral, Website"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className={inputClass}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{statusLabel(s)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Est. Value (£)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.estimated_value}
                    onChange={(e) => setForm({ ...form, estimated_value: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Next Follow-Up</label>
                  <input
                    type="date"
                    value={form.next_follow_up}
                    onChange={(e) => setForm({ ...form, next_follow_up: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={4}
                  className={inputClass}
                />
              </div>
              {error && (
                <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 text-red-400 text-sm">
                  {error}
                </div>
              )}
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-[#dbf72c] text-[#0c0f17] px-4 py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300 disabled:opacity-50"
              >
                {saving ? 'Saving...' : isCreating ? 'Add Lead' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 text-gray-400 text-sm">
        Total leads: {leads.length}
      </div>
    </div>
  );
}
