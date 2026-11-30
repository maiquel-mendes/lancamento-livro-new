# Local Development Command for Lancamento Livro

## Run Dev Server

To run the project locally for testing:

```bash
cd /media/maiquel/ext4disc/javascript/0projetos/lancamento-livro-new

# Install dependencies
npm install

# Copy env example
cp .env.example .env.local

# Edit .env.local with your values (see AGENTS.md for required vars)
# Then run:
npm run dev
```

The app will be available at `http://localhost:3000`.

## Run Build

```bash
npm run build
```

## Run Lint

```bash
npm run lint
```

## Test the Public Form

1. Open `http://localhost:3000`
2. Fill the reservation form
3. Submit — data goes to Google Apps Script → Master Sheet
4. Check `http://localhost:3000/api/public/reservations/summary` for count

## Test the Admin Panel

1. Open `http://localhost:3000/author`
2. Click "Entrar com Google" (only `maiquelbsb@gmail.com` authorized)
3. After login, you can:
   - View reservations list
   - Create Google Sheets spreadsheet
   - Sync reservations to Sheets
   - Create Google Forms companion
   - Export CSV
   - Delete reservations

## Rate Limits (Local)

- Public form: 10 requests/min per IP
- Admin APIs: 60 requests/min per IP