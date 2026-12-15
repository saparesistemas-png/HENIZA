import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  searchTechnicalNetwork,
  mergeNetworkIntoDiagnosis,
} from './_lib/networkSearch.js';
import {
  evaluateFaultsSnapshot,
  formatFaultsForPrompt,
  faultHints,
  type FaultEvent,
} from './_lib/faultEngine.js';
import {
  buildPreventivePlan,
  formatPreventiveForPrompt,
} from './_lib/preventiveMaintenance.js';
import { requireAiSession } from './_lib/aiGuard.js';
import { GEMINI_MODELS } from './_lib/gemini.js';
import { shopMemoryFor, formatMemoryForPrompt, type ShopMemory } from './_lib/learningStore.js';
import {
  platformMemoryFor,
  formatPlatformMemoryForPrompt,
  type PlatformMemory,
} from './_lib/platformKnowledgeStore.js';
import {
  findSystemUpdates,
  formatSystemUpdatesForPrompt,
} from './_lib/systemUpdates.js';

export const config = { maxDuration: 60 };
const REQUEST_TIMEOUT_MS = 50_000;

type LiveObdReading = {
  id: string;
  name?: string;
  value: number | null;
  unit?: string;
  ok?: boolean;
};

type OficCase = {
  vehicleLabel?: string;
  make?: string;
  model?: string;
  year?: string;
  plate?: string;
  symptom?: string;
  codes?: string[];
  evidence?: string[];
  missing?: string[];
  nextQuestion?: string;
  searchText?: string;
};

type Payload = {
  ofic?: boolean;
  oficCase?: OficCase;
  description?: string;
  image?: string;
  audio?: string;
  video?: string;
  plate?: string;
  chassis?: string;
  make?: string;
  model?: string;
  propulsionType?: string;
  isEvAlternative?: boolean;
  clientId?: string;
  liveObd?: LiveObdReading[];
  odometerKm?: number;
};

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('TIMEOUT')), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function extractJson(text: string): Record<string, unknown> | null {
  try {
    return JSON.parse(text.trim());
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

function formatLiveObd(list?: LiveObdReading[]): string {
  if (!list?.length) return '';
  const lines = list
    .filter((r) => r.value != null && !Number.isNaN(Number(r.value)))
    .map((r) => `- ${r.name || r.id}: ${r.value}${r.unit ? ' ' + r.unit : ''}`);
  if (!lines.length) return '';
  return ['DADOS OBD AO VIVO (scanner/ELM327):', ...lines].join('\n');
}

function liveObdHints(list?: LiveObdReading[]): string[] {
  if (!list?.length) return [];
  const hints: string[] = [];
  const byId = Object.fromEntries(list.map((r) => [r.id, r]));
  const cool = byId.coolant?.value;
  const rpm = byId.rpm?.value;
  const stft = byId.stft_b1?.value;
  const volt = byId.voltage?.value;
  if (cool != null && cool >= 110) hints.push('ECT elevada — risco de superaquecimento');
  if (cool != null && cool < 70 && rpm != null && rpm > 500)
    hints.push('ECT baixa com motor girando — termostato/ECT');
  if (stft != null && Math.abs(stft) > 15) hints.push('STFT fora de faixa — mistura irregular');
  if (volt != null && volt < 12.2) hints.push('Tensão do módulo baixa');
  return hints;
}

function faultsFromLive(list?: LiveObdReading[]): FaultEvent[] {
  if (!list?.length) return [];
  return evaluateFaultsSnapshot(
    list.map((r) => ({ id: r.id, value: r.value, unit: r.unit, ok: r.ok }))
  );
}

function attachSystemUpdates(p: Payload, data: Record<string, unknown>): Record<string, unknown> {
  const advice = findSystemUpdates({
    description: p.description,
    make: p.make,
    isEv: p.isEvAlternative,
  });
  if (!advice.campaigns.length) return data;
  const checks = (data.correctiveChecklist as string[]) || [];
  return {
    ...data,
    systemUpdates: {
      campaigns: advice.campaigns.map((c) => ({
        id: c.id,
        title: c.title,
        systems: c.systems,
        severity: c.severity,
        procedure: c.id === 'ev_bms' ? ['Interromper a intervenção e encaminhar a técnico certificado, conforme procedimento oficial do fabricante.'] : c.procedure,
        notes: c.id === 'ev_bms' ? 'Sistema de alta tensão: não executar procedimentos sem certificação e orientação oficial do fabricante.' : c.notes,
        tools: c.id === 'ev_bms' ? [] : c.tools,
      })),
      summaryLines: advice.summaryLines,
    },
    correctiveChecklist: Array.from(new Set([...advice.checklist.slice(0, 4), ...checks])).slice(
      0,
      12
    ),
  };
}

function attachPreventive(p: Payload, data: Record<string, unknown>): Record<string, unknown> {
  const plan = buildPreventivePlan({
    make: p.make,
    model: p.model,
    description: p.description,
    isEv: p.isEvAlternative,
    odometerKm: p.odometerKm,
  });
  const prevList = plan.checklist.slice(0, 8);
  const existingPrev = (data.preventiveChecklist as string[]) || [];
  const existingBudget = (data.budgetItems as any[]) || [];
  return {
    ...data,
    preventiveChecklist: Array.from(new Set([...prevList, ...existingPrev])).slice(0, 12),
    preventivePlan: {
      vehicleLabel: plan.vehicleLabel,
      items: plan.items.map((i) => ({
        id: i.id,
        name: i.name,
        category: i.category,
        intervalKm: i.intervalKm,
        intervalMonths: i.intervalMonths,
        priority: i.priority,
        dueReason: i.dueReason,
        estimatedCostBrl: i.estimatedCostBrl,
      })),
      disclaimer: plan.disclaimer,
    },
    budgetItems: [
      ...existingBudget,
      ...plan.budgetHints
        .filter((b) => !existingBudget.some((e) => e.item === b.item))
        .slice(0, 4),
    ].slice(0, 10),
  };
}

function parseBody(body: unknown): { ok: true; payload: Payload } | { ok: false; message: string } {
  if (!body || typeof body !== 'object') return { ok: false, message: 'Body invalido.' };
  const b = body as Record<string, unknown>;
  const description = b.description ? String(b.description).trim() : '';
  const image = typeof b.image === 'string' ? b.image : undefined;
  const audio = typeof b.audio === 'string' ? b.audio : undefined;
  const video = typeof b.video === 'string' ? b.video : undefined;
  const chassis = b.chassis ? String(b.chassis).trim() : '';
  const liveObd = Array.isArray(b.liveObd)
    ? (b.liveObd as any[])
        .slice(0, 24)
        .map((r) => ({
          id: String(r?.id || ''),
          name: r?.name ? String(r.name) : undefined,
          value: r?.value == null || r?.value === '' ? null : Number(r.value),
          unit: r?.unit ? String(r.unit) : undefined,
          ok: r?.ok !== false,
        }))
        .filter((r) => r.id)
    : undefined;

  if (!(description || image || audio || video || chassis || (liveObd && liveObd.length))) {
    return { ok: false, message: 'Manda uma foto, vídeo, áudio ou escreve o que o carro apresenta.' };
  }
  const ofic = Boolean(b.ofic);
  if (ofic) {
    const media = [image, audio, video].filter(Boolean) as string[];
    const invalid = media.some(
      (item) => !/^data:(?:image|audio|video)\/[\w.+-]+;base64,[A-Za-z0-9+/=\s]+$/.test(item)
    );
    if (invalid) return { ok: false, message: 'Arquivo inválido. Manda foto, vídeo ou áudio.' };
    if (media.reduce((sum, item) => sum + item.length, 0) > 4_100_000) {
      return {
        ok: false,
        message: 'Arquivo grande demais. Grava vídeo até 45 segundos ou áudio até 1 minuto.',
      };
    }
  }
  return {
    ok: true,
    payload: {
      ofic,
      description,
      image,
      audio,
      video,
      chassis,
      plate: b.plate ? String(b.plate).trim() : '',
      make: b.make ? String(b.make).trim() : '',
      model: b.model ? String(b.model).trim() : '',
      propulsionType: b.propulsionType ? String(b.propulsionType) : '',
      isEvAlternative: Boolean(b.isEvAlternative),
      clientId: b.clientId ? String(b.clientId) : undefined,
      liveObd,
      odometerKm:
        b.odometerKm != null && b.odometerKm !== '' ? Number(b.odometerKm) : undefined,
    },
  };
}

function buildPrompt(p: Payload, networkSummary: string, memory?: ShopMemory, platformMemory?: PlatformMemory): string {
  const faults = faultsFromLive(p.liveObd);
  const prev = buildPreventivePlan({
    make: p.make,
    model: p.model,
    description: p.description,
    isEv: p.isEvAlternative,
    odometerKm: p.odometerKm,
  });
  const sys = findSystemUpdates({
    description: p.description,
    make: p.make,
    isEv: p.isEvAlternative,
  });
  const evidencias = [
    p.image ? 'foto anexada (pode ser tela do scanner, painel, peça, vazamento ou chicote)' : '',
    p.audio ? 'áudio anexado (ruído do motor/partida/rodagem)' : '',
    p.video ? 'vídeo anexado (sintoma em movimento, painel ou componente)' : '',
  ].filter(Boolean);
  return [
    p.ofic
      ? 'Você é o OFIC, agente de diagnóstico da oficina. O mecânico mandou do jeito dele — foto, vídeo, áudio ou texto. Organize tudo, busque o que importa nas referências e traga o diagnóstico pronto para ele analisar e aprovar. Não peça formulário de recepção.'
      : 'Você é o consultor técnico da oficina. Pense como mecânico experiente de balcão e bancada, não como robô.',
    'Escreva em português claro, frases curtas, palavras que mecânico e cliente entendem. Nada de jargão de tecnologia.',
    'Cruze TODAS as evidências: relato, código DTC, OBD ao vivo, histórico/memória do veículo citado no relato, foto, áudio e vídeo. Se uma evidência contradisser outra, diga isso em uncertainty.',
    'Foto de scanner/painel: leia código, luzes e valores visíveis antes de concluir. Áudio: descreva o ruído ouvido (batida, assobio, falha, partida pesada) e ligue ao sintoma. Vídeo: use o que se vê/ouve. Se a evidência estiver ilegível, peça outra em uncertainty em vez de inventar.',
    'Histórico: se o mesmo código/sintoma já voltou, trate como reincidência — priorize causa raiz (chicote, massa, conector, alimentação) antes de trocar a mesma peça de novo.',
    'Ordene as causas da mais provável para a menos provável, com o porquê em uma frase. Nunca crave certeza sem teste: confidence é alta/média/baixa.',
    'Cada teste de confirmação precisa ser executável na oficina e trazer o valor esperado (tensão, pressão, resistência, temperatura, folga) quando existir faixa conhecida; se a faixa depender do modelo, escreva "conferir no manual deste modelo" em vez de inventar número.',
    'Peças prováveis só depois do teste que as condena. Orçamento: peças e mão de obra separados, valores em R$ como estimativa de oficina independente no Brasil, sem prometer preço fechado.',
    'Diga se pode rodar assim, por quanto tempo/risco, e o que piora se adiar. Urgência alta só com risco real de dano maior ou segurança.',
    'customerMessage: texto curto de WhatsApp para o cliente aprovar — cumprimento simples, o que achamos, o que vamos fazer, custo estimado, prazo e pergunta de aprovação. Sem código DTC cru sem explicação, sem promessa absoluta.',
    'rentalMessage: texto curto e objetivo para locadora/frota — placa se houver, código, causa provável, serviço, custo, prazo e pedido de aprovação.',
    'Não invente TSB, campanha, recall, especificação ou citação. Só cite referência se ela estiver nas evidências abaixo; sem referência, não cite.',
    'Marca/modelo: atenda qualquer marca vendida no Brasil, sem lista fechada. Use conhecimento específico da marca quando tiver certeza; para as demais, diagnóstico geral forte por sistema (alimentação, ignição, arrefecimento, freio, suspensão) e "conferir no manual deste modelo" onde o valor depender do modelo.',
    'SEGURANÇA: não descreva procedimentos passo a passo para sistemas de alta tensão, abertura de baterias, bypass de módulos, desativação de intertravamentos ou reset de segurança. Nesses casos, recomende interromper a intervenção e encaminhar a técnico certificado, conforme manual oficial do fabricante.',
    'Se o campo resetProcedure envolver sistema elétrico de alta tensão, retorne somente orientação para procurar técnico certificado; não forneça sequência operacional.',
    '',
    'VEÍCULO:',
    '- Placa: ' + (p.plate || 'N/I'),
    '- Chassi: ' + (p.chassis || 'N/I'),
    '- Marca: ' + (p.make || 'Geral'),
    '- Modelo: ' + (p.model || 'Geral'),
    '- Odômetro: ' + (p.odometerKm != null ? p.odometerKm + ' km' : 'N/I'),
    '- Relato e histórico: "' + (p.description || '') + '"',
    '- Evidências anexadas: ' + (evidencias.length ? evidencias.join('; ') : 'nenhuma'),
    p.oficCase
      ? '- Caso organizado pelo OFIC: ' + JSON.stringify(p.oficCase)
      : '',
    p.ofic
      ? 'Se faltar dado essencial, diagnostique com o que tem, declare a falta em oficCase.missing e faça no máximo UMA pergunta simples em nextQuestion. Não trave esperando resposta.'
      : '',
    formatLiveObd(p.liveObd) || '- OBD ao vivo: não informado',
    formatFaultsForPrompt(faults) || '- Alertas da leitura: sem eventos',
    formatPreventiveForPrompt(prev),
    formatSystemUpdatesForPrompt(sys),
    memory ? formatMemoryForPrompt(memory) : '',
    platformMemory ? formatPlatformMemoryForPrompt(platformMemory) : '',
    '',
    'REFERÊNCIAS CONSULTADAS:',
    networkSummary || 'Sem referência nesta execução — não cite fonte nenhuma.',
    '',
    'Retorne SOMENTE JSON com:',
    'problemName (curto, linguagem de oficina), severity (Alta|Média|Baixa), originBadge,',
    'diagnosticNotes (resumo do caso em até 5 frases: sintoma, evidência, conclusão provisória),',
    'likelyCauses[{cause,why,confidence}] (2 a 4, ordenadas),',
    'confirmationTests[{test,expected,ifFails}] (2 a 5, na ordem de execução),',
    'probableParts[] (só peças que o teste pode condenar), estimatedTime, drivingRisk, uncertainty,',
    'customerMessage, rentalMessage,',
    'resetProcedure, correctiveChecklist[] (ordem de trabalho na bancada),',
    'preventiveChecklist[], budgetItems[{item,category,estimatedCost}],',
    'codeType, codeTypeLabel, originExplanation, supplierCategory, source,',
    'oficCase{vehicleLabel,make,model,year,plate,symptom,codes[],evidence[],missing[],nextQuestion}, nextQuestion.',
  ].join('\n');
}

function localFallback(p: Payload): Record<string, unknown> {
  const q = ((p.description || '') + ' ' + (p.make || '') + ' ' + (p.model || '')).toLowerCase();
  const liveHints = liveObdHints(p.liveObd);
  const liveBlock = formatLiveObd(p.liveObd);
  const faultEvents = faultsFromLive(p.liveObd);
  const fHints = faultHints(faultEvents);
  const faultBlock = formatFaultsForPrompt(faultEvents);

  const evContext = /byd|dolphin|ora\b|ve[ií]culo el[eé]trico|carro el[eé]trico|motor el[eé]trico|h[ií]brido|alta tens[aã]o|\bbms\b|hvil|isolamento hv|doip|bateria de tra[cç][aã]o|inversor de tra[cç][aã]o/.test(q);
  if (evContext || p.isEvAlternative) {
    return {
      codeType: 'DIAGNOSTICO_EV_ALTA_TENSAO',
      codeTypeLabel: 'Diagnóstico EV',
      originBadge: 'EV / Alta tensão',
      originExplanation: 'Protocolo EV/híbrido.',
      problemName: ((p.make || 'EV') + ' ' + (p.model || '') + ' - verificar alta tensão / BMS').trim(),
      supplierCategory: 'BMS / Alta tensão',
      severity: 'Alta',
      source: 'OficIA (base local — conferir no carro)',
      diagnosticNotes:
        (liveBlock ? liveBlock + '\n\n' : '') +
        (faultBlock ? faultBlock + '\n\n' : '') +
        '1. Avisos multimídia.\n2. Isolamento HV.\n3. Bateria 12V e HVIL.',
      resetProcedure: '1. Negativo 12V.\n2. MSD com EPI.\n3. Aguardar 10 min.',
      correctiveChecklist: ['Medir isolamento HV', 'Desbalanceamento de células', 'Testar HVIL', 'Bateria 12V'],
      preventiveChecklist: ['Carga AC semanal'],
      budgetItems: [{ item: 'Diagnóstico EV', category: 'Mão de Obra', estimatedCost: 450 }],
      faultEvents,
    };
  }

  if (/p0300|falha de combust|misfire|falhando|engasg|vibra/.test(q)) {
    return {
      codeType: 'SCANNER_OBD2',
      codeTypeLabel: 'Scanner OBD2',
      originBadge: 'P0300 - misfire',
      originExplanation: 'Falha de combustão em vários cilindros.',
      problemName: 'P0300 - falha de combustão (misfire) em vários cilindros',
      supplierCategory: 'Ignição / Injeção / Mecânica',
      severity: 'Alta',
      source: 'OficIA (base local — conferir no carro)',
      diagnosticNotes:
        (liveBlock ? liveBlock + '\n\n' : '') +
        (faultBlock ? faultBlock + '\n\n' : '') +
        'P0300: combustão irregular. Causas: bobinas, velas, cabos, bicos, pressão, ar falso, compressão.' +
        (liveHints.length ? '\n' + liveHints.join('\n') : ''),
      resetProcedure: '1. Freeze frame.\n2. Bobinas e velas.\n3. Pressão e vácuo.\n4. Corrigir, apagar, testar.',
      correctiveChecklist: [...fHints, 'Confirmar P0300', 'Velas e bobinas', 'Pressão da bomba'].slice(0, 10),
      preventiveChecklist: ['Velas no intervalo'],
      budgetItems: [
        { item: 'Diagnóstico eletrônico', category: 'Mão de Obra', estimatedCost: 220 },
        { item: 'Jogo de velas (estimativa)', category: 'Peça', estimatedCost: 180 },
      ],
      faultEvents,
    };
  }

  const codeMatch = q.match(/\b([pcbu]\d{4})\b/i);
  const topFault = faultEvents[0];
  const problem = codeMatch
    ? codeMatch[1].toUpperCase() + ' - código relatado'
    : topFault
      ? topFault.title + ' (' + topFault.id + ')'
      : liveHints[0] ||
        ((p.make || '') + ' ' + (p.model || '') + ' - ' + (p.description || 'análise OBD').slice(0, 60)).trim();

  return {
    codeType: 'SCANNER_OBD2',
    codeTypeLabel: 'Diagnóstico OBD2',
    originBadge: faultEvents.length ? 'faultEngine + OBD' : liveBlock ? 'OBD ao vivo' : 'Laudo de oficina',
    originExplanation: 'Regras + PIDs + preventiva + atualização de sistemas.',
    problemName: problem,
    supplierCategory: 'Powertrain / Elétrica',
    severity: faultEvents.some((e) => e.severity === 'high') ? 'Alta' : 'Média',
    source: 'OficIA (base local — conferir no carro)',
    diagnosticNotes:
      (liveBlock ? liveBlock + '\n\n' : '') +
      (faultBlock ? faultBlock + '\n\n' : '') +
      '1. Confirmar código.\n2. Bateria e massas.\n3. Chicotes e conectores.',
    resetProcedure: '1. Registrar e apagar.\n2. Rodagem.\n3. Verificar se retorna.',
    correctiveChecklist: [...fHints, ...liveHints, 'Ler códigos OBD2', 'Tensão da bateria'].slice(0, 10),
    preventiveChecklist: ['Revisões no prazo'],
    budgetItems: [
      { item: 'Diagnóstico eletrônico', category: 'Mão de Obra', estimatedCost: 180 },
      { item: 'Mão de obra de reparo', category: 'Mão de Obra', estimatedCost: 200 },
    ],
    faultEvents,
  };
}

function mediaParts(payload: Payload): any[] {
  const parts: any[] = [];
  for (const media of [payload.image, payload.audio, payload.video]) {
    if (!media || media.indexOf('data:') !== 0) continue;
    const m = media.match(/^data:((?:image|audio|video)\/[\w.+-]+);base64,(.+)$/);
    if (m && m[2].length <= 4_100_000) {
      parts.push({ inlineData: { mimeType: m[1], data: m[2] } });
    }
  }
  return parts;
}

async function extractOficCase(payload: Payload, apiKey: string): Promise<OficCase | null> {
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      'Você é o OFIC organizando o que o mecânico mandou para diagnóstico.',
      'Leia o texto e a mídia anexada. Transcreva o essencial do áudio/vídeo, leia foto de scanner/painel/peça e extraia só o que estiver evidente. Não invente placa, modelo, código ou sintoma.',
      'Se não der para identificar algo, deixe vazio e liste em missing. Faça no máximo uma pergunta simples em nextQuestion, só se ela mudar o diagnóstico.',
      'searchText: frase curta para buscar aprendizado técnico, com veículo, código e sintoma quando conhecidos.',
      'Texto do mecânico: "' + (payload.description || '') + '"',
      'Retorne SOMENTE JSON: {vehicleLabel,make,model,year,plate,symptom,codes[],evidence[],missing[],nextQuestion,searchText}.',
    ].join('\n');
    const parts: any[] = [{ text: prompt }, ...mediaParts(payload)];
    for (const model of GEMINI_MODELS) {
      try {
        const response: any = await withTimeout(
          ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts }],
            config: { responseMimeType: 'application/json', temperature: 0.1 },
          }),
          25_000
        );
        const text =
          response.text ||
          response.candidates?.[0]?.content?.parts?.map((part: any) => part.text || '').join('') ||
          '';
        const parsed = text ? extractJson(text) : null;
        if (parsed) return parsed as OficCase;
      } catch (err: any) {
        console.error('[diagnose] ofic extract', model, err?.message || err);
      }
    }
  } catch (err: any) {
    console.error('[diagnose] ofic extract', err?.message || err);
  }
  return null;
}

function fallbackOficCase(payload: Payload): OficCase {
  const text = payload.description || '';
  const codes = Array.from(text.matchAll(/\b([PCBU]\d{4})\b/gi)).map((m) => m[1].toUpperCase());
  const plate = text.match(/\b[A-Z]{3}[0-9][A-Z0-9][0-9]{2}\b/i)?.[0]?.toUpperCase() || payload.plate || '';
  return {
    vehicleLabel: [payload.make, payload.model].filter(Boolean).join(' '),
    make: payload.make || '',
    model: payload.model || '',
    plate,
    symptom: text.slice(0, 240),
    codes: Array.from(new Set(codes)),
    evidence: [
      payload.image ? 'foto enviada' : '',
      payload.video ? 'vídeo enviado' : '',
      payload.audio ? 'áudio enviado' : '',
      text ? 'texto do mecânico' : '',
    ].filter(Boolean),
    missing: payload.make || payload.model ? [] : ['marca/modelo/ano do carro'],
    nextQuestion: payload.make || payload.model ? '' : 'Qual é o carro e o ano?',
  };
}

async function callGemini(
  payload: Payload,
  apiKey: string,
  networkSummary: string,
  memory?: ShopMemory,
  platformMemory?: PlatformMemory
): Promise<Record<string, unknown> | null> {
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    const parts: any[] = [
      { text: buildPrompt(payload, networkSummary, memory, platformMemory) },
      ...mediaParts(payload),
    ];
    for (const model of GEMINI_MODELS) {
      try {
        const response: any = await withTimeout(
          ai.models.generateContent({
            model,
            contents: [{ role: 'user', parts }],
            config: { responseMimeType: 'application/json', temperature: 0.3 },
          }),
          REQUEST_TIMEOUT_MS
        );
        const text =
          response.text ||
          response.candidates?.[0]?.content?.parts?.map((p: any) => p.text || '').join('') ||
          '';
        if (text) {
          const parsed = extractJson(text);
          if (parsed) return Object.assign({}, parsed, { _model: model });
        }
      } catch (err: any) {
        console.error('[diagnose] model', model, err?.message || err);
      }
    }
  } catch (err: any) {
    console.error('[diagnose] gemini', err?.message || err);
  }
  return null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const session = await requireAiSession(req, res, 20);
  if (!session) return;
  const startedAt = Date.now();
  const hasOlp = Boolean(process.env.OPEN_LABOR_API_KEY);

  try {
    const validation = parseBody(req.body);
    if (validation.ok === false) {
      return res.status(400).json({ ok: false, error: validation.message });
    }

    const payload = validation.payload;
    const apiKey = process.env.GEMINI_API_KEY;
    if (payload.ofic && apiKey) {
      const organized = await extractOficCase(payload, apiKey);
      if (organized) {
        payload.oficCase = organized;
        payload.make = payload.make || String(organized.make || '');
        payload.model = payload.model || [organized.model, organized.year].filter(Boolean).join(' ');
        payload.plate = payload.plate || String(organized.plate || '');
        const organizedText = [
          organized.searchText,
          organized.symptom,
          Array.isArray(organized.codes) ? organized.codes.join(' ') : '',
          Array.isArray(organized.evidence) ? organized.evidence.join('; ') : '',
        ]
          .filter(Boolean)
          .join('\n');
        if (organizedText && !payload.description?.includes(organizedText)) {
          payload.description = [payload.description, 'Caso organizado pelo OFIC: ' + organizedText]
            .filter(Boolean)
            .join('\n');
        }
      }
    }
    if (payload.ofic && !payload.oficCase) payload.oficCase = fallbackOficCase(payload);
    // 1º memória privada da oficina; 2º base anonimizada da plataforma
    // (só expõe agregado com 3+ casos parecidos, rotulado "rede OficIA").
    const shopMemory = await shopMemoryFor(session.workshopId, {
      make: payload.make, model: payload.model, description: payload.description,
    }).catch(() => undefined);
    const platformMemory = await platformMemoryFor({
      make: payload.make, model: payload.model, description: payload.description,
    }).catch(() => undefined);
    const faultEvents = faultsFromLive(payload.liveObd);

    let network: Awaited<ReturnType<typeof searchTechnicalNetwork>> = {
      summary: '',
      sources: [],
      hits: [],
      queries: [],
      grounded: false,
    };

    try {
      network = await withTimeout(
        searchTechnicalNetwork(
          {
            description: [
              payload.description,
              formatLiveObd(payload.liveObd),
              formatFaultsForPrompt(faultEvents),
            ]
              .filter(Boolean)
              .join('\n'),
            make: payload.make,
            model: payload.model,
            chassis: payload.chassis,
            isEv: payload.isEvAlternative,
          },
          apiKey
        ),
        40_000
      );
    } catch (err: any) {
      network.summary = 'Rede indisponível: ' + String(err?.message || err).slice(0, 150);
    }

    if (apiKey) {
      const parsed = await callGemini(payload, apiKey, network.summary, shopMemory, platformMemory);
      if (parsed) {
        const modelUsed = parsed._model;
        delete parsed._model;
        const data = mergeNetworkIntoDiagnosis(
          attachSystemUpdates(
            payload,
            attachPreventive(
              payload,
              Object.assign({}, parsed, {
                source: payload.ofic ? 'OFIC — diagnóstico para aprovar' : 'OficIA — diagnóstico da oficina',
                oficCase: (parsed as any).oficCase || payload.oficCase,
                nextQuestion: (parsed as any).nextQuestion || payload.oficCase?.nextQuestion || '',
                shopMemory,
                platformMemory,
                liveObd: payload.liveObd,
                faultEvents,
              })
            )
          ),
          network
        );
        return res.status(200).json({
          ok: true,
          data,
          meta: {
            source: 'gemini+network',
            ai: true,
            ofic: Boolean(payload.ofic),
            organized: Boolean(payload.oficCase),
            model: modelUsed,
            hasOpenLaborKey: hasOlp,
            liveObdCount: payload.liveObd?.length || 0,
            faultCount: faultEvents.length,
            latencyMs: Date.now() - startedAt,
          },
        });
      }
    }

    const data = mergeNetworkIntoDiagnosis(
      attachSystemUpdates(
        payload,
        attachPreventive(
          payload,
          Object.assign({}, localFallback(payload), {
            oficCase: payload.oficCase,
            nextQuestion: payload.oficCase?.nextQuestion || '',
            shopMemory,
            platformMemory,
            liveObd: payload.liveObd,
            faultEvents,
          })
        )
      ),
      network
    );
    return res.status(200).json({
      ok: true,
      data,
      meta: {
        source: network.hits?.length ? 'fallback+public' : 'fallback',
        ai: false,
        ofic: Boolean(payload.ofic),
        organized: Boolean(payload.oficCase),
        hasOpenLaborKey: hasOlp,
        liveObdCount: payload.liveObd?.length || 0,
        faultCount: faultEvents.length,
        latencyMs: Date.now() - startedAt,
      },
    });
  } catch (err: any) {
    return res.status(200).json({
      ok: true,
      data: {
        problemName: 'Diagnóstico local (safe mode)',
        severity: 'Média',
        diagnosticNotes: 'Erro interno: ' + String(err?.message || err).slice(0, 200),
        correctiveChecklist: ['Repetir diagnóstico'],
        budgetItems: [{ item: 'Diagnóstico eletrônico', category: 'Mão de Obra', estimatedCost: 180 }],
        source: 'OficIA (base local — conferir no carro)',
      },
      meta: { source: 'safe-mode', latencyMs: Date.now() - startedAt },
    });
  }
}
