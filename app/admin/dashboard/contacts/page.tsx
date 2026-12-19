'use client';

import { useEffect, useState } from 'react';
import { Trash2, Plus, X } from 'lucide-react';

interface Contact {
  id: number;
  name: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  phone: string | null;
  company: string | null;
  trade_name: string | null;
  business_type: string | null;
  company_type: string | null;
  address: string | null;
  emails: string[];
  phones: string[];
  websites: string[];
  message: string;
  submitted_at: string;
  status: string;
}

type ContactForm = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  company: string;
  trade_name: string;
  business_type: string;
  company_type: string;
  address: string;
  emails: string[];
  phones: string[];
  websites: string[];
  message: string;
  status: string;
};

const COMPANY_TYPES = ['Sole Trader', 'Limited Company', 'Partnership', 'LLP', 'Charity', 'Other'];

const emptyForm: ContactForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  company: '',
  trade_name: '',
  business_type: '',
  company_type: '',
  address: '',
  emails: [''],
  phones: [''],
  websites: [''],
  message: '',
  status: 'new',
};

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<ContactForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchContacts();
    const channel = new BroadcastChannel('lynks-contacts');
    channel.onmessage = () => fetchContacts();
    return () => channel.close();
  }, []);

  const broadcastChange = () => {
    try {
      new BroadcastChannel('lynks-contacts').postMessage('updated');
    } catch {
      // BroadcastChannel unsupported — skip cross-tab sync
    }
  };

  const fetchContacts = async () => {
    try {
      const response = await fetch('/api/admin/contacts');
      const data = await response.json();
      setContacts(data.data || []);
    } catch (error) {
      console.error('Error fetching contacts:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectContact = (contact: Contact) => {
    setIsCreating(false);
    setSelectedId(contact.id);
    const spaceIdx = contact.name.indexOf(' ');
    setForm({
      first_name: contact.first_name || (spaceIdx === -1 ? contact.name : contact.name.slice(0, spaceIdx)),
      last_name: contact.last_name || (spaceIdx === -1 ? '' : contact.name.slice(spaceIdx + 1).trim()),
      email: contact.email,
      phone: contact.phone || '',
      company: contact.company || '',
      trade_name: contact.trade_name || '',
      business_type: contact.business_type || '',
      company_type: contact.company_type || '',
      address: contact.address || '',
      emails: contact.emails?.length ? contact.emails : contact.email ? [contact.email] : [''],
      phones: contact.phones?.length ? contact.phones : contact.phone ? [contact.phone] : [''],
      websites: contact.websites?.length ? contact.websites : [''],
      message: contact.message || '',
      status: contact.status,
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
    const emails = form.emails.map((e) => e.trim()).filter(Boolean);
    const phones = form.phones.map((p) => p.trim()).filter(Boolean);

    if (!form.first_name.trim() || emails.length === 0) {
      setError('First name and at least one email are required.');
      return;
    }

    setSaving(true);
    setError('');

    const websites = form.websites.map((w) => w.trim()).filter(Boolean);

    const payload = {
      ...form,
      email: emails[0],
      phone: phones[0] || '',
      emails,
      phones,
      websites,
    };

    try {
      const response = await fetch('/api/admin/contacts', {
        method: isCreating ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isCreating ? payload : { id: selectedId, ...payload }),
      });
      if (!response.ok) throw new Error((await response.json()).error || 'Failed to save');
      await fetchContacts();
      broadcastChange();
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;

    try {
      const response = await fetch(`/api/admin/contacts?id=${id}`, { method: 'DELETE' });
      if (response.ok) {
        setContacts(contacts.filter((c) => c.id !== id));
        broadcastChange();
        if (selectedId === id) closeModal();
      }
    } catch (error) {
      console.error('Error deleting contact:', error);
    }
  };

  const modalOpen = isCreating || selectedId !== null;
  const inputClass = 'w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]';

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Contacts</h1>
          <p className="text-gray-400">Your customer address book. Add, edit and manage contact details</p>
        </div>
        <button
          onClick={startCreating}
          className="flex items-center gap-2 bg-[#dbf72c] text-[#0c0f17] px-5 py-3 rounded-lg font-semibold hover:shadow-lg hover:shadow-[#dbf72c]/50 transition-all duration-300"
        >
          <Plus size={18} />
          Add Contact
        </button>
      </div>

      {loading ? (
        <div className="text-white">Loading contacts...</div>
      ) : contacts.length === 0 ? (
        <div className="bg-gray-900/50 rounded-2xl p-12 border border-gray-800 text-center">
          <p className="text-gray-400">No contacts yet. Submissions through the site will populate this list automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {contacts.map((contact) => (
            <div
              key={contact.id}
              onClick={() => selectContact(contact)}
              className={`bg-gray-900/50 border rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:border-[#dbf72c]/50 hover:shadow-lg hover:shadow-[#dbf72c]/5 ${
                selectedId === contact.id ? 'border-[#dbf72c]/60' : 'border-gray-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <div className="text-[#dbf72c] font-semibold truncate">
                    {contact.trade_name || contact.company || contact.name}
                  </div>
                  {contact.company && !contact.trade_name && (
                    <div className="text-gray-400 text-sm truncate">{contact.company}</div>
                  )}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(contact.id);
                  }}
                  className="text-gray-600 hover:text-red-400 transition-colors shrink-0"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="truncate">
                  <span className="text-gray-500">Name: </span>
                  <span className="text-white font-medium">{contact.name}</span>
                </div>
                {(contact.emails?.length ? contact.emails : [contact.email]).map((e, i) => (
                  <div key={e} className="truncate">
                    <span className="text-gray-500">Email{(contact.emails?.length || 1) > 1 ? ` ${String(i + 1).padStart(2, '0')}` : ''}: </span>
                    <span className="text-gray-300">{e}</span>
                  </div>
                ))}
                {(contact.phones?.length ? contact.phones : contact.phone ? [contact.phone] : []).map((p, i) => (
                  <div key={p}>
                    <span className="text-gray-500">Number {String(i + 1).padStart(2, '0')}: </span>
                    <span className="text-gray-300">{p}</span>
                  </div>
                ))}
                {contact.company && (
                  <div className="truncate">
                    <span className="text-gray-500">Company Name: </span>
                    <span className="text-gray-300">{contact.company}</span>
                  </div>
                )}
                {contact.company_type && (
                  <div className="truncate">
                    <span className="text-gray-500">Business Type: </span>
                    <span className="text-[#dbf72c]">{contact.company_type}</span>
                  </div>
                )}
                {contact.business_type && (
                  <div className="truncate">
                    <span className="text-gray-500">Business Category: </span>
                    <span className="text-gray-300">{contact.business_type}</span>
                  </div>
                )}
                {contact.address && (
                  <div className="pt-1 line-clamp-2">
                    <span className="text-gray-500">Address: </span>
                    <span className="text-gray-400">{contact.address}</span>
                  </div>
                )}
                {contact.websites?.filter(Boolean).map((w, i) => (
                  <div key={w} className="truncate">
                    <span className="text-gray-500">Website {(contact.websites?.filter(Boolean).length || 0) > 1 ? `${String(i + 1).padStart(2, '0')}:` : ':'} </span>
                    <span className="text-[#dbf72c]/70">{w}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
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
              <h3 className="text-xl font-bold text-white">{isCreating ? 'New Contact' : 'Edit Contact'}</h3>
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">First Name *</label>
                  <input
                    type="text"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Last Name</label>
                  <input
                    type="text"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Emails *</label>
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Company or Sole Trader Name</label>
                  <input
                    type="text"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Trade Name</label>
                  <input
                    type="text"
                    value={form.trade_name}
                    onChange={(e) => setForm({ ...form, trade_name: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Business Category</label>
                  <input
                    type="text"
                    value={form.business_type}
                    onChange={(e) => setForm({ ...form, business_type: e.target.value })}
                    placeholder="e.g. Restaurant, Driving School, Trades"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 block mb-1">Business Type</label>
                  <select
                    value={form.company_type}
                    onChange={(e) => setForm({ ...form, company_type: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Select...</option>
                    {COMPANY_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Address</label>
                <textarea
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  rows={3}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Websites</label>
                <div className="space-y-2">
                  {form.websites.map((website, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        type="text"
                        value={website}
                        onChange={(e) => {
                          const websites = [...form.websites];
                          websites[i] = e.target.value;
                          setForm({ ...form, websites });
                        }}
                        placeholder="https://..."
                        className={inputClass}
                      />
                      {form.websites.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, websites: form.websites.filter((_, x) => x !== i) })}
                          className="text-gray-500 hover:text-red-400 shrink-0"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, websites: [...form.websites, ''] })}
                    className="text-xs text-[#dbf72c] hover:underline"
                  >
                    + Add another website
                  </button>
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Notes</label>
                <textarea
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  rows={3}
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
                {saving ? 'Saving...' : isCreating ? 'Add Contact' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 text-gray-400 text-sm">
        Total contacts: {contacts.length}
      </div>
    </div>
  );
}
