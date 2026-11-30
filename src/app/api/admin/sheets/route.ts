import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { createPreLaunchSpreadsheet } from '@/lib/sheetsApi';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const reservations = body.reservations;

    if (!Array.isArray(reservations)) {
      return NextResponse.json({ error: 'Reservas inválidas.' }, { status: 400 });
    }

    const sheet = await createPreLaunchSpreadsheet(session.accessToken, reservations);
    return NextResponse.json(sheet);
  } catch (error) {
    console.error('Error creating spreadsheet:', error);
    if (error instanceof Error && 'status' in error && error.status === 401) {
      return NextResponse.json({ error: 'Token expirado. Faça login novamente.' }, { status: 401 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro ao criar planilha.' },
      { status: 500 }
    );
  }
}