import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash, timingSafeEqual } from 'node:crypto';
import { GEMINI_MODELS, getGenAIClient, isQuotaError, withTimeout } from './gemini.js';

/**
 * Assistente HENIZA no WhatsApp (Evolution API -> webhook -> Gemini grátis).
 * Nasce DESLIGADO: sem WHATSAPP_WEBHOOK_SECRET na Vercel responde 503.
 * Sem EVOLUTION_* configurado, não envia nada (dry-run só devolve a resposta
 * no JSON, atrás do segredo). Nenhuma chave no código.
 */

const MENU = [
  'Olá! Sou o Assistente HENIZA 🔧 Posso ajudar com:',
  '1) Cursos HENIZA EDUCA (preços e links)',
  '2) OficIA para oficinas (teste grátis de 7 dias)',
  '3) Falar com um humano',
  'É só responder com o número ou escrever sua dúvida.',
].join('\n');

const HUMAN = 'Vou chamar um humano da HENIZA pra te atender por aqui. Se preferir, escreva para contato@heniza.com. Obrigado pela paciência! 🙏';

function norm(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Respostas curadas: preço/link nunca dependem de IA. null = não casou. */
export function curatedReply(raw: string): string | null {
  const t = norm(raw.trim());
  if (/^(oi|ola|bom dia|boa tarde|boa noite|menu|inicio|comecar)$/.test(t) || t === '0') return MENU;
  if (/\b(humano|atendente|pessoa|reclamacao|reclamar|suporte)\b/.test(t) || t === '3') return HUMAN;
  if (/(oficia|oficina|sistema|teste gratis|trial)/.test(t) && !/(curso|aula)/.test(t)) {
    return [
      'O OficIA é a plataforma da HENIZA para oficinas: recepção, diagnóstico com prova antes de condenar peça, orçamento aprovado pelo cliente e entrega registrada.',
      '✅ Teste grátis de 7 dias, sem cartão e sem cobrança automática: https://oficia.heniza.com',
      'Depois do teste: sem mensalidade, 2% só sobre serviço aprovado, pago e entregue.',
      'Quer que um humano te ajude a começar? Responda 3.',
    ].join('\n');
  }
  if (/(curso|aula|educa|aprender|certificado)/.test(t) || t === '1') {
    return [
      'HENIZA EDUCA — cursos livres complementares, com certificado de conclusão verificável no fim (não é diploma técnico/MEC):',
      '• OficIA promocional no site: técnica R$ 97 (primeiros 100), gestão sem técnica R$ 97, completa R$ 179 (regular R$ 259), Pix ou cartão até 3x',
      '• Instrumentos (violão, cavaquinho, piano, viola): R$ 127 cada',
      '• Música e Teoria Musical: R$ 97 cada',
      '• IA Tech: R$ 67 / R$ 97 / R$ 127',
      '• Combo Cult (6 cursos): R$ 347 · EDUCA completa (14 cursos): R$ 597',
      'Catálogo e introduções grátis: https://educa.heniza.com/cursos',
    ].join('\n');
  }
  if (/(preco|valor|quanto custa|pix|pagamento|cartao|parcel)/.test(t)) {
    return 'Preços reais, sem letra miúda: OficIA promocional: técnica R$ 97 (primeiros 100), gestão R$ 97, completa R$ 179 (regular R$ 259), Pix ou cartão até 3x; instrumentos R$ 127; Música/Teoria R$ 97; IA Tech R$ 67–127, Pix ou cartão até 3x. Garantia de 7 dias. Detalhes: https://educa.heniza.com/cursos';
  }
  if (/(sonora|musica com ia|gerar musica)/.test(t)) {
    return 'O Sonora (música com IA da HENIZA Cult) está em desenvolvimento no momento — uso grátis liberado, sem venda por enquanto: https://sonora.heniza.com';
  }
  if (/(heniza|holding|quem sao|empresa)/.test(t)) {
    return 'A HENIZA é uma holding brasileira: Tech · Cult · Art · SANTÉ · EDUCA. Comece por https://heniza.com — cursos em educa.heniza.com e OficIA para oficinas em oficia.heniza.com.';
  }
  return null;
}

const PERSONA = `Você é o Assistente HENIZA no WhatsApp, atendimento oficial da holding brasileira HENIZA (Tech, Cult, Art, SANTÉ, EDUCA).
Responda em português, curto e direto (máx. ~600 caracteres), tom de balcão de oficina: claro, sem enrolação.
FATOS REAIS (use só estes; nunca invente função, preço, prazo ou promessa):
- OficIA (oficia.heniza.com): plataforma para oficinas, prova antes de condenar peça, teste grátis 7 dias sem cartão, depois sem mensalidade e 2% sobre serviço aprovado+pago+entregue.
- Cursos EDUCA (educa.heniza.com/cursos): curso livre complementar, certificado de conclusão verificável só no fim, NÃO é diploma técnico nem MEC. OficIA promocional sem prazo anunciado: técnica R$ 97 só primeiros 100, gestão sem técnica R$ 97 (regular 162), completa R$ 179 (regular 259), Pix ou cartão até 3x; instrumentos R$ 127; Música/Teoria R$ 97; IA Tech R$ 67/97/127, Pix ou cartão até 3x; Combo Cult R$ 347; EDUCA completa R$ 597. Garantia 7 dias.
- Sonora em desenvolvimento, uso grátis, sem venda. Art e SANTÉ em desenvolvimento.
- Contato humano: contato@heniza.com.
Se não souber ou fugir do escopo, diga que vai chamar um humano e ofereça contato@heniza.com. Nunca peça senha, código ou dados de cartão. Nunca confirme pagamento nem libere acesso: isso é conferido pelo sistema/humano.`;

async function aiReply(message: string): Promise<string | null> {
  const ai = getGenAIClient();
  if (!ai) return null;
  for (const model of GEMINI_MODELS) {
    try {
      const r = await withTimeout(ai.models.generateContent({
        model,
        contents: `${PERSONA}\n\nMensagem do cliente: ${message.slice(0, 1000)}`,
      }), 20_000);
      const text = r.text?.trim();
      if (text) return text.slice(0, 1200);
    } catch (err) {
      if (isQuotaError(err)) return null; // cota grátis: não queimar no 2º modelo
    }
  }
  return null;
}

// Rate limit em memória (por instância): protege cota grátis e anti-spam.
const hits = new Map<string, number[]>();
function rateLimited(key: string, max: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((ts) => now - ts < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

function secretOk(req: VercelRequest, expected: string): boolean {
  const given = String(req.headers['x-webhook-secret'] || req.headers['apikey'] || '');
  if (!given) return false;
  const a = createHash('sha256').update(given).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

export type ParsedMessage = { number: string; text: string } | { ignore: string };

/** Extrai mensagem de texto do payload Evolution (messages.upsert). */
export function parseEvolution(body: Record<string, unknown>): ParsedMessage {
  const event = String(body.event || '');
  if (event && !/messages\.upsert/i.test(event)) return { ignore: `event:${event}` };
  const data = (body.data || {}) as Record<string, unknown>;
  const key = (data.key || {}) as Record<string, unknown>;
  if (key.fromMe === true) return { ignore: 'fromMe' };
  const jid = String(key.remoteJid || '');
  if (!jid) return { ignore: 'no-jid' };
  if (jid.endsWith('@g.us')) return { ignore: 'group' };
  if (jid.endsWith('@broadcast') || jid.startsWith('status@')) return { ignore: 'broadcast' };
  const msg = (data.message || {}) as Record<string, unknown>;
  const ext = (msg.extendedTextMessage || {}) as Record<string, unknown>;
  const text = String(msg.conversation || ext.text || '').trim();
  if (!text) return { ignore: 'no-text' };
  const number = jid.replace(/@.*$/, '').replace(/\D/g, '');
  if (!number) return { ignore: 'no-number' };
  return { number, text: text.slice(0, 2000) };
}

async function sendEvolution(number: string, text: string): Promise<boolean> {
  const url = process.env.EVOLUTION_API_URL;
  const instance = process.env.EVOLUTION_INSTANCE;
  const apiKey = process.env.EVOLUTION_API_KEY;
  if (!url || !instance || !apiKey) return false;
  const r = await fetch(`${url.replace(/\/$/, '')}/message/sendText/${encodeURIComponent(instance)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: apiKey },
    body: JSON.stringify({ number, text }),
  });
  return r.ok;
}

export async function whatsappHandler(req: VercelRequest, res: VercelResponse) {
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET;
  if (!secret) return res.status(503).json({ ok: false, error: 'Assistente WhatsApp desligado (sem segredo configurado).' });
  if (req.method === 'GET') return res.status(200).json({ ok: true, service: 'heniza-whatsapp', configured: Boolean(process.env.EVOLUTION_API_URL) });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  if (!secretOk(req, secret)) return res.status(401).json({ ok: false, error: 'Não autorizado.' });

  const body = (typeof req.body === 'string' ? safeJson(req.body) : req.body || {}) as Record<string, unknown>;
  const parsed = parseEvolution(body);
  if ('ignore' in parsed) return res.status(200).json({ ok: true, ignored: parsed.ignore });
  if (rateLimited(`n:${parsed.number}`, 10) || rateLimited('global', 60)) {
    return res.status(200).json({ ok: true, ignored: 'rate-limit' });
  }

  const reply = curatedReply(parsed.text) || (await aiReply(parsed.text)) || `${MENU}\n\n(Se for outro assunto, responda 3 que um humano assume.)`;
  let sent = false;
  try { sent = await sendEvolution(parsed.number, reply); } catch { sent = false; }
  return res.status(200).json({ ok: true, sent, dryRun: !sent, reply });
}

function safeJson(s: string): Record<string, unknown> {
  try { return JSON.parse(s); } catch { return {}; }
}
