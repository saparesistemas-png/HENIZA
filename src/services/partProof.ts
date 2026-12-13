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

export type OldPartCategory =
  | 'casco' | 'bateria' | 'oleo_filtro_pneu' | 'catalisador' | 'eletronico' | 'sucata' | 'descarte';

export type OldPartDestination =
  | 'devolvida' | 'casco_fornecedor' | 'coletor' | 'guardada' | 'descartada';

export const OLD_PART_CATEGORIES: Array<{ key: OldPartCategory; label: string; hint: string }> = [
  { key: 'casco', label: 'Casco p/ remanufatura', hint: 'alternador, partida, compressor, direção, turbina — costuma valer crédito' },
  { key: 'bateria', label: 'Bateria', hint: 'volta para o fornecedor/coletor, nunca lixo comum' },
  { key: 'oleo_filtro_pneu', label: 'Óleo / filtro / pneu', hint: 'destinação com coletor' },
  { key: 'catalisador', label: 'Catalisador', hint: 'valor alto — registrar bem e guardar com cuidado' },
  { key: 'eletronico', label: 'Eletrônico / módulo', hint: 'módulo, central, sensor — reparo ou reciclagem eletrônica' },
  { key: 'sucata', label: 'Sucata metálica', hint: 'ferro/alumínio por peso' },
  { key: 'descarte', label: 'Descarte comum', hint: 'sem valor e sem risco — descarte correto' },
];

export const OLD_PART_DESTINATIONS: Array<{ key: OldPartDestination; label: string }> = [
  { key: 'devolvida', label: 'Devolvida ao cliente/frota' },
  { key: 'casco_fornecedor', label: 'Casco p/ fornecedor (crédito)' },
  { key: 'coletor', label: 'Coletor / reciclador' },
  { key: 'guardada', label: 'Guardada aguardando coleta' },
  { key: 'descartada', label: 'Descartada com aceite' },
];

export function suggestOldPartCategory(partName: string): OldPartCategory {
  const n = String(partName || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/catalisador/.test(n)) return 'catalisador';
  if (/bateria/.test(n)) return 'bateria';
  if (/oleo|filtro|pneu/.test(n)) return 'oleo_filtro_pneu';
  if (/alternador|partida|compressor|direcao|turbina|bomba|motor de arranque|caixa de cambio|cambio/.test(n)) return 'casco';
  if (/modulo|central|ecu|sensor|injecao eletronica|placa/.test(n)) return 'eletronico';
  if (/disco|pastilha|amortecedor|bandeja|terminal|pivo|rolamento|radiador|escapamento|silencioso/.test(n)) return 'sucata';
  return 'descarte';
}

export function categoryLabel(key?: string): string {
  return OLD_PART_CATEGORIES.find((c) => c.key === key)?.label || 'Peça usada';
}

export type OldPartRecord = {
  label: string; // etiqueta gerada, ex.: PV-7K2Q9A
  photo?: string;
  category?: OldPartCategory;
  destination?: OldPartDestination;
  keepUntil?: string; // prazo de coleta/retirada, quando guardada/aguardando
  supplier?: string; // fornecedor/coletor que recebe
  creditBrl?: number; // crédito estimado do casco/sucata
  creditConfirmed?: boolean; // só vira abatimento quando confirmado
  creditOwner?: 'oficina' | 'cliente'; // quem fica com o crédito
  queueId?: string; // id na fila de logística reversa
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
