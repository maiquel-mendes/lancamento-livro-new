'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { signIn, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_SCRIPT_CONFIG,
  FORMAT_LABELS,
  LAUNCH_LABELS,
  ReservationRecord,
} from '@/data/bookContent';
import {
  createPreLaunchSpreadsheet,
  extractSpreadsheetId,
  getSpreadsheetMetadata,
  GoogleSheetsApiError,
  SpreadsheetInfo,
  syncReservationsToSheet,
} from '@/lib/sheetsApi';
import {
  createPreLaunchForm,
  GoogleFormResource,
  GoogleFormsApiError,
} from '@/lib/formsApi';
import { ConfirmModal } from '@/components/ConfirmModal';

type FilterKey = 'all' | 'brasilia' | 'online' | 'presencial';

export default function AuthorPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Google Sheets state
  const [activeSheet, setActiveSheet] = useState<SpreadsheetInfo | null>(null);
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [sheetBusy, setSheetBusy] = useState(false);
  const [confirmOverwriteSheet, setConfirmOverwriteSheet] = useState(false);

  // Google Forms companion state
  const [activeForm, setActiveForm] = useState<GoogleFormResource | null>(null);
  const [formBusy, setFormBusy] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<ReservationRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadReservations = useCallback(async () => {
    if (!session?.accessToken) return;

    setLoadingList(true);
    setListError(null);
    try {
      const res = await fetch('/api/admin/reservations', {
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao carregar reservas.');
      }
      setReservations(data.reservations || []);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Erro ao carregar reservas.'
      );
    } finally {
      setLoadingList(false);
    }
  }, [session?.accessToken]);

  useEffect(() => {
    if (session?.accessToken) {
      loadReservations();
    }
  }, [session?.accessToken, loadReservations]);

  const metrics = useMemo(() => {
    const total = reservations.length;
    const brasilia = reservations.filter(
      (r) =>
        r.formatPreference === 'brasilia_fisico' ||
        r.formatPreference === 'ambos'
    ).length;
    const online = reservations.filter(
      (r) =>
        r.formatPreference === 'editora_desconto' ||
        r.formatPreference === 'ambos'
    ).length;
    const presencial = reservations.filter(
      (r) => r.inPersonLaunch === 'sim'
    ).length;
    return { total, brasilia, online, presencial };
  }, [reservations]);

  const filtered = useMemo(() => {
    return reservations.filter((r) => {
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'brasilia'
            ? r.formatPreference === 'brasilia_fisico' ||
              r.formatPreference === 'ambos'
            : filter === 'online'
              ? r.formatPreference === 'editora_desconto' ||
                r.formatPreference === 'ambos'
              : r.inPersonLaunch === 'sim';

      if (!matchesFilter) return false;
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.whatsapp.toLowerCase().includes(q) ||
        r.dfRegion.toLowerCase().includes(q)
      );
    });
  }, [reservations, filter, searchTerm]);

  const markReservationsSynced = async (ids: string[]) => {
    if (!session?.accessToken || ids.length === 0) return;

    const res = await fetch('/api/admin/reservations/mark-synced', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ids }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Erro ao marcar reservas como sincronizadas.');
    }

    await loadReservations();
  };

  const handleCreateSpreadsheet = async () => {
    if (!session?.accessToken) {
      await signIn('google', { callbackUrl: '/author' });
      return;
    }
    setSheetBusy(true);
    setStatusNotice(null);
    try {
      const sheet = await createPreLaunchSpreadsheet(session.accessToken, reservations);
      setActiveSheet(sheet);
      await markReservationsSynced(reservations.map((r) => r.id));
      setStatusNotice({
        type: 'success',
        text: `Planilha "${sheet.title}" criada no seu Google Sheets com ${reservations.length} reserva(s).`,
      });
    } catch (err) {
      if (err instanceof GoogleSheetsApiError && err.status === 401) {
        // Token expired - signIn will handle refresh
        await signIn('google', { callbackUrl: '/author' });
      }
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao criar planilha no Google Sheets.',
      });
    } finally {
      setSheetBusy(false);
    }
  };

  const handleConnectSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.accessToken) {
      await signIn('google', { callbackUrl: '/author' });
      return;
    }
    const parsed = extractSpreadsheetId(sheetUrlInput);
    if (!parsed.spreadsheetId) {
      setStatusNotice({
        type: 'error',
        text: parsed.error || 'ID inválido.',
      });
      return;
    }

    setSheetBusy(true);
    setStatusNotice(null);
    try {
      const metadata = await getSpreadsheetMetadata(
        session.accessToken,
        parsed.spreadsheetId
      );
      setActiveSheet(metadata);
      setSheetUrlInput('');
      setStatusNotice({
        type: 'success',
        text: `Planilha "${metadata.title}" (aba "${metadata.sheetTitle}") conectada.`,
      });
    } catch (err) {
      if (err instanceof GoogleSheetsApiError && err.status === 401) {
        await signIn('google', { callbackUrl: '/author' });
      }
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Não foi possível acessar esta planilha.',
      });
    } finally {
      setSheetBusy(false);
    }
  };

  const handleConfirmSyncSheet = async () => {
    if (!session?.accessToken || !activeSheet) return;
    setSheetBusy(true);
    setStatusNotice(null);
    try {
      const { totalWritten } = await syncReservationsToSheet(
        session.accessToken,
        activeSheet,
        reservations
      );
      await markReservationsSynced(reservations.map((r) => r.id));
      setConfirmOverwriteSheet(false);
      setStatusNotice({
        type: 'success',
        text: `${totalWritten} reserva(s) sincronizada(s) na aba "${activeSheet.sheetTitle}" do Google Sheets.`,
      });
    } catch (err) {
      if (err instanceof GoogleSheetsApiError && err.status === 401) {
        await signIn('google', { callbackUrl: '/author' });
      }
      setConfirmOverwriteSheet(false);
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao sincronizar com o Google Sheets.',
      });
    } finally {
      setSheetBusy(false);
    }
  };

  const handleCreateCompanionForm = async () => {
    if (!session?.accessToken) {
      await signIn('google', { callbackUrl: '/author' });
      return;
    }
    setFormBusy(true);
    setStatusNotice(null);
    try {
      const form = await createPreLaunchForm(session.accessToken, DEFAULT_SCRIPT_CONFIG);
      setActiveForm(form);
      setStatusNotice({
        type: 'success',
        text: 'Formulário espelho criado no seu Google Forms!',
      });
    } catch (err) {
      if (err instanceof GoogleFormsApiError && err.status === 401) {
        await signIn('google', { callbackUrl: '/author' });
      }
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Erro ao criar formulário no Google Forms.',
      });
    } finally {
      setFormBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !session?.accessToken) return;

    setDeleteBusy(true);
    try {
      const res = await fetch(
        `/api/admin/reservations/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${session.accessToken}` },
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erro ao excluir reserva.');
      }
      setDeleteTarget(null);
      await loadReservations();
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erro ao excluir reserva.',
      });
      setDeleteTarget(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleDownloadCsv = () => {
    const header = [
      'Data/Hora',
      'Nome',
      'E-mail',
      'WhatsApp',
      'Modalidade',
      'Região DF',
      'Lançamento Presencial',
      'Quantidade',
      'Observações',
    ];
    const escapeCell = (val: string) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const lines = [
      header.map(escapeCell).join(','),
      ...filtered.map((r) =>
        [
          new Date(r.createdAt).toLocaleString('pt-BR'),
          r.fullName,
          r.email,
          r.whatsapp,
          FORMAT_LABELS[r.formatPreference],
          r.dfRegion,
          LAUNCH_LABELS[r.inPersonLaunch],
          r.quantity,
          r.notes,
        ]
          .map(escapeCell)
          .join(',')
      ),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reservas-a-ordem-no-carcere.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Loading state
  if (status === 'loading') {
    return (
      <section className="py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex h-64 items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#D99B26] border-t-transparent mx-auto"></div>
              <p className="mt-4 text-neutral-400">Carregando painel do autor...</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Unauthenticated state
  if (status === 'unauthenticated') {
    return (
      <section className="py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mt-10 rounded-xl border border-white/10 bg-[#141619] p-8 text-center">
            <h2 className="font-display text-2xl font-bold text-white">
              Acesso exclusivo do autor
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-neutral-400">
              Entre com sua conta Google autorizada para visualizar os dados dos inscritos, criar ou sincronizar sua planilha no Google Sheets e gerenciar seu formulário.
            </p>
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => signIn('google', { callbackUrl: '/author' })}
                className="gsi-material-button shrink-0 whitespace-nowrap"
              >
                <div className="gsi-material-button-state" />
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">Entrar com Google</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 md:py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 md:flex-row md:items-center">
          <div>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#E5A93C] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar para a Landing Page
            </button>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              Painel do Autor · Google Sheets & Google Forms
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              Gerencie os cadastros recebidos na página e sincronize tudo diretamente com a sua planilha no Google Sheets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={loadReservations}
              disabled={loadingList}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#141619] px-4 py-2 text-xs font-medium text-neutral-200 hover:bg-white/5 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#D99B26] ${loadingList ? 'animate-spin' : ''}`}
              />
              Atualizar lista
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D99B26] px-4 py-2 text-xs font-semibold text-[#0B0C0E] hover:bg-[#E5A93C] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar CSV
            </button>
          </div>
        </div>

        <div className="mt-8 space-y-8">
          {statusNotice && (
            <div
              role="status"
              className={`rounded-lg border px-4 py-3 text-xs leading-relaxed ${
                statusNotice.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-500/30 bg-red-500/10 text-red-200'
              }`}
            >
              {statusNotice.text}
            </div>
          )}

          {/* 4-column summary strip */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#141619] p-5">
              <span className="text-xs text-neutral-400">
                Total de reservas
              </span>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white">
                {metrics.total}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#141619] p-5">
              <span className="text-xs text-neutral-400">
                Físico em Brasília-DF
              </span>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#E5A93C]">
                {metrics.brasilia}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#141619] p-5">
              <span className="text-xs text-neutral-400">
                Desconto da editora
              </span>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white">
                {metrics.online}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#141619] p-5">
              <span className="text-xs text-neutral-400">
                Lançamento presencial
              </span>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-white">
                {metrics.presencial}
              </p>
            </div>
          </div>

          {/* Workspace Sync Cards: Google Sheets & Google Forms */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Google Sheets Sync */}
            <div className="space-y-4 rounded-xl border border-white/10 bg-[#141619] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Google Sheets (Planilha de Controle)
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                    Crie uma planilha automática ou conecte uma existente para sincronizar todas as reservas recebidas na landing page.
                  </p>
                </div>
                <FileSpreadsheet className="h-6 w-6 shrink-0 text-[#D99B26]" />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleCreateSpreadsheet}
                  disabled={sheetBusy}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D99B26] px-4 py-2.5 text-xs font-semibold text-[#0B0C0E] hover:bg-[#E5A93C] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <FilePlus2 className="h-4 w-4" />
                  {sheetBusy
                    ? 'Processando...'
                    : 'Criar Planilha no Google Sheets'}
                </button>

                {activeSheet && (
                  <button
                    type="button"
                    onClick={() => setConfirmOverwriteSheet(true)}
                    disabled={sheetBusy}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B0C0E] px-4 py-2.5 text-xs font-medium text-white hover:bg-white/5 disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#D99B26]" />
                    Sincronizar ({reservations.length})
                  </button>
                )}
              </div>

              {activeSheet && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-[#D99B26]/30 bg-[#0B0C0E] px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-white">
                      {activeSheet.title}
                    </p>
                    <p className="text-neutral-400">
                      Aba ativa: {activeSheet.sheetTitle}
                    </p>
                  </div>
                  <a
                    href={activeSheet.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93C] hover:underline whitespace-nowrap shrink-0"
                  >
                    Abrir Planilha
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <form
                onSubmit={handleConnectSheet}
                className="border-t border-white/10 pt-4"
              >
                <label htmlFor="sheet-url-input" className="block text-xs font-medium text-neutral-400">
                  Ou conectar planilha existente (URL ou ID)
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="sheet-url-input"
                    type="text"
                    value={sheetUrlInput}
                    onChange={(e) => setSheetUrlInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0B0C0E] px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-[#D99B26] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sheetBusy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0C0E] px-3.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/5 whitespace-nowrap shrink-0"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Conectar
                  </button>
                </div>
              </form>
            </div>

            {/* Google Forms Companion */}
            <div className="flex flex-col justify-between space-y-4 rounded-xl border border-white/10 bg-[#141619] p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Google Forms Complementar (Opcional)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                  Caso também queira um link direto do Google Forms para enviar em grupos de WhatsApp ou listas fechadas, gere o formulário oficial aqui com 1 clique.
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleCreateCompanionForm}
                  disabled={formBusy}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B0C0E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/5 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <FilePlus2 className="h-4 w-4 text-[#D99B26]" />
                  {formBusy
                    ? 'Criando Google Forms...'
                    : 'Gerar Google Forms Complementar'}
                </button>

                {activeForm && (
                  <div className="rounded-lg border border-white/10 bg-[#0B0C0E] p-3.5 text-xs">
                    <p className="font-medium text-white">
                      {activeForm.info?.title}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3">
                      {activeForm.responderUri && (
                        <a
                          href={activeForm.responderUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#E5A93C] hover:underline"
                        >
                          Link público do Forms
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <a
                        href={`https://docs.google.com/forms/d/${encodeURIComponent(activeForm.formId)}/edit`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-neutral-300 hover:underline"
                      >
                        Abrir editor
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Reservations Table */}
          <div className="rounded-xl border border-white/10 bg-[#141619] p-5">
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 md:flex-row md:items-center">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#0B0C0E] p-1">
                {(
                  [
                    { key: 'all', label: 'Todos' },
                    { key: 'brasilia', label: 'Brasília-DF' },
                    { key: 'online', label: 'Desconto Editora' },
                    { key: 'presencial', label: 'Presencial' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      filter === tab.key
                        ? 'bg-[#D99B26] text-[#0B0C0E]'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar nome, e-mail, RA..."
                  className="w-full rounded-lg border border-white/10 bg-[#0B0C0E] py-2 pr-3 pl-9 text-xs text-white placeholder:text-neutral-500 focus:border-[#D99B26] focus:outline-none"
                />
              </div>
            </div>

            {listError && (
              <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                {listError}
              </div>
            )}

            {loadingList ? (
              <div className="py-12 text-center text-sm text-neutral-400">
                Carregando reservas registradas...
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center text-sm text-neutral-400">
                Nenhuma reserva encontrada para este filtro ainda.
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-neutral-400">
                      <th className="py-3 pr-4 font-medium">Data</th>
                      <th className="py-3 pr-4 font-medium">Nome</th>
                      <th className="py-3 pr-4 font-medium">
                        WhatsApp / E-mail
                      </th>
                      <th className="py-3 pr-4 font-medium">Modalidade</th>
                      <th className="py-3 pr-4 font-medium">Região DF</th>
                      <th className="py-3 pr-4 font-medium">Presencial</th>
                      <th className="py-3 pr-4 font-medium">Qtd.</th>
                      <th className="py-3 text-right font-medium">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-neutral-200">
                    {filtered.map((row) => (
                      <tr key={row.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-4 font-mono tabular-nums text-neutral-400 whitespace-nowrap">
                          {new Date(row.createdAt).toLocaleDateString(
                            'pt-BR'
                          )}
                          {row.syncedToSheetAt && (
                            <div className="mt-0.5 text-[10px] text-emerald-400/80">
                              Sincronizada{' '}
                              {new Date(row.syncedToSheetAt).toLocaleDateString(
                                'pt-BR'
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium text-white">
                            {row.fullName}
                          </div>
                          {row.notes && (
                            <div className="mt-0.5 max-w-[200px] truncate text-neutral-400">
                              {row.notes}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-mono tabular-nums text-neutral-200">
                            {row.whatsapp}
                          </div>
                          <div className="text-neutral-400">{row.email}</div>
                        </td>
                        <td className="py-3 pr-4 max-w-[210px]">
                          {FORMAT_LABELS[row.formatPreference]}
                        </td>
                        <td className="py-3 pr-4 text-neutral-300">
                          {row.dfRegion}
                        </td>
                        <td className="py-3 pr-4 text-neutral-300">
                          {row.inPersonLaunch === 'sim'
                            ? 'Sim'
                            : row.inPersonLaunch === 'talvez'
                              ? 'Talvez'
                              : 'Não'}
                        </td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-neutral-300">
                          {row.quantity}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-red-500/15 hover:text-red-300"
                            aria-label={`Remover reserva de ${row.fullName}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <ConfirmModal
          open={confirmOverwriteSheet}
          title="Sincronizar reservas com o Google Sheets?"
          description="Esta ação atualizará todo o conteúdo da aba conectada com a lista atual de reservas registradas na landing page."
          affectedSummary={
            activeSheet
              ? `Planilha: "${activeSheet.title}" · Aba: "${activeSheet.sheetTitle}" (${reservations.length} reserva(s) serão gravadas a partir da linha 1).`
              : undefined
          }
          confirmLabel="Sim, sincronizar planilha"
          isLoading={sheetBusy}
          onConfirm={handleConfirmSyncSheet}
          onCancel={() => setConfirmOverwriteSheet(false)}
        />

        <ConfirmModal
          open={Boolean(deleteTarget)}
          title="Remover reserva da lista?"
          description="Esta reserva será removida permanentemente da base da landing page."
          affectedSummary={
            deleteTarget
              ? `Inscrito: ${deleteTarget.fullName} (${deleteTarget.email})`
              : undefined
          }
          confirmLabel="Remover reserva"
          isLoading={deleteBusy}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      </div>
    </section>
  );
}