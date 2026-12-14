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
  address: string | null;
  emails: string[];
  phones: string[];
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
  address: string;
  emails: string[];
  phones: string[];
  message: string;
  status: string;
};

const emptyForm: ContactForm = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  company: '',
  trade_name: '',
  business_type: '',
  address: '',
  emails: [],
  phones: [],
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
  }, []);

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
      address: contact.address || '',
      emails: contact.emails?.length ? contact.emails : [contact.email],
      phones: contact.phones?.length ? contact.phones : contact.phone ? [contact.phone] : [],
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

  const closePanel = () => {
    setIsCreating(false);
    setSelectedId(null);
    setError('');
  };

  const handleSave = async () => {
    if (!form.first_name.trim() || !form.email.trim()) {
      setError('First name and email are required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const response = await fetch('/api/admin/contacts', {
        method: isCreating ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isCreating ? form : { id: selectedId, ...form }),
      });
      if (!response.ok) throw new Error((await response.json()).error || 'Failed to save');
      await fetchContacts();
      closePanel();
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
        if (selectedId === id) closePanel();
      }
    } catch (error) {
      console.error('Error deleting contact:', error);
    }
  };

  const panelOpen = isCreating || selectedId !== null;
  const inputClass = 'w-full px-4 py-2.5 rounded-lg bg-gray-800/60 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]';

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Contacts</h1>
          <p className="text-gray-400">Your customer address book — add, edit and manage contact details</p>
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
      ) : contacts.length === 0 && !panelOpen ? (
        <div className="bg-gray-900/50 rounded-2xl p-12 border border-gray-800 text-center">
          <p className="text-gray-400">No contacts yet — submissions through the site will populate this list automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
            <div className="overflow-x-auto max-h-[600px]">
              <table className="w-full">
                <thead className="bg-gray-800/50 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Phone</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {contacts.map((contact) => (
                    <tr
                      key={contact.id}
                      className={`hover:bg-gray-800/30 transition-colors cursor-pointer ${
                        selectedId === contact.id ? 'bg-gray-800/50' : ''
                      }`}
                      onClick={() => selectContact(contact)}
                    >
                      <td className="px-4 py-3">
                        <div className="text-white font-medium">{contact.name}</div>
                        <div className="text-gray-400 text-sm">{contact.email}</div>
                        {contact.company && <div className="text-gray-500 text-xs">{contact.company}</div>}
                        {contact.trade_name && <div className="text-[#dbf72c]/70 text-xs">{contact.trade_name}</div>}
                      </td>
                      <td className="px-4 py-3 text-gray-300 text-sm">{contact.phone || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(contact.id);
                          }}
                          className="text-red-400 hover:text-red-300 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-gray-900/50 rounded-2xl border border-gray-800 p-6">
            {panelOpen ? (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-white">{isCreating ? 'New Contact' : 'Edit Contact'}</h3>
                  <button onClick={closePanel} className="text-gray-400 hover:text-white">
                    <X size={20} />
                  </button>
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
                  <div>
                    <label className="text-sm text-gray-400 block mb-1">Email *</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  {form.emails.length > 1 && (
                    <div>
                      <label className="text-sm text-gray-400 block mb-1">All emails on file</label>
                      <div className="flex flex-wrap gap-2">
                        {form.emails.map((e) => (
                          <span key={e} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-gray-800 text-gray-300 border border-gray-700">
                            {e}
                            {e !== form.email && (
                              <button
                                type="button"
                                onClick={() => setForm({ ...form, emails: form.emails.filter((x) => x !== e) })}
                                className="text-gray-500 hover:text-red-400"
                              >
                                <X size={12} />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="text-sm text-gray-400 block mb-1">Phone</label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  {form.phones.length > 1 && (
                    <div>
                      <label className="text-sm text-gray-400 block mb-1">All phone numbers on file</label>
                      <div className="flex flex-wrap gap-2">
                        {form.phones.map((p) => (
                          <span key={p} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-gray-800 text-gray-300 border border-gray-700">
                            {p}
                            {p !== form.phone && (
                              <button
                                type="button"
                                onClick={() => setForm({ ...form, phones: form.phones.filter((x) => x !== p) })}
                                className="text-gray-500 hover:text-red-400"
                              >
                                <X size={12} />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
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
                  <div>
                    <label className="text-sm text-gray-400 block mb-1">Business Type</label>
                    <input
                      type="text"
                      value={form.business_type}
                      onChange={(e) => setForm({ ...form, business_type: e.target.value })}
                      placeholder="e.g. Restaurant, Driving School, Trades"
                      className={inputClass}
                    />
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
            ) : (
              <div className="text-center text-gray-400 py-12">
                Select a contact to view and edit their details
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 text-gray-400 text-sm">
        Total contacts: {contacts.length}
      </div>
    </div>
  );
}
