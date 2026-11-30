import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BOOK_ASSETS, BOOK_METADATA } from '../data/bookContent';
import { ResilientImage } from './ResilientImage';

const LazyBook3DViewer = lazy(() => import('./Book3DViewer'));

export function BookOverview() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || shouldLoad3D) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad3D(true);
          observer.disconnect();
        }
      },
      { rootMargin: '320px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad3D]);

  return (
    <section id="sobre-obra" className="border-t border-white/10 py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* Left Column: Lazy-Loaded Interactive 3D 360° Book Mockup */}
          <div ref={containerRef} className="space-y-4 lg:col-span-6">
            {shouldLoad3D ? (
              <Suspense
                fallback={
                  <div className="flex h-[480px] w-full items-center justify-center rounded-xl border border-white/15 bg-[#0F1115] text-xs text-neutral-400 md:h-[540px]">
                    Carregando visualização 3D...
                  </div>
                }
              >
                <LazyBook3DViewer />
              </Suspense>
            ) : (
              <div className="flex h-[480px] w-full items-center justify-center rounded-xl border border-white/15 bg-[#0F1115] p-6 md:h-[540px]">
                <ResilientImage
                  src={BOOK_ASSETS.bookFront}
                  alt={`Capa do livro ${BOOK_METADATA.title}`}
                  loading="lazy"
                  className="max-h-[400px] w-auto rounded-md object-contain shadow-2xl"
                />
              </div>
            )}
            <p className="text-xs leading-relaxed text-neutral-400">
              Inspecione a edição física em 360° — veja a capa frontal, a lombada
              e a contracapa completa com sinopse e código ISBN.
            </p>
          </div>

          {/* Right Column: Book Details & Author */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="text-xs font-medium tracking-wider text-[#E5A93C] uppercase">
                Sobre a Obra &amp; o Autor
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white md:text-4xl text-balance">
                {BOOK_METADATA.title}: {BOOK_METADATA.subtitle}
              </h2>
            </div>

            <div className="space-y-1 text-base font-medium text-neutral-200">
              {BOOK_METADATA.leadIn.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>

            <p className="text-sm leading-relaxed text-neutral-300">
              {BOOK_METADATA.synopsis}
            </p>

            <div className="grid gap-6 border-t border-white/10 pt-5 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold tracking-wider text-[#E5A93C] uppercase">
                  O que você encontra no livro
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-neutral-300">
                  {BOOK_METADATA.highlights.map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-semibold tracking-wider text-[#E5A93C] uppercase">
                  Esta obra é para
                </h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-neutral-300">
                  {BOOK_METADATA.targetAudience.map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#141619] p-5">
              <div className="flex items-center gap-4">
                <ResilientImage
                  src={BOOK_ASSETS.authorHeadshot}
                  alt={`Retrato de ${BOOK_METADATA.author}`}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-lg border border-white/10 object-cover"
                />
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {BOOK_METADATA.author}
                  </h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-neutral-400">
                    <span>{BOOK_METADATA.instagram}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      ISBN {BOOK_METADATA.isbn}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-neutral-300">
                {BOOK_METADATA.authorBio.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
