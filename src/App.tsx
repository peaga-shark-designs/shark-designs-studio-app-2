import { useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AlertCircle, Database, Loader2, Sparkles } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { DashboardView } from './components/DashboardView';
import { QuoteSimulatorView } from './components/QuoteSimulatorView';
import { KanbanBoardView } from './components/KanbanBoardView';
import { ClientsVipView } from './components/ClientsVipView';
import { TeamRolesView } from './components/TeamRolesView';
import { AiCopilotView } from './components/AiCopilotView';
import { AuthGateView } from './components/AuthGateView';
import { BotControlView } from './components/BotControlView';
import { SupabaseSetupModal } from './components/SupabaseSetupModal';
import { useSupabaseAgencyStore } from './hooks/useSupabaseAgencyStore';
import { getSupabaseClient } from './lib/supabase';
import type {
  AuthenticatedUserProfile,
  DiscordRoleDepartment,
  ModuleId,
} from './types/agency';

function extractUserProfile(session: Session | null): AuthenticatedUserProfile | null {
  if (!session?.user) return null;
  const meta = (session.user.user_metadata ?? {}) as Record<string, unknown>;
  const email = session.user.email ?? 'equipa@sharkdesigns.tech';
  const fallbackName = email.split('@')[0] || 'Membro Equipa';
  return {
    authUserId: session.user.id,
    email,
    name:
      typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim()
        : fallbackName,
    discordHandle:
      typeof meta.discord_handle === 'string' && meta.discord_handle.trim()
        ? meta.discord_handle.trim()
        : fallbackName,
    primaryRole:
      typeof meta.primary_role === 'string' && meta.primary_role.trim()
        ? meta.primary_role.trim()
        : '📊 Gestor de Projetos',
    department:
      (meta.department as DiscordRoleDepartment) || 'Direção & Gestão',
  };
}

export default function App() {
  const [configVersion, setConfigVersion] = useState(0);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const supabase = getSupabaseClient();

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      setAuthReady(true);
      return;
    }

    let mounted = true;
    setAuthReady(false);

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession((prev) =>
          prev?.access_token === data.session?.access_token &&
          prev?.user?.id === data.session?.user?.id
            ? prev
            : (data.session ?? null)
        );
        setAuthReady(true);
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession((prev) =>
        prev?.access_token === nextSession?.access_token &&
        prev?.user?.id === nextSession?.user?.id
          ? prev
          : (nextSession ?? null)
      );
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, configVersion]);

  const userId = session?.user?.id ?? null;
  const userEmail = session?.user?.email ?? null;
  const userMetaFullName = session?.user?.user_metadata?.full_name as
    | string
    | undefined;
  const userMetaDiscord = session?.user?.user_metadata?.discord_handle as
    | string
    | undefined;
  const userMetaRole = session?.user?.user_metadata?.primary_role as
    | string
    | undefined;
  const userMetaDepartment = session?.user?.user_metadata?.department as
    | string
    | undefined;

  const currentUser = useMemo(
    () => extractUserProfile(session),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      userId,
      userEmail,
      userMetaFullName,
      userMetaDiscord,
      userMetaRole,
      userMetaDepartment,
    ]
  );

  const {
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
  } = useSupabaseAgencyStore(supabase, currentUser);

  // 1. No Supabase URL/Key configured -> Show connection screen
  if (!supabase) {
    return (
      <SupabaseSetupModal
        onConnected={() => setConfigVersion((v) => v + 1)}
      />
    );
  }

  // 2. Waiting for session hydration
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#050508] text-slate-200 flex items-center justify-center gap-3">
        <Loader2 className="h-5 w-5 animate-spin text-[#00E5FF]" />
        <span className="text-sm">A verificar sessão Supabase...</span>
      </div>
    );
  }

  // 3. Not signed in -> Show Dark Mode Cyan Auth Gate
  if (!currentUser) {
    return (
      <>
        <AuthGateView
          supabase={supabase}
          onOpenSetupModal={() => setShowSetupModal(true)}
        />
        {showSetupModal && (
          <SupabaseSetupModal
            isModal
            onClose={() => setShowSetupModal(false)}
            onConnected={() => {
              setShowSetupModal(false);
              setConfigVersion((v) => v + 1);
            }}
          />
        )}
      </>
    );
  }

  const ordersInProduction = state.orders.filter(
    (o) => o.stage !== 'delivered'
  ).length;
  const pendingApplications = state.applications.filter(
    (a) => a.status === 'Pendente'
  ).length;
  const isCloudEmpty =
    !isLoading &&
    !syncError &&
    state.orders.length === 0 &&
    state.quotes.length === 0 &&
    state.clients.length === 0;

  async function handleSignOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  }

  return (
    <div className="min-h-screen bg-[#050508] text-slate-100 flex">
      {/* Subtle futuristic ambient glow in top-right canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 right-0 h-[420px] w-[520px] rounded-full bg-[#00E5FF]/[0.05] blur-[140px]" />
        <div className="absolute bottom-0 left-1/4 h-[340px] w-[440px] rounded-full bg-[#2563EB]/[0.05] blur-[150px]" />
      </div>

      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        bots={state.bots}
        onToggleBotStatus={toggleBotStatus}
        ordersInProduction={ordersInProduction}
        pendingApplications={pendingApplications}
        currentUser={currentUser}
        onSignOut={() => void handleSignOut()}
      />

      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <TopHeader
          activeModule={activeModule}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickNewQuote={() => setActiveModule('quotes')}
          onOpenSqlSetup={() => setShowSetupModal(true)}
          onRefreshCloud={() => void refreshAll()}
          isSyncing={isLoading || isMutating}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1600px] w-full mx-auto space-y-5">
          {syncError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{syncError}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void refreshAll()}
                  className="rounded-lg border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-1.5 font-medium text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#050508] transition-colors"
                >
                  Tentar Novamente
                </button>
                <button
                  type="button"
                  onClick={() => setShowSetupModal(true)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white hover:border-[#00E5FF]"
                >
                  Ver Script SQL
                </button>
                <button
                  type="button"
                  onClick={clearSyncError}
                  className="text-slate-300 hover:text-white px-2 py-1"
                >
                  Fechar
                </button>
              </div>
            </div>
          )}

          {isCloudEmpty && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#00E5FF]/30 bg-[#00E5FF]/[0.07] px-5 py-4">
              <div className="flex items-center gap-3">
                <Database className="h-5 w-5 text-[#00E5FF] shrink-0" />
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Base de dados Supabase ligada e vazia
                  </h2>
                  <p className="text-xs text-slate-300">
                    Podes carregar imediatamente os servidores de demonstração (Prestige RP, Atlantis RP, NightCity RP, Street Kings RP, Vanguard RP) para a nuvem.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void seedCloudDemoData()}
                disabled={isMutating}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#33ECFF] disabled:opacity-60 whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Popular Dados Iniciais na Cloud</span>
              </button>
            </div>
          )}

          {activeModule === 'dashboard' && (
            <DashboardView
              orders={state.orders}
              clients={state.clients}
              bots={state.bots}
              onNavigateModule={setActiveModule}
            />
          )}

          {activeModule === 'quotes' && (
            <QuoteSimulatorView
              quotes={state.quotes}
              onSaveQuote={saveQuote}
              onConvertQuoteToOrder={convertQuoteToOrder}
              onDeleteQuote={deleteQuote}
              onNavigateModule={setActiveModule}
            />
          )}

          {activeModule === 'kanban' && (
            <KanbanBoardView
              orders={state.orders}
              onMoveStage={(id, stage) => void moveOrderStage(id, stage)}
              onCreateOrder={(input) => void createOrder(input)}
              onUpdateOrder={(id, patch) => void updateOrderDetails(id, patch)}
              onDeleteOrder={(id) => void deleteOrder(id)}
            />
          )}

          {activeModule === 'bots' && (
            <BotControlView
              bots={state.bots}
              botSecurity={state.botSecurity}
              botLogs={state.botLogs}
              onToggleBotStatus={toggleBotStatus}
              onToggleSecuritySwitch={updateBotSecuritySwitch}
              onRefreshLogs={refreshAll}
              isSyncing={isLoading || isMutating}
            />
          )}

          {activeModule === 'clients' && (
            <ClientsVipView
              clients={state.clients}
              partners={state.partners}
              applications={state.applications}
              onAddClient={(input) => void addClient(input)}
              onAddClientSpend={(id, amount) => void addClientSpend(id, amount)}
              onUpdateApplicationStatus={(id, status) =>
                void updateApplicationStatus(id, status)
              }
              onAddPartnerApplication={(input) =>
                void addPartnerApplication(input)
              }
            />
          )}

          {activeModule === 'team' && (
            <TeamRolesView
              teamMembers={state.teamMembers}
              orders={state.orders}
            />
          )}

          {activeModule === 'copilot' && (
            <AiCopilotView
              orders={state.orders}
              accessToken={session?.access_token}
            />
          )}
        </main>
      </div>

      {showSetupModal && (
        <SupabaseSetupModal
          isModal
          onClose={() => setShowSetupModal(false)}
          onConnected={() => {
            setShowSetupModal(false);
            setConfigVersion((v) => v + 1);
          }}
        />
      )}
    </div>
  );
}
