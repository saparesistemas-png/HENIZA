/**
 * Opinautos como fonte de referência da OficIA/OricIA.
 *
 * IMPORTANTE (termos do site, verificados em 2026-12-15):
 * os Termos de Uso do opinautos.com.br proíbem usar software/agentes
 * automatizados para gerar consultas automatizadas ou extrair/coletar/minerar
 * dados do serviço, e proíbem copiar/reproduzir/explorar comercialmente o
 * conteúdo. Por isso esta integração NÃO acessa, raspa nem armazena conteúdo
 * do Opinautos: ela apenas monta o endereço público da página do veículo/tema
 * (padrão de URL do próprio site) e o entrega como referência para consulta
 * manual do técnico, com atribuição. Nenhum dado do laudo pode ser atribuído
 * ao Opinautos sem que uma pessoa tenha aberto a página.
 */

export type OpinautosReference = {
  title: string;
  url: string;
  snippet: string;
  kind: 'referencia-manual';
  topic: string;
  /** Sempre false: o conteúdo não é consultado automaticamente. */
  consulted: false;
};

const BRAND_ALIASES: Record<string, string> = {
  vw: 'volkswagen',
  volks: 'volkswagen',
  gm: 'chevrolet',
  'mercedes benz': 'mercedes-benz',
  mercedes: 'mercedes-benz',
  'land rover': 'land-rover',
  'alfa romeo': 'alfa-romeo',
  'aston martin': 'aston-martin',
  'great wall': 'great-wall',
  gwm: 'great-wall',
  caoa: 'chery',
  'caoa chery': 'chery',
  byd: 'byd',
  bmw: 'bmw',
  mini: 'mini',
  ram: 'ram',
  jeep: 'jeep',
  fiat: 'fiat',
  ford: 'ford',
  hyundai: 'hyundai',
  kia: 'kia',
  toyota: 'toyota',
  honda: 'honda',
  nissan: 'nissan',
  renault: 'renault',
  peugeot: 'peugeot',
  citroen: 'citroen',
  mitsubishi: 'mitsubishi',
  suzuki: 'suzuki',
  audi: 'audi',
  volvo: 'volvo',
  chevrolet: 'chevrolet',
  volkswagen: 'volkswagen',
  chery: 'chery',
  jac: 'jac',
  lifan: 'lifan',
  subaru: 'subaru',
  mazda: 'mazda',
  lexus: 'lexus',
  porsche: 'porsche',
  jaguar: 'jaguar',
  dodge: 'dodge',
  chrysler: 'chrysler',
  skoda: 'skoda',
  seat: 'seat',
  cupra: 'cupra',
  opel: 'opel',
  iveco: 'iveco',
  jetour: 'jetour',
  haval: 'haval',
  mg: 'mg',
  tesla: 'tesla',
  rivian: 'rivian',
  smart: 'smart',
  ssangyong: 'ssangyong',
  kgm: 'ssangyong',
  troller: 'troller',
  agrale: 'agrale',
  effa: 'effa',
  shineray: 'shineray',
  changan: 'changan',
  geely: 'geely',
  dongfeng: 'dongfeng',
  foton: 'foton',
  mahindra: 'mahindra',
  tata: 'tata',
  isuzu: 'isuzu',
  daihatsu: 'daihatsu',
  infiniti: 'infiniti',
  acura: 'acura',
  cadillac: 'cadillac',
  gmc: 'gmc',
  buick: 'buick',
  lincoln: 'lincoln',
  bentley: 'bentley',
  ferrari: 'ferrari',
  lamborghini: 'lamborghini',
  maserati: 'maserati',
  lotus: 'lotus',
  mclaren: 'mclaren',
  'rolls royce': 'rolls-royce',
};

const TRIM_WORDS = new Set([
  'flex', 'gasolina', 'diesel', 'etanol', 'hibrido', 'hybrid', 'eletrico',
  'automatico', 'automatica', 'manual', 'cvt', 'turbo', 'tgdi', 'tdi', 'tsi',
  'mpi', 'gdi', '16v', '8v', '12v', '4x4', '4x2', 'awd', 'fwd', 'rwd',
  'comfort', 'comfortline', 'highline', 'trendline', 'lt', 'ltz', 'premier',
  'platinum', 'ultimate', 'limited', 'sport', 'gt', 'gti', 'rs', 'n', 'line',
  'edition', 'plus', 'pro', 'max', 'prime', 'prestige', 'sense', 'drive',
  'zen', 'intense', 'iconic', 'outsider', 'adventure', 'cross', 'active',
  'like', 'like', 'attractive', 'essence', 'endurance', 'volcano', 'ranch',
  'titanium', 'sel', 'se', 'xlt', 'xls', 'xle', 'limited', 'srx', 'srv',
  'std', 'gl', 'gls', 'ex', 'exl', 'lx', 'touring', 'advance', 'elite',
]);

function normalize(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

export function slugifyVehiclePart(text: string): string {
  return normalize(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function extractYear(...texts: Array<string | undefined>): number | null {
  for (const text of texts) {
    const matches = String(text || '').match(/\b(19[6-9]\d|20[0-4]\d)\b/g);
    if (matches?.length) return Number(matches[matches.length - 1]);
  }
  return null;
}

export function modelSlug(model?: string): string {
  const raw = normalize(model || '').replace(/\b(19[6-9]\d|20[0-4]\d)\b/g, ' ');
  const tokens = raw.split(/[^a-z0-9]+/).filter(Boolean);
  const kept: string[] = [];
  for (const token of tokens) {
    if (/^\d+\.\d+$/.test(token)) break;
    if (/^\d{1,2}$/.test(token) && kept.length) break;
    if (TRIM_WORDS.has(token) && kept.length) break;
    kept.push(token);
    if (kept.length >= 3) break;
  }
  return kept.join('-');
}

export function brandSlug(make?: string): string {
  const key = normalize(make || '').replace(/-/g, ' ').replace(/\s+/g, ' ');
  if (BRAND_ALIASES[key]) return BRAND_ALIASES[key];
  const first = key.split(' ')[0];
  return BRAND_ALIASES[first] || slugifyVehiclePart(make || '');
}

/** Detecta marca/modelo/ano citados num texto livre (chat do OricIA). */
export function vehicleFromText(text: string): { make: string; model: string; year: number | null } {
  const norm = ' ' + normalize(text).replace(/[^a-z0-9]+/g, ' ') + ' ';
  const brands = Object.keys(BRAND_ALIASES).sort((a, b) => b.length - a.length);
  for (const brand of brands) {
    const idx = norm.indexOf(' ' + brand + ' ');
    if (idx < 0) continue;
    const rest = norm.slice(idx + brand.length + 2).trim().split(/\s+/).filter(Boolean);
    const modelTokens: string[] = [];
    for (const token of rest) {
      if (/^(19[6-9]\d|20[0-4]\d)$/.test(token)) break;
      if (TRIM_WORDS.has(token) && modelTokens.length) break;
      modelTokens.push(token);
      if (modelTokens.length >= 2) break;
    }
    return { make: brand, model: modelTokens.join(' '), year: extractYear(text) };
  }
  return { make: '', model: '', year: extractYear(text) };
}

type Topic = { id: string; label: string; pattern: RegExp; path: (b: string, m: string, y: number | null) => string };

const TOPICS: Topic[] = [
  {
    id: 'fusiveis',
    label: 'caixa de fusíveis e relés',
    pattern: /fus[ií]vel|fus[ií]veis|rel[eé]\b|caixa de fus/,
    path: (b, m, y) => (y ? `/${b}/${m}/info/fusiveis/${y}` : `/${b}/${m}/guias`),
  },
  {
    id: 'lubrificacao',
    label: 'óleo e lubrificação',
    pattern: /[oó]leo|lubrifica|viscosidade|5w|10w|15w|0w/,
    path: (b, m) => `/${b}/${m}/guias/lubrificacao`,
  },
  {
    id: 'manual',
    label: 'manual do proprietário e informações do modelo',
    pattern: /manual|ficha t[eé]cnica|especifica|capacidade|medida|torque|aperto|calibragem|press[aã]o dos pneus|pneu|l[aâ]mpada|farol|bateria|correia|arrefecimento|fluido|freio/,
    path: (b, m) => `/${b}/${m}`,
  },
];

export function opinautosReference(input: {
  description?: string;
  make?: string;
  model?: string;
}): OpinautosReference | null {
  let make = input.make || '';
  let model = input.model || '';
  if (!make || !model) {
    const fromText = vehicleFromText(input.description || '');
    make = make || fromText.make;
    model = model || fromText.model;
  }
  const brand = brandSlug(make);
  const slug = modelSlug(model);
  if (!brand || !slug) return null;

  const text = normalize(`${input.description || ''} ${model}`);
  const topic = TOPICS.find((t) => t.pattern.test(text));
  const year = extractYear(input.description, model);
  const vehicleLabel = [make, model].filter(Boolean).join(' ').trim();
  const path = topic ? topic.path(brand, slug, year) : `/${brand}/${slug}/guias`;
  const topicLabel = topic ? topic.label : 'guias úteis do modelo';

  return {
    title: `Opinautos — ${topicLabel}: ${vehicleLabel}${year && !vehicleLabel.includes(String(year)) ? ' ' + year : ''}`,
    url: `https://www.opinautos.com.br${path}`,
    snippet:
      'Referência para consulta manual do técnico (manual, fusíveis, guias do modelo). ' +
      'O conteúdo não foi consultado automaticamente; confira na página antes de aplicar qualquer valor.',
    kind: 'referencia-manual',
    topic: topic?.id || 'guias',
    consulted: false,
  };
}

export function opinautosPromptNote(ref: OpinautosReference | null): string {
  if (!ref) return '';
  return [
    '',
    'REFERÊNCIA MANUAL DISPONÍVEL (não consultada automaticamente):',
    `- ${ref.title} — ${ref.url}`,
    '- Os termos do Opinautos proíbem consulta automatizada/extração, então o conteúdo dessa página NÃO foi lido nesta execução.',
    '- Não atribua nenhum valor, especificação ou citação ao Opinautos. Quando um dado depender do modelo (fusível, capacidade, medida, torque, especificação), oriente conferir nessa página/manual do modelo em vez de inventar número.',
  ].join('\n');
}
