import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// In-memory rate limit store (fallback if KV not available)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip') || 'unknown';
}

function checkRateLimit(ip: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count++;
  return true;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ip = getClientIp(req);

  // Rate limiting for public form submission: 10 requests per minute
  if (pathname === '/api/public/reservations' && req.method === 'POST') {
    if (!checkRateLimit(ip, 10, 60_000)) {
      return new NextResponse(JSON.stringify({ error: 'Muitas tentativas. Tente novamente em um minuto.' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
      });
    }
  }

  // Rate limiting for admin APIs: 60 requests per minute
  if (pathname.startsWith('/api/admin/')) {
    if (!checkRateLimit(ip, 60, 60_000)) {
      return new NextResponse(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
      });
    }
  }

  // Security headers
  const response = NextResponse.next();

  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  // CSP - allow necessary resources for the app
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https:",
    "connect-src 'self' https://script.google.com https://*.googleapis.com https://accounts.google.com",
    "frame-src https://accounts.google.com",
  ].join('; ');
  
  response.headers.set('Content-Security-Policy', csp);

  // Auth protection for admin routes
  if (pathname.startsWith('/author') || pathname.startsWith('/api/admin/')) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    const cookies = req.headers.get('cookie') || '';
    console.log('[MIDDLEWARE] pathname:', pathname, 'tokenFound:', !!token, 'secretDefined:', !!process.env.NEXTAUTH_SECRET, 'nextAuthUrl:', process.env.NEXTAUTH_URL, 'cookies:', cookies);
    if (!token) {
      const signInUrl = new URL('/api/auth/signin', req.url);
      signInUrl.searchParams.set('callbackUrl', req.url);
      return NextResponse.redirect(signInUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/author/:path*',
    '/api/public/reservations',
    '/api/admin/:path*',
  ],
};