import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'manual';
}

const CONFIG_STORAGE_KEY = 'shark_designs_supabase_conn';

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export function validateSupabaseConfigInput(
  url: string,
  anonKey: string
): string | null {
  const trimmedUrl = url.trim();
  const trimmedKey = anonKey.trim();

  if (!trimmedUrl || !trimmedKey) {
    return 'Preenche a URL do Projeto Supabase e a Anon Key.';
  }

  try {
    const parsed = new URL(trimmedUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'A URL do Supabase deve começar por https://.';
    }
  } catch {
    return 'URL do Projeto Supabase inválida (ex: https://xyz.supabase.co).';
  }

  if (trimmedKey.length < 20) {
    return 'A Anon Key parece incompleta. Verifica a chave no painel Settings > API do Supabase.';
  }

  return null;
}

export function getSupabaseConfig(): SupabaseRuntimeConfig | null {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }

  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SupabaseRuntimeConfig>;
    if (parsed.url && parsed.anonKey) {
      return {
        url: parsed.url.trim(),
        anonKey: parsed.anonKey.trim(),
        source: 'manual',
      };
    }
  } catch {
    return null;
  }

  return null;
}

export function saveManualSupabaseConfig(url: string, anonKey: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    CONFIG_STORAGE_KEY,
    JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() })
  );
  cachedClient = null;
  cachedConfigKey = '';
}

export function clearManualSupabaseConfig(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(CONFIG_STORAGE_KEY);
  cachedClient = null;
  cachedConfigKey = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  const key = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedConfigKey === key) {
    return cachedClient;
  }

  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
  cachedConfigKey = key;
  return cachedClient;
}
