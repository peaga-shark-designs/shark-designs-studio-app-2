import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  BaseServiceId,
  ExtraId,
  ModuleId,
  SavedQuote,
} from '../types/agency';
import {
  BASE_SERVICES,
  EXTRA_OPTIONS,
  calculateQuoteTotals,
  formatEuro,
} from '../utils/pricing';

interface QuoteSimulatorViewProps {
  quotes: SavedQuote[];
  onSaveQuote: (input: {
    serverName: string;
    clientOwner: string;
    clientDiscord: string;
    serviceId: BaseServiceId;
    extras: ExtraId[];
  }) => Promise<SavedQuote | null>;
  onConvertQuoteToOrder: (quoteId: string) => Promise<unknown>;
  onDeleteQuote: (quoteId: string) => Promise<void>;
  onNavigateModule: (module: ModuleId) => void;
}

export function QuoteSimulatorView({
  quotes,
  onSaveQuote,
  onConvertQuoteToOrder,
  onDeleteQuote,
  onNavigateModule,
}: QuoteSimulatorViewProps) {
  const [selectedServiceId, setSelectedServiceId] =
    useState<BaseServiceId>('discord-setup');
  const [selectedExtras, setSelectedExtras] = useState<ExtraId[]>([]);
  const [serverName, setServerName] = useState('');
  const [clientOwner, setClientOwner] = useState('');
  const [clientDiscord, setClientDiscord] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calc = calculateQuoteTotals(selectedServiceId, selectedExtras);
  const selectedService =
    BASE_SERVICES.find((s) => s.id === selectedServiceId) ?? BASE_SERVICES[0];

  function handleSelectService(serviceId: BaseServiceId) {
    setSelectedServiceId(serviceId);
    const service = BASE_SERVICES.find((s) => s.id === serviceId);
    if (service?.blocksUrgent48h) {
      setSelectedExtras((prev) => prev.filter((id) => id !== 'urgent-48h'));
    }
  }

  function handleToggleExtra(extraId: ExtraId) {
    if (extraId === 'urgent-48h' && calc.isUrgentBlocked) {
      return;
    }

    setSelectedExtras((prev) => {
      const exists = prev.includes(extraId);
      let next = exists
        ? prev.filter((id) => id !== extraId)
        : [...prev, extraId];

      // Auto-remove urgent-48h if HUD/Loading Screen is turned on
      if (extraId === 'hud-loading' && !exists) {
        next = next.filter((id) => id !== 'urgent-48h');
      }
      return next;
    });
  }

  async function handleSaveSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFeedbackMessage(null);

    if (!serverName.trim() || !clientOwner.trim()) {
      setFormError(
        'Indica o nome da Cidade / Servidor RP e o responsável para guardar o orçamento.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await onSaveQuote({
        serverName,
        clientOwner,
        clientDiscord:
          clientDiscord || clientOwner.toLowerCase().replace(/\s+/g, '.'),
        serviceId: selectedServiceId,
        extras: selectedExtras,
      });

      if (!created) {
        setFormError(
          'Não foi possível gravar o orçamento no Supabase. Verifica a ligação e permissões.'
        );
        return;
      }

      setServerName('');
      setClientOwner('');
      setClientDiscord('');
      setFeedbackMessage(
        `Orçamento ${created.code} guardado na nuvem (${formatEuro(created.totalPrice)}) por ${created.createdByName ?? 'equipa'}.`
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConvert(quote: SavedQuote) {
    await onConvertQuoteToOrder(quote.id);
    setFeedbackMessage(
      `Orçamento ${quote.code} (${quote.serverName}) convertido em encomenda ativa no Kanban.`
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Service & Extras Configurator */}
        <div className="xl:col-span-7 space-y-6">
          <section
            aria-label="Serviços base oficiais"
            className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6"
          >
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  1. Serviço Base (Tabela Oficial)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Sincronizado com o catálogo comercial sharkdesigns.tech
                </p>
              </div>
              <span className="font-mono-tabular text-xs text-[#00E5FF]">
                5 pacotes base
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {BASE_SERVICES.map((service) => {
                const active = selectedServiceId === service.id;
                return (
                  <button
                    key={service.id}
                    type="button"
                    onClick={() => handleSelectService(service.id)}
                    aria-pressed={active}
                    className={`w-full text-left rounded-xl border p-4 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] ${
                      active
                        ? 'border-[#00E5FF]/60 bg-[#00E5FF]/10 shadow-[0_0_24px_rgba(0,229,255,0.08)]'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white">
                        {service.name}
                      </span>
                      <div className="flex items-center gap-3 font-mono-tabular text-sm">
                        <span className="text-xs text-slate-400">
                          {service.minDays} a {service.maxDays} dias
                        </span>
                        <span className="font-bold text-[#00E5FF]">
                          {formatEuro(service.price)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      {service.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            aria-label="Extras e prazos adicionais"
            className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6"
          >
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  2. Extras &amp; Prazos Adicionais
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Regras condicionais aplicadas automaticamente
                </p>
              </div>
            </div>

            {calc.isUrgentBlocked && calc.urgentBlockReason && (
              <div
                role="status"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
              >
                <Lock className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" aria-hidden="true" />
                <span>{calc.urgentBlockReason}</span>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {EXTRA_OPTIONS.map((extra) => {
                const isUrgent = extra.id === 'urgent-48h';
                const blocked = isUrgent && calc.isUrgentBlocked;
                const checked = !blocked && selectedExtras.includes(extra.id);

                return (
                  <button
                    key={extra.id}
                    type="button"
                    disabled={blocked}
                    onClick={() => handleToggleExtra(extra.id)}
                    aria-pressed={checked}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] ${
                      blocked
                        ? 'cursor-not-allowed border-white/5 bg-white/[0.015] opacity-45'
                        : checked
                          ? 'border-[#00E5FF]/60 bg-[#00E5FF]/10'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {extra.name}
                        </span>
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            checked
                              ? 'border-[#00E5FF] bg-[#00E5FF] text-[#050508]'
                              : 'border-white/20 bg-transparent text-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          {blocked ? (
                            <Lock className="h-3 w-3 text-slate-400" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                        {extra.description}
                      </p>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between font-mono-tabular text-xs">
                      <span className="text-slate-400">
                        {isUrgent
                          ? blocked
                            ? 'Bloqueado'
                            : 'Prazo: 48 horas'
                          : `+${extra.minDaysAdd} a ${extra.maxDaysAdd} dias`}
                      </span>
                      <span className="font-semibold text-[#00E5FF]">
                        {isUrgent ? '+30%' : `+${formatEuro(extra.price)}`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Live Quote Summary & Save Form */}
        <aside className="xl:col-span-5 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 space-y-5 xl:sticky xl:top-24">
          <div className="pb-4 border-b border-white/10">
            <h2 className="font-display text-base font-semibold text-white">
              Resumo do Orçamento
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Cálculo automático com garantia técnica de 30 dias
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-300 truncate">
                {selectedService.shortName}
              </span>
              <span className="font-mono-tabular text-white font-medium">
                {formatEuro(calc.basePrice)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Extras selecionados</span>
              <span className="font-mono-tabular text-slate-200">
                +{formatEuro(calc.extrasFlatPrice)}
              </span>
            </div>

            {calc.appliedUrgent && (
              <div className="flex items-center justify-between gap-3 text-amber-300">
                <span>Taxa Entrega Urgente 48h (+30%)</span>
                <span className="font-mono-tabular font-medium">
                  +{formatEuro(calc.urgentSurcharge)}
                </span>
              </div>
            )}

            <div className="pt-3 border-t border-white/10 flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium text-slate-300">
                Valor Total Estimado
              </span>
              <span
                data-testid="quote-total-price"
                className="font-mono-tabular text-3xl font-bold text-[#00E5FF]"
              >
                {formatEuro(calc.totalPrice)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs">
              <span className="flex items-center gap-2 text-slate-300">
                <Clock className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
                <span>Intervalo de Trabalho</span>
              </span>
              <span
                data-testid="quote-days-range"
                className="font-mono-tabular font-semibold text-white"
              >
                {calc.appliedUrgent
                  ? 'Entrega em 48h (1 a 2 dias)'
                  : `${calc.minDays} a ${calc.maxDays} dias úteis`}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveSubmit} className="space-y-3.5 pt-2 border-t border-white/10">
            <div>
              <label
                htmlFor="quote-server-name"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Cidade / Servidor RP *
              </label>
              <input
                id="quote-server-name"
                type="text"
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                placeholder="Ex: CyberCity RP"
                className="w-full rounded-xl border border-white/10 bg-[#050508]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quote-client-owner"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Dono / Responsável *
                </label>
                <input
                  id="quote-client-owner"
                  type="text"
                  value={clientOwner}
                  onChange={(e) => setClientOwner(e.target.value)}
                  placeholder="Ex: Miguel Santos"
                  className="w-full rounded-xl border border-white/10 bg-[#050508]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="quote-client-discord"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Discord Tag
                </label>
                <input
                  id="quote-client-discord"
                  type="text"
                  value={clientDiscord}
                  onChange={(e) => setClientDiscord(e.target.value)}
                  placeholder="Ex: miguel.rp"
                  className="w-full rounded-xl border border-white/10 bg-[#050508]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            {feedbackMessage && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200"
              >
                <span>{feedbackMessage}</span>
                <button
                  type="button"
                  onClick={() => onNavigateModule('kanban')}
                  className="font-semibold text-[#00E5FF] hover:underline whitespace-nowrap shrink-0"
                >
                  Ir para Kanban
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-3 text-sm font-semibold text-[#050508] hover:bg-[#33ECFF] disabled:opacity-60 transition-colors shadow-[0_0_25px_rgba(0,229,255,0.22)]"
            >
              <Plus className="h-4 w-4" />
              <span>{isSubmitting ? 'A guardar na nuvem...' : 'Guardar Orçamento'}</span>
            </button>
          </form>
        </aside>
      </div>

      {/* Saved Quotes History & 1-Click Conversion */}
      <section
        aria-label="Orçamentos emitidos"
        className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Orçamentos Guardados &amp; Conversão Rápida
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Converte qualquer orçamento aprovado numa encomenda ativa no Quadro Kanban com 1 clique
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-slate-400">
            {quotes.length} registos
          </span>
        </div>

        {quotes.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-400">
            Ainda não existem orçamentos guardados. Usa o simulador acima para criar o primeiro.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                  <th className="py-3 pr-4">Código</th>
                  <th className="py-3 pr-4">Cidade RP / Cliente</th>
                  <th className="py-3 pr-4">Serviço</th>
                  <th className="py-3 pr-4">Autor (Equipa)</th>
                  <th className="py-3 pr-4 text-right">Prazo</th>
                  <th className="py-3 pr-4 text-right">Total</th>
                  <th className="py-3 pr-4">Estado</th>
                  <th className="py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {quotes.map((q) => {
                  const service = BASE_SERVICES.find((s) => s.id === q.serviceId);
                  const isConverted = q.status === 'Convertido';
                  return (
                    <tr key={q.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 pr-4 font-mono-tabular text-xs font-semibold text-[#00E5FF] whitespace-nowrap">
                        {q.code}
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-white">{q.serverName}</div>
                        <div className="text-xs text-slate-400">
                          {q.clientOwner} · {q.clientDiscord}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-300">
                        <div>{service?.shortName ?? q.serviceId}</div>
                        {q.extras.length > 0 && (
                          <div className="text-xs text-slate-400">
                            {q.extras.length}{' '}
                            {q.extras.length === 1 ? 'extra' : 'extras'}
                            {q.isUrgent48h ? ' · Urgente 48h' : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs">
                        <div className="text-slate-200 font-medium">
                          {q.createdByName || 'Equipa Studio'}
                        </div>
                        {q.createdByRole && (
                          <div className="text-[11px] text-slate-400">
                            {q.createdByRole}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono-tabular text-xs text-slate-300 whitespace-nowrap">
                        {q.isUrgent48h
                          ? '48h (1-2d)'
                          : `${q.minDays}-${q.maxDays}d`}
                      </td>
                      <td className="py-3.5 pr-4 text-right font-mono-tabular font-semibold text-white whitespace-nowrap">
                        {formatEuro(q.totalPrice)}
                      </td>
                      <td className="py-3.5 pr-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            isConverted
                              ? 'text-emerald-400 font-medium'
                              : 'text-sky-300 font-medium'
                          }
                        >
                          {q.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {isConverted ? (
                            <button
                              type="button"
                              onClick={() => onNavigateModule('kanban')}
                              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
                            >
                              <span>Ver no Kanban</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleConvert(q)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#00E5FF]/15 border border-[#00E5FF]/40 px-3 py-1.5 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#050508] transition-colors"
                            >
                              <span>Converter em Encomenda</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void onDeleteQuote(q.id)}
                            aria-label={`Eliminar orçamento ${q.code}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 hover:border-rose-500/40 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
