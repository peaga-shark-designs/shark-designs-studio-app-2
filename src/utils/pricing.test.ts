import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_SERVICES,
  EXTRA_OPTIONS,
  calculateQuoteTotals,
  computeDashboardStats,
  computeVipTier,
  formatCountdown,
} from './pricing';
import type { ClientRecord, OfficialBotStatus, ProductionOrder } from '../types/agency';

test('official base services and extras match sharkdesigns.tech pricing table', () => {
  const byId = Object.fromEntries(BASE_SERVICES.map((s) => [s.id, s]));
  assert.equal(byId['discord-setup'].price, 75);
  assert.equal(byId['discord-setup'].minDays, 3);
  assert.equal(byId['discord-setup'].maxDays, 4);

  assert.equal(byId['discord-bot'].price, 50);
  assert.equal(byId['protection-bot'].price, 60);
  assert.equal(byId['fivem-mlo'].price, 350);
  assert.equal(byId['fivem-mlo'].minDays, 15);
  assert.equal(byId['fivem-mlo'].maxDays, 30);

  assert.equal(byId['full-pack'].price, 850);
  assert.equal(byId['full-pack'].minDays, 30);
  assert.equal(byId['full-pack'].maxDays, 60);

  const extrasById = Object.fromEntries(EXTRA_OPTIONS.map((e) => [e.id, e]));
  assert.equal(extrasById['whitelist-tickets'].price, 60);
  assert.equal(extrasById['hud-loading'].price, 80);
  assert.equal(extrasById['branding-animated'].price, 50);
  assert.equal(extrasById['urgent-48h'].percentageMultiplier, 0.3);
});

test('urgent 48h applies +30% surcharge on eligible Discord/Bot quotes', () => {
  const result = calculateQuoteTotals('discord-setup', ['whitelist-tickets', 'urgent-48h']);
  // 75 + 60 = 135; +30% = 40.5 => 175.5
  assert.equal(result.isUrgentBlocked, false);
  assert.equal(result.appliedUrgent, true);
  assert.equal(result.subtotalBeforeUrgent, 135);
  assert.equal(result.urgentSurcharge, 40.5);
  assert.equal(result.totalPrice, 175.5);
  assert.equal(result.minDays, 1);
  assert.equal(result.maxDays, 2);
});

test('urgent 48h is automatically blocked for Mapa/MLO, Pack Completo, and HUD/Loading Screen', () => {
  const mlo = calculateQuoteTotals('fivem-mlo', ['urgent-48h']);
  assert.equal(mlo.isUrgentBlocked, true);
  assert.equal(mlo.appliedUrgent, false);
  assert.equal(mlo.urgentSurcharge, 0);
  assert.equal(mlo.totalPrice, 350);
  assert.equal(mlo.minDays, 15);
  assert.equal(mlo.maxDays, 30);

  const pack = calculateQuoteTotals('full-pack', ['urgent-48h', 'branding-animated']);
  assert.equal(pack.isUrgentBlocked, true);
  assert.equal(pack.appliedUrgent, false);
  assert.equal(pack.totalPrice, 900);
  assert.equal(pack.minDays, 32);
  assert.equal(pack.maxDays, 63);

  const hud = calculateQuoteTotals('discord-bot', ['hud-loading', 'urgent-48h']);
  assert.equal(hud.isUrgentBlocked, true);
  assert.equal(hud.appliedUrgent, false);
  assert.equal(hud.totalPrice, 130);
  assert.equal(hud.minDays, 5);
  assert.equal(hud.maxDays, 8);
});

test('VIP tier calculation follows exact spend thresholds', () => {
  assert.equal(computeVipTier(0).id, 'lead');
  assert.equal(computeVipTier(50).id, 'verified');
  assert.equal(computeVipTier(79.99).id, 'verified');
  assert.equal(computeVipTier(80).id, 'silver');
  assert.equal(computeVipTier(199).id, 'silver');
  assert.equal(computeVipTier(200).id, 'gold');
  assert.equal(computeVipTier(499).id, 'gold');
  assert.equal(computeVipTier(500).id, 'diamond');
  assert.equal(computeVipTier(1200).id, 'diamond');
});

test('countdown formatting handles upcoming and expired deadlines', () => {
  const now = new Date('2026-11-28T10:00:00.000Z').getTime();
  const in10h = new Date('2026-11-28T20:15:30.000Z').getTime();
  const cd = formatCountdown(new Date(in10h).toISOString(), now);
  assert.equal(cd.expired, false);
  assert.equal(cd.formatted, '10h 15m 30s');
  assert.equal(cd.urgencyLevel, 'critical');

  const past = new Date('2026-11-28T09:00:00.000Z').toISOString();
  const expired = formatCountdown(past, now);
  assert.equal(expired.expired, true);
  assert.equal(expired.formatted, '00h 00m 00s');
});

test('dashboard stats aggregate revenue, production count, bots/servers, and resmon', () => {
  const orders: ProductionOrder[] = [
    {
      id: '1',
      code: 'SHK-101',
      serverName: 'Prestige RP',
      clientOwner: 'Tiago',
      clientDiscord: 'tiago#0001',
      serviceId: 'full-pack',
      serviceTitle: 'Pack Completo',
      category: 'Packs Completos',
      extras: [],
      totalPrice: 850,
      stage: 'development',
      technicianRole: 'Lead Mapper',
      assigneeName: 'Kael',
      protectionType: 'Cfx.re Escrow',
      warrantyDays: 30,
      resmonMs: 0.01,
      isUrgent48h: false,
      deadlineIso: '2026-12-20T10:00:00.000Z',
      createdAt: '2026-11-20T10:00:00.000Z',
      notes: '',
    },
    {
      id: '2',
      code: 'SHK-102',
      serverName: 'Atlantis RP',
      clientOwner: 'Miguel',
      clientDiscord: 'miguel',
      serviceId: 'discord-setup',
      serviceTitle: 'Setup Discord',
      category: 'Setups Discord',
      extras: [],
      totalPrice: 75,
      stage: 'delivered',
      technicianRole: 'Lead Bot Developer',
      assigneeName: 'Rafa',
      protectionType: 'Open Source',
      warrantyDays: 30,
      resmonMs: 0.01,
      isUrgent48h: false,
      deadlineIso: '2026-11-29T10:00:00.000Z',
      createdAt: '2026-11-18T10:00:00.000Z',
      notes: '',
    },
  ];
  const clients: ClientRecord[] = [
    {
      id: 'c1',
      ownerName: 'Tiago',
      discordTag: 'tiago',
      serverName: 'Prestige RP',
      email: 'tiago@prestige.pt',
      totalSpent: 850,
      ordersCount: 1,
      lastOrderAt: '2026-11-20',
      notes: '',
    },
  ];
  const bots: OfficialBotStatus[] = [
    {
      id: 'b1',
      name: 'Shark Designs',
      purpose: 'Core',
      status: 'Online',
      latencyMs: 18,
      uptimePct: 99.98,
      uptimeDisplay: '18d 14h',
      guildsCount: 42,
    },
  ];

  const stats = computeDashboardStats(orders, clients, bots);
  assert.equal(stats.monthlyRevenue, 925);
  assert.equal(stats.ordersInProduction, 1);
  assert.equal(stats.activeBotsAndServers, 3); // 1 online bot + 2 unique servers
  assert.equal(stats.avgResmonMs, 0.01);
});
