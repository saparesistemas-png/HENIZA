/**
 * Prova da peça — peça só é condenada com prova registrada.
 * Sem prova, ela é "suspeita — confirmar antes de trocar" em todas as telas.
 */

export type ProofKind = 'medicao' | 'foto' | 'teste';

export type PartProofEntry = {
  kind: ProofKind;
  /** medição: valor medido no carro (ex.: "12,1V") */
  measured?: string;
  /** medição: valor esperado (ex.: "13,8–14,4V") */
  expected?: string;
  /** teste: o que foi testado e o resultado */
  note?: string;
  /** foto do dano/desgaste (dataUrl comprimida) */
  photo?: string;
  at: string;
};

export type OldPartRecord = {
  label: string; // etiqueta gerada, ex.: PV-7K2Q9A
  photo?: string;
  destination?: 'devolvida' | 'guardada' | 'descartada';
  keepUntil?: string; // data, quando guardada
  at?: string;
};

export type PartProofItem = {
  name: string;
  estimatedCost?: number;
  proofs: PartProofEntry[];
  replaced?: boolean;
  oldPart?: OldPartRecord;
};

export type CheapCheck = { key: string; label: string; state: 'pendente' | 'feito' | 'nao_aplica' };

export const CHEAP_CHECKS: Array<{ key: string; label: string }> = [
  { key: 'conector', label: 'Conector limpo e firme' },
  { key: 'massa', label: 'Massa / aterramento' },
  { key: 'fusivel', label: 'Fusível e relé' },
  { key: 'chicote', label: 'Chicote sem fio rompido ou esmagado' },
  { key: 'alimentacao', label: 'Alimentação e sinal chegando na peça' },
];

export function freshCheapChecks(): CheapCheck[] {
  return CHEAP_CHECKS.map((c) => ({ ...c, state: 'pendente' as const }));
}

export function isLaborItem(item: { item?: string; category?: string }): boolean {
  return /m[aã]o de obra|servi[çc]o|diagn[oó]stico|revis[aã]o/i.test(`${item.category || ''} ${item.item || ''}`);
}

export function partsFromBudget(
  budgetItems?: Array<{ item: string; category?: string; estimatedCost: number }>
): PartProofItem[] {
  return (budgetItems || [])
    .filter((i) => i?.item && !isLaborItem(i))
    .slice(0, 8)
    .map((i) => ({ name: String(i.item), estimatedCost: Number(i.estimatedCost) || undefined, proofs: [] }));
}

export function partStatus(p: PartProofItem): 'suspeita' | 'condenada' {
  return p.proofs.length > 0 ? 'condenada' : 'suspeita';
}

export function proofSummary(parts: PartProofItem[]) {
  const total = parts.length;
  const condemned = parts.filter((p) => partStatus(p) === 'condenada').length;
  const replaced = parts.filter((p) => p.replaced);
  const oldRegistered = replaced.filter((p) => p.oldPart?.photo || p.oldPart?.destination).length;
  return {
    total,
    condemned,
    suspected: total - condemned,
    replaced: replaced.length,
    oldRegistered,
    oldMissing: replaced.length - oldRegistered,
  };
}

export function newOldPartLabel(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) code += chars[Math.floor(Math.random() * chars.length)];
  return `PV-${code}`;
}

export async function compressPhoto(file: File, maxSide = 1280): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
}
