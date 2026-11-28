import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const supabaseServerClient =
  process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY
    ? createClient(
        process.env.VITE_SUPABASE_URL,
        process.env.VITE_SUPABASE_ANON_KEY
      )
    : null;

interface CopilotRequestBody {
  mode: 'delivery_message' | 'discord_structure' | 'fivem_announcement';
  clientName: string;
  serverName: string;
  serviceSummary: string;
  protectionType?: string;
  resmonTarget?: string;
  technicianRole?: string;
  extraNotes?: string;
}

function buildSystemInstruction(mode: CopilotRequestBody['mode']): string {
  const baseBrand =
    'És o Copiloto Operacional Sénior da agência Shark Designs — FiveM & Discord Studio (sharkdesigns.tech | shark.designs@gmail.com). Responde sempre em Português de Portugal profissional, claro e pronto a copiar para Discord ou FiveM.';

  if (mode === 'delivery_message') {
    return `${baseBrand}
Gera uma Mensagem de Entrega Oficial formatada em Markdown para colar num ticket do Discord.
Deve incluir obrigatoriamente:
- Saudação profissional dirigida ao dono do servidor
- Resumo técnico detalhado do que foi entregue
- Informação de proteção/entrega (Cfx.re Keymaster Escrow ou Open Source) e otimização Resmon
- Nota explícita da **Garantia Técnica de 30 Dias** da Shark Designs (correção de bugs e suporte pós-entrega incluídos)
- Instruções rápidas de instalação/ativação e pedido de feedback.`;
  }

  if (mode === 'discord_structure') {
    return `${baseBrand}
Gera uma Estrutura Completa de Canais, Categorias e Permissões para um novo Setup de Servidor Discord de FiveM RP.
Deve incluir:
- Categorias organizadas (Informação & Regras, Comunidade & RP, Facções/Empregos, Suporte & Whitelist, Staff & Logs Privados)
- Canais de texto e voz relevantes com emojis limpos e descrição de permissões (@everyone, Verificado, Staff, Administração)
- Recomendações de automação com os bots Shark Tickets, Shark Protection e Shark Moderation.`;
  }

  return `${baseBrand}
Gera um Anúncio de Divulgação de alto impacto formatado em Markdown para publicar no Discord (anúncios, parcerias ou comunidade FiveM).
Deve incluir:
- Título apelativo sobre o servidor RP ou lançamento
- Destaques das funcionalidades (mapas exclusivos, sistemas otimizados a 0.01ms, economia equilibrada)
- Chamada à ação (Call to Action) clara com espaço para IP FiveM / Convite Discord
- Tom gamer premium alinhado com servidores de topo.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      supabaseEnvConfigured: Boolean(supabaseServerClient),
    });
  });

  app.post('/api/copilot', async (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

    if (!token) {
      res.status(401).json({
        error: 'Autenticação necessária. Inicia sessão para usar o Copiloto IA.',
      });
      return;
    }

    if (supabaseServerClient) {
      const { data, error } = await supabaseServerClient.auth.getUser(token);
      if (error || !data.user) {
        res.status(401).json({
          error: 'Sessão Supabase inválida ou expirada. Inicia sessão novamente.',
        });
        return;
      }
    }

    const body = req.body as Partial<CopilotRequestBody>;
    if (!body || !body.mode || !body.serverName) {
      res.status(400).json({
        error: 'Preenche o modo de geração e o nome do servidor/cidade RP antes de gerar.',
      });
      return;
    }

    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY não configurada no ambiente do servidor. Configura a chave em Settings > Secrets para ativar o Copiloto IA.',
      });
      return;
    }

    const userPrompt = [
      `Modo: ${body.mode}`,
      `Cidade / Servidor RP: ${body.serverName}`,
      `Cliente / Responsável: ${body.clientName || 'Equipa do Servidor'}`,
      `Serviço / Escopo: ${body.serviceSummary || 'Serviço personalizado Shark Designs'}`,
      body.protectionType ? `Tipo de Entrega/Proteção: ${body.protectionType}` : '',
      body.resmonTarget ? `Otimização Resmon: ${body.resmonTarget}` : '',
      body.technicianRole ? `Responsável Técnico: ${body.technicianRole}` : '',
      body.extraNotes ? `Notas adicionais da equipa: ${body.extraNotes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: buildSystemInstruction(body.mode),
        },
      });

      const content = response.text?.trim();
      if (!content) {
        res.status(502).json({
          error: 'O modelo Gemini devolveu uma resposta vazia. Tenta novamente.',
        });
        return;
      }

      res.json({
        content,
        model: 'gemini-4-hydrogen',
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Erro desconhecido ao comunicar com a API Gemini.';
      res.status(502).json({
        error: `Falha ao gerar conteúdo via Gemini: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shark Designs Studio ERP running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
