import { useState } from 'react';
import { Briefcase, Search, Shield, Users } from 'lucide-react';
import { DISCORD_ROLES_29 } from '../data/seedData';
import type {
  DiscordRoleDepartment,
  ProductionOrder,
  TeamMember,
} from '../types/agency';

interface TeamRolesViewProps {
  teamMembers: TeamMember[];
  orders: ProductionOrder[];
}

const DEPARTMENTS: ('all' | DiscordRoleDepartment)[] = [
  'all',
  'Direção & Gestão',
  'Engenharia & Desenvolvimento',
  'Design, Mapas & Vídeo',
  'QA, Moderação & Suporte',
  'Comunidade, VIP & Parceiros',
];

export function TeamRolesView({ teamMembers, orders }: TeamRolesViewProps) {
  const [selectedDepartment, setSelectedDepartment] = useState<
    'all' | DiscordRoleDepartment
  >('all');
  const [roleSearch, setRoleSearch] = useState('');

  const activeOrders = orders.filter((o) => o.stage !== 'delivered');

  const membersWithWorkload = teamMembers.map((member) => {
    const assignedActive = activeOrders.filter(
      (o) => o.assigneeName === member.name
    );
    const totalDelivered = orders.filter(
      (o) => o.assigneeName === member.name && o.stage === 'delivered'
    ).length;

    return {
      ...member,
      assignedActive,
      totalDelivered,
    };
  });

  const filteredMembers = membersWithWorkload.filter(
    (m) => selectedDepartment === 'all' || m.department === selectedDepartment
  );

  const filteredRoles = DISCORD_ROLES_29.filter((role) => {
    const matchesDept =
      selectedDepartment === 'all' || role.department === selectedDepartment;
    const q = roleSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      role.name.toLowerCase().includes(q) ||
      role.permissionsSummary.toLowerCase().includes(q);
    return matchesDept && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Department Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="group"
          aria-label="Filtrar por departamento"
          className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-1"
        >
          {DEPARTMENTS.map((dept) => {
            const active = selectedDepartment === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDepartment(dept)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#00E5FF] text-[#050508] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {dept === 'all' ? 'Todos (29 Cargos)' : dept}
              </button>
            );
          })}
        </div>
      </div>

      {/* Team Members & Active Task Distribution */}
      <section
        aria-label="Diretório interno da equipa e carga de tarefas"
        className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Equipa Operacional &amp; Tarefas Ativas
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Distribuição em tempo real ligada às encomendas em curso no Kanban
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400 font-mono-tabular">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
              {filteredMembers.length} membros
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 text-[#00E5FF]" aria-hidden="true" />
              {activeOrders.length} tarefas ativas
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredMembers.length === 0 ? (
            <div className="md:col-span-2 xl:col-span-3 rounded-xl border border-dashed border-white/15 py-10 text-center text-sm text-slate-400">
              Este departamento contém apenas cargos externos (VIPs &amp; Parceiros). Seleciona outro departamento para ver a equipa interna.
            </div>
          ) : (
            filteredMembers.map((member) => (
              <div
                key={member.id}
                className="rounded-xl border border-white/10 bg-[#090D16]/85 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white truncate">
                        {member.name}
                      </h3>
                      <div className="text-xs text-[#00E5FF] font-medium truncate">
                        {member.primaryRole}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        member.availability === 'Disponível'
                          ? 'text-emerald-400'
                          : member.availability === 'Em Testes QA'
                            ? 'text-sky-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {member.availability}
                    </span>
                  </div>

                  <div className="mt-2 text-xs text-slate-400">
                    <span>@{member.discordHandle}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{member.department}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {member.specialty}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/[0.06] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Tarefas em produção</span>
                    <span className="font-mono-tabular font-semibold text-white">
                      {member.assignedActive.length} ativas · {member.totalDelivered} entregues
                    </span>
                  </div>

                  {member.assignedActive.length > 0 && (
                    <div className="space-y-1">
                      {member.assignedActive.map((ord) => (
                        <div
                          key={ord.id}
                          className="flex items-center justify-between gap-2 text-[11px] text-slate-300"
                        >
                          <span className="truncate">
                            <span className="font-mono-tabular text-[#00E5FF]">
                              {ord.code}
                            </span>{' '}
                            {ord.serverName}
                          </span>
                          <span className="text-slate-400 whitespace-nowrap">
                            {ord.isUrgent48h ? '48h SLA' : 'Normal'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 29 Discord Roles Directory */}
      <section
        aria-label="Matriz dos 29 cargos oficiais do Discord"
        className="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Shield className="h-4 w-4 text-[#00E5FF]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Hierarquia Completa: 29 Cargos Discord Shark Designs
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Estrutura oficial de permissões sincronizada com Shark Moderation
              </p>
            </div>
          </div>

          <div className="relative min-w-[220px] sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              placeholder="Filtrar cargo ou permissão..."
              aria-label="Filtrar os 29 cargos Discord"
              className="w-full rounded-xl border border-white/10 bg-[#050508]/80 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-slate-400">
                <th className="py-2.5 pr-4">#</th>
                <th className="py-2.5 pr-4">Cargo Discord</th>
                <th className="py-2.5 pr-4">Departamento</th>
                <th className="py-2.5">Permissões &amp; Responsabilidade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredRoles.map((role) => (
                <tr key={role.id} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-4 font-mono-tabular text-xs text-slate-400">
                    {String(role.id).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 pr-4 font-medium text-white whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: role.colorHex }}
                        aria-hidden="true"
                      />
                      <span>{role.name}</span>
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-xs text-slate-300 whitespace-nowrap">
                    {role.department}
                  </td>
                  <td className="py-2.5 text-xs text-slate-400">
                    {role.permissionsSummary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
