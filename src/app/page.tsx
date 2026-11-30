'use client';

import { useCallback, useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { signIn, signOut, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { BOOK_ASSETS, BOOK_METADATA } from '@/data/bookContent';
import { ResilientImage } from '@/components/ResilientImage';
import { PreLaunchForm } from '@/components/PreLaunchForm';
import { BookOverview } from '@/components/BookOverview';
import { FaqSection } from '@/components/FaqSection';

export default function LandingPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [viewMode, setViewMode] = useState<'landing' | 'author'>('landing');
  const [totalReservations, setTotalReservations] = useState<number | null>(null);

  const fetchSummaryCount = useCallback(async () => {
    try {
      const res = await fetch('/api/public/reservations/summary');
      if (res.ok) {
        const data = await res.json();
        if (typeof data.totalCount === 'number') {
          setTotalReservations(data.totalCount);
        }
      }
    } catch {
      // Non-critical summary counter
    }
  }, []);

  useEffect(() => {
    fetchSummaryCount();
  }, [fetchSummaryCount]);

  const openAuthorPanel = () => {
    setViewMode('author');
    router.push('/author');
  };

  const navigateToSection = (hash: string) => {
    if (viewMode !== 'landing') {
      setViewMode('landing');
      router.push('/');
      setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      const el = document.querySelector(hash);
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogin = useCallback(async () => {
    await signIn('google', { callbackUrl: '/author' });
  }, []);

  const handleLogout = useCallback(async () => {
    await signOut({ callbackUrl: '/' });
  }, []);

  // Loading state
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[#0B0C0E] text-[#F3F4F6]">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0C0E]/92 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
            <button
              type="button"
              onClick={() => navigateToSection('#topo')}
              className="font-display text-lg font-bold tracking-wide text-white whitespace-nowrap shrink-0 text-left"
            >
              A ORDEM NO CÁRCERE
            </button>
          </div>
        </header>
        <main className="flex h-[60vh] items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#D99B26] border-t-transparent mx-auto"></div>
            <p className="mt-4 text-neutral-400">Carregando...</p>
          </div>
        </main>
      </div>
    );
  }

  const user = session?.user;
  const accessToken = session?.accessToken;

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#F3F4F6]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0C0E]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
          <button
            type="button"
            onClick={() => navigateToSection('#topo')}
            className="font-display text-lg font-bold tracking-wide text-white whitespace-nowrap shrink-0 text-left"
          >
            A ORDEM NO CÁRCERE
          </button>

          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-7 text-sm font-medium text-neutral-300 md:flex"
          >
            <button
              type="button"
              onClick={() => navigateToSection('#topo')}
              className="transition-colors hover:text-[#E5A93C] whitespace-nowrap shrink-0"
            >
              Início
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('#modalidades')}
              className="transition-colors hover:text-[#E5A93C] whitespace-nowrap shrink-0"
            >
              Como Funciona
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('#sobre-obra')}
              className="transition-colors hover:text-[#E5A93C] whitespace-nowrap shrink-0"
            >
              Sobre a Obra
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('#duvidas')}
              className="transition-colors hover:text-[#E5A93C] whitespace-nowrap shrink-0"
            >
              Dúvidas
            </button>
            <button
              type="button"
              onClick={openAuthorPanel}
              className={`transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'author'
                  ? 'text-[#E5A93C]'
                  : 'hover:text-[#E5A93C]'
              }`}
            >
              Painel do Autor
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {viewMode === 'author' && accessToken && user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#141619] px-4 py-2 text-xs font-medium text-neutral-200 transition-colors hover:bg-white/5 whitespace-nowrap shrink-0"
              >
                <span className="max-w-[130px] truncate">
                  {user.name || user.email}
                </span>
                <LogOut className="h-3.5 w-3.5 text-[#D99B26]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateToSection('#reserva')}
                className="rounded-lg bg-[#D99B26] px-4 py-2 text-xs font-bold text-[#0B0C0E] transition-colors hover:bg-[#E5A93C] focus-visible:outline-2 focus-visible:outline-white whitespace-nowrap shrink-0"
              >
                Reservar Exemplar
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="topo">
        {/* Primary Conversion Section: Modalities + Embedded Form */}
        <section id="modalidades" className="pb-16">
          <div className="mx-auto grid max-w-6xl items-start gap-10 px-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#E5A93C]">
                  <span>Pré-Lançamento Oficial</span>
                  <span aria-hidden="true">·</span>
                  <span>{BOOK_METADATA.author}</span>
                  {totalReservations !== null && totalReservations > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {totalReservations} reserva
                        {totalReservations === 1 ? '' : 's'} registrada
                        {totalReservations === 1 ? '' : 's'}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.06] font-bold tracking-tight text-white text-balance">
                  Garanta o seu exemplar antes da abertura oficial
                </h1>

                <p className="mt-3 text-sm leading-relaxed text-neutral-300">
                  {BOOK_METADATA.synopsis}
                </p>
              </div>

              <div className="space-y-4 border-t border-white/10 pt-5">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    01. Entrega física em Brasília-DF
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                    Receba ou retire seu exemplar impresso diretamente no Distrito Federal assim que a primeira tiragem ficar pronta.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    02. Link com desconto direto da editora
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                    Prefere comprar online com envio para qualquer estado do Brasil? Enviamos o link promocional exclusivo no seu e-mail e WhatsApp.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    03. Evento presencial e autógrafos
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                    Confirme seu interesse na noite de lançamento em Brasília-DF com bate-papo e dedicatória de Maiquel Mendes.
                  </p>
                </div>
              </div>

              <blockquote className="rounded-xl border border-white/10 bg-[#141619] p-5 text-xs leading-relaxed text-neutral-300 italic">
                "{BOOK_METADATA.quote}"
                <span className="mt-2 block font-semibold not-italic text-[#E5A93C]">
                  — {BOOK_METADATA.author}
                </span>
              </blockquote>
            </div>

            <div className="lg:col-span-7">
              <PreLaunchForm onSubmitted={fetchSummaryCount} />
            </div>
          </div>
        </section>

        {/* Hero Panoramic Cover Banner - moved after form for better UX */}
        <section className="pt-6 pb-8 md:pt-8 md:pb-12">
          <div className="mx-auto max-w-6xl px-6">
            <div className="overflow-hidden rounded-xl border border-white/15 bg-[#141619]">
              <ResilientImage
                src={BOOK_ASSETS.heroBanner}
                alt="Pré-lançamento oficial do livro A Ordem no Cárcere de Maiquel Mendes"
                loading="eager"
                fetchPriority="high"
                className="h-auto w-full object-cover"
                fallbackTitle="A Ordem no Cárcere — Pré-Lançamento Oficial"
              />
            </div>
          </div>
        </section>

        <BookOverview />

        <FaqSection onReserveClick={() => navigateToSection('#reserva')} />
      </main>

      <footer className="border-t border-white/10 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-xs text-neutral-500 sm:flex-row">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-sm font-semibold tracking-wide text-neutral-300">
              A ORDEM NO CÁRCERE
            </span>
            <span aria-hidden="true">·</span>
            <span>{BOOK_METADATA.author}</span>
            <span aria-hidden="true">·</span>
            <span>{BOOK_METADATA.instagram}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              ISBN {BOOK_METADATA.isbn}
            </span>
          </div>

          <button
            type="button"
            onClick={openAuthorPanel}
            className="text-xs font-medium text-neutral-400 transition-colors hover:text-[#E5A93C]"
          >
            Painel do Autor (Google Sheets & Forms)
          </button>
        </div>
      </footer>
    </div>
  );
}