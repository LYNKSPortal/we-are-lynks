import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sql } from '@/lib/db';
import { randomUUID } from 'crypto';

export async function GET() {
  if (!await getServerSession(authOptions)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = await sql`SELECT id, title, description, status, messages FROM admin_tasks ORDER BY created_at, id`;
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Failed to load tasks:', error);
    return NextResponse.json({ error: 'Unable to load tasks' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();
    const importing = body.action === 'import';
    const tasks = importing ? body.tasks : [body];
    if (!Array.isArray(tasks) || tasks.length > 1000) return NextResponse.json({ error: 'Invalid task list' }, { status: 400 });
    for (const task of tasks) {
      if (!task || typeof task.id !== 'string' || !task.id || task.id.length > 100 || typeof task.title !== 'string' || !task.title.trim() || task.title.length > 1000 || (task.description !== undefined && (typeof task.description !== 'string' || task.description.length > 10000)) || !['todo', 'progress', 'done'].includes(task.status)) {
        return NextResponse.json({ error: 'Invalid task details' }, { status: 400 });
      }
      if (importing && (!Array.isArray(task.messages || []) || (task.messages || []).some((m: { text?: unknown }) => !m || typeof m.text !== 'string' || m.text.length > 5000))) {
        return NextResponse.json({ error: 'Invalid imported messages' }, { status: 400 });
      }
    }
    for (const task of tasks) {
      const messages = importing ? (task.messages || []).map((m: { id?: string; text: string; author?: string; createdAt?: string }) => ({ id: randomUUID(), text: m.text, author: typeof m.author === 'string' ? m.author.slice(0, 255) : 'Imported', createdAt: m.createdAt && Number.isFinite(Date.parse(m.createdAt)) ? new Date(m.createdAt).toISOString() : new Date().toISOString() })) : [];
      await sql`INSERT INTO admin_tasks (id, title, description, status, messages) VALUES (${task.id}, ${task.title.trim()}, ${task.description || ''}, ${task.status}, ${JSON.stringify(messages)}::jsonb) ON CONFLICT (id) DO NOTHING`;
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to save task:', error);
    return NextResponse.json({ error: 'Unable to save task' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const body = await request.json();
    if (typeof body.id !== 'string') return NextResponse.json({ error: 'Task ID required' }, { status: 400 });
    let rows;
    if (body.action === 'message') {
      if (typeof body.text !== 'string' || !body.text.trim() || body.text.length > 5000) return NextResponse.json({ error: 'Message is required (maximum 5000 characters)' }, { status: 400 });
      const message = { id: randomUUID(), author: session.user?.name || session.user?.email || 'Admin', text: body.text.trim(), createdAt: new Date().toISOString() };
      rows = await sql`UPDATE admin_tasks SET messages = messages || ${JSON.stringify([message])}::jsonb, updated_at = NOW() WHERE id = ${body.id} RETURNING id`;
    } else {
      if ((body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 1000)) || (body.description !== undefined && (typeof body.description !== 'string' || body.description.length > 10000)) || (body.status !== undefined && !['todo', 'progress', 'done'].includes(body.status))) return NextResponse.json({ error: 'Invalid task details' }, { status: 400 });
      rows = await sql`UPDATE admin_tasks SET title = COALESCE(${body.title?.trim() ?? null}, title), description = COALESCE(${body.description ?? null}, description), status = COALESCE(${body.status ?? null}, status), updated_at = NOW() WHERE id = ${body.id} RETURNING id`;
    }
    return rows.length ? NextResponse.json({ success: true }) : NextResponse.json({ error: 'Task not found' }, { status: 404 });
  } catch (error) {
    console.error('Failed to update task:', error);
    return NextResponse.json({ error: 'Unable to update task' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!await getServerSession(authOptions)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const id = request.nextUrl.searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Task ID required' }, { status: 400 });
    await sql`DELETE FROM admin_tasks WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete task:', error);
    return NextResponse.json({ error: 'Unable to delete task' }, { status: 500 });
  }
}
