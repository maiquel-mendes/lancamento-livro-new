# Plano de Migração: Vercel Free Tier + Google Apps Script + NextAuth

## Decisões Arquiteturais Confirmadas

| Área | Decisão |
|------|---------|
| **Auth Admin** | NextAuth.js (provider Google) no Next.js |
| **Apps Script** | Web App standalone (URL estável, acessa planilha por ID) |
| **Admin APIs** | Vercel Serverless Functions `/api/admin/*` protegidas por NextAuth |
| **Security** | Vercel Edge Middleware + KV (rate limit, headers, bot detection) |
| **Framework** | Migrar Vite+Express → **Next.js 15 App Router** (necessário para NextAuth nativo) |

---

## 1. Migração de Framework: Vite → Next.js 15 App Router

### Por que Next.js?
- NextAuth.js é nativo do ecossistema Next.js
- Serverless Functions + Edge Middleware + KV integrados
- Static export otimizado para Vercel free tier
- Image optimization, font optimization built-in

### Estrutura Alvo
```
lancamento-livro/
├── src/
│   ├── app/
│   │   ├── (public)/           # Layout público (landing)
│   │   │   ├── page.tsx        # Home (hero + form + overview + faq)
│   │   │   ├── layout.tsx      # Header/Footer compartilhados
│   │   │   └── globals.css     # Tailwind + fontes
│   │   ├── (admin)/            # Layout protegido (painel autor)
│   │   │   ├── layout.tsx      # Auth guard + sidebar
│   │   │   └── page.tsx        # AuthorPanel migrado
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts  # NextAuth endpoint
│   │   │   ├── admin/
│   │   │   │   ├── reservations/route.ts    # GET list, POST mark-synced
│   │   │   │   ├── reservations/[id]/route.ts # DELETE
│   │   │   │   ├── sheets/route.ts          # POST create, POST connect, POST sync
│   │   │   │   └── forms/route.ts           # POST create companion form
│   │   │   └── public/
│   │   │       └── reservations/route.ts    # POST submit (proxy para Apps Script)
│   │   └── middleware.ts       # Edge: rate limit, security headers, auth guard
│   ├── components/             # Componentes existentes (preservados)
│   ├── lib/
│   │   ├── auth.ts             # NextAuth config
│   │   ├── google-sheets.ts    # Server-side Google Sheets API
│   │   ├── google-forms.ts     # Server-side Google Forms API
│   │   ├── apps-script.ts      # Cliente para Apps Script Web App
│   │   └── kv.ts               # Vercel KV helpers (rate limit)
│   └── types/                  # Types compartilhados
├── apps-script/                # Código do Google Apps Script (separado)
│   ├── Code.gs                 # Web App: doPost, doGet
│   ├── sheets.gs               # Helpers planilha
│   └── appsscript.json         # Manifest
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

---

## 2. Google Apps Script - Web App Standalone

### Responsabilidades
- **Receber submissões do formulário público** (POST `/api/public/reservations` → Apps Script)
- **Gravar na planilha mestra** (SpreadsheetApp.openById)
- **Validar dados server-side** (sanitização, rate limit por IP)
- **Retornar ID da reserva** para confirmação no frontend

### Deploy
- Novo projeto Apps Script independente
- Deploy como **Web App**: "Anyone" + "Execute as me"
- URL estável: `https://script.google.com/macros/s/AKfycb.../exec`
- Planilha mestra criada uma vez, ID fixo no script

### Código Principal (`apps-script/Code.gs`)
```javascript
const MASTER_SHEET_ID = PropertiesService.getScriptProperties().getProperty('MASTER_SHEET_ID');
const ALLOWED_ORIGINS = ['https://seudominio.vercel.app', 'http://localhost:3000'];

function doPost(e) {
  // CORS preflight
  if (e.httpMethod === 'OPTIONS') return corsResponse();
  
  // Rate limit simples (PropertiesService por IP/hora)
  const ip = getClientIP(e);
  if (!checkRateLimit(ip)) return errorResponse(429, 'Rate limit exceeded');
  
  // Validar origem
  const origin = e.headers?.Origin || e.headers?.origin;
  if (origin && !ALLOWED_ORIGINS.includes(origin)) return errorResponse(403, 'Origin not allowed');
  
  // Parse & sanitize
  const data = JSON.parse(e.postData.contents);
  const sanitized = sanitizeInput(data);
  if (!validateReservation(sanitized)) return errorResponse(400, 'Invalid data');
  
  // Gravar na planilha
  const reservationId = appendToMasterSheet(sanitized);
  
  return jsonResponse({ id: reservationId, createdAt: new Date().toISOString() });
}

function doGet(e) {
  // Health check ou summary count (protegido por secret)
  if (e.parameter.secret !== PropertiesService.getScriptProperties().getProperty('ADMIN_SECRET')) {
    return errorResponse(401, 'Unauthorized');
  }
  return jsonResponse({ totalCount: getTotalReservations() });
}
```

---

## 3. NextAuth.js Configuration

### Provider: Google OAuth
- Scopes necessários: `openid email profile https://www.googleapis.com/auth/forms.body https://www.googleapis.com/auth/forms.responses.readonly https://www.googleapis.com/auth/spreadsheets`
- Callback URL: `https://seudominio.vercel.app/api/auth/callback/google`

### Autorização Admin
```typescript
// src/lib/auth.ts
export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'openid email profile https://www.googleapis.com/auth/forms.body https://www.googleapis.com/auth/forms.responses.readonly https://www.googleapis.com/auth/spreadsheets',
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // Apenas email autorizado
      return user.email?.toLowerCase() === process.env.ADMIN_EMAIL?.toLowerCase();
    },
    async jwt({ token, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      return session;
    },
  },
  pages: { signIn: '/auth/signin' }, // Página customizada se quiser
};
```

### Proteção de Rotas Admin
- Middleware (`src/middleware.ts`) verifica `session` em rotas `/author/*` e `/api/admin/*`
- Redirect para `/api/auth/signin` se não autenticado

---

## 4. Vercel Serverless Functions - Admin APIs

### Endpoints Protegidos (requerem session válida)

| Método | Rota | Função |
|--------|------|--------|
| GET | `/api/admin/reservations` | Listar reservas (com paginação, filtros) |
| POST | `/api/admin/reservations/mark-synced` | Marcar IDs como sincronizados |
| DELETE | `/api/admin/reservations/[id]` | Deletar reserva |
| POST | `/api/admin/sheets` | Criar planilha nova no Google Sheets |
| POST | `/api/admin/sheets/connect` | Conectar planilha existente (por ID/URL) |
| POST | `/api/admin/sheets/sync` | Sincronizar reservas → planilha conectada |
| POST | `/api/admin/forms` | Criar Google Forms complementar |

### Implementação Exemplo
```typescript
// src/app/api/admin/sheets/sync/route.ts
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { syncReservationsToSheet } from '@/lib/google-sheets';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  const { spreadsheetId, reservations } = await req.json();
  const result = await syncReservationsToSheet(session.accessToken, spreadsheetId, reservations);
  return NextResponse.json(result);
}
```

---

## 5. Formulário Público - Proxy para Apps Script

### Fluxo
1. Usuário submete em `PreLaunchForm` → `POST /api/public/reservations`
2. Vercel Function (Edge) valida básico + rate limit (KV)
3. Forward para Apps Script Web App URL (server-to-server)
4. Apps Script grava na planilha + retorna ID
5. Vercel Function retorna sucesso para frontend

### Rate Limiting (Edge Middleware + KV)
```typescript
// src/middleware.ts
import { kv } from '@vercel/kv';

export async function middleware(req: NextRequest) {
  // Rate limit: 10 req/min por IP no /api/public/reservations
  if (req.nextUrl.pathname === '/api/public/reservations' && req.method === 'POST') {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';
    const key = `ratelimit:${ip}`;
    const current = await kv.incr(key);
    if (current === 1) await kv.expire(key, 60); // 1 min window
    if (current > 10) return new NextResponse('Rate limited', { status: 429 });
  }
  
  // Security headers
  const response = NextResponse.next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  // CSP (ajustar para fonts.googleapis.com, etc.)
  response.headers.set('Content-Security-Policy', 
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' https://apis.google.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' data: https:; " +
    "connect-src 'self' https://script.google.com https://*.googleapis.com;"
  );
  
  return response;
}
```

---

## 6. Migração de Componentes (Preservar Design/Copy)

### Componentes a Migrar (sem alteração visual)
- `PreLaunchForm` → adapta `handleSubmit` para `fetch('/api/public/reservations')`
- `AuthorPanel` → usa `useSession()` do NextAuth, chama `/api/admin/*` endpoints
- `Book3DViewer`, `BookOverview`, `FaqSection`, `ResilientImage`, `SecretPriceTag` → **inalterados**
- `GoogleSignInButton` → **removido** (substituído por `signIn()` do NextAuth)
- `ConfirmModal` → **inalterado**

### Hooks/Utils Novos
- `useSession()` do `next-auth/react` para estado de auth
- `signIn()`, `signOut()` do `next-auth/react`

---

## 7. Variáveis de Ambiente (Vercel Dashboard)

| Variável | Descrição | Obrigatória |
|----------|-----------|-------------|
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` | Sim |
| `NEXTAUTH_URL` | `https://seudominio.vercel.app` | Sim |
| `GOOGLE_CLIENT_ID` | OAuth Client ID (Google Cloud) | Sim |
| `GOOGLE_CLIENT_SECRET` | OAuth Client Secret | Sim |
| `ADMIN_EMAIL` | `maiquelbsb@gmail.com` | Sim |
| `APPS_SCRIPT_URL` | Web App URL do Apps Script | Sim |
| `APPS_SCRIPT_SECRET` | Secret compartilhado (health check) | Sim |
| `KV_REST_API_URL` | Auto-injetado pelo Vercel KV | Sim |
| `KV_REST_API_TOKEN` | Auto-injetado pelo Vercel KV | Sim |

---

## 8. Google Cloud Console Setup

1. **Projeto Google Cloud** (pode ser o mesmo do Firebase atual)
2. **OAuth Consent Screen**: External, add scopes: Forms, Sheets, Userinfo
3. **Credentials**: OAuth 2.0 Client ID (Web application)
   - Authorized redirect URIs: `https://seudominio.vercel.app/api/auth/callback/google`
   - Authorized JavaScript origins: `https://seudominio.vercel.app`, `http://localhost:3000`
4. **APIs habilitadas**: Google Forms API, Google Sheets API, Google Drive API

---

## 9. Apps Script Setup

1. Criar novo projeto em `script.google.com`
2. Colar código `Code.gs`, `sheets.gs`
3. `PropertiesService` → definir:
   - `MASTER_SHEET_ID` (criar planilha uma vez, pegar ID)
   - `ADMIN_SECRET` (random string para health check)
4. Deploy → New Deployment → Web App
   - Execute as: Me
   - Who has access: Anyone
5. Copiar URL → `APPS_SCRIPT_URL` no Vercel

---

## 10. Plano de Migração Passo a Passo

### Fase 1: Setup Base (Branch `chore/nextjs-migration`)
- [ ] `npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-bun`
- [ ] Configurar `next.config.ts` (images, headers, rewrites)
- [ ] Migrar `src/index.css` → `src/app/globals.css` (Tailwind v4)
- [ ] Migrar fontes (`layout.tsx` metadata + font imports)
- [ ] Configurar `middleware.ts` base (security headers)

### Fase 2: NextAuth + Auth Flow (Branch `feat/nextauth-setup`)
- [ ] Instalar `next-auth@beta` (v5 para Next.js 15)
- [ ] Criar `src/lib/auth.ts` com config
- [ ] Criar `src/app/api/auth/[...nextauth]/route.ts`
- [ ] Criar página `/auth/signin` customizada (opcional)
- [ ] Testar login Google + restrição por email

### Fase 3: Apps Script + Public Form (Branch `feat/apps-script-integration`)
- [ ] Criar projeto Apps Script standalone
- [ ] Implementar `doPost`, `doGet`, helpers
- [ ] Deploy Web App + configurar `MASTER_SHEET_ID`
- [ ] Criar `src/app/api/public/reservations/route.ts` (proxy)
- [ ] Atualizar `PreLaunchForm` → nova API
- [ ] Testar fluxo completo: form → Vercel → Apps Script → Sheets

### Fase 4: Admin Panel + APIs (Branch `feat/admin-panel-migration`)
- [ ] Migrar `AuthorPanel` para `(admin)/page.tsx`
- [ ] Substituir `GoogleSignInButton` por `signIn()`/`signOut()`
- [ ] Criar endpoints `/api/admin/*` (reservations, sheets, forms)
- [ ] Migrar `googleAuth.ts` → `lib/google-sheets.ts`, `lib/google-forms.ts` (server-only)
- [ ] Adaptar `AuthorPanel` para usar `useSession()` + fetch para `/api/admin/*`
- [ ] Testar: listar, filtrar, CSV, delete, sync sheets, create forms

### Fase 5: Security Hardening (Branch `chore/security-hardening`)
- [ ] Configurar Vercel KV (gratuito)
- [ ] Implementar rate limit no middleware (public form + admin APIs)
- [ ] Ajustar CSP para permitir fontes necessárias
- [ ] Adicionar bot detection básico (user-agent, headers)
- [ ] Testar carga: 100 req/min no form público

### Fase 6: Deploy & Validação (Branch `chore/vercel-deploy`)
- [ ] Push para GitHub
- [ ] Import no Vercel → configurar env vars
- [ ] Deploy preview → testar tudo
- [ ] Deploy production
- [ ] Configurar domínio customizado (se houver)
- [ ] Monitorar logs Vercel + Apps Script

---

## 11. Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|-------|---------------|---------|-----------|
| NextAuth v5 breaking changes | Média | Alto | Usar versão estável, testar auth flow isolado |
| Apps Script quotas (30s exec, 6min/day) | Baixa | Médio | Web App simples, batches pequenos, cache |
| Vercel KV cold starts | Baixa | Baixo | Edge middleware é rápido, fallback in-memory |
| CSP quebrando 3D viewer (Three.js) | Média | Médio | Testar `script-src 'self' 'unsafe-eval'` se necessário |
| OAuth token refresh falhando | Baixa | Alto | NextAuth lida automaticamente, monitorar logs |
| Perda de dados na migração JSON → Sheets | Baixa | Crítico | Backup `data/reservations.json` antes de migrar |

---

## 12. Validação Pós-Deploy

### Smoke Tests
- [ ] Landing page carrega (hero, form, overview, FAQ, footer)
- [ ] Formulário público: submit → sucesso → contador atualiza
- [ ] Planilha mestra recebe nova linha com dados corretos
- [ ] Login admin: Google OAuth → redirect para `/author`
- [ ] Painel admin: lista reservas, filtros, busca, CSV export
- [ ] Criar planilha nova → sincronizar → abre no Google Sheets
- [ ] Conectar planilha existente → sincronizar
- [ ] Criar Forms complementar → abre editor + link público
- [ ] Rate limit: 11 requests rápidos → 429
- [ ] Security headers presentes (curl -I)

### Monitoramento Contínuo
- Vercel Analytics (gratuito) + Logs
- Apps Script Executions dashboard
- Google Sheets revision history

---

## 13. Fora de Escopo (Não Incluído)

- Migração de dados históricos JSON → Sheets (script one-off separado)
- Dashboard de métricas avançadas (Grafana, etc.)
- Multi-idioma (i18n)
- Testes automatizados (Cypress/Playwright)
- CI/CD pipeline além do Vercel nativo

---

## 14. Próximos Passos

1. **Confirmar plano** → `plan_exit`
2. **Implementação** → agente de código executa fases sequencialmente
3. **Branches** → uma por fase, merge apenas com autorização
4. **Security/DevOps review** → subagents validam antes de merge

---

*Plano salvo em: `.kilo/plans/1796041927340-vercel-migration-plan.md`*