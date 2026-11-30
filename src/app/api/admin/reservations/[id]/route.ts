import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';

export async function DELETE(
  req: NextRequest,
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

    // In a full implementation, this would delete from Google Sheets or a database
    // For now, just acknowledge the request
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('Error deleting reservation:', error);
    return NextResponse.json(
      { error: 'Erro ao excluir reserva.' },
      { status: 500 }
    );
  }
}