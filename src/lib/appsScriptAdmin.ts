export class AppsScriptAdminError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'AppsScriptAdminError';
    this.status = status;
  }
}

export async function callAppsScriptAdmin<T>(
  payload: Record<string, unknown>
): Promise<T> {
  const appsScriptUrl = process.env.APPS_SCRIPT_URL;
  const appsScriptSecret = process.env.APPS_SCRIPT_SECRET;

  if (!appsScriptUrl || !appsScriptSecret) {
    throw new AppsScriptAdminError(
      'Serviço de reservas não configurado.',
      503
    );
  }

  let response: Response;
  try {
    response = await fetch(appsScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, secret: appsScriptSecret }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    console.error('Apps Script admin request failed:', error);
    throw new AppsScriptAdminError(
      'Não foi possível contatar o Apps Script.',
      502
    );
  }

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
  };

  if (!response.ok) {
    throw new AppsScriptAdminError(
      data.error || `Apps Script respondeu HTTP ${response.status}.`,
      response.status
    );
  }

  return data as T;
}
