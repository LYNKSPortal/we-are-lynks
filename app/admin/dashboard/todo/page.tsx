'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';


const sections = [
  { status: 'todo', label: 'To Do', color: 'bg-gray-400' },
  { status: 'progress', label: 'In Progress', color: 'bg-yellow-400' },
  { status: 'done', label: 'Done', color: 'bg-[#dbf72c]' },
] as const;
type Status = typeof sections[number]['status'];
type Message = { id: string; author: string; text: string; createdAt: string };
type Task = { id: string; title: string; description?: string; status: Status; messages?: Message[] };
const storageKey = 'lynks-admin-tasks';

export default function TodoPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const openTask = (task: Task) => {
    setMessage('');
    setEditing({ ...task });
  };

  const requestTasks = async (method = 'GET', body?: unknown, id?: string) => {
    const response = await fetch(`/api/admin/tasks${id ? `?id=${encodeURIComponent(id)}` : ''}`, {
      method, cache: 'no-store', headers: { 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error('Unable to access shared tasks. Please try again.');
    return response.json();
  };

  const loadTasks = async (): Promise<Task[]> => {
    const result = await requestTasks();
    setTasks(result.data);
    return result.data;
  };

  useEffect(() => {
    let active = true;
    const initialise = async () => {
      try {
        if (!localStorage.getItem(`${storageKey}-database-migrated`)) {
          const saved: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
          if (Array.isArray(saved)) {
            const legacy = saved.filter((task) => task && typeof task.id === 'string' && !/^sample-(todo|progress|done)-[123]$/.test(task.id));
            if (legacy.length) await requestTasks('POST', { action: 'import', tasks: legacy });
          }
          localStorage.setItem(`${storageKey}-database-migrated`, 'true');
        }
      } catch {
        if (active) setError('Browser tasks could not be imported. Your local backup has been preserved; reload to retry.');
      }
      try {
        const result = await requestTasks();
        if (active) setTasks(result.data);
      } catch {
        if (active) setError('Unable to load shared tasks. Please reload to retry.');
      } finally {
        if (active) setReady(true);
      }
    };
    void initialise();
    const refresh = () => { void loadTasks().catch(() => setError('Unable to refresh shared tasks.')); };
    window.addEventListener('focus', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); };
  }, []);

  const updateTasks = async (next: Task[]) => {
    if (saving) return false;
    setSaving(true);
    try {
      for (const task of next) {
        const previous = tasks.find((item) => item.id === task.id);
        if (!previous) await requestTasks('POST', task);
        else if (previous.title !== task.title || previous.description !== task.description || previous.status !== task.status) {
          await requestTasks('PATCH', {
            id: task.id,
            ...(previous.title !== task.title ? { title: task.title } : {}),
            ...(previous.description !== task.description ? { description: task.description || '' } : {}),
            ...(previous.status !== task.status ? { status: task.status } : {}),
          });
        }
      }
      for (const task of tasks) {
        if (!next.some((item) => item.id === task.id)) await requestTasks('DELETE', undefined, task.id);
      }
      await loadTasks();
      setError('');
      return true;
    } catch {
      setError('Unable to save shared tasks. Please retry; your editor has been kept open.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold text-white">To Do List</h1>
      <p className="text-gray-400 mt-2 mb-6">Keep track of what needs doing, what’s underway and what’s finished.</p>
      <button type="button" disabled={!ready} onClick={() => openTask({ id: '', title: '', status: 'todo' })} className="flex items-center gap-2 rounded-lg px-4 py-3 mb-6 bg-[#dbf72c] text-gray-950 font-semibold disabled:opacity-50"><Plus size={18} />Add Task</button>
      {error && <p role="alert" className="text-red-400 mb-4">{error}</p>}
      <div className="space-y-6">
        {sections.map((section) => {
          const items = tasks.filter((task) => task.status === section.status);
          return (
            <section key={section.status} className="bg-gray-900/50 rounded-2xl border border-gray-800 overflow-hidden">
              <header className="flex items-center gap-3 px-5 py-4 bg-gray-800/50">
                <span className={`w-2.5 h-2.5 rounded-full ${section.color}`} />
                <h2 className="text-white font-semibold">{section.label}</h2>
                <span className="ml-auto text-gray-400 text-sm">{items.length}</span>
              </header>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {!ready ? <p className="text-gray-500 text-sm">Loading tasks…</p> : items.length === 0 ? <p className="text-gray-500 text-sm py-3">No tasks</p> : items.map((task) => (
                  <article key={task.id} className="rounded-2xl border border-gray-800 bg-gray-900/50 p-5 cursor-pointer transition-all duration-200 hover:border-[#dbf72c]/50 hover:shadow-lg hover:shadow-[#dbf72c]/5">
                    <button type="button" onClick={() => openTask(task)} className="block w-full text-left mb-4 focus-visible:outline focus-visible:outline-[#dbf72c]">
                      <span className="block text-[#dbf72c] font-semibold whitespace-pre-wrap break-words">{task.title}</span>
                      {task.description && <span className="block text-gray-300 text-sm whitespace-pre-wrap break-words mt-3">{task.description}</span>}
                      <span className="block text-gray-400 text-sm mt-3">Status: {section.label}</span>
                      <span className="block text-gray-500 text-sm mt-2">Messages: {task.messages?.length || 0}</span>
                    </button>
                    <div className="flex items-center justify-between gap-3">
                      <select aria-label={`Status for ${task.title}`} value={task.status} onChange={(event) => updateTasks(tasks.map((item) => item.id === task.id ? { ...item, status: event.target.value as Status } : item))} className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                        {sections.map((option) => <option key={option.status} value={option.status}>{option.label}</option>)}
                      </select>
                      <button type="button" aria-label={`Delete ${task.title}`} onClick={() => { if (confirm('Delete this task?')) updateTasks(tasks.filter((item) => item.id !== task.id)); }} className="text-gray-500 hover:text-red-400 p-2"><Trash2 size={18} /></button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setEditing(null)}>
          <form role="dialog" aria-modal="true" aria-labelledby="edit-task-title" className="w-full max-w-[800px] max-h-[90vh] overflow-y-auto bg-gray-900 border border-gray-800 rounded-2xl p-6" onClick={(event) => event.stopPropagation()} onSubmit={async (event) => {
            event.preventDefault();
            if (!editing.title.trim()) return;
            const task = { ...editing, id: editing.id || crypto.randomUUID(), title: editing.title.trim() };
            const saved = await updateTasks(editing.id ? tasks.map((item) => item.id === editing.id ? task : item) : [...tasks, task]);
            if (saved) setEditing(null);
          }}>
            <h2 id="edit-task-title" className="text-xl font-semibold text-white mb-5">{editing.id ? 'Edit Task' : 'Add Task'}</h2>
            {error && <p role="alert" className="text-red-400 mb-4">{error}</p>}
            <label className="block text-gray-400 text-sm mb-2" htmlFor="task-title">Title</label>
            <input autoFocus id="task-title" required maxLength={1000} value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} placeholder="Task title" className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white" />
            <label className="block text-gray-400 text-sm mt-4 mb-2" htmlFor="task-description">Description</label>
            <textarea id="task-description" maxLength={10000} value={editing.description || ''} onChange={(event) => setEditing({ ...editing, description: event.target.value })} placeholder="Add task details…" className="w-full min-h-32 bg-gray-800 border border-gray-700 rounded-lg p-3 text-white" />
            <label className="block text-gray-400 text-sm mt-4 mb-2" htmlFor="task-status">Status</label>
            <select id="task-status" value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as Status })} className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white">
              {sections.map((option) => <option key={option.status} value={option.status}>{option.label}</option>)}
            </select>
            <section className="mt-6 border-t border-gray-800 pt-5">
              <h3 className="text-white font-semibold mb-4">Message Timeline</h3>
              <ol className="border-l border-gray-700 ml-2 pl-5 space-y-5" aria-live="polite">
                {(editing.messages || []).map((entry) => (
                  <li key={entry.id} className="relative">
                    <span className="absolute -left-[25px] top-1.5 w-2 h-2 rounded-full bg-[#dbf72c]" />
                    <p className="text-sm font-semibold text-[#dbf72c]">{entry.author}</p>
                    <time dateTime={entry.createdAt} className="text-xs text-gray-500">{new Date(entry.createdAt).toLocaleString('en-GB')}</time>
                    <p className="text-sm text-gray-300 whitespace-pre-wrap break-words mt-2">{entry.text}</p>
                  </li>
                ))}
              </ol>
              {!editing.messages?.length && <p className="text-sm text-gray-500">No messages yet.</p>}
              {editing.id ? (
                <div className="mt-4">
                  <label htmlFor="task-message" className="block text-gray-400 text-sm mb-2">Add a message</label>
                  <textarea id="task-message" maxLength={5000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Write an update…" className="w-full min-h-24 bg-gray-800 border border-gray-700 rounded-lg p-3 text-white" />
                  <button type="button" disabled={saving || !message.trim()} onClick={async () => {
                    if (saving || !message.trim()) return;
                    setSaving(true);
                    try {
                      await requestTasks('PATCH', { id: editing.id, action: 'message', text: message.trim() });
                      const latest = await loadTasks();
                      setEditing({ ...editing, messages: latest.find((task) => task.id === editing.id)?.messages || [] });
                      setMessage('');
                      setError('');
                    } catch {
                      setError('Unable to confirm message posting. Reload the task before retrying to avoid a duplicate.');
                    } finally {
                      setSaving(false);
                    }
                  }} className="mt-2 bg-[#dbf72c] text-gray-950 font-semibold rounded-lg px-4 py-2 disabled:opacity-50">Post Message</button>
                  <p className="text-xs text-gray-500 mt-2">Messages save immediately to the shared database. Cancel does not remove posted messages.</p>
                </div>
              ) : <p className="text-sm text-gray-500 mt-3">Save this task first to start its message timeline.</p>}
            </section>
            <div className="flex justify-end gap-3 mt-6">
              <button type="button" onClick={() => setEditing(null)} className="text-gray-300 px-4 py-2">Cancel</button>
              <button disabled={saving} className="bg-[#dbf72c] text-gray-950 font-semibold rounded-lg px-5 py-2 disabled:opacity-50">{saving ? 'Saving…' : 'Save Task'}</button>
            </div>
          </form>
        </div>
      )}
      <p className="text-gray-500 text-xs mt-5">Tasks and messages are saved to the shared database. Reload or return to this tab to see the latest updates.</p>
    </div>
  );
}
