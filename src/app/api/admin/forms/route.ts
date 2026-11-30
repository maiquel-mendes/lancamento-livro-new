import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { createPreLaunchForm } from '@/lib/formsApi';
import { DEFAULT_SCRIPT_CONFIG } from '@/data/bookContent';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const form = await createPreLaunchForm(session.accessToken, DEFAULT_SCRIPT_CONFIG);
    return NextResponse.json(form);
  } catch (error) {
    console.error('Error creating form:', error);
    if (error instanceof Error && 'status' in error && error.status === 401) {
      return NextResponse.json({ error: 'Token expirado. Faça login novamente.' }, { status: 401 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Erro ao criar formulário no Google Forms.' },
      { status: 500 }
    );
  }
}