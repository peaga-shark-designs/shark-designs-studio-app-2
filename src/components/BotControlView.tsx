import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Link2Off,
  Lock,
  MessageSquareWarning,
  RefreshCw,
  ScrollText,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {
  BotLogCategory,
  BotLogEntry,
  BotSecuritySettings,
  OfficialBotStatus,
} from '../types/agency';

type SecuritySwitchKey = keyof Pick<
  BotSecuritySettings,
  'antiLinks' | 'antiSpam' | 'lockdownMode' | 'antiRaid' | 'autoTickets'
>;

interface BotControlViewProps {
  bots: OfficialBotStatus[];
  botSecurity: BotSecuritySettings;
  botLogs: BotLogEntry[];
  onToggleBotStatus: (botId: string) => void | Promise<void>;
  onToggleSecuritySwitch: (
    key: SecuritySwitchKey,
    nextValue: boolean
  ) => void | Promise<void>;
  onRefreshLogs: () => void | Promise<void>;
  isSyncing: boolean;
}

const SECURITY_CONTROLS: {
  key: SecuritySwitchKey;
  title: string;
  dbColumn: string;
  description: string;
  icon: typeof ShieldCheck;
  criticalWhenOn?: boolean;
}[] = [
  {
    key: 'antiLinks',
    title: 'Anti-Links',
    dbColumn: 'anti_links',
    description:
      'Bloqueia convites discord.gg, URLs suspeitos e links de phishing não autorizados nos canais públicos.',
    icon: Link2Off,
  },
  {
    key: 'antiSpam',
    title: 'Anti-Spam',
    dbColumn: 'anti_spam',
    description:
      'Deteta rajadas de mensagens repetidas, flood e menções em massa aplicando timeout automático.',
    icon: MessageSquareWarning,
  },
  {
    key: 'lockdownMode',
    title: 'Modo Lockdown',
    dbColumn: 'lockdown_mode',
    description:
      'Bloqueia o envio de mensagens em canais públicos e suspende novas entradas em caso de ataque ativo.',
    icon: Lock,
    criticalWhenOn: true,
  },
  {
    key: 'antiRaid',
    title: 'Anti-Raid & Quarentena',
    dbColumn: 'anti_raid',
    description:
      'Coloca contas recém-criadas em quarentena preventiva quando deteta picos anormais de entrada.',
    icon: ShieldAlert,
  },
  {
    key: 'autoTickets',
    title: 'Tickets & Transcrições 24/7',
    dbColumn: 'auto_tickets',
    description:
      'Gera transcrições HTML e anexa a garantia técnica de 30 dias automaticamente no fecho de tickets.',
    icon: Ticket,
  },
];

const LOG_FILTERS: ('Todos' | BotLogCategory)[] = [
  'Todos',
  'Moderação',
  'Tickets',
  'Proteção',
  'Comandos',
];

function formatLogTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Agora';
  return date.toLocaleString('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function BotControlView({
  bots,
  botSecurity,
  botLogs,
  onToggleBotStatus,
  onToggleSecuritySwitch,
  onRefreshLogs,
  isSyncing,
}: BotControlViewProps) {
  const [logCategory, setLogCategory] = useState<'Todos' | BotLogCategory>(
    'Todos'
  );
  const [logSearch, setLogSearch] = useState('');

  const onlineBots = bots.filter((b) => b.status === 'Online');
  const avgPing =
    onlineBots.length > 0
      ? Math.round(
          onlineBots.reduce((acc, b) => acc + b.latencyMs, 0) / onlineBots.length
        )
      : 0;
  const avgUptime =
    bots.length > 0
      ? (
          bots.reduce((acc, b) => acc + b.uptimePct, 0) / bots.length
        ).toFixed(2)
      : '99.95';

  const filteredLogs = useMemo(() => {
    const query = logSearch.trim().toLowerCase();
    return botLogs.filter((entry) => {
      if (logCategory !== 'Todos' && entry.category !== logCategory) {
        return false;
      }
      if (!query) return true;
      return (
        entry.botName.toLowerCase().includes(query) ||
        entry.serverName.toLowerCase().includes(query) ||
        entry.targetUser.toLowerCase().includes(query) ||
        entry.actionTitle.toLowerCase().includes(query) ||
        entry.details.toLowerCase().includes(query)
      );
    });
  }, [botLogs, logCategory, logSearch]);

  return (
    <div className="space-y-6">
      {/* Fleet Summary Strip */}
      <section aria-label="Resumo operacional dos bots">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Bots Oficiais Ativos
              </span>
              <Bot className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            </div>
            <div className="mt-2.5 font-mono-tabular text-2xl font-bold text-white">
              {onlineBots.length} / {bots.length}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              {onlineBots.length === bots.length
                ? 'Todos os serviços Discord operacionais'
                : `${bots.length - onlineBots.length} bot(s) em estado Offline`}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Ping Médio Discord API
              </span>
              <Activity className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            </div>
            <div className="mt-2.5 font-mono-tabular text-2xl font-bold text-[#00E5FF]">
              {onlineBots.length > 0 ? `${avgPing} ms` : 'Offline'}
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Gateway WebSocket v10 sincronizado
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Uptime Médio da Frota
              </span>
              <Clock className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            </div>
            <div className="mt-2.5 font-mono-tabular text-2xl font-bold text-emerald-400">
              {avgUptime}%
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Monitorização contínua 24/7
            </div>
          </div>

          <div
            className={`rounded-2xl border backdrop-blur-xl p-5 transition-colors ${
              botSecurity.lockdownMode
                ? 'border-rose-500/50 bg-rose-500/10'
                : 'border-white/10 bg-white/[0.04]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Estado de Defesa Global
              </span>
              {botSecurity.lockdownMode ? (
                <AlertTriangle
                  className="h-4 w-4 text-rose-400"
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck
                  className="h-4 w-4 text-[#00E5FF]"
                  aria-hidden="true"
                />
              )}
            </div>
            <div
              className={`mt-2.5 font-display text-xl font-bold ${
                botSecurity.lockdownMode ? 'text-rose-300' : 'text-white'
              }`}
            >
              {botSecurity.lockdownMode ? 'LOCKDOWN ATIVO' : 'Proteção Normal'}
            </div>
            <div className="mt-1 text-xs text-slate-400 truncate">
              {botSecurity.updatedByName
                ? `Atualizado por ${botSecurity.updatedByName}`
                : 'Sincronizado com bot_settings'}
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: 5 Official Bots Fleet */}
      <section aria-label="Estado dos 5 Bots Oficiais" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              1. Frota de Bots Oficiais (Estado, Ping &amp; Uptime)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Controlo remoto do estado Online / Offline guardado diretamente na
              tabela <span className="font-mono-tabular text-[#00E5FF]">bot_settings</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {bots.map((bot) => {
            const isOnline = bot.status === 'Online';
            return (
              <article
                key={bot.id}
                className={`rounded-2xl border backdrop-blur-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isOnline
                    ? 'border-white/10 bg-white/[0.04] hover:border-[#00E5FF]/35'
                    : 'border-amber-500/30 bg-amber-500/[0.04]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {isOnline ? (
                        <Wifi
                          className="h-4 w-4 shrink-0 text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <WifiOff
                          className="h-4 w-4 shrink-0 text-rose-400"
                          aria-hidden="true"
                        />
                      )}
                      <h3 className="font-display text-sm font-bold text-white truncate">
                        {bot.name}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                      {bot.purpose}
                    </p>
                  </div>

                  {/* Online / Offline Switch */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isOnline}
                    aria-label={`Alternar estado Online ou Offline de ${bot.name}`}
                    onClick={() => void onToggleBotStatus(bot.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] ${
                      isOnline
                        ? 'border-emerald-400/40 bg-emerald-500/25'
                        : 'border-white/15 bg-white/10'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-sm transition-transform ${
                        isOnline
                          ? 'translate-x-6 bg-emerald-400'
                          : 'translate-x-1 bg-slate-400'
                      }`}
                    />
                  </button>
                </div>

                {/* Telemetry Grid: Status, Ping, Uptime, Servers */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10">
                  <div className="rounded-lg bg-[#050508]/60 border border-white/[0.06] px-2.5 py-2">
                    <div className="text-[10px] text-slate-400">Estado</div>
                    <div
                      className={`mt-0.5 text-xs font-semibold ${
                        isOnline ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {bot.status}
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#050508]/60 border border-white/[0.06] px-2.5 py-2">
                    <div className="text-[10px] text-slate-400">Ping</div>
                    <div className="mt-0.5 font-mono-tabular text-xs font-semibold text-[#00E5FF]">
                      {isOnline ? `${bot.latencyMs} ms` : '—'}
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#050508]/60 border border-white/[0.06] px-2.5 py-2">
                    <div className="text-[10px] text-slate-400">Uptime</div>
                    <div className="mt-0.5 font-mono-tabular text-xs font-semibold text-white">
                      {bot.uptimePct.toFixed(2)}%
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                    <Server className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    <span>{bot.guildsCount} servidores</span>
                  </span>
                  <span className="font-mono-tabular text-slate-300">
                    Sessão: {isOnline ? bot.uptimeDisplay : 'Desligado'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Remote Security Controls (bot_settings) */}
      <section
        aria-label="Controlos remotos de segurança na tabela bot_settings"
        className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              2. Segurança Remota &amp; Interruptores (<span className="font-mono-tabular text-[#00E5FF]">bot_settings</span>)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Cada alteração é gravada em tempo real no Supabase e aplicada pelo{' '}
              <span className="text-slate-200 font-medium">Shark Protection</span> e{' '}
              <span className="text-slate-200 font-medium">Shark Moderation</span>
            </p>
          </div>
          {botSecurity.updatedByName && (
            <span className="rounded-md border border-white/10 bg-[#050508]/70 px-3 py-1.5 text-[11px] text-slate-300">
              Último operador: <strong className="text-white">{botSecurity.updatedByName}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {SECURITY_CONTROLS.map((ctrl) => {
            const Icon = ctrl.icon;
            const enabled = botSecurity[ctrl.key];
            const isCriticalActive = Boolean(ctrl.criticalWhenOn && enabled);

            return (
              <div
                key={ctrl.key}
                className={`rounded-xl border p-4 flex items-start justify-between gap-4 transition-colors ${
                  isCriticalActive
                    ? 'border-rose-500/50 bg-rose-500/10'
                    : enabled
                      ? 'border-[#00E5FF]/25 bg-[#00E5FF]/[0.04]'
                      : 'border-white/10 bg-[#050508]/60'
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isCriticalActive
                          ? 'text-rose-400'
                          : enabled
                            ? 'text-[#00E5FF]'
                            : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-white">
                      {ctrl.title}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {ctrl.description}
                  </p>
                  <div className="pt-1 flex items-center gap-2 text-[11px]">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono-tabular font-medium ${
                        isCriticalActive
                          ? 'bg-rose-500/20 text-rose-300'
                          : enabled
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {enabled ? 'Ativo' : 'Desativado'}
                    </span>
                    <span className="font-mono-tabular text-slate-500">
                      {ctrl.dbColumn}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={`Alternar ${ctrl.title}`}
                  onClick={() => void onToggleSecuritySwitch(ctrl.key, !enabled)}
                  className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] ${
                    isCriticalActive
                      ? 'border-rose-400/50 bg-rose-500/35'
                      : enabled
                        ? 'border-[#00E5FF]/50 bg-[#00E5FF]/25'
                        : 'border-white/15 bg-white/10'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-sm transition-transform ${
                      enabled
                        ? isCriticalActive
                          ? 'translate-x-6 bg-rose-400'
                          : 'translate-x-6 bg-[#00E5FF]'
                        : 'translate-x-1 bg-slate-400'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Recent Moderation & Ticket Logs (bot_logs) */}
      <section
        aria-label="Últimos logs de moderação e tickets"
        className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <ScrollText className="h-5 w-5 text-[#00E5FF]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                3. Últimos Logs de Moderação &amp; Tickets Discord
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Auditoria recente registada pelos 5 bots na tabela{' '}
                <span className="font-mono-tabular text-[#00E5FF]">bot_logs</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void onRefreshLogs()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#00E5FF]/40 hover:text-[#00E5FF] transition-colors"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin text-[#00E5FF]' : ''}`}
            />
            <span>Atualizar Logs</span>
          </button>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filtrar logs por categoria"
            className="flex flex-wrap items-center gap-1.5"
          >
            {LOG_FILTERS.map((cat) => {
              const active = logCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setLogCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#00E5FF] text-[#050508] font-semibold'
                      : 'border border-white/10 bg-white/[0.03] text-slate-300 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              aria-label="Pesquisar logs por servidor, utilizador ou ação"
              placeholder="Pesquisar cidade RP, bot ou ação..."
              className="w-full rounded-xl border border-white/10 bg-[#050508]/80 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
            />
          </div>
        </div>

        {/* Logs List */}
        {filteredLogs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 py-10 px-4 text-center space-y-1">
            <p className="text-sm font-medium text-slate-200">
              Sem registos encontrados para este filtro
            </p>
            <p className="text-xs text-slate-400">
              Altera um interruptor acima ou limpa a pesquisa para visualizar os logs mais recentes.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07] rounded-xl border border-white/10 bg-[#050508]/60 overflow-hidden">
            {filteredLogs.map((log) => {
              const badgeStyles =
                log.severity === 'critical'
                  ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  : log.severity === 'warning'
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : log.severity === 'success'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#00E5FF]/35 bg-[#00E5FF]/10 text-[#00E5FF]';

              return (
                <div
                  key={log.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold border ${badgeStyles}`}
                      >
                        {log.category}
                      </span>
                      <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-slate-200">
                        {log.botName}
                      </span>
                      <span className="text-sm font-semibold text-white">
                        {log.actionTitle}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {log.details}
                    </p>
                  </div>

                  <div className="flex flex-wrap lg:flex-col lg:items-end gap-x-4 gap-y-1 shrink-0 text-xs">
                    <div className="flex items-center gap-2 text-slate-300">
                      <span className="font-medium text-white">
                        {log.serverName || 'Studio'}
                      </span>
                      {log.targetUser && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="font-mono-tabular text-[#00E5FF]">
                            @{log.targetUser}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      {log.moderatorName && (
                        <span>Por {log.moderatorName}</span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-slate-500" aria-hidden="true" />
                        {formatLogTimestamp(log.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
