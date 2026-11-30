# AGENTS.md - Lancamento Livro (Next.js 15 + Vercel + Google Apps Script)

## Project Overview
Landing page de pré-lançamento do livro "A Ordem no Cárcere" de Maiquel Mendes.
Migração do Vite + Express para Next.js 15 App Router com NextAuth.js e Google Apps Script.

## Tech Stack
- **Framework**: Next.js 15 (App Router)
- **Auth**: NextAuth.js v5 (Google OAuth, email allowlist: ADMIN_EMAIL)
- **Styling**: Tailwind CSS v4
- **Backend**: Vercel Serverless Functions + Google Apps Script Web App (standalone)
- **Rate Limiting**: Edge Middleware (in-memory store, KV-ready)
- **Deploy**: Vercel Free Tier

## Architecture
```
/src/app/
  page.tsx              # Landing page (pública)
  author/page.tsx       # Painel do autor (protegido por NextAuth)
  api/auth/[...nextauth]/ # NextAuth endpoint
  api/public/reservations/  # Form submit → proxy para Apps Script
  api/public/reservations/summary/  # Contador de reservas
  api/admin/reservations/   # Lista reservas (protegido)
  api/admin/reservations/[id]/    # Deletar reserva (protegido)
  api/admin/reservations/mark-synced/  # Marcar como sincronizada
  api/admin/sheets/   # Criar planilha Google Sheets
  api/admin/sheets/connect/   # Conectar planilha existente
  api/admin/sheets/sync/  # Sincronizar reservas
  api/admin/forms/    # Criar Google Forms complementar
/src/lib/auth/auth.ts   # NextAuth config (scopes Google: Forms, Sheets)
/src/lib/sheetsApi.ts   # Server-side Google Sheets API
/src/lib/formsApi.ts    # Server-side Google Forms API
/apps-script/Code.gs    # Google Apps Script Web App (standalone)
/apps-script/appsscript.json  # Apps Script manifest
/middleware.ts          # Edge: rate limit, security headers, auth guard
```

## Key Decisions
- **Apps Script standalone** (não vinculado à planilha): URL estável, ID fixo da planilha via PropertiesService
- **NextAuth v5**: `handlers`, `auth()`, `signIn()`, `signOut()` exportados de `auth.ts`
- **Middleware**: protege `/author/*` e `/api/admin/*` com rate limiting
- **Rate limit**: 10 req/min no formulário público, 60 req/min em APIs admin
- **CSP**: permite fonts.googleapis.com, script.google.com, apis.google.com

## Environment Variables (.env)
```
NEXTAUTH_URL=https://seu-dominio.vercel.app
NEXTAUTH_SECRET=openssl rand -base64 32
GOOGLE_CLIENT_ID=seu-google-client-id
GOOGLE_CLIENT_SECRET=seu-google-client-secret
ADMIN_EMAIL=maiquelbsb@gmail.com
APPS_SCRIPT_URL=https://script.google.com/macros/s/SEU_ID/exec
APPS_SCRIPT_SECRET=secreto-compartilhado
```

## Local Development
```bash
# Instalar dependências
npm install

# Copiar variáveis de ambiente
cp .env.example .env.local
# Editar .env.local com seus valores

# Rodar servidor de desenvolvimento
npm run dev

# Abrir http://localhost:3000
```

## Build & Deploy
```bash
npm run build      # Build de produção
npm run start      # Servidor de produção local
npm run lint       # ESLint
```

## Google Apps Script Deploy
1. Criar novo projeto em `script.google.com`
2. Colar `apps-script/Code.gs` + `appsscript.json`
3. Executar `setupMasterSpreadsheet()` → copiar ID da planilha
4. Definir `MASTER_SHEET_ID` e `ADMIN_SECRET` em Properties Service
5. Deploy → New Deployment → Web App
   - Execute as: Me
   - Who has access: Anyone
6. Copiar URL → definir `APPS_SCRIPT_URL` no .env

## Branching Strategy
- `main`: protegida, sem commits diretos
- `chore/*`: tarefas de manutenção, setup
- `feat/*`: novas funcionalidades
- `fix/*`: correções de bugs
- Merge somente com autorização explícita

## Security
- Somente `ADMIN_EMAIL` pode acessar `/author` e APIs admin
- Apps Script valida origem (ALLOWED_ORIGINS)
- Rate limiting por IP no Edge Middleware
- Security headers: X-Content-Type-Options, X-Frame-Options, CSP, Referrer-Policy, Permissions-Policy
- Validação server-side em todas as rotas