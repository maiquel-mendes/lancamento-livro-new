import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import type {
  FormatPreference,
  InPersonLaunchOption,
  ReservationRecord,
} from '@/data/bookContent';

const FORMAT_PREFERENCES: FormatPreference[] = [
  'brasilia_fisico',
  'editora_desconto',
  'ambos',
];

const LAUNCH_OPTIONS: InPersonLaunchOption[] = ['sim', 'talvez', 'nao'];

function text(value: unknown, maxLength = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function normalizeDate(value: unknown): string | undefined {
  const raw = text(value, 40);
  if (!raw) return undefined;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function normalizeReservation(value: unknown): ReservationRecord | null {
  if (!value || typeof value !== 'object') return null;

  const raw = value as Record<string, unknown>;
  const id = text(raw.id, 64);
  if (!id) return null;

  const createdAtRaw = text(raw.createdAt, 40);
  const parsedDate = new Date(createdAtRaw);
  const createdAt =
    createdAtRaw && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString()
      : new Date().toISOString();

  return {
    id,
    createdAt,
    fullName: text(raw.fullName, 140),
    email: text(raw.email, 160).toLowerCase(),
    whatsapp: text(raw.whatsapp, 40),
    formatPreference: oneOf(
      raw.formatPreference,
      FORMAT_PREFERENCES,
      'brasilia_fisico'
    ),
    dfRegion: text(raw.dfRegion, 120),
    inPersonLaunch: oneOf(raw.inPersonLaunch, LAUNCH_OPTIONS, 'talvez'),
    quantity: text(raw.quantity, 40) || '1 exemplar',
    notes: text(raw.notes, 600),
    syncedToSheetAt: normalizeDate(raw.syncedToSheetAt),
  };
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const appsScriptUrl = process.env.APPS_SCRIPT_URL;
    const appsScriptSecret = process.env.APPS_SCRIPT_SECRET;

    if (!appsScriptUrl || !appsScriptSecret) {
      console.error('APPS_SCRIPT_URL or APPS_SCRIPT_SECRET not configured');
      return NextResponse.json(
        { error: 'Serviço de reservas não configurado.' },
        { status: 503 }
      );
    }

    const url = new URL(appsScriptUrl);
    url.searchParams.set('secret', appsScriptSecret);
    url.searchParams.set('action', 'reservations');

    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      console.error(
        'Apps Script listing failed:',
        response.status,
        body.slice(0, 500)
      );
      return NextResponse.json(
        { error: 'Não foi possível carregar as reservas no Apps Script.' },
        { status: 502 }
      );
    }

    const data = (await response.json().catch(() => ({}))) as {
      reservations?: unknown;
    };
    if (!Array.isArray(data.reservations)) {
      console.error('Unexpected Apps Script response:', data);
      return NextResponse.json(
        {
          error:
            'Deploy do Apps Script desatualizado. Publique a versão mais recente do Code.gs.',
        },
        { status: 502 }
      );
    }

    const rawReservations = data.reservations as unknown[];
    const reservations = rawReservations
      .map(normalizeReservation)
      .filter((item): item is ReservationRecord => item !== null);

    return NextResponse.json({ reservations });
  } catch (error) {
    console.error('Error fetching reservations:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar reservas.' },
      { status: 500 }
    );
  }
}
