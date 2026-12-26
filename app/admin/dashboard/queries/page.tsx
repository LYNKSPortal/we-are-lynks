'use client';

import { useEffect, useState } from 'react';
import { Trash2, Inbox } from 'lucide-react';

interface Query {
  id: number;
  type: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  payload: Record<string, string>;
  submitted_at: string;
  status: string;
}

const typeLabels: Record<string, string> = {
  contact: 'Contact',
  quote: 'Quote',
  online: 'Online meeting',
  callback: 'Callback',
  newsletter: 'Newsletter',
  'meeting-online': 'Meeting (admin)',
  'meeting-callback': 'Meeting (admin)',
  'meeting-in-person': 'Meeting (admin)',
};

const typeColors: Record<string, string> = {
  contact: 'bg-blue-400/10 text-blue-400',
  quote: 'bg-purple-400/10 text-purple-400',
  online: 'bg-[#dbf72c]/15 text-[#dbf72c]',
  callback: 'bg-[#dbf72c]/15 text-[#dbf72c]',
  newsletter: 'bg-green-400/10 text-green-400',
};

export default function QueriesPage() {
  const [queries, setQueries] = useState<Query[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Query | null>(null);

  useEffect(() => {
    fetchQueries();
  }, []);

  const fetchQueries = async () => {
    try {
      const response = await fetch('/api/admin/queries');
      const data = await response.json();
      setQueries(data.data || []);
    } catch (error) {
      console.error('Error fetching queries:', error);
    } finally {
      setLoading(false);
    }
  };

  const visible = filter === 'all' ? queries : queries.filter((q) => q.type === filter);
  const types = Array.from(new Set(queries.map((q) => q.type)));

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this submission?')) return;

    try {
      const response = await fetch(`/api/admin/queries?id=${id}`, { method: 'DELETE' });
      if (response.ok) {
        setQueries(queries.filter((q) => q.id !== id));
        if (selected?.id === id) setSelected(null);
      }
    } catch (error) {
      console.error('Error deleting query:', error);
    }
  };

  const updateStatus = async (id: number, status: string) => {
    try {
      const response = await fetch('/api/admin/queries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      if (response.ok) {
        setQueries(queries.map((q) => (q.id === id ? { ...q, status } : q)));
        if (selected?.id === id) setSelected({ ...selected, status });
      }
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const label = (t: string) => typeLabels[t] || t;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Form Submissions</h1>
        <p className="text-gray-400">Every submission that comes through the website</p>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {['all', ...types].map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === t ? 'bg-[#dbf72c] text-[#0c0f17]' : 'text-gray-400 border border-gray-700 hover:bg-gray-800'
            }`}
          >
            {t === 'all' ? 'All' : label(t)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-white">Loading submissions...</div>
      ) : visible.length === 0 ? (
        <div className="bg-gray-900/50 rounded-2xl p-12 border border-gray-800 text-center">
          <Inbox className="mx-auto mb-4 text-gray-600" size={40} />
          <p className="text-gray-400">No submissions yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
            <div className="overflow-x-auto max-h-[600px]">
              <table className="w-full">
                <thead className="bg-gray-800/50 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Submission</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Type</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-300">Status</th>
                    <th className="px-4 py-3 text-right text-sm font-semibold text-gray-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {visible.map((q) => (
                    <tr
                      key={q.id}
                      className={`hover:bg-gray-800/30 transition-colors cursor-pointer ${
                        selected?.id === q.id ? 'bg-gray-800/50' : ''
                      }`}
                      onClick={() => setSelected(q)}
                    >
                      <td className="px-4 py-3">
                        <div className="text-white font-medium">{q.name}</div>
                        <div className="text-gray-400 text-sm">{q.email}</div>
                        <div className="text-gray-500 text-xs">{new Date(q.submitted_at).toLocaleString()}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${typeColors[q.type] || 'bg-gray-400/10 text-gray-400'}`}>
                          {label(q.type)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          q.status === 'new' ? 'bg-blue-400/10 text-blue-400' :
                          q.status === 'contacted' ? 'bg-green-400/10 text-green-400' :
                          'bg-gray-400/10 text-gray-400'
                        }`}>
                          {q.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(q.id);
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
            {selected ? (
              <div>
                <h3 className="text-xl font-bold text-white mb-1">{selected.name}</h3>
                <p className="text-sm text-gray-400 mb-4">
                  {label(selected.type)} &middot; {new Date(selected.submitted_at).toLocaleString()}
                </p>
                <div className="space-y-4">
                  {Object.entries(selected.payload || {}).map(([key, value]) => (
                    value ? (
                      <div key={key}>
                        <label className="text-sm text-gray-400">{key}</label>
                        <p className="text-white whitespace-pre-wrap">{value}</p>
                      </div>
                    ) : null
                  ))}
                  <div>
                    <label className="text-sm text-gray-400 block mb-2">Status</label>
                    <select
                      value={selected.status}
                      onChange={(e) => updateStatus(selected.id, e.target.value)}
                      className="w-full px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white focus:outline-none focus:border-[#dbf72c]"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-400 py-12">
                Select a submission to view its details
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-4 text-gray-400 text-sm">
        Total submissions: {visible.length}
      </div>
    </div>
  );
}
