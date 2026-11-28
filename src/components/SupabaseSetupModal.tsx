import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Database,
  FileCode2,
  X,
} from 'lucide-react';
import { SUPABASE_SCHEMA_SQL } from '../data/supabaseSql';
import {
  clearManualSupabaseConfig,
  getSupabaseConfig,
  saveManualSupabaseConfig,
  validateSupabaseConfigInput,
} from '../lib/supabase';

interface SupabaseSetupModalProps {
  isModal?: boolean;
  onClose?: () => void;
  onConnected: () => void;
}

export function SupabaseSetupModal({
  isModal = false,
  onClose,
  onConnected,
}: SupabaseSetupModalProps) {
  const existing = getSupabaseConfig();
  const [url, setUrl] = useState(existing?.url ?? '');
  const [anonKey, setAnonKey] = useState(existing?.anonKey ?? '');
  const [error, setError] = useState<string | null>(null);
  const [showSql, setShowSql] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validationErr = validateSupabaseConfigInput(url, anonKey);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError(null);
    saveManualSupabaseConfig(url, anonKey);
    onConnected();
  }

  async function handleCopySql() {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  const card = (
    <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#080B12]/95 backdrop-blur-xl p-6 sm:p-8 shadow-[0_0_50px_rgba(0,229,255,0.08)] space-y-6">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#00E5FF]/40 bg-[#00E5FF]/10 text-[#00E5FF]">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Ligação Supabase — Shark Designs Cloud
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Conecta o teu projeto Supabase ou define{' '}
              <span className="font-mono-tabular text-[#00E5FF]">
                VITE_SUPABASE_URL
              </span>{' '}
              e{' '}
              <span className="font-mono-tabular text-[#00E5FF]">
                VITE_SUPABASE_ANON_KEY
              </span>
            </p>
          </div>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configuração Supabase"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Toggle SQL Editor Viewer */}
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <FileCode2 className="h-4 w-4 text-[#00E5FF]" />
            <span>
              Script SQL das 6 tabelas (
              <span className="font-mono-tabular text-white">
                tech_quotes, tech_projects, tech_clients, tech_team, bot_settings, bot_logs
              </span>
              ) + RLS + Realtime
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSql((s) => !s)}
              className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-[#00E5FF]/40 hover:text-[#00E5FF]"
            >
              {showSql ? 'Ocultar SQL' : 'Ver Script SQL'}
            </button>

            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#00E5FF]/40 bg-[#00E5FF]/10 px-3 py-1.5 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF] hover:text-[#050508] transition-colors"
            >
              {copiedSql ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>SQL Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copiar SQL</span>
                </>
              )}
            </button>
          </div>
        </div>

        {showSql && (
          <pre className="max-h-60 overflow-y-auto rounded-xl border border-white/10 bg-[#050508] p-3.5 font-mono-tabular text-[11px] text-slate-300 leading-relaxed">
            {SUPABASE_SCHEMA_SQL}
          </pre>
        )}
      </div>

      {existing?.source === 'env' ? (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
          Ligação configurada automaticamente via variáveis de ambiente (
          <span className="font-mono-tabular">{existing.url}</span>). Podes
          copiar o script SQL acima para inicializar ou atualizar o teu projeto.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="supabase-url-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Supabase Project URL (VITE_SUPABASE_URL) *
            </label>
            <input
              id="supabase-url-input"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://seu-projeto.supabase.co"
              className="w-full rounded-xl border border-white/10 bg-[#050508] px-3.5 py-2.5 font-mono-tabular text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="supabase-anon-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Supabase Anon Public Key (VITE_SUPABASE_ANON_KEY) *
            </label>
            <textarea
              id="supabase-anon-input"
              rows={3}
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="w-full rounded-xl border border-white/10 bg-[#050508] px-3.5 py-2.5 font-mono-tabular text-xs text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {existing?.source === 'manual' ? (
              <button
                type="button"
                onClick={() => {
                  clearManualSupabaseConfig();
                  setUrl('');
                  setAnonKey('');
                }}
                className="text-xs text-slate-400 hover:text-rose-300"
              >
                Limpar credenciais guardadas
              </button>
            ) : (
              <span className="text-[11px] text-slate-400">
                Encontra em Supabase Dashboard → Settings → API
              </span>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#00E5FF] px-5 py-2.5 text-sm font-semibold text-[#050508] hover:bg-[#33ECFF] transition-colors shadow-[0_0_24px_rgba(0,229,255,0.22)]"
            >
              <span>Ligar ao Supabase</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );

  if (isModal) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Configuração Supabase e Script SQL"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      >
        {card}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050508] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-[420px] w-[620px] rounded-full bg-[#00E5FF]/[0.08] blur-[150px]" />
      </div>
      <div className="relative z-10 w-full flex justify-center">{card}</div>
    </div>
  );
}
