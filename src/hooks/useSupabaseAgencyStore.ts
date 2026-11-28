import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { createInitialAgencyState } from '../data/seedData';
import type {
  AgencyState,
  AuthenticatedUserProfile,
  BaseServiceId,
  BotLogCategory,
  BotLogEntry,
  BotLogSeverity,
  BotSecuritySettings,
  ExtraId,
  KanbanStageId,
  PartnerApplication,
  ProductionOrder,
  ProtectionType,
  SavedQuote,
  TechnicianRole,
} from '../types/agency';
import { BASE_SERVICES, calculateQuoteTotals } from '../utils/pricing';
import {
  applyLocalFallbackState,
  isNetworkErrorMessage,
  mapBotLogRowToDomain,
  mapBotSettingsRows,
  mapProjectRowToDomain,
  mapQuoteRowToDomain,
  mapTeamRowToDomain,
  splitClientRows,
  type BotLogRow,
  type BotSettingsRow,
  type TechClientRow,
  type TechProjectRow,
  type TechQuoteRow,
  type TechTeamRow,
} from '../utils/supabaseMappers';

const INITIAL_SEED = createInitialAgencyState();
const INITIAL_BOTS = INITIAL_SEED.bots;
const INITIAL_BOT_SECURITY = INITIAL_SEED.botSecurity;
const INITIAL_BOT_LOGS = INITIAL_SEED.botLogs;

const OFFLINE_FALLBACK_NOTICE =
  'Sem ligação ao Supabase (modo offline local ativo). A apresentar dados locais sem novas tentativas automáticas — clica em Sincronizar quando a rede estiver disponível.';

export function useSupabaseAgencyStore(
  supabase: SupabaseClient | null,
  currentUser: AuthenticatedUserProfile | null
) {
  const [state, setState] = useState<AgencyState>({
    orders: [],
    quotes: [],
    clients: [],
    partners: [],
    applications: [],
    teamMembers: [],
    bots: INITIAL_BOTS,
    botSecurity: INITIAL_BOT_SECURITY,
    botLogs: [],
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const authUserId = currentUser?.authUserId ?? null;
  const currentUserRef = useRef<AuthenticatedUserProfile | null>(currentUser);
  currentUserRef.current = currentUser;

  const inFlightRef = useRef<boolean>(false);
  const networkFailedRef = useRef<boolean>(false);
  const channelRef = useRef<RealtimeChannel | null>(null);

  const disconnectRealtimeChannel = useCallback(() => {
    if (supabase && channelRef.current) {
      void supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
  }, [supabase]);

  const activateLocalFallback = useCallback(
    (reasonMessage?: string) => {
      networkFailedRef.current = true;
      disconnectRealtimeChannel();
      setState((prev) =>
        applyLocalFallbackState(prev, createInitialAgencyState())
      );
      setSyncError((prevErr) => prevErr ?? reasonMessage ?? OFFLINE_FALLBACK_NOTICE);
    },
    [disconnectRealtimeChannel]
  );

  const fetchAll = useCallback(
    async (isManualRetry = false) => {
      if (!supabase || !authUserId) return;
      if (inFlightRef.current) return;
      if (networkFailedRef.current && !isManualRetry) return;

      if (isManualRetry) {
        networkFailedRef.current = false;
        setSyncError(null);
      }

      inFlightRef.current = true;
      setIsLoading(true);

      try {
        const [
          quotesRes,
          projectsRes,
          clientsRes,
          teamRes,
          botSettingsRes,
          botLogsRes,
        ] = await Promise.all([
          supabase
            .from('tech_quotes')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('tech_projects')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('tech_clients')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase.from('tech_team').select('*').order('name', { ascending: true }),
          supabase.from('bot_settings').select('*'),
          supabase
            .from('bot_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(40),
        ]);

        const allErrors = [
          quotesRes.error,
          projectsRes.error,
          clientsRes.error,
          teamRes.error,
          botSettingsRes.error,
          botLogsRes.error,
        ].filter((e): e is NonNullable<typeof e> => Boolean(e));

        const networkError = allErrors.find((e) =>
          isNetworkErrorMessage(e.message ?? '')
        );

        if (networkError) {
          activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
          return;
        }

        const firstError = allErrors[0];
        if (firstError) {
          setSyncError(
            `Erro Supabase (${firstError.code ?? 'DB'}): ${firstError.message}. Confirma se executaste o script SQL atualizado em SQL & Cloud.`
          );
        } else {
          setSyncError(null);
        }

        const quotes = quotesRes.error
          ? []
          : ((quotesRes.data ?? []) as TechQuoteRow[]).map(mapQuoteRowToDomain);
        const orders = projectsRes.error
          ? []
          : ((projectsRes.data ?? []) as TechProjectRow[]).map(
              mapProjectRowToDomain
            );
        const { clients, partners, applications } = clientsRes.error
          ? { clients: [], partners: [], applications: [] }
          : splitClientRows((clientsRes.data ?? []) as TechClientRow[]);
        const teamMembers = teamRes.error
          ? []
          : ((teamRes.data ?? []) as TechTeamRow[]).map(mapTeamRowToDomain);

        const { bots, botSecurity } = botSettingsRes.error
          ? { bots: INITIAL_BOTS, botSecurity: INITIAL_BOT_SECURITY }
          : mapBotSettingsRows(
              (botSettingsRes.data ?? []) as BotSettingsRow[],
              INITIAL_BOTS,
              INITIAL_BOT_SECURITY
            );

        const botLogs = botLogsRes.error
          ? INITIAL_BOT_LOGS
          : ((botLogsRes.data ?? []) as BotLogRow[]).map(mapBotLogRowToDomain);

        setState((prev) => {
          const nextState: AgencyState = {
            orders: projectsRes.error ? prev.orders : orders,
            quotes: quotesRes.error ? prev.quotes : quotes,
            clients: clientsRes.error ? prev.clients : clients,
            partners: clientsRes.error ? prev.partners : partners,
            applications: clientsRes.error ? prev.applications : applications,
            teamMembers: teamRes.error ? prev.teamMembers : teamMembers,
            bots,
            botSecurity,
            botLogs,
          };
          return firstError
            ? applyLocalFallbackState(nextState, createInitialAgencyState())
            : nextState;
        });
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Erro ao sincronizar dados com o Supabase.';
        if (isNetworkErrorMessage(message)) {
          activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
        } else {
          activateLocalFallback(message);
        }
      } finally {
        inFlightRef.current = false;
        setIsLoading(false);
      }
    },
    [supabase, authUserId, activateLocalFallback]
  );

  // Ensure authenticated member profile exists in tech_team (runs once per authUserId)
  const syncMemberProfile = useCallback(async () => {
    const activeUser = currentUserRef.current;
    if (!supabase || !activeUser || networkFailedRef.current) return;

    try {
      const { data: existing, error } = await supabase
        .from('tech_team')
        .select('id')
        .eq('auth_user_id', activeUser.authUserId)
        .maybeSingle();

      if (error) {
        if (isNetworkErrorMessage(error.message ?? '')) {
          activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
        }
        return;
      }

      if (!existing) {
        const { error: upsertErr } = await supabase.from('tech_team').upsert(
          {
            auth_user_id: activeUser.authUserId,
            name: activeUser.name,
            email: activeUser.email,
            discord_handle: activeUser.discordHandle,
            primary_role: activeUser.primaryRole,
            department: activeUser.department,
            specialty: 'Membro ativo da equipa Shark Designs',
            availability: 'Disponível',
          },
          { onConflict: 'email' }
        );
        if (upsertErr && isNetworkErrorMessage(upsertErr.message ?? '')) {
          activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (isNetworkErrorMessage(msg)) {
        activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
      }
    }
  }, [supabase, authUserId, activateLocalFallback]);

  // Initial fetch + Realtime subscription (strictly keyed on [supabase, authUserId])
  useEffect(() => {
    if (!supabase || !authUserId) return;

    let cancelled = false;
    networkFailedRef.current = false;

    void syncMemberProfile().then(() => {
      if (!cancelled && !networkFailedRef.current) {
        return fetchAll(false);
      }
      return undefined;
    });

    const channel = supabase
      .channel(`shark-designs-cloud-sync-${authUserId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tech_quotes' },
        () => {
          if (!cancelled && !networkFailedRef.current) void fetchAll(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tech_projects' },
        () => {
          if (!cancelled && !networkFailedRef.current) void fetchAll(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tech_clients' },
        () => {
          if (!cancelled && !networkFailedRef.current) void fetchAll(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tech_team' },
        () => {
          if (!cancelled && !networkFailedRef.current) void fetchAll(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bot_settings' },
        () => {
          if (!cancelled && !networkFailedRef.current) void fetchAll(false);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bot_logs' },
        () => {
          if (!cancelled && !networkFailedRef.current) void fetchAll(false);
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      cancelled = true;
      if (channelRef.current === channel) {
        channelRef.current = null;
      }
      void supabase.removeChannel(channel);
    };
  }, [supabase, authUserId, fetchAll, syncMemberProfile]);

  async function saveQuote(input: {
    serverName: string;
    clientOwner: string;
    clientDiscord: string;
    serviceId: BaseServiceId;
    extras: ExtraId[];
  }): Promise<SavedQuote | null> {
    if (!supabase || !currentUser) return null;
    setIsMutating(true);
    setSyncError(null);

    const calc = calculateQuoteTotals(input.serviceId, input.extras);
    const cleanedExtras = calc.appliedUrgent
      ? input.extras
      : input.extras.filter((e) => e !== 'urgent-48h');
    const code = `ORC-${Math.floor(100 + Math.random() * 899)}`;

    try {
      const { data, error } = await supabase
        .from('tech_quotes')
        .insert({
          code,
          server_name: input.serverName.trim(),
          client_owner: input.clientOwner.trim(),
          client_discord: input.clientDiscord.trim(),
          service_id: input.serviceId,
          extras: cleanedExtras,
          total_price: calc.totalPrice,
          min_days: calc.minDays,
          max_days: calc.maxDays,
          is_urgent_48h: calc.appliedUrgent,
          status: 'Aprovado',
          created_by_id: currentUser.authUserId,
          created_by_name: currentUser.name,
          created_by_role: currentUser.primaryRole,
          updated_by_id: currentUser.authUserId,
          updated_by_name: currentUser.name,
        })
        .select('*')
        .single();

      if (error || !data) {
        setSyncError(error?.message ?? 'Falha ao guardar orçamento no Supabase.');
        return null;
      }

      const mapped = mapQuoteRowToDomain(data as TechQuoteRow);
      setState((prev) => ({
        ...prev,
        quotes: [mapped, ...prev.quotes],
      }));
      return mapped;
    } finally {
      setIsMutating(false);
    }
  }

  async function convertQuoteToOrder(
    quoteId: string
  ): Promise<ProductionOrder | null> {
    if (!supabase || !currentUser) return null;
    const quote = state.quotes.find((q) => q.id === quoteId);
    if (!quote) return null;

    setIsMutating(true);
    setSyncError(null);

    const service =
      BASE_SERVICES.find((s) => s.id === quote.serviceId) ?? BASE_SERVICES[0];
    const code = `SHK-${Math.floor(2400 + Math.random() * 599)}`;
    const defaultRole: TechnicianRole =
      service.category === 'Mapas & MLOs' || service.category === 'Packs Completos'
        ? 'Lead Mapper'
        : 'Lead Bot Developer';
    const defaultAssignee =
      defaultRole === 'Lead Mapper' ? 'Kael Vance' : 'Rafael Costa';

    const deadlineMs = quote.isUrgent48h
      ? Date.now() + 48 * 3600 * 1000
      : Date.now() + quote.maxDays * 24 * 3600 * 1000;

    try {
      const { data: orderData, error: orderErr } = await supabase
        .from('tech_projects')
        .insert({
          code,
          server_name: quote.serverName,
          client_owner: quote.clientOwner,
          client_discord: quote.clientDiscord,
          service_id: quote.serviceId,
          service_title: service.name,
          category: service.category,
          extras: quote.extras,
          total_price: quote.totalPrice,
          stage: 'briefing',
          technician_role: defaultRole,
          assignee_name: defaultAssignee,
          protection_type:
            service.category === 'Mapas & MLOs' ||
            service.category === 'Packs Completos'
              ? 'Cfx.re Escrow'
              : 'Open Source',
          warranty_days: 30,
          resmon_ms: 0.01,
          is_urgent_48h: quote.isUrgent48h,
          deadline_iso: new Date(deadlineMs).toISOString(),
          notes: `Convertido do orçamento ${quote.code} por ${currentUser.name}.`,
          created_by_id: currentUser.authUserId,
          created_by_name: currentUser.name,
          created_by_role: currentUser.primaryRole,
          updated_by_id: currentUser.authUserId,
          updated_by_name: currentUser.name,
        })
        .select('*')
        .single();

      if (orderErr || !orderData) {
        setSyncError(orderErr?.message ?? 'Erro ao criar projeto no Kanban.');
        return null;
      }

      const mappedOrder = mapProjectRowToDomain(orderData as TechProjectRow);

      await supabase
        .from('tech_quotes')
        .update({
          status: 'Convertido',
          converted_order_id: mappedOrder.id,
          updated_by_id: currentUser.authUserId,
          updated_by_name: currentUser.name,
        })
        .eq('id', quote.id);

      // Update or create client in tech_clients
      const existingClient = state.clients.find(
        (c) =>
          c.serverName.toLowerCase() === quote.serverName.toLowerCase() ||
          c.discordTag.toLowerCase() === quote.clientDiscord.toLowerCase()
      );

      if (existingClient) {
        await supabase
          .from('tech_clients')
          .update({
            total_spent:
              Math.round((existingClient.totalSpent + quote.totalPrice) * 100) /
              100,
            orders_count: existingClient.ordersCount + 1,
            last_order_at: new Date().toISOString().slice(0, 10),
            updated_by_id: currentUser.authUserId,
            updated_by_name: currentUser.name,
          })
          .eq('id', existingClient.id);
      } else {
        await supabase.from('tech_clients').insert({
          record_type: 'client',
          owner_name: quote.clientOwner,
          discord_tag: quote.clientDiscord || 'cliente.discord',
          server_name: quote.serverName,
          email: `${quote.serverName.toLowerCase().replace(/[^a-z0-9]/g, '')}@sharkclient.pt`,
          total_spent: quote.totalPrice,
          orders_count: 1,
          last_order_at: new Date().toISOString().slice(0, 10),
          notes: `Registado via conversão ${quote.code}.`,
          created_by_id: currentUser.authUserId,
          created_by_name: currentUser.name,
          updated_by_id: currentUser.authUserId,
          updated_by_name: currentUser.name,
        });
      }

      await fetchAll();
      return mappedOrder;
    } finally {
      setIsMutating(false);
    }
  }

  async function deleteQuote(quoteId: string) {
    if (!supabase) return;
    setState((prev) => ({
      ...prev,
      quotes: prev.quotes.filter((q) => q.id !== quoteId),
    }));
    const { error } = await supabase
      .from('tech_quotes')
      .delete()
      .eq('id', quoteId);
    if (error) {
      if (isNetworkErrorMessage(error.message ?? '')) {
        activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
      } else {
        setSyncError(error.message);
      }
    }
  }

  async function moveOrderStage(orderId: string, nextStage: KanbanStageId) {
    if (!supabase || !currentUser) return;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? { ...o, stage: nextStage, updatedByName: currentUser.name }
          : o
      ),
    }));

    const { error } = await supabase
      .from('tech_projects')
      .update({
        stage: nextStage,
        updated_by_id: currentUser.authUserId,
        updated_by_name: currentUser.name,
      })
      .eq('id', orderId);

    if (error) {
      if (isNetworkErrorMessage(error.message ?? '')) {
        activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
      } else {
        setSyncError(error.message);
      }
    }
  }

  async function createOrder(input: {
    serverName: string;
    clientOwner: string;
    clientDiscord: string;
    serviceId: BaseServiceId;
    technicianRole: TechnicianRole;
    assigneeName: string;
    protectionType: ProtectionType;
    isUrgent48h: boolean;
    notes: string;
  }) {
    if (!supabase || !currentUser) return;
    setIsMutating(true);
    setSyncError(null);

    const service =
      BASE_SERVICES.find((s) => s.id === input.serviceId) ?? BASE_SERVICES[0];
    const extras: ExtraId[] =
      input.isUrgent48h && !service.blocksUrgent48h ? ['urgent-48h'] : [];
    const calc = calculateQuoteTotals(input.serviceId, extras);
    const code = `SHK-${Math.floor(2400 + Math.random() * 599)}`;

    const deadlineMs = calc.appliedUrgent
      ? Date.now() + 48 * 3600 * 1000
      : Date.now() + calc.maxDays * 24 * 3600 * 1000;

    try {
      const { data, error } = await supabase
        .from('tech_projects')
        .insert({
          code,
          server_name: input.serverName.trim(),
          client_owner: input.clientOwner.trim(),
          client_discord: input.clientDiscord.trim(),
          service_id: service.id,
          service_title: service.name,
          category: service.category,
          extras,
          total_price: calc.totalPrice,
          stage: 'briefing',
          technician_role: input.technicianRole,
          assignee_name: input.assigneeName,
          protection_type: input.protectionType,
          warranty_days: 30,
          resmon_ms: 0.01,
          is_urgent_48h: calc.appliedUrgent,
          deadline_iso: new Date(deadlineMs).toISOString(),
          notes: input.notes.trim(),
          created_by_id: currentUser.authUserId,
          created_by_name: currentUser.name,
          created_by_role: currentUser.primaryRole,
          updated_by_id: currentUser.authUserId,
          updated_by_name: currentUser.name,
        })
        .select('*')
        .single();

      if (error || !data) {
        setSyncError(error?.message ?? 'Erro ao criar encomenda no Supabase.');
        return;
      }

      const mapped = mapProjectRowToDomain(data as TechProjectRow);
      setState((prev) => ({
        ...prev,
        orders: [mapped, ...prev.orders],
      }));
    } finally {
      setIsMutating(false);
    }
  }

  async function updateOrderDetails(
    orderId: string,
    patch: Partial<
      Pick<
        ProductionOrder,
        | 'notes'
        | 'protectionType'
        | 'assigneeName'
        | 'technicianRole'
        | 'resmonMs'
      >
    >
  ) {
    if (!supabase || !currentUser) return;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? { ...o, ...patch, updatedByName: currentUser.name }
          : o
      ),
    }));

    const dbPatch: Record<string, unknown> = {
      updated_by_id: currentUser.authUserId,
      updated_by_name: currentUser.name,
    };
    if (patch.notes !== undefined) dbPatch.notes = patch.notes;
    if (patch.protectionType !== undefined)
      dbPatch.protection_type = patch.protectionType;
    if (patch.assigneeName !== undefined)
      dbPatch.assignee_name = patch.assigneeName;
    if (patch.technicianRole !== undefined)
      dbPatch.technician_role = patch.technicianRole;
    if (patch.resmonMs !== undefined) dbPatch.resmon_ms = patch.resmonMs;

    const { error } = await supabase
      .from('tech_projects')
      .update(dbPatch)
      .eq('id', orderId);

    if (error) {
      setSyncError(error.message);
    }
  }

  async function deleteOrder(orderId: string) {
    if (!supabase) return;
    setState((prev) => ({
      ...prev,
      orders: prev.orders.filter((o) => o.id !== orderId),
    }));
    const { error } = await supabase
      .from('tech_projects')
      .delete()
      .eq('id', orderId);
    if (error) {
      if (isNetworkErrorMessage(error.message ?? '')) {
        activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
      } else {
        setSyncError(error.message);
      }
    }
  }

  async function addClient(input: {
    ownerName: string;
    discordTag: string;
    serverName: string;
    email: string;
    totalSpent: number;
    notes: string;
  }) {
    if (!supabase || !currentUser) return;
    const { error } = await supabase.from('tech_clients').insert({
      record_type: 'client',
      owner_name: input.ownerName.trim(),
      discord_tag: input.discordTag.trim(),
      server_name: input.serverName.trim(),
      email: input.email.trim(),
      total_spent: Math.max(0, input.totalSpent),
      orders_count: input.totalSpent > 0 ? 1 : 0,
      last_order_at: new Date().toISOString().slice(0, 10),
      notes: input.notes.trim(),
      created_by_id: currentUser.authUserId,
      created_by_name: currentUser.name,
      updated_by_id: currentUser.authUserId,
      updated_by_name: currentUser.name,
    });
    if (error) {
      setSyncError(error.message);
      return;
    }
    await fetchAll();
  }

  async function addClientSpend(clientId: string, amount: number) {
    if (!supabase || !currentUser) return;
    const target = state.clients.find((c) => c.id === clientId);
    if (!target) return;

    const nextSpent = Math.max(
      0,
      Math.round((target.totalSpent + amount) * 100) / 100
    );
    const nextOrders = amount > 0 ? target.ordersCount + 1 : target.ordersCount;

    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              totalSpent: nextSpent,
              ordersCount: nextOrders,
              lastOrderAt: new Date().toISOString().slice(0, 10),
            }
          : c
      ),
    }));

    const { error } = await supabase
      .from('tech_clients')
      .update({
        total_spent: nextSpent,
        orders_count: nextOrders,
        last_order_at: new Date().toISOString().slice(0, 10),
        updated_by_id: currentUser.authUserId,
        updated_by_name: currentUser.name,
      })
      .eq('id', clientId);

    if (error) {
      if (isNetworkErrorMessage(error.message ?? '')) {
        activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
      } else {
        setSyncError(error.message);
      }
    }
  }

  async function updateApplicationStatus(
    applicationId: string,
    status: PartnerApplication['status']
  ) {
    if (!supabase || !currentUser) return;
    const targetApp = state.applications.find((a) => a.id === applicationId);

    const { error } = await supabase
      .from('tech_clients')
      .update({
        application_status: status,
        updated_by_id: currentUser.authUserId,
        updated_by_name: currentUser.name,
      })
      .eq('id', applicationId);

    if (error) {
      setSyncError(error.message);
      return;
    }

    if (status === 'Aprovada' && targetApp) {
      const exists = state.partners.some(
        (p) => p.name.toLowerCase() === targetApp.applicantServer.toLowerCase()
      );
      if (!exists) {
        await supabase.from('tech_clients').insert({
          record_type: 'partner',
          server_name: targetApp.applicantServer,
          partner_category: `Comunidade RP (${targetApp.membersCount.toLocaleString('pt-PT')} membros)`,
          partner_tier: 'Afiliado',
          partner_status: 'Ativo',
          partner_benefit: targetApp.pitch,
          partner_contact: targetApp.discordTag,
          created_by_id: currentUser.authUserId,
          created_by_name: currentUser.name,
          updated_by_id: currentUser.authUserId,
          updated_by_name: currentUser.name,
        });
      }
    }

    await fetchAll();
  }

  async function addPartnerApplication(input: {
    applicantServer: string;
    discordTag: string;
    membersCount: number;
    pitch: string;
  }) {
    if (!supabase || !currentUser) return;
    const { error } = await supabase.from('tech_clients').insert({
      record_type: 'application',
      server_name: input.applicantServer.trim(),
      discord_tag: input.discordTag.trim(),
      members_count: Math.max(100, input.membersCount),
      application_pitch: input.pitch.trim(),
      submitted_at: new Date().toISOString().slice(0, 10),
      application_status: 'Pendente',
      created_by_id: currentUser.authUserId,
      created_by_name: currentUser.name,
      updated_by_id: currentUser.authUserId,
      updated_by_name: currentUser.name,
    });
    if (error) {
      setSyncError(error.message);
      return;
    }
    await fetchAll();
  }

  async function appendBotLog(entry: {
    botId: string;
    botName: string;
    category: BotLogCategory;
    severity: BotLogSeverity;
    serverName: string;
    targetUser: string;
    actionTitle: string;
    details: string;
  }) {
    if (!supabase || !currentUser) return;
    const optimisticLog: BotLogEntry = {
      id: `local-${Date.now()}`,
      botId: entry.botId,
      botName: entry.botName,
      category: entry.category,
      severity: entry.severity,
      serverName: entry.serverName,
      targetUser: entry.targetUser,
      moderatorName: currentUser.name,
      actionTitle: entry.actionTitle,
      details: entry.details,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      botLogs: [optimisticLog, ...prev.botLogs].slice(0, 40),
    }));

    const { data, error } = await supabase
      .from('bot_logs')
      .insert({
        bot_id: entry.botId,
        bot_name: entry.botName,
        category: entry.category,
        severity: entry.severity,
        server_name: entry.serverName,
        target_user: entry.targetUser,
        moderator_name: currentUser.name,
        action_title: entry.actionTitle,
        details: entry.details,
      })
      .select('*')
      .single();

    if (!error && data) {
      const mapped = mapBotLogRowToDomain(data as BotLogRow);
      setState((prev) => ({
        ...prev,
        botLogs: [
          mapped,
          ...prev.botLogs.filter((l) => l.id !== optimisticLog.id),
        ].slice(0, 40),
      }));
    }
  }

  async function toggleBotStatus(botId: string) {
    const target = state.bots.find((b) => b.id === botId);
    if (!target) return;

    const nextStatus: 'Online' | 'Offline' =
      target.status === 'Online' ? 'Offline' : 'Online';
    const nextPing =
      nextStatus === 'Online'
        ? target.latencyMs > 0
          ? target.latencyMs
          : 19
        : 0;
    const nowIso = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      bots: prev.bots.map((b) =>
        b.id === botId
          ? {
              ...b,
              status: nextStatus,
              latencyMs: nextPing,
              updatedByName: currentUser?.name,
              updatedAt: nowIso,
            }
          : b
      ),
    }));

    if (!supabase || !currentUser) return;

    const { error } = await supabase.from('bot_settings').upsert(
      {
        id: target.id,
        setting_type: 'bot',
        bot_name: target.name,
        purpose: target.purpose,
        status: nextStatus,
        ping_ms: nextPing,
        uptime_pct: target.uptimePct,
        uptime_display: nextStatus === 'Online' ? target.uptimeDisplay : '0d 00h',
        guilds_count: target.guildsCount,
        updated_by_id: currentUser.authUserId,
        updated_by_name: currentUser.name,
      },
      { onConflict: 'id' }
    );

    if (error) {
      if (isNetworkErrorMessage(error.message ?? '')) {
        activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
      } else {
        setSyncError(error.message);
      }
      return;
    }

    await appendBotLog({
      botId: target.id,
      botName: target.name,
      category: 'Comandos',
      severity: nextStatus === 'Online' ? 'success' : 'warning',
      serverName: 'Infraestrutura Studio',
      targetUser: target.name,
      actionTitle: `${target.name} colocado ${nextStatus}`,
      details: `Estado alterado remotamente para ${nextStatus} por ${currentUser.name} (${currentUser.primaryRole}).`,
    });
  }

  async function updateBotSecuritySwitch(
    key: keyof Pick<
      BotSecuritySettings,
      'antiLinks' | 'antiSpam' | 'lockdownMode' | 'antiRaid' | 'autoTickets'
    >,
    value: boolean
  ) {
    if (!supabase || !currentUser) return;
    const nextSecurity: BotSecuritySettings = {
      ...state.botSecurity,
      [key]: value,
      updatedByName: currentUser.name,
      updatedAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      botSecurity: nextSecurity,
    }));

    if (networkFailedRef.current) return;

    const { error } = await supabase.from('bot_settings').upsert(
      {
        id: 'global_security',
        setting_type: 'security',
        bot_name: 'Configuração Global de Segurança',
        purpose: 'Regras remotas sincronizadas em todos os servidores Discord geridos',
        status: 'Online',
        ping_ms: 18,
        uptime_pct: 99.98,
        uptime_display: '24d 04h',
        guilds_count: 148,
        anti_links: nextSecurity.antiLinks,
        anti_spam: nextSecurity.antiSpam,
        lockdown_mode: nextSecurity.lockdownMode,
        anti_raid: nextSecurity.antiRaid,
        auto_tickets: nextSecurity.autoTickets,
        updated_by_id: currentUser.authUserId,
        updated_by_name: currentUser.name,
      },
      { onConflict: 'id' }
    );

    if (error) {
      if (isNetworkErrorMessage(error.message ?? '')) {
        activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
      } else {
        setSyncError(error.message);
      }
      return;
    }

    const labelMap: Record<typeof key, string> = {
      antiLinks: 'Anti-Links',
      antiSpam: 'Anti-Spam',
      lockdownMode: 'Modo Lockdown',
      antiRaid: 'Anti-Raid & Quarentena',
      autoTickets: 'Transcrições & Tickets 24/7',
    };

    const isCriticalLockdown = key === 'lockdownMode' && value;
    await appendBotLog({
      botId: key === 'autoTickets' ? 'bot-tickets' : 'bot-protection',
      botName: key === 'autoTickets' ? 'Shark Tickets' : 'Shark Protection',
      category: key === 'autoTickets' ? 'Tickets' : 'Proteção',
      severity: isCriticalLockdown ? 'critical' : value ? 'success' : 'warning',
      serverName: 'Rede Discord Shark',
      targetUser: labelMap[key],
      actionTitle: `${labelMap[key]} ${value ? 'Ativado' : 'Desativado'} Remotamente`,
      details: `Switch atualizado na tabela bot_settings por ${currentUser.name}.`,
    });
  }

  async function seedCloudDemoData() {
    if (!supabase || !currentUser) return;
    setIsMutating(true);
    setSyncError(null);
    const seed = createInitialAgencyState();

    try {
      // Seed projects if none exist
      if (state.orders.length === 0) {
        await supabase.from('tech_projects').insert(
          seed.orders.map((o) => ({
            code: o.code,
            server_name: o.serverName,
            client_owner: o.clientOwner,
            client_discord: o.clientDiscord,
            service_id: o.serviceId,
            service_title: o.serviceTitle,
            category: o.category,
            extras: o.extras,
            total_price: o.totalPrice,
            stage: o.stage,
            technician_role: o.technicianRole,
            assignee_name: o.assigneeName,
            protection_type: o.protectionType,
            warranty_days: o.warrantyDays,
            resmon_ms: o.resmonMs,
            is_urgent_48h: o.isUrgent48h,
            deadline_iso: o.deadlineIso,
            notes: o.notes,
            created_by_id: currentUser.authUserId,
            created_by_name: currentUser.name,
            created_by_role: currentUser.primaryRole,
            updated_by_id: currentUser.authUserId,
            updated_by_name: currentUser.name,
          }))
        );
      }

      if (state.quotes.length === 0) {
        await supabase.from('tech_quotes').insert(
          seed.quotes.map((q) => ({
            code: q.code,
            server_name: q.serverName,
            client_owner: q.clientOwner,
            client_discord: q.clientDiscord,
            service_id: q.serviceId,
            extras: q.extras,
            total_price: q.totalPrice,
            min_days: q.minDays,
            max_days: q.maxDays,
            is_urgent_48h: q.isUrgent48h,
            status: q.status,
            created_by_id: currentUser.authUserId,
            created_by_name: currentUser.name,
            created_by_role: currentUser.primaryRole,
            updated_by_id: currentUser.authUserId,
            updated_by_name: currentUser.name,
          }))
        );
      }

      if (state.clients.length === 0) {
        await supabase.from('tech_clients').insert([
          ...seed.clients.map((c) => ({
            record_type: 'client',
            owner_name: c.ownerName,
            discord_tag: c.discordTag,
            server_name: c.serverName,
            email: c.email,
            total_spent: c.totalSpent,
            orders_count: c.ordersCount,
            last_order_at: c.lastOrderAt,
            notes: c.notes,
            created_by_id: currentUser.authUserId,
            created_by_name: currentUser.name,
          })),
          ...seed.partners.map((p) => ({
            record_type: 'partner',
            server_name: p.name,
            partner_category: p.category,
            partner_tier: p.tier,
            partner_status: p.status,
            partner_benefit: p.benefit,
            partner_contact: p.contact,
            created_by_id: currentUser.authUserId,
            created_by_name: currentUser.name,
          })),
          ...seed.applications.map((a) => ({
            record_type: 'application',
            server_name: a.applicantServer,
            discord_tag: a.discordTag,
            members_count: a.membersCount,
            application_pitch: a.pitch,
            submitted_at: a.submittedAt,
            application_status: a.status,
            created_by_id: currentUser.authUserId,
            created_by_name: currentUser.name,
          })),
        ]);
      }

      // Seed bot_settings and bot_logs
      await supabase.from('bot_settings').upsert(
        [
          {
            id: 'global_security',
            setting_type: 'security',
            bot_name: 'Configuração Global de Segurança',
            purpose: 'Regras remotas sincronizadas em todos os servidores Discord geridos',
            status: 'Online',
            ping_ms: 18,
            uptime_pct: 99.98,
            uptime_display: '24d 04h',
            guilds_count: 148,
            anti_links: seed.botSecurity.antiLinks,
            anti_spam: seed.botSecurity.antiSpam,
            lockdown_mode: seed.botSecurity.lockdownMode,
            anti_raid: seed.botSecurity.antiRaid,
            auto_tickets: seed.botSecurity.autoTickets,
            updated_by_id: currentUser.authUserId,
            updated_by_name: currentUser.name,
          },
          ...seed.bots.map((b) => ({
            id: b.id,
            setting_type: 'bot',
            bot_name: b.name,
            purpose: b.purpose,
            status: b.status,
            ping_ms: b.latencyMs,
            uptime_pct: b.uptimePct,
            uptime_display: b.uptimeDisplay,
            guilds_count: b.guildsCount,
            updated_by_id: currentUser.authUserId,
            updated_by_name: currentUser.name,
          })),
        ],
        { onConflict: 'id' }
      );

      if (state.botLogs.length === 0) {
        await supabase.from('bot_logs').insert(
          seed.botLogs.map((l) => ({
            bot_id: l.botId,
            bot_name: l.botName,
            category: l.category,
            severity: l.severity,
            server_name: l.serverName,
            target_user: l.targetUser,
            moderator_name: l.moderatorName,
            action_title: l.actionTitle,
            details: l.details,
            created_at: l.createdAt,
          }))
        );
      }

      await fetchAll(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao popular dados na nuvem.';
      if (isNetworkErrorMessage(msg)) {
        activateLocalFallback(OFFLINE_FALLBACK_NOTICE);
      } else {
        setSyncError(msg);
      }
    } finally {
      setIsMutating(false);
    }
  }

  const clearSyncError = useCallback(() => setSyncError(null), []);
  const refreshAll = useCallback(() => fetchAll(true), [fetchAll]);

  return {
    state,
    isLoading,
    isMutating,
    syncError,
    clearSyncError,
    refreshAll,
    saveQuote,
    convertQuoteToOrder,
    deleteQuote,
    moveOrderStage,
    createOrder,
    updateOrderDetails,
    deleteOrder,
    addClient,
    addClientSpend,
    updateApplicationStatus,
    addPartnerApplication,
    toggleBotStatus,
    updateBotSecuritySwitch,
    seedCloudDemoData,
  };
}
