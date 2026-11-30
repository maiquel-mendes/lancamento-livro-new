import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/bookContent';

interface FaqSectionProps {
  onReserveClick: () => void;
}

export function FaqSection({ onReserveClick }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="duvidas" className="border-t border-white/10 py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <p className="text-xs font-medium tracking-wider text-[#E5A93C] uppercase">
              Perguntas Frequentes
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-white md:text-4xl text-balance">
              Dúvidas sobre o envio e o lançamento
            </h2>
            <p className="text-sm leading-relaxed text-neutral-400">
              Confira os detalhes práticos sobre entregas em Brasília-DF, compras com desconto para todo o Brasil e o evento presencial com o autor.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onReserveClick}
                className="inline-flex items-center justify-center rounded-lg border border-[#D99B26]/50 bg-[#D99B26]/10 px-4 py-2.5 text-xs font-semibold text-[#FCD34D] transition-colors hover:bg-[#D99B26]/20 focus-visible:outline-2 focus-visible:outline-[#D99B26] whitespace-nowrap shrink-0"
              >
                Ir para o formulário de reserva
              </button>
            </div>
          </div>

          <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#141619] lg:col-span-8">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openId === item.id;
              const panelId = `faq-panel-${item.id}`;
              const buttonId = `faq-button-${item.id}`;

              return (
                <div key={item.id}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(item.id)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition-colors hover:bg-white/[0.02] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#D99B26]"
                    >
                      <span className="text-sm font-semibold text-white md:text-base">
                        {item.question}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#D99B26] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="px-6 pb-5 text-sm leading-relaxed text-neutral-300"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
