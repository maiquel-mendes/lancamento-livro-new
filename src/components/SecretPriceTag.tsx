import { useRef, useState } from 'react';
import { Eye, Lock, LockOpen } from 'lucide-react';
import { BOOK_METADATA } from '../data/bookContent';

export function SecretPriceTag() {
  const [isOpen, setIsOpen] = useState(false);
  const lastPointerTypeRef = useRef<string>('mouse');

  const handlePointerEnter = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') {
      setIsOpen(true);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse') {
      setIsOpen(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    lastPointerTypeRef.current = e.pointerType || 'touch';
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (lastPointerTypeRef.current !== 'mouse' || e.detail === 0) {
      setIsOpen((prev) => !prev);
    }
  };

  return (
    <div className="mt-5">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={
          isOpen
            ? `${BOOK_METADATA.firstPrintPriceLabel}: ${BOOK_METADATA.firstPrintPrice}`
            : 'Etiqueta reservada: revelar valor especial da primeira tiragem'
        }
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        className={`group grid w-full grid-cols-1 overflow-hidden rounded-lg border text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#E5A93C] focus-visible:outline-offset-2 ${
          isOpen
            ? 'border-[#D99B26]/70 bg-[#0B0C0E]'
            : 'border-[#D99B26]/40 bg-[#0B0C0E] hover:border-[#E5A93C]/70'
        }`}
      >
        {/* Revealed Layer: Special First-Print Price */}
        <div
          aria-hidden={!isOpen}
          className={`col-start-1 row-start-1 flex items-center justify-between gap-4 px-4 py-3.5 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOpen
              ? 'translate-y-0 scale-100 opacity-100'
              : 'translate-y-1.5 scale-[0.98] opacity-0'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#D99B26]/40 bg-[#D99B26]/15 text-[#E5A93C]">
              <LockOpen className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#E5A93C]">
                {BOOK_METADATA.firstPrintPriceLabel}
              </p>
              <p className="mt-0.5 text-xs text-neutral-400">
                Valor exclusivo de pré-lançamento · sem cobrança agora
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <span className="block font-display text-2xl font-bold tracking-tight text-[#E5A93C] tabular-nums sm:text-3xl">
              {BOOK_METADATA.firstPrintPrice}
            </span>
            <span className="block text-[11px] font-medium text-neutral-400 [@media(hover:hover)_and_(pointer:fine)]:hidden">
              Toque para fechar
            </span>
          </div>
        </div>

        {/* Sealed Sliding Shutter Layer */}
        <div
          aria-hidden={isOpen}
          className={`pointer-events-none col-start-1 row-start-1 flex items-center justify-between gap-3 bg-[#101216] bg-[repeating-linear-gradient(-45deg,rgba(217,155,38,0.045)_0px,rgba(217,155,38,0.045)_8px,transparent_8px,transparent_16px)] px-4 py-3.5 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isOpen
              ? 'translate-x-[102%] opacity-0'
              : 'translate-x-0 opacity-100'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#D99B26]/35 bg-[#D99B26]/10 text-[#E5A93C] transition-transform duration-200 group-hover:scale-105">
              <Lock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-white">
                Valor reservado da 1ª tiragem
              </p>
              <p className="mt-0.5 text-xs text-neutral-400">
                <span className="hidden [@media(hover:hover)_and_(pointer:fine)]:inline">
                  Passe o mouse para revelar o preço especial
                </span>
                <span className="inline [@media(hover:hover)_and_(pointer:fine)]:hidden">
                  Toque para revelar o preço especial
                </span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-md border border-[#D99B26]/40 bg-[#D99B26]/12 px-2.5 py-1.5 text-xs font-semibold text-[#E5A93C] whitespace-nowrap">
            <Eye className="h-3.5 w-3.5" />
            <span>Revelar</span>
          </div>
        </div>
      </button>
    </div>
  );
}
