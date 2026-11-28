import { useState, type DragEvent, type FormEvent } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { KANBAN_STAGES } from '../data/seedData';
import type {
  BaseServiceId,
  KanbanStageId,
  ProductionOrder,
  ProtectionType,
  TechnicianRole,
} from '../types/agency';
import { BASE_SERVICES, formatEuro } from '../utils/pricing';

interface KanbanBoardViewProps {
  orders: ProductionOrder[];
  onMoveStage: (orderId: string, nextStage: KanbanStageId) => void;
  onCreateOrder: (input: {
    serverName: string;
    clientOwner: string;
    clientDiscord: string;
    serviceId: BaseServiceId;
    technicianRole: TechnicianRole;
    assigneeName: string;
    protectionType: ProtectionType;
    isUrgent48h: boolean;
    notes: string;
  }) => void;
  onUpdateOrder: (
    orderId: string,
    patch: Partial<
      Pick<
        ProductionOrder,
        'notes' | 'protectionType' | 'assigneeName' | 'technicianRole' | 'resmonMs'
      >
    >
  ) => void;
  onDeleteOrder: (orderId: string) => void;
}

const TECH_ROLES: TechnicianRole[] = [
  'Lead Mapper',
  'Lead Bot Developer',
  'FiveM Scripter',
  'Senior UI/UX Designer',
];

const TECH_DEFAULT_NAMES: Record<TechnicianRole, string> = {
  'Lead Mapper': 'Kael Vance',
  'Lead Bot Developer': 'Rafael Costa',
  'FiveM Scripter': 'Mateus Lopes',
  'Senior UI/UX Designer': 'Inês Ribeiro',
};

export function KanbanBoardView({
  orders,
  onMoveStage,
  onCreateOrder,
  onUpdateOrder,
  onDeleteOrder,
}: KanbanBoardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [protectionFilter, setProtectionFilter] = useState<string>('all');
  const [draggedOrderId, setDraggedOrderId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<KanbanStageId | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<ProductionOrder | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // New Order Form State
  const [newServer, setNewServer] = useState('');
  const [newOwner, setNewOwner] = useState('');
  const [newDiscord, setNewDiscord] = useState('');
  const [newServiceId, setNewServiceId] = useState<BaseServiceId>('discord-setup');
  const [newRole, setNewRole] = useState<TechnicianRole>('Lead Bot Developer');
  const [newProtection, setNewProtection] = useState<ProtectionType>('Open Source');
  const [newUrgent, setNewUrgent] = useState(false);
  const [newNotes, setNewNotes] = useState('');
  const [newError, setNewError] = useState<string | null>(null);

  const filteredOrders = orders.filter((order) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      order.serverName.toLowerCase().includes(q) ||
      order.clientOwner.toLowerCase().includes(q) ||
      order.code.toLowerCase().includes(q);
    const matchesRole =
      roleFilter === 'all' || order.technicianRole === roleFilter;
    const matchesProtection =
      protectionFilter === 'all' || order.protectionType === protectionFilter;
    return matchesSearch && matchesRole && matchesProtection;
  });

  function handleDragStart(e: DragEvent<HTMLDivElement>, orderId: string) {
    setDraggedOrderId(orderId);
    e.dataTransfer.setData('text/plain', orderId);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDrop(e: DragEvent<HTMLElement>, stageId: KanbanStageId) {
    e.preventDefault();
    const orderId = e.dataTransfer.getData('text/plain') || draggedOrderId;
    if (orderId) {
      onMoveStage(orderId, stageId);
    }
    setDraggedOrderId(null);
    setDragOverStage(null);
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setNewError(null);
    if (!newServer.trim() || !newOwner.trim()) {
      setNewError('Preenche o nome da cidade RP e o responsável do cliente.');
      return;
    }

    onCreateOrder({
      serverName: newServer,
      clientOwner: newOwner,
      clientDiscord: newDiscord || newOwner.toLowerCase().replace(/\s+/g, '.'),
      serviceId: newServiceId,
      technicianRole: newRole,
      assigneeName: TECH_DEFAULT_NAMES[newRole],
      protectionType: newProtection,
      isUrgent48h: newUrgent,
      notes: newNotes,
    });

    setNewServer('');
    setNewOwner('');
    setNewDiscord('');
    setNewNotes('');
    setNewUrgent(false);
    setShowNewModal(false);
  }

  const activeService = BASE_SERVICES.find((s) => s.id === newServiceId);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Pesquisar cidade RP, código..."
              aria-label="Pesquisar encomendas no Kanban"
              className="w-full rounded-xl border border-white/10 bg-[#050508]/80 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filtrar por cargo técnico"
            className="rounded-xl border border-white/10 bg-[#050508]/80 px-3 py-2 text-xs text-slate-200 focus:border-[#00E5FF] focus:outline-none"
          >
            <option value="all">Todos os Técnicos</option>
            {TECH_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <select
            value={protectionFilter}
            onChange={(e) => setProtectionFilter(e.target.value)}
            aria-label="Filtrar por tipo de proteção"
            className="rounded-xl border border-white/10 bg-[#050508]/80 px-3 py-2 text-xs text-slate-200 focus:border-[#00E5FF] focus:outline-none"
          >
            <option value="all">Todas as Proteções</option>
            <option value="Cfx.re Escrow">Cfx.re Escrow</option>
            <option value="Open Source">Open Source</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="inline-flex h-9 items-center gap-2 rounded-xl bg-[#00E5FF] px-3.5 text-xs font-semibold text-[#050508] hover:bg-[#33ECFF] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Nova Encomenda</span>
        </button>
      </div>

      {/* 5-Column Kanban Board */}
      <div className="overflow-x-auto pb-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {KANBAN_STAGES.map((stage, stageIdx) => {
            const stageOrders = filteredOrders.filter(
              (o) => o.stage === stage.id
            );
            const isDropTarget = dragOverStage === stage.id;

            return (
              <section
                key={stage.id}
                aria-label={stage.title}
                data-testid={`kanban-col-${stage.id}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage.id);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`flex flex-col min-w-0 rounded-2xl border p-3 transition-colors min-h-[420px] ${
                  isDropTarget
                    ? 'border-[#00E5FF]/60 bg-[#00E5FF]/[0.06]'
                    : 'border-white/10 bg-white/[0.03] backdrop-blur-xl'
                }`}
              >
                {/* Column Header */}
                <div className="pb-2.5 mb-2.5 border-b border-white/10">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-xs font-bold text-white leading-snug">
                      {stage.title}
                    </h2>
                    <span className="font-mono-tabular text-xs font-semibold text-[#00E5FF] shrink-0">
                      {stageOrders.length}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 leading-snug">
                    {stage.subtitle}
                  </p>
                </div>

                {/* Cards */}
                <div className="flex-1 space-y-2.5">
                  {stageOrders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/10 py-8 px-3 text-center text-xs text-slate-500">
                      Sem encomendas nesta etapa
                    </div>
                  ) : (
                    stageOrders.map((order) => {
                      const prevStage =
                        stageIdx > 0 ? KANBAN_STAGES[stageIdx - 1] : null;
                      const nextStage =
                        stageIdx < KANBAN_STAGES.length - 1
                          ? KANBAN_STAGES[stageIdx + 1]
                          : null;

                      return (
                        <div
                          key={order.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, order.id)}
                          data-testid={`kanban-card-${order.id}`}
                          className="rounded-xl border border-white/10 bg-[#0A0E18]/95 p-3 hover:border-[#00E5FF]/35 transition-colors space-y-2 cursor-grab active:cursor-grabbing"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="text-left min-w-0 flex-1 group focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00E5FF] rounded"
                            >
                              <div className="font-mono-tabular text-[11px] font-semibold text-[#00E5FF] truncate">
                                {order.code}
                                {order.isUrgent48h ? ' · 48h' : ''}
                              </div>
                              <div className="text-sm font-bold text-white group-hover:text-[#00E5FF] transition-colors truncate">
                                {order.serverName}
                              </div>
                            </button>

                            <span className="font-mono-tabular text-xs font-semibold text-white shrink-0">
                              {formatEuro(order.totalPrice)}
                            </span>
                          </div>

                          <div className="text-xs text-slate-300 line-clamp-2 leading-snug">
                            {order.serviceTitle}
                          </div>

                          {/* Technician & Protection Metadata (Zero-pill clean separators) */}
                          <div className="pt-2 border-t border-white/[0.06] space-y-1 text-[11px] text-slate-400">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-slate-300 font-medium">
                                {order.technicianRole}
                              </span>
                              <span className="truncate text-slate-400 shrink-0">
                                {order.assigneeName}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-1.5">
                              <span className="inline-flex items-center gap-1 text-slate-300 truncate">
                                <Shield className="h-3 w-3 shrink-0 text-[#00E5FF]" aria-hidden="true" />
                                <span className="truncate">{order.protectionType}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-emerald-400 whitespace-nowrap shrink-0">
                                <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                                <span>{order.warrantyDays}d</span>
                              </span>
                            </div>

                            {(order.updatedByName || order.createdByName) && (
                              <div className="text-[10px] text-slate-500 truncate">
                                Atualizado por {order.updatedByName || order.createdByName}
                              </div>
                            )}
                          </div>

                          {/* Stage Move Controls */}
                          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-1">
                            <button
                              type="button"
                              disabled={!prevStage}
                              onClick={() =>
                                prevStage && onMoveStage(order.id, prevStage.id)
                              }
                              aria-label={`Recuar ${order.serverName} para ${prevStage?.shortTitle ?? 'início'}`}
                              title={prevStage ? `Recuar para ${prevStage.shortTitle}` : undefined}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="text-[11px] text-slate-400 hover:text-[#00E5FF] px-1.5 py-1 truncate"
                            >
                              Detalhes
                            </button>

                            <button
                              type="button"
                              disabled={!nextStage}
                              onClick={() =>
                                nextStage && onMoveStage(order.id, nextStage.id)
                              }
                              aria-label={`Avançar ${order.serverName} para ${nextStage?.shortTitle ?? 'fim'}`}
                              title={nextStage ? `Avançar para ${nextStage.shortTitle}` : undefined}
                              className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-lg border border-[#00E5FF]/30 bg-[#00E5FF]/10 px-2 text-[11px] font-medium text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#050508] disabled:opacity-30 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                            >
                              <span>Avançar</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes da encomenda ${selectedOrder.code}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#090D16] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
              <div>
                <div className="font-mono-tabular text-xs font-semibold text-[#00E5FF]">
                  {selectedOrder.code} · {selectedOrder.category}
                </div>
                <h3 className="font-display text-lg font-bold text-white mt-0.5">
                  {selectedOrder.serverName}
                </h3>
                <p className="text-xs text-slate-400">
                  Cliente: {selectedOrder.clientOwner} ({selectedOrder.clientDiscord})
                </p>
                {(selectedOrder.createdByName || selectedOrder.updatedByName) && (
                  <p className="text-[11px] text-slate-400 mt-1">
                    Criado por {selectedOrder.createdByName || 'Equipa'}
                    {selectedOrder.updatedByName
                      ? ` · Última atualização: ${selectedOrder.updatedByName}`
                      : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Fechar detalhes da encomenda"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label
                  htmlFor="detail-stage"
                  className="block text-slate-400 mb-1"
                >
                  Etapa de Produção
                </label>
                <select
                  id="detail-stage"
                  value={selectedOrder.stage}
                  onChange={(e) => {
                    const next = e.target.value as KanbanStageId;
                    onMoveStage(selectedOrder.id, next);
                    setSelectedOrder({ ...selectedOrder, stage: next });
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  {KANBAN_STAGES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="detail-protection"
                  className="block text-slate-400 mb-1"
                >
                  Proteção de Entrega
                </label>
                <select
                  id="detail-protection"
                  value={selectedOrder.protectionType}
                  onChange={(e) => {
                    const next = e.target.value as ProtectionType;
                    onUpdateOrder(selectedOrder.id, { protectionType: next });
                    setSelectedOrder({
                      ...selectedOrder,
                      protectionType: next,
                    });
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  <option value="Cfx.re Escrow">Cfx.re Escrow</option>
                  <option value="Open Source">Open Source</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="detail-role"
                  className="block text-slate-400 mb-1"
                >
                  Responsável Técnico
                </label>
                <select
                  id="detail-role"
                  value={selectedOrder.technicianRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as TechnicianRole;
                    const assigneeName = TECH_DEFAULT_NAMES[nextRole];
                    onUpdateOrder(selectedOrder.id, {
                      technicianRole: nextRole,
                      assigneeName,
                    });
                    setSelectedOrder({
                      ...selectedOrder,
                      technicianRole: nextRole,
                      assigneeName,
                    });
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  {TECH_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="detail-resmon"
                  className="block text-slate-400 mb-1"
                >
                  Auditoria Resmon (ms)
                </label>
                <input
                  id="detail-resmon"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={selectedOrder.resmonMs}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0.01;
                    onUpdateOrder(selectedOrder.id, { resmonMs: val });
                    setSelectedOrder({ ...selectedOrder, resmonMs: val });
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 font-mono-tabular text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="detail-notes"
                className="block text-xs text-slate-400 mb-1"
              >
                Notas Técnicas &amp; Briefing
              </label>
              <textarea
                id="detail-notes"
                rows={3}
                value={selectedOrder.notes}
                onChange={(e) => {
                  const notes = e.target.value;
                  onUpdateOrder(selectedOrder.id, { notes });
                  setSelectedOrder({ ...selectedOrder, notes });
                }}
                className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  onDeleteOrder(selectedOrder.id);
                  setSelectedOrder(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remover Encomenda</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#33ECFF]"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Order Modal */}
      {showNewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Criar nova encomenda no Kanban"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#090D16] p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-display text-base font-bold text-white">
                Nova Encomenda de Produção
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                aria-label="Fechar formulário de nova encomenda"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="new-server" className="block text-slate-300 mb-1">
                  Cidade / Servidor RP *
                </label>
                <input
                  id="new-server"
                  type="text"
                  value={newServer}
                  onChange={(e) => setNewServer(e.target.value)}
                  placeholder="Ex: Liberty RP"
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-owner" className="block text-slate-300 mb-1">
                  Dono do Servidor *
                </label>
                <input
                  id="new-owner"
                  type="text"
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                  placeholder="Ex: Tiago Silva"
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="new-service" className="block text-slate-300 mb-1">
                  Serviço Contratado
                </label>
                <select
                  id="new-service"
                  value={newServiceId}
                  onChange={(e) => {
                    const id = e.target.value as BaseServiceId;
                    setNewServiceId(id);
                    const svc = BASE_SERVICES.find((s) => s.id === id);
                    if (svc?.blocksUrgent48h) setNewUrgent(false);
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  {BASE_SERVICES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatEuro(s.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="new-role" className="block text-slate-300 mb-1">
                  Responsável Técnico
                </label>
                <select
                  id="new-role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as TechnicianRole)}
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  {TECH_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="new-protection" className="block text-slate-300 mb-1">
                  Proteção de Entrega
                </label>
                <select
                  id="new-protection"
                  value={newProtection}
                  onChange={(e) =>
                    setNewProtection(e.target.value as ProtectionType)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-white focus:border-[#00E5FF] focus:outline-none"
                >
                  <option value="Cfx.re Escrow">Cfx.re Escrow</option>
                  <option value="Open Source">Open Source</option>
                </select>
              </div>
            </div>

            {!activeService?.blocksUrgent48h && (
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newUrgent}
                  onChange={(e) => setNewUrgent(e.target.checked)}
                  className="rounded border-white/20 bg-[#050508] text-[#00E5FF]"
                />
                <span>Ativar Entrega Urgente 48h (+30%)</span>
              </label>
            )}

            <div>
              <label htmlFor="new-notes" className="block text-xs text-slate-300 mb-1">
                Briefing Inicial
              </label>
              <textarea
                id="new-notes"
                rows={2}
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Requisitos técnicos ou detalhes do servidor..."
                className="w-full rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            {newError && (
              <p role="alert" className="text-xs text-rose-400">
                {newError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#00E5FF] px-4 py-2 text-xs font-semibold text-[#050508] hover:bg-[#33ECFF]"
              >
                Criar no Kanban
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
