export type ModuleId =
  | 'dashboard'
  | 'quotes'
  | 'kanban'
  | 'bots'
  | 'clients'
  | 'team'
  | 'copilot';

export type BaseServiceId =
  | 'discord-setup'
  | 'discord-bot'
  | 'protection-bot'
  | 'fivem-mlo'
  | 'full-pack';

export type ExtraId =
  | 'whitelist-tickets'
  | 'hud-loading'
  | 'branding-animated'
  | 'urgent-48h';

export type RevenueCategory =
  | 'Mapas & MLOs'
  | 'Bots Personalizados'
  | 'Setups Discord'
  | 'Packs Completos';

export interface ServiceOption {
  id: BaseServiceId;
  name: string;
  shortName: string;
  category: RevenueCategory;
  price: number;
  minDays: number;
  maxDays: number;
  blocksUrgent48h: boolean;
  description: string;
}

export interface ExtraOption {
  id: ExtraId;
  name: string;
  price: number;
  percentageMultiplier?: number;
  minDaysAdd: number;
  maxDaysAdd: number;
  blocksUrgent48h: boolean;
  description: string;
}

export type KanbanStageId =
  | 'briefing'
  | 'development'
  | 'qa-resmon'
  | 'live-demo'
  | 'delivered';

export type ProtectionType = 'Cfx.re Escrow' | 'Open Source';

export type TechnicianRole =
  | 'Lead Mapper'
  | 'Lead Bot Developer'
  | 'FiveM Scripter'
  | 'Senior UI/UX Designer';

export interface ProductionOrder {
  id: string;
  code: string;
  serverName: string;
  clientOwner: string;
  clientDiscord: string;
  serviceId: BaseServiceId;
  serviceTitle: string;
  category: RevenueCategory;
  extras: ExtraId[];
  totalPrice: number;
  stage: KanbanStageId;
  technicianRole: TechnicianRole;
  assigneeName: string;
  protectionType: ProtectionType;
  warrantyDays: number;
  resmonMs: number;
  isUrgent48h: boolean;
  deadlineIso: string;
  createdAt: string;
  notes: string;
  createdByName?: string;
  createdByRole?: string;
  updatedByName?: string;
}

export interface SavedQuote {
  id: string;
  code: string;
  serverName: string;
  clientOwner: string;
  clientDiscord: string;
  serviceId: BaseServiceId;
  extras: ExtraId[];
  totalPrice: number;
  minDays: number;
  maxDays: number;
  isUrgent48h: boolean;
  status: 'Rascunho' | 'Enviado' | 'Aprovado' | 'Convertido';
  createdAt: string;
  convertedOrderId?: string;
  createdByName?: string;
  createdByRole?: string;
  updatedByName?: string;
}

export type VipTierId = 'verified' | 'silver' | 'gold' | 'diamond' | 'lead';

export interface VipTierInfo {
  id: VipTierId;
  label: string;
  badgeSymbol: string;
  minSpend: number;
  discordRoleName: string;
}

export interface ClientRecord {
  id: string;
  ownerName: string;
  discordTag: string;
  serverName: string;
  email: string;
  totalSpent: number;
  ordersCount: number;
  lastOrderAt: string;
  notes: string;
}

export interface PartnerRecord {
  id: string;
  name: string;
  category: string;
  tier: 'Oficial Ecossistema' | 'Afiliado' | 'Tecnológico';
  status: 'Ativo' | 'Em Renovação';
  benefit: string;
  contact: string;
}

export interface PartnerApplication {
  id: string;
  applicantServer: string;
  discordTag: string;
  membersCount: number;
  pitch: string;
  submittedAt: string;
  status: 'Pendente' | 'Aprovada' | 'Recusada';
}

export type DiscordRoleDepartment =
  | 'Direção & Gestão'
  | 'Engenharia & Desenvolvimento'
  | 'Design, Mapas & Vídeo'
  | 'QA, Moderação & Suporte'
  | 'Comunidade, VIP & Parceiros';

export interface DiscordRoleDefinition {
  id: number;
  name: string;
  department: DiscordRoleDepartment;
  permissionsSummary: string;
  colorHex: string;
}

export interface TeamMember {
  id: string;
  authUserId?: string | null;
  name: string;
  email?: string;
  discordHandle: string;
  primaryRole: string;
  department: DiscordRoleDepartment;
  specialty: string;
  availability: 'Disponível' | 'Em Produção' | 'Em Testes QA';
}

export interface AuthenticatedUserProfile {
  authUserId: string;
  email: string;
  name: string;
  discordHandle: string;
  primaryRole: string;
  department: DiscordRoleDepartment;
}

export interface OfficialBotStatus {
  id: string;
  name: string;
  purpose: string;
  status: 'Online' | 'Offline';
  latencyMs: number;
  uptimePct: number;
  uptimeDisplay: string;
  guildsCount: number;
  updatedByName?: string;
  updatedAt?: string;
}

export interface BotSecuritySettings {
  id: string;
  antiLinks: boolean;
  antiSpam: boolean;
  lockdownMode: boolean;
  antiRaid: boolean;
  autoTickets: boolean;
  updatedByName?: string;
  updatedAt?: string;
}

export type BotLogCategory = 'Moderação' | 'Tickets' | 'Proteção' | 'Comandos';
export type BotLogSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface BotLogEntry {
  id: string;
  botId: string;
  botName: string;
  category: BotLogCategory;
  severity: BotLogSeverity;
  serverName: string;
  targetUser: string;
  moderatorName: string;
  actionTitle: string;
  details: string;
  createdAt: string;
}

export interface AgencyState {
  orders: ProductionOrder[];
  quotes: SavedQuote[];
  clients: ClientRecord[];
  partners: PartnerRecord[];
  applications: PartnerApplication[];
  teamMembers: TeamMember[];
  bots: OfficialBotStatus[];
  botSecurity: BotSecuritySettings;
  botLogs: BotLogEntry[];
}
