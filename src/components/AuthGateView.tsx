import { useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Loader2,
  Lock,
  LogIn,
  UserPlus,
} from 'lucide-react';
import { DISCORD_ROLES_29 } from '../data/seedData';
import type { DiscordRoleDepartment } from '../types/agency';

interface AuthGateViewProps {
  supabase: SupabaseClient;
  onOpenSetupModal: () => void;
}

// Operational staff roles from the 29 Discord roles list (excluding external VIP/Partner roles)
const STAFF_ROLES = DISCORD_ROLES_29.filter(
  (r) => r.department !== 'Comunidade, VIP & Parceiros'
);

export function AuthGateView({
  supabase,
  onOpenSetupModal,
}: AuthGateViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [discordHandle, setDiscordHandle] = useState('');
  const [selectedRoleName, setSelectedRoleName] = useState(
    STAFF_ROLES[2]?.name ?? '📊 Gestor de Projetos'
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Preenche o email institucional e a palavra-passe.');
      return;
    }

    if (mode === 'register' && (!fullName.trim() || !discordHandle.trim())) {
      setErrorMsg('Indica o teu nome e handle do Discord para o registo de equipa.');
      return;
    }

    setIsLoading(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg(error.message);
        }
      } else {
        const roleDef = STAFF_ROLES.find((r) => r.name === selectedRoleName);
        const department: DiscordRoleDepartment =
          roleDef?.department ?? 'Engenharia & Desenvolvimento';

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              discord_handle: discordHandle.trim(),
              primary_role: selectedRoleName,
              department,
            },
          },
        });

        if (error) {
          setErrorMsg(error.message);
        } else if (!data.session) {
          setInfoMsg(
            'Conta criada! Verifica o teu email para confirmar o acesso ou entra após confirmação.'
          );
          setMode('login');
        }
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro inesperado na autenticação.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050508] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Electric Cyan & Neon Blue Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[460px] w-[640px] rounded-full bg-[#00E5FF]/[0.1] blur-[150px]" />
        <div className="absolute -bottom-32 right-1/4 h-[360px] w-[480px] rounded-full bg-[#2563EB]/[0.12] blur-[150px]" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#00E5FF]/50 bg-[#0A111E] shadow-[0_0_32px_rgba(0,229,255,0.22)]">
            <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className="h-9 w-9">
              <path
                d="M9 26.5C13.5 23.5 16.5 16.5 21 9.5C22.2 15.2 24.5 18.8 31 21.5C25.5 22.8 22.5 25.5 19.5 30C16.8 27.5 13 26.5 9 26.5Z"
                fill="url(#authSharkGrad)"
              />
              <path
                d="M15 24.5L21 15L25.5 22"
                stroke="#E0F7FF"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <defs>
                <linearGradient
                  id="authSharkGrad"
                  x1="9"
                  y1="9.5"
                  x2="31"
                  y2="30"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#00E5FF" />
                  <stop offset="1" stopColor="#2563EB" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          <h1 className="font-display text-2xl font-bold text-white">
            Shark Designs Tech
          </h1>
          <p className="text-xs text-slate-400">
            Acesso Interno da Equipa · FiveM &amp; Discord Studio
          </p>
        </div>

        {/* Glass Auth Card */}
        <div className="rounded-2xl border border-[#00E5FF]/25 bg-white/[0.04] backdrop-blur-xl p-6 shadow-[0_0_40px_rgba(0,229,255,0.08)] space-y-5">
          {/* Segmented Mode Switch */}
          <div
            role="tablist"
            aria-label="Modo de autenticação"
            className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#050508]/70 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-[#00E5FF] text-[#050508]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Entrar</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-[#00E5FF] text-[#050508]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Registar Membro</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="auth-fullname"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Nome Completo *
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ex: Kael Vance"
                      className="w-full rounded-xl border border-white/10 bg-[#050508]/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-discord"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Discord Handle *
                    </label>
                    <input
                      id="auth-discord"
                      type="text"
                      value={discordHandle}
                      onChange={(e) => setDiscordHandle(e.target.value)}
                      placeholder="Ex: kael.mapper"
                      className="w-full rounded-xl border border-white/10 bg-[#050508]/80 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-role"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Cargo Oficial na Equipa *
                  </label>
                  <select
                    id="auth-role"
                    value={selectedRoleName}
                    onChange={(e) => setSelectedRoleName(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#050508]/80 px-3 py-2.5 text-xs text-white focus:border-[#00E5FF] focus:outline-none"
                  >
                    {STAFF_ROLES.map((r) => (
                      <option key={r.id} value={r.name}>
                        {r.name} ({r.department})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Email da Equipa *
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@sharkdesigns.tech"
                className="w-full rounded-xl border border-white/10 bg-[#050508]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-300 mb-1"
              >
                Palavra-passe *
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-[#050508]/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-3 text-sm font-semibold text-[#050508] hover:bg-[#33ECFF] disabled:opacity-60 transition-colors shadow-[0_0_24px_rgba(0,229,255,0.28)]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>A autenticar...</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  <span>
                    {mode === 'login'
                      ? 'Entrar no Painel Studio'
                      : 'Criar Conta & Entrar'}
                  </span>
                </>
              )}
            </button>
          </form>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-400">Base de dados Supabase ligada</span>
            <button
              type="button"
              onClick={onOpenSetupModal}
              className="inline-flex items-center gap-1.5 text-[#00E5FF] hover:underline font-medium"
            >
              <Database className="h-3.5 w-3.5" />
              <span>SQL &amp; Configuração</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
