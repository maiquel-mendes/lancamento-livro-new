import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const ids = Array.isArray(body?.ids)
      ? body.ids.filter((id: unknown): id is string => typeof id === 'string')
      : [];

    if (ids.length === 0) {
      return NextResponse.json({ updatedCount: 0, syncedAt: new Date().toISOString() });
    }

    // In a full implementation, this would update a local database or the Google Sheets
    // For now, just acknowledge the request
    const now = new Date().toISOString();

    return NextResponse.json({ updatedCount: ids.length, syncedAt: now });
  } catch (error) {
    console.error('Error marking reservations as synced:', error);
    return NextResponse.json(
      { error: 'Erro ao marcar reservas como sincronizadas.' },
      { status: 500 }
    );
  }
}