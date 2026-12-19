import { authHeaders } from './onlineSession';

export type SupplierKind = 'reverse' | 'parts';

/** Tipo do fornecedor de peças, para a cotação por link do Financeiro. */
export type SupplierType = 'distribuidora' | 'autopecas' | 'concessionaria' | 'outro';

export const SUPPLIER_TYPE_LABELS: Record<SupplierType, string> = {
  distribuidora: 'Distribuidora',
  autopecas: 'Autopeças',
  concessionaria: 'Concessionária',
  outro: 'Outro',
};

export type Supplier = {
  id: string;
  kind: SupplierKind;
  supplierType?: SupplierType;
  name: string;
  categories: string[];
  whatsapp?: string;
  email?: string;
  city?: string;
  area?: string;
  pickupMode?: string;
  leadTime?: string;
  terms?: string;
  notes?: string;
  active: boolean;
  isReference: boolean;
};

export const REVERSE_SUPPLIER_TYPES: Array<{ key: string; label: string }> = [
  { key: 'bateria', label: 'Bateria' },
  { key: 'oleo_filtro_pneu', label: 'Óleo / filtro / pneu' },
  { key: 'casco', label: 'Casco remanufaturável' },
  { key: 'catalisador', label: 'Catalisador' },
  { key: 'eletronico', label: 'Eletrônico' },
  { key: 'sucata', label: 'Sucata' },
  { key: 'geral', label: 'Coleta geral' },
];

export async function fetchSuppliers(kind: SupplierKind): Promise<Supplier[]> {
  try {
    const res = await fetch(`/api/suppliers?kind=${kind}`, { headers: authHeaders() });
    const json = await res.json();
    return json?.ok && Array.isArray(json.items) ? json.items : [];
  } catch {
    return [];
  }
}

export function supplierWhatsappLink(supplier: Supplier, text: string): string | null {
  const digits = String(supplier.whatsapp || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  const withCountry = digits.startsWith('55') ? digits : `55${digits}`;
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(text)}`;
}

export function maskPlateShort(plate?: string): string {
  const p = String(plate || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (p.length < 7) return p;
  return `${p.slice(0, 3)}••${p.slice(5)}`;
}
