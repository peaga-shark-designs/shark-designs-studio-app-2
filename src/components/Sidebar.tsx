import {
  Bot,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Kanban,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sparkles,
  Users,
  UserCog,
  X,
} from 'lucide-react';
import type {
  AuthenticatedUserProfile,
  ModuleId,
  OfficialBotStatus,
} from '../types/agency';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (module: ModuleId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  bots: OfficialBotStatus[];
  onToggleBotStatus: (botId: string) => void;
  ordersInProduction: number;
  pendingApplications: number;
  currentUser: AuthenticatedUserProfile;
  onSignOut: () => void;
}

const NAV_ITEMS: {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}[] = [
  {
    id: 'dashboard',
    label: 'Operações & KPIs',
    shortLabel: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'quotes',
    label: 'Simulador & Orçamentos',
    shortLabel: 'Orçamentos',
    icon: Calculator,
  },
  {
    id: 'kanban',
    label: 'Produção Kanban',
    shortLabel: 'Kanban',
    icon: Kanban,
  },
  {
    id: 'bots',
    label: 'Gestão & Controlo dos Bots',
    shortLabel: 'Controlo Bots',
    icon: Bot,
  },
  {
    id: 'clients',
    label: 'Clientes, VIPs & Parceiros',
    shortLabel: 'CRM & VIPs',
    icon: Users,
  },
  {
    id: 'team',
    label: 'Equipa & 29 Cargos',
    shortLabel: 'Equipa',
    icon: UserCog,
  },
  {
    id: 'copilot',
    label: 'Copiloto IA Interno',
    shortLabel: 'Copiloto IA',
    icon: Sparkles,
  },
];

function SharkLogoMark() {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="h-9 w-9 shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        fill="#0A111E"
        stroke="#00E5FF"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <path
        d="M9 26.5C13.5 23.5 16.5 16.5 21 9.5C22.2 15.2 24.5 18.8 31 21.5C25.5 22.8 22.5 25.5 19.5 30C16.8 27.5 13 26.5 9 26.5Z"
        fill="url(#sharkFinGrad)"
      />
      <path
        d="M15 24.5L21 15L25.5 22"
        stroke="#E0F7FF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient
          id="sharkFinGrad"
          x1="9"
          y1="9.5"
          x2="31"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#00E5FF" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Sidebar({
  activeModule,
  onSelectModule,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  bots,
  onToggleBotStatus,
  ordersInProduction,
  pendingApplications,
  currentUser,
  onSignOut,
}: SidebarProps) {
  const onlineBotsCount = bots.filter((b) => b.status === 'Online').length;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#070910]/95 backdrop-blur-xl border-r border-white/10">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <SharkLogoMark />
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-white truncate">
                Shark Designs Tech
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                FiveM &amp; Discord Studio
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:border-[#00E5FF]/40 hover:text-[#00E5FF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF]"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Fechar menu lateral"
          className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Modules */}
      <nav aria-label="Módulos de gestão" className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        {!collapsed && (
          <div className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-400">
            Módulos Operacionais
          </div>
        )}

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.id;
          const countHint =
            item.id === 'kanban'
              ? ordersInProduction
              : item.id === 'clients' && pendingApplications > 0
                ? pendingApplications
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectModule(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] ${
                isActive
                  ? 'bg-[#00E5FF]/12 text-[#00E5FF] border border-[#00E5FF]/30 shadow-[0_0_20px_rgba(0,229,255,0.08)]'
                  : 'text-slate-300 border border-transparent hover:bg-white/[0.05] hover:text-white'
              } ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#00E5FF]' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              />
              {!collapsed && (
                <>
                  <span className="flex-1 truncate whitespace-nowrap">{item.label}</span>
                  {countHint !== null && (
                    <span className="font-mono-tabular text-xs text-slate-400">
                      {countHint}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* 5 Official Bots Status Panel */}
      <div className="border-t border-white/10 p-3 space-y-2.5">
        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={`Estado dos 5 Bots Oficiais: ${onlineBotsCount} de ${bots.length} online`}
            title={`Bots Oficiais: ${onlineBotsCount}/${bots.length} Online`}
            className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] py-2.5 text-slate-300 hover:border-[#00E5FF]/30 hover:text-[#00E5FF] transition-colors"
          >
            <Bot className="h-4 w-4 text-[#00E5FF]" />
            <span className="font-mono-tabular text-[11px] font-semibold">
              {onlineBotsCount}/{bots.length}
            </span>
          </button>
        ) : (
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#00E5FF]" />
                <span className="text-xs font-semibold text-slate-200 truncate">
                  5 Bots Oficiais
                </span>
              </div>
              <span className="font-mono-tabular text-[11px] font-medium text-emerald-400 whitespace-nowrap">
                {onlineBotsCount}/{bots.length} ativos
              </span>
            </div>

            <div className="mt-2 space-y-1">
              {bots.map((bot) => {
                const isOnline = bot.status === 'Online';
                return (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => onToggleBotStatus(bot.id)}
                    aria-label={`Alternar estado de ${bot.name}: atualmente ${bot.status}`}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs hover:bg-white/[0.05] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00E5FF]"
                  >
                    <span className="truncate text-slate-200 font-medium">
                      {bot.name}
                    </span>
                    <span
                      className={`font-mono-tabular text-[11px] whitespace-nowrap shrink-0 ${
                        isOnline ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isOnline ? `${bot.latencyMs}ms` : 'Offline'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Authenticated Staff Session Footer */}
        {collapsed ? (
          <button
            type="button"
            onClick={onSignOut}
            aria-label={`Terminar sessão de ${currentUser.name}`}
            title={`Sair (${currentUser.name})`}
            className="flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] py-2.5 text-slate-300 hover:border-rose-500/40 hover:text-rose-300 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050508]/70 px-3 py-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">
                {currentUser.name}
              </div>
              <div className="text-[11px] text-[#00E5FF] truncate">
                {currentUser.primaryRole}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              aria-label={`Terminar sessão de ${currentUser.name}`}
              title="Terminar sessão"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:border-rose-500/40 hover:text-rose-300 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[272px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Fechar sobreposição do menu"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="relative z-10 h-full w-[280px] max-w-[85vw]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
