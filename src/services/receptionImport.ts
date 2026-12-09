/**
 * Importador explícito dos pacotes gerados pela recepção OficIA.
 * O caso é persistido pelo serviceFlow existente (localStorage + Dexie/outbox).
 */
import {
  loadCases,
  saveCase,
  type ServiceFlowCase,
  type StageRecord,
} from './serviceFlow';

export const RECEPTION_SCHEMA_VERSION = 'heniza-service-flow/1';

type ImportResult =
  | { ok: true; case: ServiceFlowCase }
  | { ok: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export async function importReceptionPayload(payload: unknown): Promise<ImportResult> {
  if (!isRecord(payload) || payload.schemaVersion !== RECEPTION_SCHEMA_VERSION) {
    return { ok: false, message: 'Versão do pacote não reconhecida.' };
  }

  const source = payload.case;
  if (!isRecord(source)) {
    return { ok: false, message: 'Pacote sem objeto case válido.' };
  }

  const requiredStrings = ['id', 'plate', 'make', 'model', 'currentStage', 'createdAt'];
  for (const key of requiredStrings) {
    if (typeof source[key] !== 'string' || !String(source[key]).trim()) {
      return { ok: false, message: `Campo obrigatório inválido: ${key}.` };
    }
  }

  if (source.currentStage !== 'entrada') {
    return { ok: false, message: 'A importação só aceita OS na etapa Entrada.' };
  }

  const odometerKm = source.odometerKm;
  if (typeof odometerKm !== 'number' || !Number.isSafeInteger(odometerKm) || odometerKm < 0) {
    return { ok: false, message: 'Quilometragem inválida no pacote.' };
  }

  const createdAt = String(source.createdAt);
  if (Number.isNaN(Date.parse(createdAt))) {
    return { ok: false, message: 'Data de abertura inválida.' };
  }

  const stages = isRecord(source.stages) ? source.stages : null;
  const entry = stages && isRecord(stages.entrada) ? stages.entrada : null;
  if (!entry || typeof entry.notes !== 'string') {
    return { ok: false, message: 'Etapa Entrada ou queixa do cliente ausente.' };
  }

  const existing = loadCases().some((item) => item.id === source.id);
  if (existing) {
    return { ok: false, message: `A OS ${source.id} já existe neste dispositivo.` };
  }

  const stageRecord: StageRecord = {
    stage: 'entrada',
    startedAt: typeof entry.startedAt === 'string' ? entry.startedAt : createdAt,
    completedAt: undefined,
    photos: [],
    notes: entry.notes,
    meta: isRecord(entry.meta) ? entry.meta : {},
  };

  const imported: ServiceFlowCase = {
    id: String(source.id),
    plate: String(source.plate).toUpperCase(),
    chassis: typeof source.chassis === 'string' ? source.chassis.toUpperCase() : '',
    make: String(source.make),
    model: String(source.model),
    odometerKm,
    currentStage: 'entrada',
    stages: { entrada: stageRecord },
    diagnosisSnapshot: null,
    createdAt,
    updatedAt: createdAt,
  };

  try {
    await saveCase(imported);
  } catch {
    return { ok: false, message: 'Falha ao persistir a OS no armazenamento local. Nenhuma importação foi confirmada.' };
  }
  return { ok: true, case: imported };
}
