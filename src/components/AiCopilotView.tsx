import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  FolderTree,
  Loader2,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import type { ProductionOrder } from '../types/agency';

interface AiCopilotViewProps {
  orders: ProductionOrder[];
  accessToken?: string;
}

type CopilotMode =
  | 'delivery_message'
  | 'discord_structure'
  | 'fivem_announcement';

const COPILOT_MODES: {
  id: CopilotMode;
  title: string;
  description: string;
  icon: typeof FileText;
}[] = [
  {
    id: 'delivery_message',
    title: 'Mensagem de Entrega Oficial',
    description:
      'Texto pronto para colar no ticket do Discord com resumo técnico, proteção Escrow/Open Source e garantia de 30 dias.',
    icon: FileText,
  },
  {
    id: 'discord_structure',
    title: 'Estrutura de Canais & Permissões',
    description:
      'Blueprint completo de categorias, canais e permissões personalizadas para pedidos de Setup Discord.',
    icon: FolderTree,
  },
  {
    id: 'fivem_announcement',
    title: 'Anúncio de Divulgação FiveM',
    description:
      'Copy formatada em Markdown para inaugurações, showcases de MLOs e divulgação de servidores RP.',
    icon: Megaphone,
  },
];

export function AiCopilotView({ orders, accessToken }: AiCopilotViewProps) {
  const [mode, setMode] = useState<CopilotMode>('delivery_message');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    orders[0]?.id ?? ''
  );

  const initialOrder = orders[0];
  const [serverName, setServerName] = useState(
    initialOrder?.serverName ?? 'Prestige RP'
  );
  const [clientName, setClientName] = useState(
    initialOrder?.clientOwner ?? 'Rodrigo Almeida'
  );
  const [serviceSummary, setServiceSummary] = useState(
    initialOrder?.serviceTitle ??
      'Pack Completo Servidor: Discord + Bot + MLO + Branding'
  );
  const [protectionType, setProtectionType] = useState(
    initialOrder?.protectionType ?? 'Cfx.re Escrow'
  );
  const [resmonTarget, setResmonTarget] = useState(
    initialOrder ? `${initialOrder.resmonMs.toFixed(2)}ms` : '0.01ms'
  );
  const [technicianRole, setTechnicianRole] = useState(
    initialOrder?.technicianRole ?? 'Lead Mapper'
  );
  const [extraNotes, setExtraNotes] = useState(initialOrder?.notes ?? '');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedOutput, setGeneratedOutput] = useState<string>('');
  const [copied, setCopied] = useState(false);

  function handleSelectOrderPreset(orderId: string) {
    setSelectedOrderId(orderId);
    const found = orders.find((o) => o.id === orderId);
    if (!found) return;
    setServerName(found.serverName);
    setClientName(found.clientOwner);
    setServiceSummary(found.serviceTitle);
    setProtectionType(found.protectionType);
    setResmonTarget(`${found.resmonMs.toFixed(2)}ms`);
    setTechnicianRole(found.technicianRole);
    setExtraNotes(found.notes);
  }

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setCopied(false);

    if (!serverName.trim()) {
      setErrorMessage('Indica o nome da cidade / servidor RP antes de gerar.');
      return;
    }

    setIsLoading(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode,
          clientName,
          serverName,
          serviceSummary,
          protectionType,
          resmonTarget,
          technicianRole,
          extraNotes,
        }),
      });

      const data = (await response.json()) as {
        content?: string;
        error?: string;
      };

      if (!response.ok || !data.content) {
        setErrorMessage(
          data.error ?? 'Não foi possível gerar a resposta com o Gemini.'
        );
        return;
      }

      setGeneratedOutput(data.content);
    } catch {
      setErrorMessage(
        'Erro de ligação ao servidor interno (/api/copilot). Verifica se o servidor está ativo.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleCopy() {
    if (!generatedOutput) return;
    try {
      await navigator.clipboard.writeText(generatedOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Configuration & Prompt Context */}
      <div className="xl:col-span-5 space-y-5">
        <section
          aria-label="Modo de geração IA"
          className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5 space-y-3"
        >
          <h2 className="font-display text-sm font-semibold text-white">
            1. Seleciona o Formato de Geração
          </h2>

          <div className="space-y-2">
            {COPILOT_MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  aria-pressed={active}
                  className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                    active
                      ? 'border-[#00E5FF]/60 bg-[#00E5FF]/10'
                      : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-[#00E5FF]' : 'text-slate-400'
                      }`}
                    />
                    <span className="text-sm font-semibold text-white">
                      {m.title}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {m.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <form
          onSubmit={handleGenerate}
          className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <h2 className="font-display text-sm font-semibold text-white">
              2. Contexto da Encomenda / Cliente
            </h2>
          </div>

          <div className="text-xs">
            <label
              htmlFor="copilot-order-preset"
              className="block text-slate-300 mb-1"
            >
              Preencher a partir do Kanban
            </label>
            <select
              id="copilot-order-preset"
              value={selectedOrderId}
              onChange={(e) => handleSelectOrderPreset(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
            >
              <option value="">Personalizado (manual)</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} — {o.serverName} ({o.clientOwner})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="copilot-server" className="block text-slate-300 mb-1">
                Servidor / Cidade RP *
              </label>
              <input
                id="copilot-server"
                type="text"
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="copilot-client" className="block text-slate-300 mb-1">
                Dono / Cliente
              </label>
              <input
                id="copilot-client"
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
          </div>

          <div className="text-xs">
            <label htmlFor="copilot-service" className="block text-slate-300 mb-1">
              Serviço / Escopo Técnico
            </label>
            <input
              id="copilot-service"
              type="text"
              value={serviceSummary}
              onChange={(e) => setServiceSummary(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label
                htmlFor="copilot-protection"
                className="block text-slate-300 mb-1"
              >
                Proteção
              </label>
              <select
                id="copilot-protection"
                value={protectionType}
                onChange={(e) =>
                  setProtectionType(
                    e.target.value as 'Cfx.re Escrow' | 'Open Source'
                  )
                }
                className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
              >
                <option value="Cfx.re Escrow">Cfx.re Escrow</option>
                <option value="Open Source">Open Source</option>
              </select>
            </div>

            <div>
              <label htmlFor="copilot-resmon" className="block text-slate-300 mb-1">
                Resmon Validado
              </label>
              <input
                id="copilot-resmon"
                type="text"
                value={resmonTarget}
                onChange={(e) => setResmonTarget(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 font-mono-tabular text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>
          </div>

          <div className="text-xs">
            <label htmlFor="copilot-notes" className="block text-slate-300 mb-1">
              Instruções Adicionais
            </label>
            <textarea
              id="copilot-notes"
              rows={2}
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder="Detalhes do servidor, facções, canais especiais ou IP FiveM..."
              className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-3 text-sm font-semibold text-[#050508] hover:bg-[#33ECFF] disabled:opacity-60 transition-colors"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>A gerar com Gemini...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Gerar Conteúdo Oficial</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Right: Output Preview & Copy */}
      <section
        aria-label="Resultado gerado pelo Copiloto IA"
        className="xl:col-span-7 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 min-h-[540px] flex flex-col"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Pré-visualização Pronta a Colar (Discord / FiveM)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Gerado pelo modelo Gemini via servidor seguro Shark Designs
            </p>
          </div>

          <button
            type="button"
            disabled={!generatedOutput}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-medium text-white hover:border-[#00E5FF]/50 hover:text-[#00E5FF] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar Markdown</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-4 flex-1">
          {isLoading ? (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-center gap-3 text-slate-400">
              <Loader2 className="h-7 w-7 animate-spin text-[#00E5FF]" />
              <p className="text-sm text-slate-300">
                A redigir documento técnico para {serverName}...
              </p>
            </div>
          ) : generatedOutput ? (
            <pre className="whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-[#050508]/90 p-5 font-mono-tabular text-xs sm:text-sm text-slate-200 leading-relaxed max-h-[620px] overflow-y-auto">
              {generatedOutput}
            </pre>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 p-8 text-center">
              <Sparkles className="h-7 w-7 text-[#00E5FF]/70 mb-3" />
              <h3 className="text-sm font-semibold text-white">
                Pronto para gerar entregas, estruturas Discord ou anúncios
              </h3>
              <p className="mt-1.5 max-w-md text-xs text-slate-400 leading-relaxed">
                Seleciona um dos 3 modos à esquerda, escolhe uma encomenda ativa (ex: Prestige RP ou Atlantis RP) e clica em &ldquo;Gerar Conteúdo Oficial&rdquo;.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
