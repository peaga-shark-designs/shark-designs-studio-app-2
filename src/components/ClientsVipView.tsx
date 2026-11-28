import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Handshake,
  Plus,
  Search,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ClientRecord,
  PartnerApplication,
  PartnerRecord,
  VipTierId,
} from '../types/agency';
import { computeVipTier, formatEuro, VIP_TIERS } from '../utils/pricing';

interface ClientsVipViewProps {
  clients: ClientRecord[];
  partners: PartnerRecord[];
  applications: PartnerApplication[];
  onAddClient: (input: {
    ownerName: string;
    discordTag: string;
    serverName: string;
    email: string;
    totalSpent: number;
    notes: string;
  }) => void;
  onAddClientSpend: (clientId: string, amount: number) => void;
  onUpdateApplicationStatus: (
    applicationId: string,
    status: PartnerApplication['status']
  ) => void;
  onAddPartnerApplication: (input: {
    applicantServer: string;
    discordTag: string;
    membersCount: number;
    pitch: string;
  }) => void;
}

export function ClientsVipView({
  clients,
  partners,
  applications,
  onAddClient,
  onAddClientSpend,
  onUpdateApplicationStatus,
  onAddPartnerApplication,
}: ClientsVipViewProps) {
  const [activeTab, setActiveTab] = useState<'clients' | 'partners'>('clients');
  const [searchQuery, setSearchQuery] = useState('');
  const [vipFilter, setVipFilter] = useState<'all' | VipTierId>('all');
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [showAddAppModal, setShowAddAppModal] = useState(false);

  // Add client form
  const [ownerName, setOwnerName] = useState('');
  const [discordTag, setDiscordTag] = useState('');
  const [serverName, setServerName] = useState('');
  const [email, setEmail] = useState('');
  const [initialSpend, setInitialSpend] = useState('85');
  const [notes, setNotes] = useState('');
  const [clientFormError, setClientFormError] = useState<string | null>(null);

  // Add partner application form
  const [appServer, setAppServer] = useState('');
  const [appDiscord, setAppDiscord] = useState('');
  const [appMembers, setAppMembers] = useState('1200');
  const [appPitch, setAppPitch] = useState('');
  const [appFormError, setAppFormError] = useState<string | null>(null);

  const enrichedClients = clients.map((c) => ({
    ...c,
    vip: computeVipTier(c.totalSpent),
  }));

  const filteredClients = enrichedClients.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.ownerName.toLowerCase().includes(q) ||
      c.serverName.toLowerCase().includes(q) ||
      c.discordTag.toLowerCase().includes(q);
    const matchesVip = vipFilter === 'all' || c.vip.id === vipFilter;
    return matchesSearch && matchesVip;
  });

  const tierCounts = {
    diamond: enrichedClients.filter((c) => c.vip.id === 'diamond').length,
    gold: enrichedClients.filter((c) => c.vip.id === 'gold').length,
    silver: enrichedClients.filter((c) => c.vip.id === 'silver').length,
    verified: enrichedClients.filter((c) => c.vip.id === 'verified').length,
  };

  function handleAddClientSubmit(e: FormEvent) {
    e.preventDefault();
    setClientFormError(null);
    if (!ownerName.trim() || !serverName.trim()) {
      setClientFormError('Indica o nome do dono e o nome do servidor RP.');
      return;
    }
    onAddClient({
      ownerName,
      discordTag: discordTag || `${ownerName.toLowerCase().replace(/\s+/g, '.')}`,
      serverName,
      email: email || 'contacto@servidorrp.pt',
      totalSpent: Number(initialSpend) || 0,
      notes,
    });
    setOwnerName('');
    setDiscordTag('');
    setServerName('');
    setEmail('');
    setInitialSpend('85');
    setNotes('');
    setShowAddClientModal(false);
  }

  function handleAddAppSubmit(e: FormEvent) {
    e.preventDefault();
    setAppFormError(null);
    if (!appServer.trim() || !appDiscord.trim()) {
      setAppFormError('Indica o servidor candidato e o Discord de contacto.');
      return;
    }
    onAddPartnerApplication({
      applicantServer: appServer,
      discordTag: appDiscord,
      membersCount: Number(appMembers) || 500,
      pitch: appPitch || 'Candidatura submetida via sharkdesigns.tech.',
    });
    setAppServer('');
    setAppDiscord('');
    setAppMembers('1200');
    setAppPitch('');
    setShowAddAppModal(false);
  }

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Secções de CRM e Parceiros"
          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'clients'}
            onClick={() => setActiveTab('clients')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'clients'
                ? 'bg-[#00E5FF] text-[#050508]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Clientes &amp; Níveis VIP ({clients.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'partners'}
            onClick={() => setActiveTab('partners')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'partners'
                ? 'bg-[#00E5FF] text-[#050508]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Parceiros &amp; Candidaturas ({partners.length} /{' '}
            {applications.filter((a) => a.status === 'Pendente').length} pend.)
          </button>
        </div>

        {activeTab === 'clients' ? (
          <button
            type="button"
            onClick={() => setShowAddClientModal(true)}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#00E5FF] px-3.5 text-xs font-semibold text-[#050508] hover:bg-[#33ECFF] transition-colors whitespace-nowrap"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Adicionar Cliente</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowAddAppModal(true)}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#00E5FF] px-3.5 text-xs font-semibold text-[#050508] hover:bg-[#33ECFF] transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Registar Candidatura Site</span>
          </button>
        )}
      </div>

      {activeTab === 'clients' ? (
        <div className="space-y-6">
          {/* VIP Tiers Summary Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {VIP_TIERS.slice()
              .reverse()
              .map((tier) => {
                const count =
                  tierCounts[tier.id as keyof typeof tierCounts] ?? 0;
                const active = vipFilter === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() =>
                      setVipFilter(active ? 'all' : (tier.id as VipTierId))
                    }
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? 'border-[#00E5FF]/60 bg-[#00E5FF]/10'
                        : 'border-white/10 bg-white/[0.04] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">
                        {tier.discordRoleName}
                      </span>
                      <span className="font-mono-tabular text-lg font-bold text-[#00E5FF]">
                        {count}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {tier.id === 'verified'
                        ? 'Atribuído automaticamente em qualquer compra'
                        : `Desbloqueado a partir de ${formatEuro(tier.minSpend)}`}
                    </div>
                  </button>
                );
              })}
          </div>

          {/* Search & Table */}
          <section
            aria-label="Base de dados de donos de servidores"
            className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Procurar dono, Discord ou servidor RP..."
                  aria-label="Procurar clientes VIP"
                  className="w-full rounded-xl border border-white/10 bg-[#050508]/80 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              {vipFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setVipFilter('all')}
                  className="text-xs font-medium text-[#00E5FF] hover:underline"
                >
                  Limpar filtro VIP
                </button>
              )}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                    <th className="py-3 pr-4">Servidor RP &amp; Dono</th>
                    <th className="py-3 pr-4">Discord</th>
                    <th className="py-3 pr-4">Nível VIP Automático</th>
                    <th className="py-3 pr-4 text-right">Compras</th>
                    <th className="py-3 pr-4 text-right">Total Gasto</th>
                    <th className="py-3 text-right">Atualizar Faturação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredClients.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-10 text-center text-sm text-slate-400"
                      >
                        Nenhum cliente encontrado com os filtros atuais.
                      </td>
                    </tr>
                  ) : (
                    filteredClients.map((client) => (
                      <tr key={client.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 pr-4">
                          <div className="font-semibold text-white">
                            {client.serverName}
                          </div>
                          <div className="text-xs text-slate-400">
                            {client.ownerName} · {client.email}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 font-mono-tabular text-xs text-slate-300">
                          @{client.discordTag}
                        </td>
                        <td className="py-3.5 pr-4 whitespace-nowrap font-medium text-sm text-white">
                          {client.vip.discordRoleName}
                        </td>
                        <td className="py-3.5 pr-4 text-right font-mono-tabular text-xs text-slate-300">
                          {client.ordersCount}
                        </td>
                        <td className="py-3.5 pr-4 text-right font-mono-tabular font-semibold text-[#00E5FF] whitespace-nowrap">
                          {formatEuro(client.totalSpent)}
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onAddClientSpend(client.id, 50)}
                              aria-label={`Registar +50€ para ${client.serverName}`}
                              className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-mono-tabular text-slate-200 hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
                            >
                              +50€
                            </button>
                            <button
                              type="button"
                              onClick={() => onAddClientSpend(client.id, 150)}
                              aria-label={`Registar +150€ para ${client.serverName}`}
                              className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-mono-tabular text-slate-200 hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
                            >
                              +150€
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Official Ecosystem Partners */}
          <section
            aria-label="Parceiros oficiais do ecossistema"
            className="lg:col-span-7 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Parceiros do Ecossistema FiveM &amp; Hosting
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Cfx.re / FiveM, txAdmin, Tebex, ZAP-Hosting e comunidades afiliadas
                </p>
              </div>
              <Handshake className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            </div>

            <div className="space-y-3">
              {partners.map((partner) => (
                <div
                  key={partner.id}
                  className="rounded-xl border border-white/10 bg-[#090D16]/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white">
                        {partner.name}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="text-xs text-[#00E5FF]">
                        {partner.tier}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      {partner.category}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">
                      {partner.benefit}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0 text-xs">
                    <span className="text-emerald-400 font-medium">
                      {partner.status}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400 font-mono-tabular">
                      <span>{partner.contact}</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Website Partner Applications */}
          <section
            aria-label="Candidaturas de parceria recebidas pelo site"
            className="lg:col-span-5 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 space-y-4"
          >
            <div className="pb-3 border-b border-white/10">
              <h2 className="font-display text-base font-semibold text-white">
                Candidaturas Recebidas (sharkdesigns.tech)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Aprova candidaturas para adicionar automaticamente aos parceiros
              </p>
            </div>

            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="rounded-xl border border-white/10 bg-[#090D16]/80 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {app.applicantServer}
                      </div>
                      <div className="text-xs text-slate-400">
                        @{app.discordTag} ·{' '}
                        {app.membersCount.toLocaleString('pt-PT')} membros ·{' '}
                        {app.submittedAt}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        app.status === 'Aprovada'
                          ? 'text-emerald-400'
                          : app.status === 'Recusada'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {app.pitch}
                  </p>

                  {app.status === 'Pendente' && (
                    <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateApplicationStatus(app.id, 'Aprovada')
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Aprovar Parceria</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateApplicationStatus(app.id, 'Recusada')
                        }
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:text-rose-300"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Recusar</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Add Client Modal */}
      {showAddClientModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Adicionar novo cliente VIP"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleAddClientSubmit}
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#090D16] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-display text-base font-bold text-white">
                Registar Novo Cliente
              </h3>
              <button
                type="button"
                onClick={() => setShowAddClientModal(false)}
                aria-label="Fechar modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="cli-server" className="block text-slate-300 mb-1">
                  Servidor RP *
                </label>
                <input
                  id="cli-server"
                  type="text"
                  value={serverName}
                  onChange={(e) => setServerName(e.target.value)}
                  placeholder="Ex: Invicta RP"
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cli-owner" className="block text-slate-300 mb-1">
                  Nome do Dono *
                </label>
                <input
                  id="cli-owner"
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Ex: Bernardo Rocha"
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cli-discord" className="block text-slate-300 mb-1">
                    Discord Tag
                  </label>
                  <input
                    id="cli-discord"
                    type="text"
                    value={discordTag}
                    onChange={(e) => setDiscordTag(e.target.value)}
                    placeholder="bernardo.rp"
                    className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="cli-spend" className="block text-slate-300 mb-1">
                    Valor Gasto (€)
                  </label>
                  <input
                    id="cli-spend"
                    type="number"
                    min="0"
                    step="0.5"
                    value={initialSpend}
                    onChange={(e) => setInitialSpend(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 font-mono-tabular text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cli-email" className="block text-slate-300 mb-1">
                  Email
                </label>
                <input
                  id="cli-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@invictarp.pt"
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>

            {clientFormError && (
              <p role="alert" className="text-xs text-rose-400">
                {clientFormError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowAddClientModal(false)}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#050508]"
              >
                Guardar Cliente
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Partner Application Modal */}
      {showAddAppModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Registar nova candidatura de parceria"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleAddAppSubmit}
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#090D16] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-display text-base font-bold text-white">
                Nova Candidatura de Parceria
              </h3>
              <button
                type="button"
                onClick={() => setShowAddAppModal(false)}
                aria-label="Fechar modal de candidatura"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="app-server" className="block text-slate-300 mb-1">
                  Nome do Servidor / Projeto *
                </label>
                <input
                  id="app-server"
                  type="text"
                  value={appServer}
                  onChange={(e) => setAppServer(e.target.value)}
                  placeholder="Ex: Porto Novo RP"
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="app-discord" className="block text-slate-300 mb-1">
                    Discord Contacto *
                  </label>
                  <input
                    id="app-discord"
                    type="text"
                    value={appDiscord}
                    onChange={(e) => setAppDiscord(e.target.value)}
                    placeholder="founder.pnrp"
                    className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="app-members" className="block text-slate-300 mb-1">
                    Membros Discord
                  </label>
                  <input
                    id="app-members"
                    type="number"
                    min="50"
                    value={appMembers}
                    onChange={(e) => setAppMembers(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 font-mono-tabular text-white focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="app-pitch" className="block text-slate-300 mb-1">
                  Proposta de Parceria
                </label>
                <textarea
                  id="app-pitch"
                  rows={3}
                  value={appPitch}
                  onChange={(e) => setAppPitch(e.target.value)}
                  placeholder="Descreve os benefícios mútuos..."
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>

            {appFormError && (
              <p role="alert" className="text-xs text-rose-400">
                {appFormError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowAddAppModal(false)}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#050508]"
              >
                Submeter Candidatura
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
