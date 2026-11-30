import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { extractSpreadsheetId, getSpreadsheetMetadata } from '@/lib/sheetsApi';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const input = body.url || body.spreadsheetId;

    if (!input) {
      return NextResponse.json({ error: 'Informe a URL ou o ID da planilha.' }, { status: 400 });
    }

    const parsed = extractSpreadsheetId(input);
    if (!parsed.spreadsheetId) {
      return NextResponse.json({ error: parsed.error || 'ID inválido.' }, { status: 400 });
    }

    const metadata = await getSpreadsheetMetadata(session.accessToken, parsed.spreadsheetId);
    return NextResponse.json(metadata);
  } catch (error) {
    console.error('Error connecting spreadsheet:', error);
    if (error instanceof Error && 'status' in error && error.status === 401) {
      return NextResponse.json({ error: 'Token expirado. Faça login novamente.' }, { status: 401 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Não foi possível acessar esta planilha.' },
      { status: 500 }
    );
  }
}