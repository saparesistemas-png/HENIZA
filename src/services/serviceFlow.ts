/**
 * Fluxo de OS: Entrada → Diagnóstico → Serviço → Conclusão → Saída
 * Cada etapa exige evidências fotográficas no padrão definido.
 * Sem checklist completo + validação de imagem, não avança.
 * Persistência local + outbox Dexie (offline-first).
 */

import { saveCaseLocal, savePhotoLocal } from '../db/outbox';

export type FlowStage =
  | 'entrada'
  | 'diagnostico'
  | 'servico'
  | 'conclusao'
  | 'saida'
  | 'finalizado';

export type PhotoSlotId = string;

export type PhotoSlotDef = {
  id: PhotoSlotId;
  label: string;
  pattern: string;
  required: boolean;
  framing: string;
};

export type PhotoEvidence = {
  slotId: PhotoSlotId;
  photoId?: string;
  dataUrl?: string;
  capturedAt: string;
  note?: string;
  validation?: {
    ok: boolean;
    width?: number;
    height?: number;
    brightness?: number;
    sharpness?: number;
    errors?: string[];
  };
};

export type StageRecord = {
  stage: FlowStage;
  startedAt?: string;
  completedAt?: string;
  photos: PhotoEvidence[];
  notes: string;
  meta?: Record<string, unknown>;
};

export type ServiceFlowCase = {
  id: string;
  plate: string;
  chassis: string;
  make: string;
  model: string;
  odometerKm?: number;
  rentalWorkOrderId?: string;
  currentStage: FlowStage;
  stages: Partial<Record<FlowStage, StageRecord>>;
  diagnosisSnapshot?: Record<string, unknown> | null;
  budgetTotal?: number;
  createdAt: string;
  updatedAt: string;
};

export const STAGE_ORDER: FlowStage[] = [
  'entrada',
  'diagnostico',
  'servico',
  'conclusao',
  'saida',
  'finalizado',
];

export const STAGE_LABELS: Record<FlowStage, string> = {
  entrada: '1 · Entrada',
  diagnostico: '2 · Diagnóstico',
  servico: '3 · Serviço',
  conclusao: '4 · Conclusão',
  saida: '5 · Saída',
  finalizado: 'Finalizado',
};

export const PHOTO_SLOTS: Record<Exclude<FlowStage, 'finalizado'>, PhotoSlotDef[]> = {
  entrada: [
    {
      id: 'ent_diagonal-frente-esquerda',
      label: 'Diagonal dianteira esquerda',
      pattern: 'Veículo inteiro em diagonal, mostrando frente e lateral esquerda.',
      required: true,
      framing: 'Ângulo 3/4 dianteiro esquerdo.',
    },
    {
      id: 'ent_diagonal-frente-direita',
      label: 'Diagonal dianteira direita',
      pattern: 'Veículo inteiro em diagonal, mostrando frente e lateral direita.',
      required: true,
      framing: 'Ângulo 3/4 dianteiro direito.',
    },
    {
      id: 'ent_diagonal-traseira-esquerda',
      label: 'Diagonal traseira esquerda',
      pattern: 'Veículo inteiro em diagonal, mostrando traseira e lateral esquerda.',
      required: true,
      framing: 'Ângulo 3/4 traseiro esquerdo.',
    },
    {
      id: 'ent_diagonal-traseira-direita',
      label: 'Diagonal traseira direita',
      pattern: 'Veículo inteiro em diagonal, mostrando traseira e lateral direita.',
      required: true,
      framing: 'Ângulo 3/4 traseiro direito.',
    },
    {
      id: 'ent_bancos-dianteiros',
      label: 'Bancos dianteiros',
      pattern: 'Mostre os dois bancos dianteiros e seu estado geral.',
      required: true,
      framing: 'Foto ampla dos dois bancos.',
    },
    {
      id: 'ent_bancos-traseiros',
      label: 'Bancos traseiros',
      pattern: 'Mostre o conjunto dos bancos traseiros.',
      required: true,
      framing: 'Foto ampla do banco traseiro.',
    },
    {
      id: 'ent_teto',
      label: 'Teto interno',
      pattern: 'Mostre o revestimento do teto interno.',
      required: true,
      framing: 'Enquadramento amplo do teto.',
    },
    {
      id: 'ent_hodometro',
      label: 'Hodômetro',
      pattern: 'Quilometragem legível no painel, sem reflexos que escondam os números.',
      required: true,
      framing: 'Close do painel com o km legível.',
    },
    {
      id: 'ent_porta-malas',
      label: 'Porta-malas',
      pattern: 'Mostre o compartimento aberto e seu estado geral.',
      required: true,
      framing: 'Foto ampla do porta-malas aberto.',
    },
    {
      id: 'ent_estepe',
      label: 'Estepe',
      pattern: 'Mostre o estepe e seu estado geral.',
      required: true,
      framing: 'Estepe inteiro e compartimento.',
    },
    {
      id: 'ent_pneu-dianteiro-esquerdo',
      label: 'Pneu dianteiro esquerdo',
      pattern: 'Mostre banda de rodagem e lateral do pneu.',
      required: true,
      framing: 'Close identificando a posição dianteira esquerda.',
    },
    {
      id: 'ent_pneu-dianteiro-direito',
      label: 'Pneu dianteiro direito',
      pattern: 'Mostre banda de rodagem e lateral do pneu.',
      required: true,
      framing: 'Close identificando a posição dianteira direita.',
    },
    {
      id: 'ent_pneu-traseiro-esquerdo',
      label: 'Pneu traseiro esquerdo',
      pattern: 'Mostre banda de rodagem e lateral do pneu.',
      required: true,
      framing: 'Close identificando a posição traseira esquerda.',
    },
    {
      id: 'ent_pneu-traseiro-direito',
      label: 'Pneu traseiro direito',
      pattern: 'Mostre banda de rodagem e lateral do pneu.',
      required: true,
      framing: 'Close identificando a posição traseira direita.',
    },
  ],
  diagnostico: [
    {
      id: 'diag_scanner',
      label: 'Tela do scanner / códigos',
      pattern: 'Display do scanner com códigos DTC legíveis',
      required: true,
      framing: 'Sem corte no código',
    },
    {
      id: 'diag_compartimento',
      label: 'Compartimento do motor / área',
      pattern: 'Área sob análise aberta e iluminada',
      required: true,
      framing: 'Visão geral do vão',
    },
    {
      id: 'diag_componente',
      label: 'Componente suspeito',
      pattern: 'Peça/sensor/conector citado no laudo em close',
      required: true,
      framing: 'Close com contexto do chicote',
    },
  ],
  servico: [
    {
      id: 'srv_antes',
      label: 'Antes da intervenção',
      pattern: 'Área de trabalho antes da troca/reparo',
      required: true,
      framing: 'Mesmo ângulo do “depois”',
    },
    {
      id: 'srv_peca',
      label: 'Peça / material',
      pattern: 'Peça nova ou material com identificação',
      required: true,
      framing: 'Close legível',
    },
    {
      id: 'srv_depois',
      label: 'Após intervenção',
      pattern: 'Mesmo enquadramento do “antes”, peça instalada',
      required: true,
      framing: 'Ângulo comparável ao srv_antes',
    },
  ],
  conclusao: [
    {
      id: 'conc_scanner_ok',
      label: 'Scanner pós-reparo',
      pattern: 'Tela sem códigos pendentes ou status pass',
      required: true,
      framing: 'Códigos/status legíveis',
    },
    {
      id: 'conc_teste',
      label: 'Evidência de teste',
      pattern: 'Teste em bancada, rodagem ou função',
      required: true,
      framing: 'Mostrar resultado do teste',
    },
  ],
  saida: [
    {
      id: 'sai_diagonal-frente-esquerda',
      label: 'Diagonal dianteira esquerda',
      pattern: 'Veículo inteiro em diagonal, mostrando frente e lateral esquerda.',
      required: true,
      framing: 'Ângulo 3/4 dianteiro esquerdo.',
    },
    {
      id: 'sai_diagonal-frente-direita',
      label: 'Diagonal dianteira direita',
      pattern: 'Veículo inteiro em diagonal, mostrando frente e lateral direita.',
      required: true,
      framing: 'Ângulo 3/4 dianteiro direito.',
    },
    {
      id: 'sai_diagonal-traseira-esquerda',
      label: 'Diagonal traseira esquerda',
      pattern: 'Veículo inteiro em diagonal, mostrando traseira e lateral esquerda.',
      required: true,
      framing: 'Ângulo 3/4 traseiro esquerdo.',
    },
    {
      id: 'sai_diagonal-traseira-direita',
      label: 'Diagonal traseira direita',
      pattern: 'Veículo inteiro em diagonal, mostrando traseira e lateral direita.',
      required: true,
      framing: 'Ângulo 3/4 traseiro direito.',
    },
    {
      id: 'sai_bancos-dianteiros',
      label: 'Bancos dianteiros',
      pattern: 'Mostre os dois bancos dianteiros e seu estado geral.',
      required: true,
      framing: 'Foto ampla dos dois bancos.',
    },
    {
      id: 'sai_bancos-traseiros',
      label: 'Bancos traseiros',
      pattern: 'Mostre o conjunto dos bancos traseiros.',
      required: true,
      framing: 'Foto ampla do banco traseiro.',
    },
    {
      id: 'sai_teto',
      label: 'Teto interno',
      pattern: 'Mostre o revestimento do teto interno.',
      required: true,
      framing: 'Enquadramento amplo do teto.',
    },
    {
      id: 'sai_hodometro',
      label: 'Hodômetro',
      pattern: 'Quilometragem legível no painel, sem reflexos que escondam os números.',
      required: true,
      framing: 'Close do painel com o km legível.',
    },
    {
      id: 'sai_porta-malas',
      label: 'Porta-malas',
      pattern: 'Mostre o compartimento aberto e seu estado geral.',
      required: true,
      framing: 'Foto ampla do porta-malas aberto.',
    },
    {
      id: 'sai_estepe',
      label: 'Estepe',
      pattern: 'Mostre o estepe e seu estado geral.',
      required: true,
      framing: 'Estepe inteiro e compartimento.',
    },
    {
      id: 'sai_pneu-dianteiro-esquerdo',
      label: 'Pneu dianteiro esquerdo',
      pattern: 'Mostre banda de rodagem e lateral do pneu.',
      required: true,
      framing: 'Close identificando a posição dianteira esquerda.',
    },
    {
      id: 'sai_pneu-dianteiro-direito',
      label: 'Pneu dianteiro direito',
      pattern: 'Mostre banda de rodagem e lateral do pneu.',
      required: true,
      framing: 'Close identificando a posição dianteira direita.',
    },
    {
      id: 'sai_pneu-traseiro-esquerdo',
      label: 'Pneu traseiro esquerdo',
      pattern: 'Mostre banda de rodagem e lateral do pneu.',
      required: true,
      framing: 'Close identificando a posição traseira esquerda.',
    },
    {
      id: 'sai_pneu-traseiro-direito',
      label: 'Pneu traseiro direito',
      pattern: 'Mostre banda de rodagem e lateral do pneu.',
      required: true,
      framing: 'Close identificando a posição traseira direita.',
    },
  ],
};

export function nextStage(current: FlowStage): FlowStage | null {
  const i = STAGE_ORDER.indexOf(current);
  if (i < 0 || i >= STAGE_ORDER.length - 1) return null;
  return STAGE_ORDER[i + 1];
}

export function getRequiredSlots(stage: FlowStage): PhotoSlotDef[] {
  if (stage === 'finalizado') return [];
  return (PHOTO_SLOTS[stage] || []).filter((s) => s.required);
}

export function getAllSlots(stage: FlowStage): PhotoSlotDef[] {
  if (stage === 'finalizado') return [];
  return PHOTO_SLOTS[stage] || [];
}

export type StageValidation = {
  ok: boolean;
  missing: PhotoSlotDef[];
  message: string;
};

export function validateStagePhotos(
  stage: FlowStage,
  photos: PhotoEvidence[]
): StageValidation {
  if (stage === 'finalizado') {
    return { ok: true, missing: [], message: 'Fluxo finalizado.' };
  }
  const required = getRequiredSlots(stage);
  const missing = required.filter((s) => {
    const p = photos.find((x) => x.slotId === s.id);
    return !p || (!p.dataUrl && !p.photoId);
  });
  if (missing.length) {
    return {
      ok: false,
      missing,
      message: `Padrão fotográfico incompleto: faltam ${missing.length} foto(s) — ${missing
        .map((m) => m.label)
        .join(', ')}. O sistema não avança.`,
    };
  }
  for (const p of photos) {
    if (p.dataUrl && !p.dataUrl.startsWith('data:image')) {
      return {
        ok: false,
        missing: [],
        message: `Arquivo inválido no slot ${p.slotId}: use imagem (foto).`,
      };
    }
  }
  const notValidated = required.filter((s) => {
    const p = photos.find((x) => x.slotId === s.id);
    return !p?.validation?.ok;
  });
  if (notValidated.length) {
    return {
      ok: false,
      missing: notValidated,
      message:
        'Há fotos obrigatórias sem validação aprovada (resolução, nitidez ou brilho). Refaça até o sistema aceitar.',
    };
  }
  return { ok: true, missing: [], message: 'Evidências validadas. Pode avançar.' };
}

export function createCase(input: {
  plate?: string;
  chassis?: string;
  make?: string;
  model?: string;
  odometerKm?: number;
  rentalWorkOrderId?: string;
}): ServiceFlowCase {
  const now = new Date().toISOString();
  return {
    id: `OS-${Date.now()}`,
    plate: (input.plate || '').toUpperCase(),
    chassis: (input.chassis || '').toUpperCase(),
    make: input.make || '',
    model: input.model || '',
    odometerKm: input.odometerKm,
    rentalWorkOrderId: input.rentalWorkOrderId,
    currentStage: 'entrada',
    stages: {
      entrada: { stage: 'entrada', startedAt: now, photos: [], notes: '' },
    },
    diagnosisSnapshot: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function upsertPhoto(
  c: ServiceFlowCase,
  stage: FlowStage,
  slotId: string,
  dataUrl: string,
  note?: string,
  validation?: PhotoEvidence['validation']
): ServiceFlowCase {
  const rec =
    c.stages[stage] ||
    ({ stage, photos: [], notes: '', startedAt: new Date().toISOString() } as StageRecord);
  const photos = rec.photos.filter((p) => p.slotId !== slotId);
  photos.push({
    slotId,
    photoId: `${c.id}_${stage}_${slotId}`,
    dataUrl,
    capturedAt: new Date().toISOString(),
    note,
    validation,
  });
  return {
    ...c,
    stages: { ...c.stages, [stage]: { ...rec, photos } },
    updatedAt: new Date().toISOString(),
  };
}

export function setStageNotes(c: ServiceFlowCase, stage: FlowStage, notes: string): ServiceFlowCase {
  const rec =
    c.stages[stage] ||
    ({ stage, photos: [], notes: '', startedAt: new Date().toISOString() } as StageRecord);
  return {
    ...c,
    stages: { ...c.stages, [stage]: { ...rec, notes } },
    updatedAt: new Date().toISOString(),
  };
}

export function tryAdvance(
  c: ServiceFlowCase,
  extra?: { diagnosisSnapshot?: Record<string, unknown>; budgetTotal?: number }
): { ok: true; case: ServiceFlowCase } | { ok: false; message: string; missing: PhotoSlotDef[] } {
  const stage = c.currentStage;
  if (stage === 'finalizado') {
    return { ok: false, message: 'OS já finalizada.', missing: [] };
  }
  const rec = c.stages[stage] || { stage, photos: [], notes: '' };
  const validation = validateStagePhotos(stage, rec.photos || []);
  if (!validation.ok) {
    return { ok: false, message: validation.message, missing: validation.missing };
  }
  if (stage === 'diagnostico' && !c.diagnosisSnapshot && !extra?.diagnosisSnapshot) {
    return {
      ok: false,
      message: 'Vincule um laudo OficIA antes de avançar para o serviço.',
      missing: [],
    };
  }
  const nxt = nextStage(stage);
  if (!nxt) return { ok: false, message: 'Não há próxima etapa.', missing: [] };
  const now = new Date().toISOString();
  const completed: StageRecord = {
    ...rec,
    completedAt: now,
    photos: rec.photos || [],
    notes: rec.notes || '',
  };
  let nextRec = c.stages[nxt];
  if (!nextRec && nxt !== 'finalizado') {
    nextRec = { stage: nxt, startedAt: now, photos: [], notes: '' };
  }
  return {
    ok: true,
    case: {
      ...c,
      currentStage: nxt,
      stages: {
        ...c.stages,
        [stage]: completed,
        ...(nxt !== 'finalizado' && nextRec ? { [nxt]: nextRec } : {}),
      },
      diagnosisSnapshot: extra?.diagnosisSnapshot ?? c.diagnosisSnapshot,
      budgetTotal: extra?.budgetTotal ?? c.budgetTotal,
      updatedAt: now,
    },
  };
}

export function evidenceManifest(c: ServiceFlowCase) {
  const rows: Array<{
    stage: string;
    slotId: string;
    label: string;
    required: boolean;
    hasPhoto: boolean;
    validated?: boolean;
    capturedAt?: string;
  }> = [];
  for (const st of STAGE_ORDER) {
    if (st === 'finalizado') continue;
    const slots = getAllSlots(st);
    const photos = c.stages[st]?.photos || [];
    for (const s of slots) {
      const p = photos.find((x) => x.slotId === s.id);
      rows.push({
        stage: STAGE_LABELS[st],
        slotId: s.id,
        label: s.label,
        required: s.required,
        hasPhoto: Boolean(p?.dataUrl),
        validated: Boolean(p?.validation?.ok),
        capturedAt: p?.capturedAt,
      });
    }
  }
  return rows;
}

const STORAGE_KEY = 'heniza_service_flow_v1';

export function loadCases(): ServiceFlowCase[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Salva no localStorage (compat) + IndexedDB Dexie + outbox CASE_UPSERT.
 * Fotos validadas também entram na fila PHOTO_UPLOAD.
 */
export async function saveCase(c: ServiceFlowCase): Promise<void> {
  const all = loadCases().filter((x) => x.id !== c.id);
  all.unshift(c);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, 30)));
  } catch {
    /* quota — Dexie continua sendo a persistência principal */
  }

  await saveCaseLocal(c as unknown as Record<string, unknown> & { id: string });

  // Aguarda a gravação das evidências da etapa atual antes de confirmar a operação.
  const stage = c.currentStage;
  const photos = c.stages[stage]?.photos || [];
  for (const p of photos) {
    if (!p.dataUrl || !p.validation?.ok) continue;
    const photoId = p.photoId || `${c.id}_${stage}_${p.slotId}`;
    await savePhotoLocal({
      id: photoId,
      caseId: c.id,
      stage,
      slotId: p.slotId,
      dataUrl: p.dataUrl,
      validationOk: true,
      width: p.validation?.width,
      height: p.validation?.height,
      createdAt: p.capturedAt || new Date().toISOString(),
    });
  }
}

export function exportCasePayload(c: ServiceFlowCase) {
  return {
    id: c.id,
    plate: c.plate,
    chassis: c.chassis,
    make: c.make,
    model: c.model,
    odometerKm: c.odometerKm,
    currentStage: c.currentStage,
    evidenceManifest: evidenceManifest(c),
    stagesLight: Object.fromEntries(
      Object.entries(c.stages).map(([k, v]) => [
        k,
        {
          stage: v?.stage,
          startedAt: v?.startedAt,
          completedAt: v?.completedAt,
          notes: v?.notes,
          photoCount: v?.photos?.length || 0,
          photoSlots: (v?.photos || []).map((p) => ({
            slotId: p.slotId,
            photoId: p.photoId || `${c.id}_${k}_${p.slotId}`,
            validated: Boolean(p.validation?.ok),
            width: p.validation?.width,
            height: p.validation?.height,
          })),
        },
      ])
    ),
  };
}
