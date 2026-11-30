import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import {
  AppsScriptAdminError,
  callAppsScriptAdmin,
} from '@/lib/appsScriptAdmin';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const targetId = id.trim().slice(0, 64);

    if (!targetId) {
      return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
    }

    const result = await callAppsScriptAdmin<{ deleted: boolean }>({
      action: 'delete',
      id: targetId,
    });

    if (!result.deleted) {
      return NextResponse.json(
        { error: 'Reserva não encontrada.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof AppsScriptAdminError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error('Error deleting reservation:', error);
    return NextResponse.json(
      { error: 'Erro ao excluir reserva.' },
      { status: 500 }
    );
  }
}
