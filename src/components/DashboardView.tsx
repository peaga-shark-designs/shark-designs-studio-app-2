import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Cpu,
  Euro,
  Layers,
  Server,
} from 'lucide-react';
import type {
  ClientRecord,
  ModuleId,
  OfficialBotStatus,
  ProductionOrder,
  RevenueCategory,
} from '../types/agency';
import {
  computeDashboardStats,
  formatCountdown,
  formatEuro,
} from '../utils/pricing';
import { KANBAN_STAGES } from '../data/seedData';

interface DashboardViewProps {
  orders: ProductionOrder[];
  clients: ClientRecord[];
  bots: OfficialBotStatus[];
  onNavigateModule: (module: ModuleId) => void;
}

const CATEGORY_COLORS: Record<RevenueCategory, string> = {
  'Packs Completos': '#00E5FF',
  'Mapas & MLOs': '#2563EB',
  'Setups Discord': '#38BDF8',
  'Bots Personalizados': '#10B981',
};

export function DashboardView({
  orders,
  clients,
  bots,
  onNavigateModule,
}: DashboardViewProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [hoveredCategory, setHoveredCategory] = useState<RevenueCategory | null>(
    null
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const stats = computeDashboardStats(orders, clients, bots);
  const maxCategoryAmount = Math.max(
    1,
    ...stats.categoryBreakdown.map((c) => c.amount)
  );

  const urgentOrders = orders
    .filter((o) => o.stage !== 'delivered' && o.isUrgent48h)
    .sort(
      (a, b) =>
        new Date(a.deadlineIso).getTime() - new Date(b.deadlineIso).getTime()
    );

  const stageLabelMap = Object.fromEntries(
    KANBAN_STAGES.map((s) => [s.id, s.shortTitle])
  );

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <section aria-label="Indicadores principais">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-400">
                Faturação Mensal
              </span>
              <Euro className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            </div>
            <div className="mt-3 font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
              {formatEuro(stats.monthlyRevenue)}
            </div>
            <div className="mt-1.5 text-xs text-slate-400">
              <span>{orders.length} encomendas registadas</span>
              <span aria-hidden="true"> · </span>
              <span className="text-emerald-400">Pipeline ativo</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-400">
                Encomendas em Produção
              </span>
              <Layers className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            </div>
            <div className="mt-3 font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
              {stats.ordersInProduction}
            </div>
            <div className="mt-1.5 text-xs text-slate-400">
              <span>{urgentOrders.length} com SLA 48h</span>
              <span aria-hidden="true"> · </span>
              <span>Kanban 5 etapas</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-400">
                Bots &amp; Servidores Ativos
              </span>
              <Server className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            </div>
            <div className="mt-3 font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
              {stats.activeBotsAndServers}
            </div>
            <div className="mt-1.5 text-xs text-slate-400">
              <span>
                {bots.filter((b) => b.status === 'Online').length} bots oficiais
              </span>
              <span aria-hidden="true"> · </span>
              <span>{clients.length} cidades RP</span>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-400">
                Média de Otimização
              </span>
              <Cpu className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            </div>
            <div className="mt-3 font-mono-tabular text-2xl sm:text-3xl font-bold text-[#00E5FF] whitespace-nowrap">
              {stats.avgResmonMs.toFixed(2)}ms
              <span className="ml-1.5 text-base font-semibold text-slate-300">
                Resmon
              </span>
            </div>
            <div className="mt-1.5 text-xs text-slate-400">
              <span>Padrão QA Shark Studio</span>
              <span aria-hidden="true"> · </span>
              <span>Garantia 30 dias</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Analytics Split: Revenue Chart + Critical 48h Deliveries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Revenue by Category Chart */}
        <section
          aria-label="Receitas por categoria"
          className="lg:col-span-7 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Receitas por Categoria
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Distribuição de faturação entre Mapas, Bots, Setups e Packs
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('quotes')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00E5FF] hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Simular orçamento</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* SVG Visual Chart */}
          <div className="mt-6">
            <svg
              viewBox="0 0 640 210"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="Gráfico de barras de receitas por categoria"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                const y = 165 - step * 135;
                return (
                  <g key={step}>
                    <line
                      x1="0"
                      y1={y}
                      x2="640"
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray={step === 0 ? undefined : '4 4'}
                    />
                  </g>
                );
              })}

              {stats.categoryBreakdown.map((item, idx) => {
                const barWidth = 96;
                const gap = 54;
                const x = 36 + idx * (barWidth + gap);
                const height = Math.max(
                  10,
                  Math.round((item.amount / maxCategoryAmount) * 135)
                );
                const y = 165 - height;
                const color = CATEGORY_COLORS[item.category];
                const isDimmed =
                  hoveredCategory !== null && hoveredCategory !== item.category;

                return (
                  <g
                    key={item.category}
                    onMouseEnter={() => setHoveredCategory(item.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    style={{
                      opacity: isDimmed ? 0.45 : 1,
                      transition: 'opacity 160ms ease',
                      cursor: 'pointer',
                    }}
                  >
                    <rect
                      x={x}
                      y={30}
                      width={barWidth}
                      height={135}
                      rx={10}
                      fill="rgba(255,255,255,0.025)"
                    />
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={height}
                      rx={10}
                      fill={color}
                      fillOpacity={0.88}
                    />
                    <text
                      x={x + barWidth / 2}
                      y={y - 9}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize="13"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {formatEuro(item.amount)}
                    </text>
                    <text
                      x={x + barWidth / 2}
                      y={188}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="11.5"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {item.category}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Structured Category Table */}
          <div className="mt-5 pt-4 border-t border-white/10 divide-y divide-white/[0.06]">
            {stats.categoryBreakdown.map((item) => (
              <div
                key={item.category}
                onMouseEnter={() => setHoveredCategory(item.category)}
                onMouseLeave={() => setHoveredCategory(null)}
                className="flex items-center justify-between gap-4 py-2.5 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: CATEGORY_COLORS[item.category] }}
                    aria-hidden="true"
                  />
                  <span className="text-slate-200 font-medium truncate">
                    {item.category}
                  </span>
                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    {item.ordersCount}{' '}
                    {item.ordersCount === 1 ? 'encomenda' : 'encomendas'}
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0 font-mono-tabular">
                  <span className="text-xs text-slate-400">
                    {item.percentage}%
                  </span>
                  <span className="font-semibold text-white">
                    {formatEuro(item.amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Critical 48h Urgent Deliveries Panel */}
        <section
          aria-label="Entregas críticas e prazos urgentes 48h"
          className="lg:col-span-5 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 flex flex-col"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Entregas Críticas &amp; Prazos 48h
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Contagem decrescente ao vivo para SLA prioritário
              </p>
            </div>
            <Clock className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
          </div>

          <div className="mt-4 flex-1 space-y-3">
            {urgentOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 py-12 px-4 text-center">
                <p className="text-sm font-medium text-slate-200">
                  Sem entregas urgentes de 48h pendentes
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Todas as encomendas prioritárias foram concluídas ou seguem prazo normal.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateModule('kanban')}
                  className="mt-4 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
                >
                  Ver Quadro Kanban
                </button>
              </div>
            ) : (
              urgentOrders.map((order) => {
                const cd = formatCountdown(order.deadlineIso, nowMs);
                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-white/10 bg-[#0A0D16]/80 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs font-semibold text-[#00E5FF]">
                            {order.code}
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="text-sm font-semibold text-white truncate">
                            {order.serverName}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400 truncate">
                          {order.serviceTitle}
                        </div>
                      </div>

                      <div
                        className={`font-mono-tabular text-sm font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                          cd.urgencyLevel === 'critical'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                        }`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{cd.formatted}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] text-xs text-slate-400">
                      <span className="truncate">
                        {stageLabelMap[order.stage]} · {order.assigneeName}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigateModule('kanban')}
                        className="text-[#00E5FF] font-medium hover:underline whitespace-nowrap shrink-0"
                      >
                        Abrir no Kanban
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>Pedidos normais ativos em fila</span>
            <button
              type="button"
              onClick={() => onNavigateModule('kanban')}
              className="font-medium text-slate-200 hover:text-[#00E5FF] transition-colors"
            >
              Gerir {stats.ordersInProduction} encomendas →
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
