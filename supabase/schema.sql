-- ============================================================================
-- SHARK DESIGNS — FIVEM & DISCORD STUDIO (ERP, CRM & OPERAÇÕES)
-- Script SQL completo para colar no SQL Editor do Supabase
-- Cria: tech_team, tech_quotes, tech_projects, tech_clients, bot_settings, bot_logs + RLS + Realtime
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Função automática para atualizar updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 2. Tabela da Equipa & Cargos (tech_team)
CREATE TABLE IF NOT EXISTS public.tech_team (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  discord_handle TEXT NOT NULL,
  primary_role TEXT NOT NULL,
  department TEXT NOT NULL,
  specialty TEXT NOT NULL DEFAULT '',
  availability TEXT NOT NULL DEFAULT 'Disponível',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_tech_team_updated_at ON public.tech_team;
CREATE TRIGGER trg_tech_team_updated_at
  BEFORE UPDATE ON public.tech_team
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 3. Tabela de Orçamentos FiveM & Discord (tech_quotes)
CREATE TABLE IF NOT EXISTS public.tech_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  server_name TEXT NOT NULL,
  client_owner TEXT NOT NULL,
  client_discord TEXT NOT NULL DEFAULT '',
  service_id TEXT NOT NULL,
  extras JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_price NUMERIC(10,2) NOT NULL,
  min_days INTEGER NOT NULL,
  max_days INTEGER NOT NULL,
  is_urgent_48h BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Aprovado',
  converted_order_id UUID,
  created_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL DEFAULT '',
  created_by_role TEXT NOT NULL DEFAULT '',
  updated_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_tech_quotes_updated_at ON public.tech_quotes;
CREATE TRIGGER trg_tech_quotes_updated_at
  BEFORE UPDATE ON public.tech_quotes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 4. Tabela de Projetos / Quadro Kanban de Produção (tech_projects)
CREATE TABLE IF NOT EXISTS public.tech_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  server_name TEXT NOT NULL,
  client_owner TEXT NOT NULL,
  client_discord TEXT NOT NULL DEFAULT '',
  service_id TEXT NOT NULL,
  service_title TEXT NOT NULL,
  category TEXT NOT NULL,
  extras JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_price NUMERIC(10,2) NOT NULL,
  stage TEXT NOT NULL DEFAULT 'briefing',
  technician_role TEXT NOT NULL,
  assignee_name TEXT NOT NULL,
  protection_type TEXT NOT NULL DEFAULT 'Open Source',
  warranty_days INTEGER NOT NULL DEFAULT 30,
  resmon_ms NUMERIC(5,2) NOT NULL DEFAULT 0.01,
  is_urgent_48h BOOLEAN NOT NULL DEFAULT FALSE,
  deadline_iso TIMESTAMPTZ NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL DEFAULT '',
  created_by_role TEXT NOT NULL DEFAULT '',
  updated_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_tech_projects_updated_at ON public.tech_projects;
CREATE TRIGGER trg_tech_projects_updated_at
  BEFORE UPDATE ON public.tech_projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 5. Tabela de Clientes VIP, Parceiros & Candidaturas (tech_clients)
CREATE TABLE IF NOT EXISTS public.tech_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_type TEXT NOT NULL DEFAULT 'client', -- 'client' | 'partner' | 'application'
  owner_name TEXT NOT NULL DEFAULT '',
  discord_tag TEXT NOT NULL DEFAULT '',
  server_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  total_spent NUMERIC(10,2) NOT NULL DEFAULT 0,
  orders_count INTEGER NOT NULL DEFAULT 0,
  last_order_at TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  -- Campos para Parceiros & Candidaturas
  partner_category TEXT NOT NULL DEFAULT '',
  partner_tier TEXT NOT NULL DEFAULT '',
  partner_status TEXT NOT NULL DEFAULT 'Ativo',
  partner_benefit TEXT NOT NULL DEFAULT '',
  partner_contact TEXT NOT NULL DEFAULT '',
  members_count INTEGER NOT NULL DEFAULT 0,
  application_pitch TEXT NOT NULL DEFAULT '',
  submitted_at TEXT NOT NULL DEFAULT '',
  application_status TEXT NOT NULL DEFAULT 'Pendente',
  created_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name TEXT NOT NULL DEFAULT '',
  updated_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_tech_clients_updated_at ON public.tech_clients;
CREATE TRIGGER trg_tech_clients_updated_at
  BEFORE UPDATE ON public.tech_clients
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 6. Tabela de Estado & Definições Remotas dos 5 Bots (bot_settings)
CREATE TABLE IF NOT EXISTS public.bot_settings (
  id TEXT PRIMARY KEY, -- 'global_security' | 'bot-designs' | 'bot-tickets' | 'bot-commands' | 'bot-protection' | 'bot-moderation'
  setting_type TEXT NOT NULL DEFAULT 'bot', -- 'bot' | 'security'
  bot_name TEXT NOT NULL DEFAULT '',
  purpose TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Online', -- 'Online' | 'Offline'
  ping_ms INTEGER NOT NULL DEFAULT 20,
  uptime_pct NUMERIC(5,2) NOT NULL DEFAULT 99.95,
  uptime_display TEXT NOT NULL DEFAULT '14d 06h',
  guilds_count INTEGER NOT NULL DEFAULT 100,
  anti_links BOOLEAN NOT NULL DEFAULT TRUE,
  anti_spam BOOLEAN NOT NULL DEFAULT TRUE,
  lockdown_mode BOOLEAN NOT NULL DEFAULT FALSE,
  anti_raid BOOLEAN NOT NULL DEFAULT TRUE,
  auto_tickets BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_bot_settings_updated_at ON public.bot_settings;
CREATE TRIGGER trg_bot_settings_updated_at
  BEFORE UPDATE ON public.bot_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 7. Tabela de Logs de Moderação & Tickets Discord (bot_logs)
CREATE TABLE IF NOT EXISTS public.bot_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id TEXT NOT NULL,
  bot_name TEXT NOT NULL,
  category TEXT NOT NULL, -- 'Moderação' | 'Tickets' | 'Proteção' | 'Comandos'
  severity TEXT NOT NULL DEFAULT 'info', -- 'info' | 'warning' | 'critical' | 'success'
  server_name TEXT NOT NULL DEFAULT '',
  target_user TEXT NOT NULL DEFAULT '',
  moderator_name TEXT NOT NULL DEFAULT '',
  action_title TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Índices para queries rápidas
CREATE INDEX IF NOT EXISTS idx_tech_quotes_created_at ON public.tech_quotes (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tech_projects_stage ON public.tech_projects (stage);
CREATE INDEX IF NOT EXISTS idx_tech_projects_deadline ON public.tech_projects (deadline_iso);
CREATE INDEX IF NOT EXISTS idx_tech_clients_type ON public.tech_clients (record_type);
CREATE INDEX IF NOT EXISTS idx_tech_team_auth_user ON public.tech_team (auth_user_id);
CREATE INDEX IF NOT EXISTS idx_bot_settings_type ON public.bot_settings (setting_type);
CREATE INDEX IF NOT EXISTS idx_bot_logs_created_at ON public.bot_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bot_logs_category ON public.bot_logs (category);

-- 9. Segurança Row Level Security (RLS) - Apenas equipa autenticada
ALTER TABLE public.tech_team ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tech_quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tech_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tech_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bot_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Equipa autenticada gere tech_team" ON public.tech_team;
CREATE POLICY "Equipa autenticada gere tech_team"
  ON public.tech_team
  FOR ALL
  TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Equipa autenticada gere tech_quotes" ON public.tech_quotes;
CREATE POLICY "Equipa autenticada gere tech_quotes"
  ON public.tech_quotes
  FOR ALL
  TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Equipa autenticada gere tech_projects" ON public.tech_projects;
CREATE POLICY "Equipa autenticada gere tech_projects"
  ON public.tech_projects
  FOR ALL
  TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Equipa autenticada gere tech_clients" ON public.tech_clients;
CREATE POLICY "Equipa autenticada gere tech_clients"
  ON public.tech_clients
  FOR ALL
  TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Equipa autenticada gere bot_settings" ON public.bot_settings;
CREATE POLICY "Equipa autenticada gere bot_settings"
  ON public.bot_settings
  FOR ALL
  TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Equipa autenticada gere bot_logs" ON public.bot_logs;
CREATE POLICY "Equipa autenticada gere bot_logs"
  ON public.bot_logs
  FOR ALL
  TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 10. Ativar Supabase Realtime nas 6 tabelas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'tech_team'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tech_team;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'tech_quotes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tech_quotes;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'tech_projects'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tech_projects;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'tech_clients'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tech_clients;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'bot_settings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bot_settings;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'bot_logs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bot_logs;
  END IF;
END $$;

-- 11. Dados Iniciais (Seed) da Shark Designs Studio
INSERT INTO public.tech_team (name, email, discord_handle, primary_role, department, specialty, availability)
VALUES
  ('Henrique Moura', 'ceo@sharkdesigns.tech', 'moura.ceo', '👑 CEO & Founder', 'Direção & Gestão', 'Arquitetura Estratégica, Keymaster & Grandes Contas', 'Disponível'),
  ('Joana Monteiro', 'coo@sharkdesigns.tech', 'joana.coo', '⚙️ Diretor Operacional (COO)', 'Direção & Gestão', 'SLA 48h, Capacidade de Produção & Qualidade', 'Em Produção'),
  ('Diogo Neves', 'pm@sharkdesigns.tech', 'neves.pm', '📊 Gestor de Projetos', 'Direção & Gestão', 'Briefings, Kanban & Demos ao Vivo', 'Disponível'),
  ('Kael Vance', 'kael@sharkdesigns.tech', 'kael.mapper', '🗺️ Lead Mapper & MLO Architect', 'Design, Mapas & Vídeo', 'MLOs Exclusivos, Portais de Oclusão & LODs', 'Em Produção'),
  ('Rafael Costa', 'rafa@sharkdesigns.tech', 'rafa.botdev', '🤖 Lead Bot Developer', 'Engenharia & Desenvolvimento', 'Bots Discord, Shark Tickets & Slash Commands', 'Em Produção'),
  ('Tomas Nogueira', 'tomas@sharkdesigns.tech', 'tomas.sec', '🛡️ Security & Protection Dev', 'Engenharia & Desenvolvimento', 'Shark Protection, Anti-Raid & Anti-Nuke', 'Em Produção'),
  ('Mateus Lopes', 'mateus@sharkdesigns.tech', 'mateus.fivem', '⚡ FiveM Scripter Sénior', 'Engenharia & Desenvolvimento', 'QBCore, ESX & Otimização Resmon 0.01ms', 'Disponível'),
  ('Inês Ribeiro', 'ines@sharkdesigns.tech', 'ines.uiux', '🎨 Senior UI/UX Designer', 'Design, Mapas & Vídeo', 'HUDs NUI, Loading Screens & Branding Animado', 'Em Produção'),
  ('Carla Baptista', 'carla@sharkdesigns.tech', 'carla.qa', '🧪 Tester QA & Resmon Auditor', 'QA, Moderação & Suporte', 'Stress Test FPS, Colisões & Auditoria 0.01ms', 'Em Testes QA'),
  ('Leonor Azevedo', 'leonor@sharkdesigns.tech', 'leonor.suporte', '🎫 Agente de Suporte & Tickets', 'QA, Moderação & Suporte', 'Suporte Pós-Venda & Garantia 30 Dias', 'Disponível')
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.tech_projects (
  code, server_name, client_owner, client_discord, service_id, service_title, category,
  extras, total_price, stage, technician_role, assignee_name, protection_type,
  warranty_days, resmon_ms, is_urgent_48h, deadline_iso, notes, created_by_name, created_by_role, updated_by_name
)
VALUES
  ('SHK-2401', 'Prestige RP', 'Rodrigo Almeida', 'rodrigo.prestige', 'full-pack', 'Pack Completo Servidor: Discord + Bot + MLO + Branding', 'Packs Completos', '["whitelist-tickets"]'::jsonb, 910, 'qa-resmon', 'Lead Mapper', 'Kael Vance', 'Cfx.re Escrow', 30, 0.01, FALSE, NOW() + INTERVAL '8 days', 'Hospital Central Prestige + Setup Discord completo com Whitelist automática.', 'Henrique Moura', '👑 CEO & Founder', 'Kael Vance'),
  ('SHK-2402', 'Atlantis RP', 'Diogo Ferreira', 'diogo_atlantis', 'discord-setup', 'Setup Completo de Servidor Discord', 'Setups Discord', '["whitelist-tickets","urgent-48h"]'::jsonb, 175.5, 'development', 'Lead Bot Developer', 'Rafael Costa', 'Open Source', 30, 0.01, TRUE, NOW() + INTERVAL '14 hours', 'Entrega urgente 48h para inauguração da Season 3 de Atlantis RP.', 'Joana Monteiro', '⚙️ Diretor Operacional (COO)', 'Rafael Costa'),
  ('SHK-2403', 'NightCity RP', 'Beatriz Sousa', 'bia.nightcity', 'fivem-mlo', 'Mapa / MLO Exclusivo FiveM', 'Mapas & MLOs', '["hud-loading"]'::jsonb, 430, 'live-demo', 'Senior UI/UX Designer', 'Inês Ribeiro', 'Cfx.re Escrow', 30, 0.01, FALSE, NOW() + INTERVAL '3 days', 'Concessionário Cyber & HUD NUI reativa validados a 0.01ms em servidor staging.', 'Diogo Neves', '📊 Gestor de Projetos', 'Inês Ribeiro'),
  ('SHK-2404', 'Street Kings RP', 'Lucas Martins', 'lucas.skrp', 'protection-bot', 'Bot de Discord Protection Personalizado', 'Bots Personalizados', '["branding-animated","urgent-48h"]'::jsonb, 143, 'briefing', 'Lead Bot Developer', 'Tomas Nogueira', 'Open Source', 30, 0.01, TRUE, NOW() + INTERVAL '31 hours', 'Bot anti-raid dedicado + banners animados para abertura de candidaturas.', 'Joana Monteiro', '⚙️ Diretor Operacional (COO)', 'Joana Monteiro'),
  ('SHK-2405', 'Vanguard RP', 'Gonçalo Silva', 'goncalo.vanguard', 'fivem-mlo', 'Mapa / MLO Exclusivo FiveM', 'Mapas & MLOs', '["branding-animated"]'::jsonb, 400, 'delivered', 'FiveM Scripter', 'Mateus Lopes', 'Cfx.re Escrow', 30, 0.01, FALSE, NOW() - INTERVAL '2 days', 'Quartel PSP Vanguard entregue via Keymaster Escrow. Garantia ativa.', 'Henrique Moura', '👑 CEO & Founder', 'Mateus Lopes'),
  ('SHK-2406', 'Horizon City RP', 'André Tavares', 'andre.horizon', 'discord-bot', 'Bot de Discord Personalizado', 'Bots Personalizados', '["urgent-48h"]'::jsonb, 65, 'qa-resmon', 'Lead Bot Developer', 'Rafael Costa', 'Open Source', 30, 0.01, TRUE, NOW() + INTERVAL '6 hours', 'Bot de gestão de facções e logs de economia conectado ao txAdmin.', 'Rafael Costa', '🤖 Lead Bot Developer', 'Carla Baptista')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.tech_quotes (
  code, server_name, client_owner, client_discord, service_id, extras,
  total_price, min_days, max_days, is_urgent_48h, status, created_by_name, created_by_role, updated_by_name
)
VALUES
  ('ORC-881', 'Prestige RP', 'Rodrigo Almeida', 'rodrigo.prestige', 'full-pack', '["whitelist-tickets"]'::jsonb, 910, 31, 62, FALSE, 'Convertido', 'Henrique Moura', '👑 CEO & Founder', 'Henrique Moura'),
  ('ORC-882', 'Eclipse Bay RP', 'Mariana Pires', 'mari.eclipse', 'discord-setup', '["whitelist-tickets","branding-animated"]'::jsonb, 185, 6, 9, FALSE, 'Aprovado', 'Diogo Neves', '📊 Gestor de Projetos', 'Diogo Neves'),
  ('ORC-883', 'Nova Lisboa RP', 'Duarte Mendes', 'duarte.nlrp', 'fivem-mlo', '["branding-animated"]'::jsonb, 400, 17, 33, FALSE, 'Enviado', 'Joana Monteiro', '⚙️ Diretor Operacional (COO)', 'Joana Monteiro')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.tech_clients (
  record_type, owner_name, discord_tag, server_name, email, total_spent, orders_count, last_order_at, notes
)
SELECT * FROM (VALUES
  ('client', 'Rodrigo Almeida', 'rodrigo.prestige', 'Prestige RP', 'admin@prestigerp.pt', 910.00, 2, '2026-11-10', 'Fundador Prestige RP — Pack Completo + suporte mensal contínuo.'),
  ('client', 'Beatriz Sousa', 'bia.nightcity', 'NightCity RP', 'bia@nightcityrp.com', 430.00, 2, '2026-11-12', 'Foco em MLOs cyber e interfaces HUD NUI de alta fluidez.'),
  ('client', 'Gonçalo Silva', 'goncalo.vanguard', 'Vanguard RP', 'goncalo@vanguardrp.pt', 400.00, 1, '2026-11-06', 'Entrega Keymaster Escrow concluída sem incidentes.'),
  ('client', 'Diogo Ferreira', 'diogo_atlantis', 'Atlantis RP', 'diogo@atlantisrp.gg', 175.50, 1, '2026-11-26', 'Pedido urgente 48h para reestruturação do Discord.'),
  ('client', 'Lucas Martins', 'lucas.skrp', 'Street Kings RP', 'lucas@streetkings.gg', 143.00, 1, '2026-11-27', 'Segurança reforçada contra ataques raid.'),
  ('client', 'André Tavares', 'andre.horizon', 'Horizon City RP', 'andre@horizoncity.pt', 65.00, 1, '2026-11-26', 'Primeiro serviço — Bot Discord com entrega 48h.')
) AS seed(record_type, owner_name, discord_tag, server_name, email, total_spent, orders_count, last_order_at, notes)
WHERE NOT EXISTS (SELECT 1 FROM public.tech_clients WHERE record_type = 'client');

INSERT INTO public.tech_clients (
  record_type, server_name, partner_category, partner_tier, partner_status, partner_benefit, partner_contact
)
SELECT * FROM (VALUES
  ('partner', 'Cfx.re / FiveM', 'Plataforma & Keymaster Escrow', 'Oficial Ecossistema', 'Ativo', 'Publicação certificada no Cfx.re Portal e Asset Escrow encriptado', 'portal.cfx.re'),
  ('partner', 'txAdmin', 'Gestão & Telemetria de Servidores', 'Tecnológico', 'Ativo', 'Webhooks integrados no Shark Commands para alertas de reinício e crashes', 'txadmin.gg'),
  ('partner', 'Tebex', 'Monetização & Pagamentos FiveM', 'Oficial Ecossistema', 'Ativo', 'Entrega automática Keymaster e sincronização imediata de cargos VIP Discord', 'tebex.io'),
  ('partner', 'ZAP-Hosting', 'Infraestrutura VPS & Game Servers', 'Afiliado', 'Ativo', '15% de desconto em servidores FiveM e VPS para clientes Shark Designs', 'zap-hosting.com')
) AS seed(record_type, server_name, partner_category, partner_tier, partner_status, partner_benefit, partner_contact)
WHERE NOT EXISTS (SELECT 1 FROM public.tech_clients WHERE record_type = 'partner');

INSERT INTO public.tech_clients (
  record_type, server_name, discord_tag, members_count, application_pitch, submitted_at, application_status
)
SELECT * FROM (VALUES
  ('application', 'Imperium RP Portugal', 'ricardo.imperium', 4200, 'Servidor Whitelist com 180 jogadores diários; pretendemos parceria de showcases e cupão exclusivo para a comunidade.', '2026-11-27', 'Pendente'),
  ('application', 'Costa Sul Roleplay', 'sofia.costasul', 1850, 'Projeto em expansão com foco em MLOs exclusivos e divulgação mútua nos canais de anúncios.', '2026-11-25', 'Pendente'),
  ('application', 'Lusitano Scripts Lab', 'pedro.lusitano', 950, 'Integração técnica de scripts ESX/QBCore compatíveis com os nossos pacotes de servidor.', '2026-11-21', 'Aprovada')
) AS seed(record_type, server_name, discord_tag, members_count, application_pitch, submitted_at, application_status)
WHERE NOT EXISTS (SELECT 1 FROM public.tech_clients WHERE record_type = 'application');

INSERT INTO public.bot_settings (
  id, setting_type, bot_name, purpose, status, ping_ms, uptime_pct, uptime_display, guilds_count,
  anti_links, anti_spam, lockdown_mode, anti_raid, auto_tickets, updated_by_name
)
VALUES
  ('global_security', 'security', 'Configuração Global de Segurança', 'Regras remotas sincronizadas em todos os servidores Discord geridos', 'Online', 18, 99.98, '24d 04h', 148, TRUE, TRUE, FALSE, TRUE, TRUE, 'Tomas Nogueira'),
  ('bot-designs', 'bot', 'Shark Designs', 'Automação comercial, showcases & VIP sync', 'Online', 19, 99.98, '18d 14h', 148, TRUE, TRUE, FALSE, TRUE, TRUE, 'Rafael Costa'),
  ('bot-tickets', 'bot', 'Shark Tickets', 'Gestão de briefings, entregas e garantia 30 dias', 'Online', 22, 99.95, '15d 09h', 112, TRUE, TRUE, FALSE, TRUE, TRUE, 'Leonor Azevedo'),
  ('bot-commands', 'bot', 'Shark Commands', 'Slash commands de utilidade FiveM & txAdmin bridge', 'Online', 24, 99.91, '12d 21h', 94, TRUE, TRUE, FALSE, TRUE, TRUE, 'Rafael Costa'),
  ('bot-protection', 'bot', 'Shark Protection', 'Anti-raid, anti-nuke & verificação biométrica Discord', 'Online', 16, 99.99, '24d 04h', 136, TRUE, TRUE, FALSE, TRUE, TRUE, 'Tomas Nogueira'),
  ('bot-moderation', 'bot', 'Shark Moderation', 'Auditoria de logs, automod e controlo de cargos', 'Online', 21, 99.94, '16d 11h', 118, TRUE, TRUE, FALSE, TRUE, TRUE, 'Vasco Fonseca')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bot_logs (
  bot_id, bot_name, category, severity, server_name, target_user, moderator_name, action_title, details, created_at
)
SELECT * FROM (VALUES
  ('bot-protection', 'Shark Protection', 'Proteção', 'critical', 'Street Kings RP', 'raid_bot_9912', 'Auto-Guard v4', 'Tentativa de Raid Bloqueada', '14 contas recém-criadas colocadas em quarentena automática ao tentar entrar em simultâneo.', NOW() - INTERVAL '12 minutes'),
  ('bot-tickets', 'Shark Tickets', 'Tickets', 'success', 'Prestige RP', 'rodrigo.prestige', 'Leonor Azevedo', 'Ticket #TKT-4920 Fechado & Transcrito', 'Entrega oficial SHK-2401 validada com garantia técnica de 30 dias anexada.', NOW() - INTERVAL '28 minutes'),
  ('bot-moderation', 'Shark Moderation', 'Moderação', 'warning', 'Atlantis RP', 'ghost_player77', 'Shark AutoMod', 'Link Externo Removido (Anti-Links)', 'Convite discord.gg não autorizado eliminado no canal #geral com timeout de 15m.', NOW() - INTERVAL '47 minutes'),
  ('bot-tickets', 'Shark Tickets', 'Tickets', 'info', 'NightCity RP', 'bia.nightcity', 'Diogo Neves', 'Novo Ticket de Briefing #TKT-4924', 'Canal privado criado para revisão final da Demo ao Vivo do Concessionário Cyber.', NOW() - INTERVAL '1 hour'),
  ('bot-moderation', 'Shark Moderation', 'Moderação', 'warning', 'Horizon City RP', 'spammer_xx', 'Vasco Fonseca', 'Proteção Anti-Spam Acionada', '7 mensagens idênticas em 3 segundos detetadas e removidas automaticamente.', NOW() - INTERVAL '2 hours'),
  ('bot-designs', 'Shark Designs', 'Comandos', 'success', 'Vanguard RP', 'goncalo.vanguard', 'Tebex Sync', 'Cargo VIP 👑 Cliente Ouro Atribuído', 'Compra validada e cargo VIP sincronizado no Discord oficial da agência.', NOW() - INTERVAL '3 hours'),
  ('bot-commands', 'Shark Commands', 'Comandos', 'info', 'Prestige RP', 'txAdmin Webhook', 'Rafael Costa', 'Bridge txAdmin: Reinício Programado', 'Aviso de reinício 04:00 UTC publicado no canal #estado-servidor com 0.01ms Resmon.', NOW() - INTERVAL '5 hours'),
  ('bot-tickets', 'Shark Tickets', 'Tickets', 'info', 'Atlantis RP', 'diogo_atlantis', 'Leonor Azevedo', 'Ticket Urgente #TKT-4918 Aberto', 'SLA de 48h ativado para reestruturação de permissões e canais Discord.', NOW() - INTERVAL '7 hours')
) AS seed(bot_id, bot_name, category, severity, server_name, target_user, moderator_name, action_title, details, created_at)
WHERE NOT EXISTS (SELECT 1 FROM public.bot_logs);
