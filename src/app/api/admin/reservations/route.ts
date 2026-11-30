import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // In production, fetch from Google Sheets using the access token
    // For now, return empty array - the client fetches from Apps Script directly
    // or we could proxy to Apps Script here
    return NextResponse.json({ reservations: [] });
  } catch (error) {
    console.error('Error fetching reservations:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar reservas.' },
      { status: 500 }
    );
  }
}