import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import {
  AppsScriptAdminError,
  callAppsScriptAdmin,
} from '@/lib/appsScriptAdmin';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const ids = Array.isArray(body?.ids)
      ? Array.from(
          new Set(
            body.ids
              .filter((id: unknown): id is string => typeof id === 'string')
              .map((id: string) => id.trim().slice(0, 64))
              .filter(Boolean)
          )
        ).slice(0, 500)
      : [];

    const syncedAt = new Date().toISOString();

    if (ids.length === 0) {
      return NextResponse.json({ updatedCount: 0, syncedAt });
    }

    const result = await callAppsScriptAdmin<{
      updatedCount: number;
      syncedAt: string;
    }>({
      action: 'mark-synced',
      ids,
      syncedAt,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AppsScriptAdminError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error('Error marking reservations as synced:', error);
    return NextResponse.json(
      { error: 'Erro ao marcar reservas como sincronizadas.' },
      { status: 500 }
    );
  }
}
