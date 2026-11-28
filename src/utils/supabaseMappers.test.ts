import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyLocalFallbackState,
  isNetworkErrorMessage,
  mapBotLogRowToDomain,
  mapBotSettingsRows,
  mapProjectRowToDomain,
  mapQuoteRowToDomain,
  mapTeamRowToDomain,
  splitClientRows,
  type TechClientRow,
} from './supabaseMappers';
import { createInitialAgencyState } from '../data/seedData';

test('mapQuoteRowToDomain preserves pricing, extras, and audit trail', () => {
  const quote = mapQuoteRowToDomain({
    id: 'q-1',
    code: 'ORC-901',
    server_name: 'Prestige RP',
    client_owner: 'Rodrigo Almeida',
    client_discord: 'rodrigo.prestige',
    service_id: 'discord-setup',
    extras: ['whitelist-tickets', 'urgent-48h'],
    total_price: '175.50',
    min_days: 1,
    max_days: 2,
    is_urgent_48h: true,
    status: 'Aprovado',
    created_by_name: 'Joana Monteiro',
    created_by_role: '⚙️ Diretor Operacional (COO)',
    updated_by_name: 'Henrique Moura',
    created_at: '2026-11-28T10:00:00.000Z',
  });

  assert.equal(quote.totalPrice, 175.5);
  assert.deepEqual(quote.extras, ['whitelist-tickets', 'urgent-48h']);
  assert.equal(quote.createdByName, 'Joana Monteiro');
  assert.equal(quote.createdByRole, '⚙️ Diretor Operacional (COO)');
  assert.equal(quote.updatedByName, 'Henrique Moura');
});

test('mapProjectRowToDomain maps numeric fields and audit fields cleanly', () => {
  const project = mapProjectRowToDomain({
    id: 'p-1',
    code: 'SHK-2410',
    server_name: 'NightCity RP',
    client_owner: 'Beatriz Sousa',
    client_discord: 'bia.nightcity',
    service_id: 'fivem-mlo',
    service_title: 'Mapa / MLO Exclusivo FiveM',
    category: 'Mapas & MLOs',
    extras: ['hud-loading'],
    total_price: '430.00',
    stage: 'qa-resmon',
    technician_role: 'Lead Mapper',
    assignee_name: 'Kael Vance',
    protection_type: 'Cfx.re Escrow',
    warranty_days: 30,
    resmon_ms: '0.01',
    is_urgent_48h: false,
    deadline_iso: '2026-12-05T10:00:00.000Z',
    notes: 'Staging validado',
    created_by_name: 'Diogo Neves',
    created_by_role: '📊 Gestor de Projetos',
    updated_by_name: 'Kael Vance',
    created_at: '2026-11-20T10:00:00.000Z',
  });

  assert.equal(project.totalPrice, 430);
  assert.equal(project.resmonMs, 0.01);
  assert.equal(project.protectionType, 'Cfx.re Escrow');
  assert.equal(project.createdByName, 'Diogo Neves');
  assert.equal(project.updatedByName, 'Kael Vance');
});

test('splitClientRows partitions clients, partners, and partner applications', () => {
  const rows: TechClientRow[] = [
    {
      id: '1',
      record_type: 'client',
      owner_name: 'Rodrigo',
      discord_tag: 'rodrigo',
      server_name: 'Prestige RP',
      email: 'r@prestige.pt',
      total_spent: '910.00',
      orders_count: 2,
      last_order_at: '2026-11-20',
      notes: '',
      partner_category: '',
      partner_tier: '',
      partner_status: '',
      partner_benefit: '',
      partner_contact: '',
      members_count: 0,
      application_pitch: '',
      submitted_at: '',
      application_status: '',
    },
    {
      id: '2',
      record_type: 'partner',
      owner_name: '',
      discord_tag: '',
      server_name: 'Cfx.re / FiveM',
      email: '',
      total_spent: 0,
      orders_count: 0,
      last_order_at: '',
      notes: '',
      partner_category: 'Plataforma',
      partner_tier: 'Oficial Ecossistema',
      partner_status: 'Ativo',
      partner_benefit: 'Escrow',
      partner_contact: 'portal.cfx.re',
      members_count: 0,
      application_pitch: '',
      submitted_at: '',
      application_status: '',
    },
    {
      id: '3',
      record_type: 'application',
      owner_name: '',
      discord_tag: 'ricardo.imp',
      server_name: 'Imperium RP',
      email: '',
      total_spent: 0,
      orders_count: 0,
      last_order_at: '',
      notes: '',
      partner_category: '',
      partner_tier: '',
      partner_status: '',
      partner_benefit: '',
      partner_contact: '',
      members_count: 4200,
      application_pitch: 'Parceria showcase',
      submitted_at: '2026-11-27',
      application_status: 'Pendente',
    },
  ];

  const split = splitClientRows(rows);
  assert.equal(split.clients.length, 1);
  assert.equal(split.clients[0].totalSpent, 910);
  assert.equal(split.partners.length, 1);
  assert.equal(split.partners[0].name, 'Cfx.re / FiveM');
  assert.equal(split.applications.length, 1);
  assert.equal(split.applications[0].membersCount, 4200);
});

test('mapTeamRowToDomain preserves auth_user_id and role', () => {
  const member = mapTeamRowToDomain({
    id: 't-1',
    auth_user_id: 'auth-uuid-123',
    name: 'Henrique Moura',
    email: 'ceo@sharkdesigns.tech',
    discord_handle: 'moura.ceo',
    primary_role: '👑 CEO & Founder',
    department: 'Direção & Gestão',
    specialty: 'Estratégia',
    availability: 'Disponível',
  });

  assert.equal(member.authUserId, 'auth-uuid-123');
  assert.equal(member.primaryRole, '👑 CEO & Founder');
});

test('mapBotSettingsRows maps bot fleet status and global security switches', () => {
  const seed = createInitialAgencyState();
  const mapped = mapBotSettingsRows(
    [
      {
        id: 'global_security',
        setting_type: 'security',
        bot_name: 'Configuração Global',
        purpose: 'Segurança',
        status: 'Online',
        ping_ms: 18,
        uptime_pct: '99.98',
        uptime_display: '24d 04h',
        guilds_count: 148,
        anti_links: false,
        anti_spam: true,
        lockdown_mode: true,
        anti_raid: true,
        auto_tickets: false,
        updated_by_name: 'Tomas Nogueira',
        updated_at: '2026-11-28T12:00:00.000Z',
      },
      {
        id: 'bot-protection',
        setting_type: 'bot',
        bot_name: 'Shark Protection',
        purpose: 'Anti-raid',
        status: 'Offline',
        ping_ms: 0,
        uptime_pct: '99.80',
        uptime_display: '0d 00h',
        guilds_count: 136,
        anti_links: true,
        anti_spam: true,
        lockdown_mode: false,
        anti_raid: true,
        auto_tickets: true,
        updated_by_name: 'Rafael Costa',
        updated_at: '2026-11-28T12:05:00.000Z',
      },
    ],
    seed.bots,
    seed.botSecurity
  );

  assert.equal(mapped.botSecurity.antiLinks, false);
  assert.equal(mapped.botSecurity.lockdownMode, true);
  assert.equal(mapped.botSecurity.autoTickets, false);
  assert.equal(mapped.botSecurity.updatedByName, 'Tomas Nogueira');

  const protBot = mapped.bots.find((b) => b.id === 'bot-protection');
  assert.equal(protBot?.status, 'Offline');
  assert.equal(protBot?.uptimePct, 99.8);
});

test('mapBotLogRowToDomain maps Discord moderation and ticket log fields', () => {
  const log = mapBotLogRowToDomain({
    id: 'log-99',
    bot_id: 'bot-tickets',
    bot_name: 'Shark Tickets',
    category: 'Tickets',
    severity: 'success',
    server_name: 'Prestige RP',
    target_user: 'rodrigo.prestige',
    moderator_name: 'Leonor Azevedo',
    action_title: 'Ticket #TKT-4920 Fechado',
    details: 'Garantia 30 dias anexada',
    created_at: '2026-11-28T11:30:00.000Z',
  });

  assert.equal(log.botName, 'Shark Tickets');
  assert.equal(log.category, 'Tickets');
  assert.equal(log.serverName, 'Prestige RP');
  assert.equal(log.actionTitle, 'Ticket #TKT-4920 Fechado');
});

test('isNetworkErrorMessage detects Failed to fetch and browser network errors', () => {
  assert.equal(isNetworkErrorMessage('TypeError: Failed to fetch'), true);
  assert.equal(isNetworkErrorMessage('NetworkError when attempting to fetch resource'), true);
  assert.equal(isNetworkErrorMessage('relation "tech_quotes" does not exist'), false);
});

test('applyLocalFallbackState populates empty arrays from seed without overwriting existing data', () => {
  const seed = createInitialAgencyState();
  const emptyState = {
    orders: [],
    quotes: [],
    clients: [],
    partners: [],
    applications: [],
    teamMembers: [],
    bots: seed.bots,
    botSecurity: seed.botSecurity,
    botLogs: [],
  };

  const fallback = applyLocalFallbackState(emptyState, seed);
  assert.equal(fallback.orders.length, seed.orders.length);
  assert.equal(fallback.quotes.length, seed.quotes.length);
  assert.equal(fallback.clients.length, seed.clients.length);
  assert.equal(fallback.botLogs.length, seed.botLogs.length);

  // Preserves already loaded custom order
  const customOrders = [seed.orders[0]];
  const preserved = applyLocalFallbackState({ ...emptyState, orders: customOrders }, seed);
  assert.equal(preserved.orders.length, 1);
});
