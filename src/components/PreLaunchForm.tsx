import { useState } from 'react';
import { Check, CheckCircle2, Copy, Send } from 'lucide-react';
import {
  BOOK_METADATA,
  FORMAT_LABELS,
  FormatPreference,
  InPersonLaunchOption,
  LAUNCH_LABELS,
} from '../data/bookContent';
import { SecretPriceTag } from './SecretPriceTag';

interface PreLaunchFormProps {
  onSubmitted?: () => void;
}

interface SubmittedReceipt {
  id: string;
  fullName: string;
  email: string;
  formatPreference: FormatPreference;
  inPersonLaunch: InPersonLaunchOption;
}

export function PreLaunchForm({ onSubmitted }: PreLaunchFormProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [formatPreference, setFormatPreference] =
    useState<FormatPreference>('brasilia_fisico');
  const [dfRegion, setDfRegion] = useState('');
  const [inPersonLaunch, setInPersonLaunch] =
    useState<InPersonLaunchOption>('sim');
  const [quantity, setQuantity] = useState('1 exemplar');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const needsRegion =
    formatPreference === 'brasilia_fisico' || formatPreference === 'ambos';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 3) {
      setError('Por favor, informe seu nome completo.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Por favor, informe um e-mail válido.');
      return;
    }
    if (whatsapp.replace(/\D/g, '').length < 10) {
      setError('Por favor, informe um WhatsApp válido com DDD.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          whatsapp: whatsapp.trim(),
          formatPreference,
          dfRegion: needsRegion ? dfRegion.trim() : '',
          inPersonLaunch,
          quantity,
          notes: notes.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Não foi possível registrar sua reserva.');
      }

      setReceipt({
        id: data.id,
        fullName: fullName.trim(),
        email: email.trim(),
        formatPreference,
        inPersonLaunch,
      });
      onSubmitted?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao enviar sua reserva. Tente novamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setReceipt(null);
    setFullName('');
    setEmail('');
    setWhatsapp('');
    setDfRegion('');
    setNotes('');
    setError(null);
  };

  const getPageUrl = () => {
    if (typeof window === 'undefined') return '';
    return window.location.href.split('#')[0];
  };

  const pageUrl = getPageUrl();
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Acabei de conferir o pré-lançamento do livro "A Ordem no Cárcere", de Maiquel Mendes. Reserve o seu exemplar aqui: ${pageUrl}`
  )}`;
  const twitterShareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    'Pré-lançamento oficial do livro "A Ordem no Cárcere: Como o Estado aprendeu a retomar suas prisões", de Maiquel Mendes. Garanta seu exemplar:'
  )}&url=${encodeURIComponent(pageUrl)}`;

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (receipt) {
    return (
      <div
        id="reserva"
        className="rounded-xl border border-[#D99B26]/40 bg-[#141619] p-6 md:p-8"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium tracking-wider text-[#E5A93C] uppercase">
              Reserva Confirmada
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold text-white">
              Muito obrigado, {receipt.fullName.split(' ')[0]}!
            </h3>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-neutral-300">
          Sua pré-inscrição para{' '}
          <strong className="text-white">{BOOK_METADATA.title}</strong> já está
          garantida em nossa lista prioritária da primeira tiragem.
        </p>

        <div className="mt-5 space-y-2.5 rounded-lg border border-white/10 bg-[#0B0C0E] p-4 text-xs text-neutral-300">
          <div>
            <span className="text-neutral-500">Modalidade escolhida: </span>
            <span className="font-medium text-white">
              {FORMAT_LABELS[receipt.formatPreference]}
            </span>
          </div>
          <div>
            <span className="text-neutral-500">Lançamento presencial: </span>
            <span className="font-medium text-white">
              {LAUNCH_LABELS[receipt.inPersonLaunch]}
            </span>
          </div>
          <div>
            <span className="text-neutral-500">Confirmação para: </span>
            <span className="font-mono text-neutral-200">{receipt.email}</span>
          </div>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-neutral-400">
          Assim que os exemplares forem liberados — ou o link com desconto da
          editora e a data da noite de autógrafos em Brasília-DF forem
          publicados — você será avisado em primeira mão pelo WhatsApp e e-mail
          informados. Acompanhe também em{' '}
          <span className="text-neutral-200">{BOOK_METADATA.instagram}</span>.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#25D366]/15 border border-[#25D366]/40 px-4 py-2.5 text-xs font-semibold text-[#6EE7B7] transition-colors hover:bg-[#25D366]/25 whitespace-nowrap shrink-0"
          >
            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.344-5.141-4.547-.141-.203-1.219-1.625-1.219-3.094 0-1.469.766-2.188 1.047-2.484.281-.297.609-.375.813-.375.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.344-.313.516-.156.188-.328.406-.469.547-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.078.188-.203.797-.922 1.016-1.234.219-.313.422-.266.719-.156.297.109 1.875.891 2.188 1.047.313.156.531.234.609.359.078.125.078.734-.172 1.438z" />
            </svg>
            Convidar no WhatsApp
          </a>
          <a
            href={twitterShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0B0C0E] px-4 py-2.5 text-xs font-semibold text-neutral-200 transition-colors hover:border-white/30 hover:text-white whitespace-nowrap shrink-0"
          >
            <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            Compartilhar no Twitter
          </a>
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D99B26] px-4 py-2.5 text-xs font-semibold text-[#0B0C0E] transition-colors hover:bg-[#E5A93C] whitespace-nowrap shrink-0"
          >
            {copiedLink ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copiedLink ? 'Link copiado' : 'Copiar link'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-white/15 px-4 py-2.5 text-xs font-medium text-neutral-300 transition-colors hover:bg-white/5 whitespace-nowrap shrink-0"
          >
            Fazer nova reserva
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      id="reserva"
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#D99B26]/35 bg-[#141619] p-6 md:p-8"
      noValidate
    >
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs font-medium tracking-wider text-[#E5A93C] uppercase">
          Lista Prioritária · Primeira Tiragem
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white md:text-3xl">
          Reserve já o seu exemplar
        </h2>
        <p className="mt-1.5 text-sm text-neutral-400">
          Preencha seus dados em menos de 1 minuto para garantir prioridade na entrega em Brasília-DF, no desconto da editora ou no evento presencial.
        </p>

        <SecretPriceTag />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-500/35 bg-red-500/10 px-4 py-3 text-xs text-red-200"
        >
          {error}
        </div>
      )}

      <div className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="fullName"
            className="block text-xs font-semibold text-neutral-200"
          >
            Nome completo *
          </label>
          <input
            id="fullName"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Seu nome completo (para reserva e dedicatória)"
            className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#D99B26] focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-neutral-200"
            >
              E-mail principal *
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@exemplo.com"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#D99B26] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="whatsapp"
              className="block text-xs font-semibold text-neutral-200"
            >
              WhatsApp (com DDD) *
            </label>
            <input
              id="whatsapp"
              type="tel"
              required
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="(61) 99999-9999"
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#D99B26] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-neutral-200">
            Como você deseja adquirir o livro? *
          </span>
          <div className="mt-2 space-y-2">
            {(
              [
                {
                  value: 'brasilia_fisico',
                  title: 'Receber o livro físico em Brasília-DF',
                  desc: 'Entrega ou retirada local programada na primeira tiragem.',
                },
                {
                  value: 'editora_desconto',
                  title: 'Receber o link com desconto da editora',
                  desc: 'Compra online do livro físico com envio para todo o Brasil.',
                },
                {
                  value: 'ambos',
                  title: 'Quero ambos (físico em Brasília-DF + link com desconto)',
                  desc: 'Garante exemplar físico local e cupom promocional da editora.',
                },
              ] as const
            ).map((opt) => (
              <label
                key={opt.value}
                htmlFor={`format-${opt.value}`}
                aria-label={opt.title}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                  formatPreference === opt.value
                    ? 'border-[#D99B26] bg-[#D99B26]/10'
                    : 'border-white/10 bg-[#0B0C0E] hover:border-white/25'
                }`}
              >
                <input
                  id={`format-${opt.value}`}
                  type="radio"
                  name="formatPreference"
                  value={opt.value}
                  checked={formatPreference === opt.value}
                  onChange={() => setFormatPreference(opt.value)}
                  className="mt-0.5 accent-[#D99B26]"
                />
                <span>
                  <span className="block text-xs font-semibold text-white">
                    {opt.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-neutral-400">
                    {opt.desc}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {needsRegion && (
            <div>
              <label
                htmlFor="dfRegion"
                className="block text-xs font-semibold text-neutral-200"
              >
                Região Administrativa / Bairro (DF)
              </label>
              <input
                id="dfRegion"
                type="text"
                value={dfRegion}
                onChange={(e) => setDfRegion(e.target.value)}
                placeholder="Ex.: Asa Sul, Águas Claras, Guará"
                className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#D99B26] focus:outline-none"
              />
            </div>
          )}

          <div className={needsRegion ? '' : 'sm:col-span-2'}>
            <label
              htmlFor="quantity"
              className="block text-xs font-semibold text-neutral-200"
            >
              Quantidade pretendida
            </label>
            <select
              id="quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2.5 text-sm text-white focus:border-[#D99B26] focus:outline-none"
            >
              <option value="1 exemplar">1 exemplar</option>
              <option value="2 exemplares">2 exemplares</option>
              <option value="3 a 5 exemplares">3 a 5 exemplares</option>
              <option value="Mais de 5 exemplares">
                Mais de 5 exemplares (equipe / unidade)
              </option>
            </select>
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-neutral-200">
            Deseja participar do lançamento presencial em Brasília-DF? *
          </span>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {(
              [
                { value: 'sim', label: 'Sim, quero participar' },
                { value: 'talvez', label: 'Talvez, me avise' },
                { value: 'nao', label: 'Não poderei ir' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors ${
                  inPersonLaunch === opt.value
                    ? 'border-[#D99B26] bg-[#D99B26]/10 text-white'
                    : 'border-white/10 bg-[#0B0C0E] text-neutral-300 hover:border-white/25'
                }`}
              >
                <input
                  type="radio"
                  name="inPersonLaunch"
                  value={opt.value}
                  checked={inPersonLaunch === opt.value}
                  onChange={() => setInPersonLaunch(opt.value)}
                  className="accent-[#D99B26]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="notes"
            className="block text-xs font-semibold text-neutral-200"
          >
            Nome para dedicatória ou observação (opcional)
          </label>
          <textarea
            id="notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Se desejar dedicatória nominal ou tiver alguma dúvida..."
            className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0C0E] px-3.5 py-2 text-sm text-white placeholder:text-neutral-500 focus:border-[#D99B26] focus:outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#D99B26] px-6 py-3.5 text-sm font-bold text-[#0B0C0E] transition-colors hover:bg-[#E5A93C] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-white"
      >
        <Send className="h-4 w-4" />
        {submitting
          ? 'Registrando reserva...'
          : 'Confirmar minha reserva no pré-lançamento'}
      </button>

      <p className="mt-3 text-center text-xs text-neutral-500">
        Sem cobrança antecipada. Seus dados serão usados exclusivamente para
        informar a disponibilidade do livro e o evento de lançamento.
      </p>

      <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-5 sm:flex-row">
        <span className="text-xs font-medium text-neutral-400">
          Indique o pré-lançamento para colegas:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#25D366]/35 bg-[#25D366]/10 px-3 py-1.5 text-xs font-semibold text-[#6EE7B7] transition-colors hover:bg-[#25D366]/20 whitespace-nowrap shrink-0"
          >
            <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.984-4.344-5.141-4.547-.141-.203-1.219-1.625-1.219-3.094 0-1.469.766-2.188 1.047-2.484.281-.297.609-.375.813-.375.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.344-.313.516-.156.188-.328.406-.469.547-.156.156-.328.328-.141.641.188.313.844 1.391 1.813 2.25 1.25 1.109 2.297 1.453 2.609 1.609.313.156.5.125.688-.078.188-.203.797-.922 1.016-1.234.219-.313.422-.266.719-.156.297.109 1.875.891 2.188 1.047.313.156.531.234.609.359.078.125.078.734-.172 1.438z" />
            </svg>
            WhatsApp
          </a>
          <a
            href={twitterShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0C0E] px-3 py-1.5 text-xs font-semibold text-neutral-200 transition-colors hover:border-white/30 hover:text-white whitespace-nowrap shrink-0"
          >
            <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            Twitter / X
          </a>
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0C0E] px-3 py-1.5 text-xs font-medium text-neutral-300 transition-colors hover:border-white/30 hover:text-white whitespace-nowrap shrink-0"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#D99B26]" />
            )}
            {copiedLink ? 'Copiado' : 'Copiar link'}
          </button>
        </div>
      </div>
    </form>
  );
}
