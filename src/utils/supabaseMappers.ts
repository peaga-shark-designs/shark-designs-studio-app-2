import type {
  BaseServiceId,
  BotLogCategory,
  BotLogEntry,
  BotLogSeverity,
  BotSecuritySettings,
  ClientRecord,
  DiscordRoleDepartment,
  ExtraId,
  KanbanStageId,
  OfficialBotStatus,
  PartnerApplication,
  PartnerRecord,
  ProductionOrder,
  ProtectionType,
  RevenueCategory,
  SavedQuote,
  TeamMember,
  TechnicianRole,
} from '../types/agency';

export interface TechQuoteRow {
  id: string;
  code: string;
  server_name: string;
  client_owner: string;
  client_discord: string;
  service_id: string;
  extras: unknown;
  total_price: number | string;
  min_days: number;
  max_days: number;
  is_urgent_48h: boolean;
  status: string;
  converted_order_id?: string | null;
  created_by_id?: string | null;
  created_by_name?: string | null;
  created_by_role?: string | null;
  updated_by_id?: string | null;
  updated_by_name?: string | null;
  created_at: string;
}

export interface TechProjectRow {
  id: string;
  code: string;
  server_name: string;
  client_owner: string;
  client_discord: string;
  service_id: string;
  service_title: string;
  category: string;
  extras: unknown;
  total_price: number | string;
  stage: string;
  technician_role: string;
  assignee_name: string;
  protection_type: string;
  warranty_days: number;
  resmon_ms: number | string;
  is_urgent_48h: boolean;
  deadline_iso: string;
  notes: string;
  created_by_id?: string | null;
  created_by_name?: string | null;
  created_by_role?: string | null;
  updated_by_id?: string | null;
  updated_by_name?: string | null;
  created_at: string;
}

export interface TechClientRow {
  id: string;
  record_type: 'client' | 'partner' | 'application' | string;
  owner_name: string;
  discord_tag: string;
  server_name: string;
  email: string;
  total_spent: number | string;
  orders_count: number;
  last_order_at: string;
  notes: string;
  partner_category: string;
  partner_tier: string;
  partner_status: string;
  partner_benefit: string;
  partner_contact: string;
  members_count: number;
  application_pitch: string;
  submitted_at: string;
  application_status: string;
}

export interface TechTeamRow {
  id: string;
  auth_user_id?: string | null;
  name: string;
  email?: string | null;
  discord_handle: string;
  primary_role: string;
  department: string;
  specialty: string;
  availability: string;
}

function parseExtras(raw: unknown): ExtraId[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is ExtraId => typeof item === 'string');
}

export function mapQuoteRowToDomain(row: TechQuoteRow): SavedQuote {
  return {
    id: row.id,
    code: row.code,
    serverName: row.server_name,
    clientOwner: row.client_owner,
    clientDiscord: row.client_discord ?? '',
    serviceId: row.service_id as BaseServiceId,
    extras: parseExtras(row.extras),
    totalPrice: Number(row.total_price) || 0,
    minDays: Number(row.min_days) || 1,
    maxDays: Number(row.max_days) || 2,
    isUrgent48h: Boolean(row.is_urgent_48h),
    status: (row.status as SavedQuote['status']) || 'Aprovado',
    createdAt: row.created_at,
    convertedOrderId: row.converted_order_id ?? undefined,
    createdByName: row.created_by_name ?? undefined,
    createdByRole: row.created_by_role ?? undefined,
    updatedByName: row.updated_by_name ?? undefined,
  };
}

export function mapProjectRowToDomain(row: TechProjectRow): ProductionOrder {
  return {
    id: row.id,
    code: row.code,
    serverName: row.server_name,
    clientOwner: row.client_owner,
    clientDiscord: row.client_discord ?? '',
    serviceId: row.service_id as BaseServiceId,
    serviceTitle: row.service_title,
    category: row.category as RevenueCategory,
    extras: parseExtras(row.extras),
    totalPrice: Number(row.total_price) || 0,
    stage: (row.stage as KanbanStageId) || 'briefing',
    technicianRole: (row.technician_role as TechnicianRole) || 'Lead Bot Developer',
    assigneeName: row.assignee_name,
    protectionType: (row.protection_type as ProtectionType) || 'Open Source',
    warrantyDays: Number(row.warranty_days) || 30,
    resmonMs: Number(row.resmon_ms) || 0.01,
    isUrgent48h: Boolean(row.is_urgent_48h),
    deadlineIso: row.deadline_iso,
    createdAt: row.created_at,
    notes: row.notes ?? '',
    createdByName: row.created_by_name ?? undefined,
    createdByRole: row.created_by_role ?? undefined,
    updatedByName: row.updated_by_name ?? undefined,
  };
}

export function splitClientRows(rows: TechClientRow[]): {
  clients: ClientRecord[];
  partners: PartnerRecord[];
  applications: PartnerApplication[];
} {
  const clients: ClientRecord[] = [];
  const partners: PartnerRecord[] = [];
  const applications: PartnerApplication[] = [];

  for (const row of rows) {
    if (row.record_type === 'partner') {
      partners.push({
        id: row.id,
        name: row.server_name,
        category: row.partner_category || 'Ecossistema FiveM',
        tier:
          (row.partner_tier as PartnerRecord['tier']) || 'Oficial Ecossistema',
        status: (row.partner_status as PartnerRecord['status']) || 'Ativo',
        benefit: row.partner_benefit || '',
        contact: row.partner_contact || '',
      });
    } else if (row.record_type === 'application') {
      applications.push({
        id: row.id,
        applicantServer: row.server_name,
        discordTag: row.discord_tag,
        membersCount: Number(row.members_count) || 0,
        pitch: row.application_pitch || '',
        submittedAt: row.submitted_at || '',
        status:
          (row.application_status as PartnerApplication['status']) ||
          'Pendente',
      });
    } else {
      clients.push({
        id: row.id,
        ownerName: row.owner_name,
        discordTag: row.discord_tag,
        serverName: row.server_name,
        email: row.email,
        totalSpent: Number(row.total_spent) || 0,
        ordersCount: Number(row.orders_count) || 0,
        lastOrderAt: row.last_order_at || '',
        notes: row.notes || '',
      });
    }
  }

  return { clients, partners, applications };
}

export function mapTeamRowToDomain(row: TechTeamRow): TeamMember {
  return {
    id: row.id,
    authUserId: row.auth_user_id ?? null,
    name: row.name,
    email: row.email ?? undefined,
    discordHandle: row.discord_handle,
    primaryRole: row.primary_role,
    department:
      (row.department as DiscordRoleDepartment) || 'Engenharia & Desenvolvimento',
    specialty: row.specialty || '',
    availability:
      (row.availability as TeamMember['availability']) || 'Disponível',
  };
}

export interface BotSettingsRow {
  id: string;
  setting_type: 'bot' | 'security' | string;
  bot_name: string;
  purpose: string;
  status: string;
  ping_ms: number;
  uptime_pct: number | string;
  uptime_display: string;
  guilds_count: number;
  anti_links: boolean;
  anti_spam: boolean;
  lockdown_mode: boolean;
  anti_raid: boolean;
  auto_tickets: boolean;
  updated_by_name?: string | null;
  updated_at?: string | null;
}

export interface BotLogRow {
  id: string;
  bot_id: string;
  bot_name: string;
  category: string;
  severity: string;
  server_name: string;
  target_user: string;
  moderator_name: string;
  action_title: string;
  details: string;
  created_at: string;
}

const BOT_DISPLAY_ORDER = [
  'bot-designs',
  'bot-tickets',
  'bot-commands',
  'bot-protection',
  'bot-moderation',
];

export function mapBotSettingsRows(
  rows: BotSettingsRow[],
  fallbackBots: OfficialBotStatus[],
  fallbackSecurity: BotSecuritySettings
): {
  bots: OfficialBotStatus[];
  botSecurity: BotSecuritySettings;
} {
  const securityRow = rows.find(
    (r) => r.id === 'global_security' || r.setting_type === 'security'
  );

  const botSecurity: BotSecuritySettings = securityRow
    ? {
        id: securityRow.id,
        antiLinks: Boolean(securityRow.anti_links),
        antiSpam: Boolean(securityRow.anti_spam),
        lockdownMode: Boolean(securityRow.lockdown_mode),
        antiRaid: Boolean(securityRow.anti_raid),
        autoTickets: Boolean(securityRow.auto_tickets),
        updatedByName: securityRow.updated_by_name ?? undefined,
        updatedAt: securityRow.updated_at ?? undefined,
      }
    : fallbackSecurity;

  const botRows = rows.filter((r) => r.setting_type === 'bot');
  if (botRows.length === 0) {
    return { bots: fallbackBots, botSecurity };
  }

  const byId = new Map(botRows.map((r) => [r.id, r]));
  const bots: OfficialBotStatus[] = fallbackBots.map((fb) => {
    const row = byId.get(fb.id);
    if (!row) return fb;
    return {
      id: row.id,
      name: row.bot_name || fb.name,
      purpose: row.purpose || fb.purpose,
      status: row.status === 'Offline' ? 'Offline' : 'Online',
      latencyMs: Number(row.ping_ms) || fb.latencyMs,
      uptimePct: Number(row.uptime_pct) || fb.uptimePct,
      uptimeDisplay: row.uptime_display || fb.uptimeDisplay,
      guildsCount: Number(row.guilds_count) || fb.guildsCount,
      updatedByName: row.updated_by_name ?? undefined,
      updatedAt: row.updated_at ?? undefined,
    };
  });

  bots.sort(
    (a, b) => BOT_DISPLAY_ORDER.indexOf(a.id) - BOT_DISPLAY_ORDER.indexOf(b.id)
  );

  return { bots, botSecurity };
}

export function mapBotLogRowToDomain(row: BotLogRow): BotLogEntry {
  return {
    id: row.id,
    botId: row.bot_id,
    botName: row.bot_name,
    category: (row.category as BotLogCategory) || 'Moderação',
    severity: (row.severity as BotLogSeverity) || 'info',
    serverName: row.server_name || '',
    targetUser: row.target_user || '',
    moderatorName: row.moderator_name || '',
    actionTitle: row.action_title,
    details: row.details || '',
    createdAt: row.created_at,
  };
}

export function isNetworkErrorMessage(message: string): boolean {
  const normalized = message.toLowerCase();
  return (
    normalized.includes('failed to fetch') ||
    normalized.includes('networkerror') ||
    normalized.includes('load failed') ||
    normalized.includes('network request failed') ||
    normalized.includes('err_name_not_resolved')
  );
}

export function applyLocalFallbackState(
  prev: import('../types/agency').AgencyState,
  seed: import('../types/agency').AgencyState
): import('../types/agency').AgencyState {
  return {
    orders: prev.orders.length > 0 ? prev.orders : seed.orders,
    quotes: prev.quotes.length > 0 ? prev.quotes : seed.quotes,
    clients: prev.clients.length > 0 ? prev.clients : seed.clients,
    partners: prev.partners.length > 0 ? prev.partners : seed.partners,
    applications:
      prev.applications.length > 0 ? prev.applications : seed.applications,
    teamMembers:
      prev.teamMembers.length > 0 ? prev.teamMembers : seed.teamMembers,
    bots: prev.bots.length > 0 ? prev.bots : seed.bots,
    botSecurity: prev.botSecurity ?? seed.botSecurity,
    botLogs: prev.botLogs.length > 0 ? prev.botLogs : seed.botLogs,
  };
}
