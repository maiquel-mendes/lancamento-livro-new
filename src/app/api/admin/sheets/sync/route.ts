import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { syncReservationsToSheet, SpreadsheetInfo } from '@/lib/sheetsApi';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const { spreadsheet, reservations } = body;

    if (!spreadsheet || !Array.isArray(reservations)) {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
    }

    const result = await syncReservationsToSheet(
      session.accessToken,
      spreadsheet as SpreadsheetInfo,
      reservations
    );
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error syncing to spreadsheet:', error);
    if (error instanceof Error && 'status' in error && error.status === 401) {
      return NextResponse.json({ error: 'Token expirado. Faça login novamente.' }, { status: 401 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro ao sincronizar com o Google Sheets.' },
      { status: 500 }
    );
  }
}