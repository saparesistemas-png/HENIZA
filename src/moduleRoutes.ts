// Rotas por módulo da Porta Tech (tech.heniza.com / oficia.heniza.com).
//
// URLs públicas são minúsculas (/oficia, /oricia, /predicia, /gestao);
// a aba interna do OricIA mantém o id histórico 'oricIA' (IA maiúsculo).
// Sem dependência de router: quem sincroniza URL <-> aba é o App,
// usando a History API pura (pushState/replaceState/popstate).

export type ModuleTab = 'oficia' | 'oricIA' | 'predicia' | 'gestao';

export const MODULE_TITLES: Record<ModuleTab, string> = {
  oficia: 'OficIA — HENIZA Tech',
  oricIA: 'OricIA — HENIZA Tech',
  predicia: 'PredicIA — HENIZA Tech',
  gestao: 'Gestão — HENIZA Tech',
};

export const MODULE_LABELS: Record<ModuleTab, string> = {
  oficia: 'OficIA',
  oricIA: 'OricIA',
  predicia: 'PredicIA',
  gestao: 'Gestão',
};

const TAB_BY_PATH: Record<string, ModuleTab> = {
  '/oficia': 'oficia',
  '/oricia': 'oricIA',
  '/predicia': 'predicia',
  '/gestao': 'gestao',
};

const PATH_BY_TAB: Record<ModuleTab, string> = {
  oficia: '/oficia',
  oricIA: '/oricia',
  predicia: '/predicia',
  gestao: '/gestao',
};

export function modulePath(tab: ModuleTab): string {
  return PATH_BY_TAB[tab];
}

/**
 * Interpreta um pathname como rota de módulo.
 * Aceita barra final e caixa alta (ex.: /ORICIA/) para canonicalização;
 * qualquer outro caminho retorna null (raiz, desconhecido ou /api/*).
 */
export function moduleTabFromPath(pathname: string): ModuleTab | null {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  return TAB_BY_PATH[normalized] ?? null;
}
