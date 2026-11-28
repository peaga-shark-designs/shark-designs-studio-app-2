import type {
  BaseServiceId,
  ClientRecord,
  ExtraId,
  ExtraOption,
  OfficialBotStatus,
  ProductionOrder,
  RevenueCategory,
  ServiceOption,
  VipTierInfo,
} from '../types/agency';

export const BASE_SERVICES: ServiceOption[] = [
  {
    id: 'discord-setup',
    name: 'Setup Completo de Servidor Discord',
    shortName: 'Setup Discord',
    category: 'Setups Discord',
    price: 75,
    minDays: 3,
    maxDays: 4,
    blocksUrgent48h: false,
    description:
      'Arquitetura de canais, cargos hierárquicos, permissões blindadas, webhooks e integração inicial de bots.',
  },
  {
    id: 'discord-bot',
    name: 'Bot de Discord Personalizado',
    shortName: 'Bot Personalizado',
    category: 'Bots Personalizados',
    price: 50,
    minDays: 2,
    maxDays: 3,
    blocksUrgent48h: false,
    description:
      'Comandos slash dedicados, embeds interativos com a identidade da cidade e alojamento otimizado.',
  },
  {
    id: 'protection-bot',
    name: 'Bot de Discord Protection Personalizado',
    shortName: 'Bot Protection',
    category: 'Bots Personalizados',
    price: 60,
    minDays: 2,
    maxDays: 3,
    blocksUrgent48h: false,
    description:
      'Anti-raid, anti-nuke, verificação captcha, auditoria de logs em tempo real e quarentena automática.',
  },
  {
    id: 'fivem-mlo',
    name: 'Mapa / MLO Exclusivo FiveM',
    shortName: 'Mapa / MLO FiveM',
    category: 'Mapas & MLOs',
    price: 350,
    minDays: 15,
    maxDays: 30,
    blocksUrgent48h: true,
    description:
      'Modelação 3D exclusiva, texturas otimizadas, portais de oclusão, LODs calibrados a 0.01ms e entrega Keymaster.',
  },
  {
    id: 'full-pack',
    name: 'Pack Completo Servidor: Discord + Bot + MLO + Branding',
    shortName: 'Pack Completo',
    category: 'Packs Completos',
    price: 850,
    minDays: 30,
    maxDays: 60,
    blocksUrgent48h: true,
    description:
      'Solução chave-na-mão: Setup Discord completo, bots dedicados, MLO exclusivo e identidade visual animada.',
  },
];

export const EXTRA_OPTIONS: ExtraOption[] = [
  {
    id: 'whitelist-tickets',
    name: 'Sistema de Whitelist & Tickets Avançados',
    price: 60,
    minDaysAdd: 1,
    maxDaysAdd: 2,
    blocksUrgent48h: false,
    description:
      'Formulários modais automáticos, aprovação com 1 clique, transcrições HTML e painel multi-categorias.',
  },
  {
    id: 'hud-loading',
    name: 'HUD / Loading Screen Personalizada',
    price: 80,
    minDaysAdd: 3,
    maxDaysAdd: 5,
    blocksUrgent48h: true,
    description:
      'Interface in-game reativa (0.01ms) e ecrã de carregamento animado com música, regras e staff.',
  },
  {
    id: 'branding-animated',
    name: 'Logótipo & Banners Animados',
    price: 50,
    minDaysAdd: 2,
    maxDaysAdd: 3,
    blocksUrgent48h: false,
    description:
      'Identidade visual vetorial, banners WebM/GIF para Discord, FiveM list e redes sociais.',
  },
  {
    id: 'urgent-48h',
    name: 'Entrega Urgente 48h (+30%)',
    price: 0,
    percentageMultiplier: 0.3,
    minDaysAdd: 0,
    maxDaysAdd: 0,
    blocksUrgent48h: false,
    description:
      'Prioridade máxima na fila de produção para entrega em 48 horas. Indisponível para MLOs, Packs ou HUD.',
  },
];

export interface QuoteCalculationResult {
  basePrice: number;
  extrasFlatPrice: number;
  subtotalBeforeUrgent: number;
  urgentSurcharge: number;
  totalPrice: number;
  minDays: number;
  maxDays: number;
  isUrgentBlocked: boolean;
  urgentBlockReason: string | null;
  appliedUrgent: boolean;
}

export function getUrgentBlockReason(
  serviceId: BaseServiceId,
  extraIds: ExtraId[]
): string | null {
  const service = BASE_SERVICES.find((s) => s.id === serviceId);
  if (service?.blocksUrgent48h) {
    return service.id === 'fivem-mlo'
      ? 'Entrega Urgente 48h bloqueada: projetos de Mapa / MLO Exclusivo requerem 15 a 30 dias de modelação e otimização.'
      : 'Entrega Urgente 48h bloqueada: o Pack Completo de Servidor requer 30 a 60 dias de produção.';
  }

  if (extraIds.includes('hud-loading')) {
    return 'Entrega Urgente 48h bloqueada: o extra HUD / Loading Screen Personalizada requer desenvolvimento e testes UI dedicados.';
  }

  return null;
}

export function calculateQuoteTotals(
  serviceId: BaseServiceId,
  selectedExtras: ExtraId[]
): QuoteCalculationResult {
  const service = BASE_SERVICES.find((s) => s.id === serviceId) ?? BASE_SERVICES[0];
  const uniqueExtras = Array.from(new Set(selectedExtras));

  const blockReason = getUrgentBlockReason(service.id, uniqueExtras);
  const isUrgentBlocked = blockReason !== null;
  const wantsUrgent = uniqueExtras.includes('urgent-48h');
  const appliedUrgent = wantsUrgent && !isUrgentBlocked;

  let extrasFlatPrice = 0;
  let minDaysAdd = 0;
  let maxDaysAdd = 0;

  for (const extraId of uniqueExtras) {
    if (extraId === 'urgent-48h') continue;
    const opt = EXTRA_OPTIONS.find((e) => e.id === extraId);
    if (!opt) continue;
    extrasFlatPrice += opt.price;
    minDaysAdd += opt.minDaysAdd;
    maxDaysAdd += opt.maxDaysAdd;
  }

  const subtotalBeforeUrgent = service.price + extrasFlatPrice;
  const urgentSurcharge = appliedUrgent
    ? Math.round(subtotalBeforeUrgent * 0.3 * 100) / 100
    : 0;
  const totalPrice = Math.round((subtotalBeforeUrgent + urgentSurcharge) * 100) / 100;

  const minDays = appliedUrgent ? 1 : service.minDays + minDaysAdd;
  const maxDays = appliedUrgent ? 2 : service.maxDays + maxDaysAdd;

  return {
    basePrice: service.price,
    extrasFlatPrice,
    subtotalBeforeUrgent,
    urgentSurcharge,
    totalPrice,
    minDays,
    maxDays,
    isUrgentBlocked,
    urgentBlockReason: blockReason,
    appliedUrgent,
  };
}

export const VIP_TIERS: VipTierInfo[] = [
  {
    id: 'diamond',
    label: 'Shark Diamond (+500€)',
    badgeSymbol: '💎',
    minSpend: 500,
    discordRoleName: '💎 Shark Diamond',
  },
  {
    id: 'gold',
    label: 'Cliente Ouro (+200€)',
    badgeSymbol: '👑',
    minSpend: 200,
    discordRoleName: '👑 Cliente Ouro',
  },
  {
    id: 'silver',
    label: 'Cliente Prata (+80€)',
    badgeSymbol: '💠',
    minSpend: 80,
    discordRoleName: '💠 Cliente Prata',
  },
  {
    id: 'verified',
    label: 'Cliente Verificado',
    badgeSymbol: '✅',
    minSpend: 0.01,
    discordRoleName: '✅ Cliente Verificado',
  },
];

export function computeVipTier(totalSpent: number): VipTierInfo {
  if (totalSpent >= 500) return VIP_TIERS[0];
  if (totalSpent >= 200) return VIP_TIERS[1];
  if (totalSpent >= 80) return VIP_TIERS[2];
  if (totalSpent > 0) return VIP_TIERS[3];
  return {
    id: 'lead',
    label: 'Sem Compras',
    badgeSymbol: '•',
    minSpend: 0,
    discordRoleName: 'Visitante',
  };
}

export interface CountdownState {
  expired: boolean;
  hours: number;
  minutes: number;
  seconds: number;
  formatted: string;
  urgencyLevel: 'critical' | 'warning' | 'normal';
}

export function formatCountdown(deadlineIso: string, nowMs: number): CountdownState {
  const targetMs = new Date(deadlineIso).getTime();
  const diffMs = targetMs - nowMs;

  if (Number.isNaN(targetMs) || diffMs <= 0) {
    return {
      expired: true,
      hours: 0,
      minutes: 0,
      seconds: 0,
      formatted: '00h 00m 00s',
      urgencyLevel: 'critical',
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const urgencyLevel = hours < 12 ? 'critical' : hours < 30 ? 'warning' : 'normal';

  return {
    expired: false,
    hours,
    minutes,
    seconds,
    formatted: `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`,
    urgencyLevel,
  };
}

export interface CategoryRevenueItem {
  category: RevenueCategory;
  amount: number;
  ordersCount: number;
  percentage: number;
}

export interface DashboardMetrics {
  monthlyRevenue: number;
  ordersInProduction: number;
  activeBotsAndServers: number;
  avgResmonMs: number;
  categoryBreakdown: CategoryRevenueItem[];
}

const ALL_CATEGORIES: RevenueCategory[] = [
  'Mapas & MLOs',
  'Bots Personalizados',
  'Setups Discord',
  'Packs Completos',
];

export function computeDashboardStats(
  orders: ProductionOrder[],
  clients: ClientRecord[],
  bots: OfficialBotStatus[]
): DashboardMetrics {
  const monthlyRevenue = orders.reduce((sum, o) => sum + o.totalPrice, 0);
  const inProduction = orders.filter((o) => o.stage !== 'delivered');
  const ordersInProduction = inProduction.length;

  const onlineBots = bots.filter((b) => b.status === 'Online').length;
  const activeServers = new Set(
    [...orders.map((o) => o.serverName), ...clients.map((c) => c.serverName)].filter(Boolean)
  ).size;
  const activeBotsAndServers = onlineBots + activeServers;

  const resmonOrders = orders.filter((o) => o.resmonMs > 0);
  const avgResmonMs =
    resmonOrders.length > 0
      ? Math.round(
          (resmonOrders.reduce((acc, o) => acc + o.resmonMs, 0) / resmonOrders.length) * 100
        ) / 100
      : 0.01;

  const categoryBreakdown: CategoryRevenueItem[] = ALL_CATEGORIES.map((category) => {
    const matching = orders.filter((o) => o.category === category);
    const amount = matching.reduce((sum, o) => sum + o.totalPrice, 0);
    const percentage = monthlyRevenue > 0 ? Math.round((amount / monthlyRevenue) * 100) : 0;
    return {
      category,
      amount,
      ordersCount: matching.length,
      percentage,
    };
  });

  return {
    monthlyRevenue,
    ordersInProduction,
    activeBotsAndServers,
    avgResmonMs,
    categoryBreakdown,
  };
}

export function formatEuro(value: number): string {
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}
