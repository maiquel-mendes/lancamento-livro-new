# A Ordem no Cárcere — Pré-Lançamento

Landing page de pré-lançamento do livro *"A Ordem no Cárcere: Como o Estado aprendeu a retomar suas prisões"*, de Maiquel Mendes.

## Stack
- Next.js 15 (App Router)
- NextAuth.js v5 (Google OAuth)
- Tailwind CSS v4 (PostCSS)
- ESLint 9 (config plana)
- Vercel Serverless Functions
- Google Apps Script Web App (para gravação no Google Sheets)
- Three.js (visualizador 3D do livro)

## Funcionalidades
- **Pública**: formulário de reserva de pré-lançamento, contador em tempo real, visualizador 3D 360°, FAQ, seção sobre a obra
- **Admin** (apenas autor via OAuth): lista de reservas lida da planilha mestra, filtros, busca, export CSV, exclusão, marcação como sincronizada, criação/sincronização com Google Sheets, criação de Google Forms complementar

## Regras do Projeto
- Não mude o design, copy ou estrutura visual existente
- Não adicione dependências desnecessárias
- Código limpo, comentado onde necessário
- Não faça commit na `main` — crie branches para feat/fix/chore; merge somente com autorização
- Painel admin acessível apenas via OAuth (e-mail autorizado: `maiquelbsb@gmail.com`)

## Começando (Desenvolvimento Local)

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp .env.example .env.local
```

Edite `.env.local` com:
- `NEXTAUTH_URL=http://localhost:3000`
- `NEXTAUTH_SECRET=$(openssl rand -base64 32)`
- `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` (Google Cloud Console)
- `ADMIN_EMAIL=maiquelbsb@gmail.com`
- `APPS_SCRIPT_URL` (URL do Google Apps Script Web App)
- `APPS_SCRIPT_SECRET` (segredo compartilhado)

### 3. Rodar servidor de desenvolvimento
```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

### 4. Rodar build de produção
```bash
npm run build
npm run start
```

### 5. Lint
```bash
npm run lint
```
O projeto usa config plana em `eslint.config.mjs`. Não reintroduzir `eslint-config-next`: ele carrega `@rushstack/eslint-patch`, incompatível com o carregamento de config do ESLint 9.

## Deploy na Vercel
1. Conecte o repositório ao [Vercel](https://vercel.com)
2. Adicione todas as variáveis de ambiente do `.env.example`
3. Deploy automático a cada push na `main`

## Google Apps Script (Standalone Web App)
1. Acesse [script.google.com](https://script.google.com)
2. Crie um novo projeto e cole `apps-script/Code.gs` + `appsscript.json`
3. Execute `setupMasterSpreadsheet()` uma vez para criar a planilha mestra
4. Copie o ID da planilha e defina como `MASTER_SHEET_ID` nas Propriedades do Script
5. Defina `ADMIN_SECRET` nas Propriedades do Script
6. Deploy → Nova Implantação → App da Web
   - Executar como: Eu
   - Quem tem acesso: Qualquer pessoa
7. Copie a URL e defina como `APPS_SCRIPT_URL` nas variáveis de ambiente
8. Sempre que `Code.gs` for alterado, publique uma nova versão: **Manage deployments → Edit → Version: New**. Editando o deployment existente a URL continua a mesma.

### Endpoints do Web App
- `POST` sem `action`: registra reserva pública (usa o corpo do formulário)
- `GET ?secret=...&action=reservations`: lista reservas da planilha mestra
- `POST` com `{ action: "delete", id, secret }`: remove uma reserva
- `POST` com `{ action: "mark-synced", ids, syncedAt, secret }`: grava o timestamp na coluna `Sincronizado em`

As respostas usam somente `ContentService.createTextOutput(...).setMimeType(...)`. Não usar `setHeaders()` em `TextOutput` — o método não existe e quebra o Web App.

## Estrutura de Branches
```
main          ← protegida, sem commits diretos
chore/*       ← setup, manutenção
feat/*        ← novas funcionalidades
fix/*         ← correções de bugs
```
Merge somente com autorização explícita.

## Licença
Privado — uso exclusivo do autor.