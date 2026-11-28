import { Database, Menu, Plus, RefreshCw } from 'lucide-react';
import type { ModuleId } from '../types/agency';

interface TopHeaderProps {
  activeModule: ModuleId;
  onOpenMobileMenu: () => void;
  onQuickNewQuote: () => void;
  onOpenSqlSetup: () => void;
  onRefreshCloud: () => void;
  isSyncing: boolean;
}

const MODULE_HEADERS: Record<
  ModuleId,
  { title: string; subtitle: string }
> = {
  dashboard: {
    title: 'Operações & Performance',
    subtitle: 'Faturação, produção FiveM/Discord e entregas críticas 48h',
  },
  quotes: {
    title: 'Simulador & Gestor de Orçamentos',
    subtitle: 'Tabela oficial sharkdesigns.tech com regras automáticas de prazo',
  },
  kanban: {
    title: 'Quadro Kanban de Produção',
    subtitle: 'Pipeline técnico FiveM & Discord · Garantia 30 dias',
  },
  bots: {
    title: 'Gestão & Controlo dos Bots',
    subtitle: 'Estado dos 5 bots, switches bot_settings e logs Discord',
  },
  clients: {
    title: 'Clientes, VIPs & Parceiros',
    subtitle: 'Classificação automática Discord VIP e gestão do ecossistema',
  },
  team: {
    title: 'Equipa & 29 Cargos Discord',
    subtitle: 'Estrutura organizacional e distribuição de tarefas ativas',
  },
  copilot: {
    title: 'Copiloto IA Interno',
    subtitle: 'Assistente Gemini para entregas oficiais, setups Discord e anúncios',
  },
};

export function TopHeader({
  activeModule,
  onOpenMobileMenu,
  onQuickNewQuote,
  onOpenSqlSetup,
  onRefreshCloud,
  isSyncing,
}: TopHeaderProps) {
  const meta = MODULE_HEADERS[activeModule];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050508]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menu de navegação"
            className="lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <span className="truncate">sharkdesigns.tech</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#00E5FF] font-medium truncate">
                {meta.title}
              </span>
            </div>
            <h1 className="font-display text-base sm:text-xl font-bold tracking-tight text-white truncate">
              {meta.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefreshCloud}
            aria-label="Sincronizar com Supabase"
            title="Sincronizar dados da nuvem"
            className="inline-flex h-9 w-9 sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] sm:px-3 text-xs font-medium text-slate-300 hover:border-white/20 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-[#00E5FF]' : ''}`}
            />
            <span className="hidden md:inline">Sincronizar</span>
          </button>

          <button
            type="button"
            onClick={onOpenSqlSetup}
            aria-label="Abrir script SQL e configuração Supabase"
            title="Script SQL & Ligação Supabase"
            className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-slate-300 hover:border-[#00E5FF]/40 hover:text-[#00E5FF] transition-colors whitespace-nowrap shrink-0"
          >
            <Database className="h-3.5 w-3.5" />
            <span>SQL &amp; Cloud</span>
          </button>

          {activeModule !== 'quotes' && (
            <button
              type="button"
              onClick={onQuickNewQuote}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#00E5FF] px-3 sm:px-3.5 text-xs font-semibold text-[#050508] hover:bg-[#33ECFF] transition-colors whitespace-nowrap shrink-0 shadow-[0_0_20px_rgba(0,229,255,0.2)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="sm:hidden">Orçamento</span>
              <span className="hidden sm:inline">Novo Orçamento</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
