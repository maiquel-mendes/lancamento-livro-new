import {
  FORMAT_LABELS,
  LAUNCH_LABELS,
  ReservationRecord,
} from '../data/bookContent';

export interface SpreadsheetInfo {
  spreadsheetId: string;
  title: string;
  sheetTitle: string;
  spreadsheetUrl: string;
}

export class GoogleSheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'GoogleSheetsApiError';
    this.status = status;
  }
}

async function handleSheetsResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data?.error?.message ||
      `Erro na API do Google Sheets (HTTP ${res.status}).`;
    throw new GoogleSheetsApiError(message, res.status);
  }
  return data as T;
}

export const SHEET_HEADER_ROW = [
  'ID da Reserva',
  'Data / Hora',
  'Nome Completo',
  'E-mail',
  'WhatsApp',
  'Modalidade',
  'Região (Brasília-DF)',
  'Lançamento Presencial',
  'Quantidade',
  'Dedicatória / Observações',
];

export function reservationToRow(r: ReservationRecord): string[] {
  return [
    r.id,
    new Date(r.createdAt).toLocaleString('pt-BR'),
    r.fullName,
    r.email,
    r.whatsapp,
    FORMAT_LABELS[r.formatPreference] || r.formatPreference,
    r.dfRegion || '—',
    LAUNCH_LABELS[r.inPersonLaunch] || r.inPersonLaunch,
    r.quantity || '1 exemplar',
    r.notes || '',
  ];
}

export function extractSpreadsheetId(input: string): {
  spreadsheetId: string | null;
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      spreadsheetId: null,
      error: 'Informe a URL ou o ID da planilha do Google Sheets.',
    };
  }

  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) {
    return { spreadsheetId: urlMatch[1] };
  }

  if (/^[a-zA-Z0-9_-]{20,}$/.test(trimmed)) {
    return { spreadsheetId: trimmed };
  }

  return {
    spreadsheetId: null,
    error: 'Não foi possível identificar um ID válido do Google Sheets.',
  };
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetInfo> {
  const safeId = encodeURIComponent(spreadsheetId.trim());
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${safeId}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await handleSheetsResponse<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(res);

  const firstSheetTitle = data.sheets?.[0]?.properties?.title;
  if (!firstSheetTitle) {
    throw new GoogleSheetsApiError(
      'A planilha não possui nenhuma aba acessível.',
      400
    );
  }

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Planilha de Pré-Lançamento',
    sheetTitle: firstSheetTitle,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
  };
}

export async function createPreLaunchSpreadsheet(
  accessToken: string,
  reservations: ReservationRecord[]
): Promise<SpreadsheetInfo> {
  const createRes = await fetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: {
          title: 'A Ordem no Cárcere — Pré-Lançamento (Reservas)',
          locale: 'pt_BR',
        },
        sheets: [
          {
            properties: {
              title: 'Reservas',
              gridProperties: { frozenRowCount: 1 },
            },
          },
        ],
      }),
    }
  );

  const created = await handleSheetsResponse<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(createRes);

  const sheetTitle = created.sheets?.[0]?.properties?.title || 'Reservas';
  const info: SpreadsheetInfo = {
    spreadsheetId: created.spreadsheetId,
    title: created.properties?.title || 'A Ordem no Cárcere — Pré-Lançamento',
    sheetTitle,
    spreadsheetUrl: created.spreadsheetUrl,
  };

  const rows = [SHEET_HEADER_ROW, ...reservations.map(reservationToRow)];
  const safeId = encodeURIComponent(info.spreadsheetId);
  const range = encodeURIComponent(`'${sheetTitle}'!A1`);

  await handleSheetsResponse(
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${range}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: rows }),
      }
    )
  );

  return info;
}

export async function syncReservationsToSheet(
  accessToken: string,
  spreadsheet: SpreadsheetInfo,
  reservations: ReservationRecord[]
): Promise<{ totalWritten: number }> {
  const safeId = encodeURIComponent(spreadsheet.spreadsheetId);
  const clearRange = encodeURIComponent(`'${spreadsheet.sheetTitle}'!A1:Z5000`);

  await handleSheetsResponse(
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${clearRange}:clear`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    )
  );

  const rows = [SHEET_HEADER_ROW, ...reservations.map(reservationToRow)];
  const writeRange = encodeURIComponent(`'${spreadsheet.sheetTitle}'!A1`);

  await handleSheetsResponse(
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${writeRange}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: rows }),
      }
    )
  );

  return { totalWritten: reservations.length };
}
