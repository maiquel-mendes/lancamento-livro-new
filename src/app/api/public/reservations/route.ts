import { NextRequest, NextResponse } from 'next/server';

interface ReservationInput {
  fullName: string;
  email: string;
  whatsapp: string;
  formatPreference: 'brasilia_fisico' | 'editora_desconto' | 'ambos';
  dfRegion: string;
  inPersonLaunch: 'sim' | 'talvez' | 'nao';
  quantity: string;
  notes: string;
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

function validateReservation(data: ReservationInput): { valid: boolean; error?: string } {
  const fullName = sanitizeText(data.fullName, 140);
  const email = sanitizeText(data.email, 160).toLowerCase();
  const whatsapp = sanitizeText(data.whatsapp, 40);

  if (fullName.length < 3) {
    return { valid: false, error: 'Informe seu nome completo.' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: 'Informe um e-mail válido.' };
  }

  const digits = whatsapp.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return { valid: false, error: 'Informe um WhatsApp válido com DDD.' };
  }

  if (
    data.formatPreference !== 'brasilia_fisico' &&
    data.formatPreference !== 'editora_desconto' &&
    data.formatPreference !== 'ambos'
  ) {
    return { valid: false, error: 'Selecione como deseja adquirir o livro.' };
  }

  if (
    data.inPersonLaunch !== 'sim' &&
    data.inPersonLaunch !== 'talvez' &&
    data.inPersonLaunch !== 'nao'
  ) {
    return { valid: false, error: 'Informe se deseja participar do lançamento presencial.' };
  }

  return { valid: true };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = validateReservation(body);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const appsScriptUrl = process.env.APPS_SCRIPT_URL;
    if (!appsScriptUrl) {
      console.error('APPS_SCRIPT_URL not configured');
      return NextResponse.json({ error: 'Serviço indisponível.' }, { status: 503 });
    }

    const sanitizedData = {
      fullName: sanitizeText(body.fullName, 140),
      email: sanitizeText(body.email, 160).toLowerCase(),
      whatsapp: sanitizeText(body.whatsapp, 40),
      formatPreference: body.formatPreference,
      dfRegion: sanitizeText(body.dfRegion, 120),
      inPersonLaunch: body.inPersonLaunch,
      quantity: sanitizeText(body.quantity, 40) || '1 exemplar',
      notes: sanitizeText(body.notes, 600),
    };

    // Forward to Google Apps Script Web App
    const response = await fetch(appsScriptUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(sanitizedData),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error('Apps Script error:', result);
      return NextResponse.json(
        { error: result.error || 'Não foi possível registrar sua reserva.' },
        { status: response.status }
      );
    }

    return NextResponse.json(
      {
        id: result.id,
        createdAt: result.createdAt || new Date().toISOString(),
        message: 'Reserva registrada com sucesso.',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error processing reservation:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor. Tente novamente.' },
      { status: 500 }
    );
  }
}