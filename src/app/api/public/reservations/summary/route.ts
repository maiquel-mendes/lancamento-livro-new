import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const appsScriptUrl = process.env.APPS_SCRIPT_URL;
    if (!appsScriptUrl) {
      return NextResponse.json({ totalCount: 0 });
    }

    // Call Apps Script with secret for admin summary
    const response = await fetch(`${appsScriptUrl}?secret=${process.env.APPS_SCRIPT_SECRET}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Short timeout for summary (non-critical)
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return NextResponse.json({ totalCount: 0 });
    }

    const data = await response.json().catch(() => ({}));
    return NextResponse.json({ totalCount: data.totalCount || 0 });
  } catch {
    // Non-critical summary counter - fail silently
    return NextResponse.json({ totalCount: 0 });
  }
}