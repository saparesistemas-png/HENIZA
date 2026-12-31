/**
 * Pix dos profissionais revisores — 20% das vendas (regra do Tael,
 * 2026-12-31): quando alguém compra um curso que o revisor revisou
 * e o crédito dele está publicado, 20% do valor pago é dele.
 *
 * Caminho honesto, sem prometer automático que não acontece:
 * o split do Asaas exige que cada recebedor tenha conta Asaas
 * própria (walletId) e calcula o percentual sobre o valor líquido;
 * subcontas só podem ser criadas por conta PJ, e a conta da HENIZA
 * hoje é CPF. Além disso, a venda principal é Pix manual
 * (comprovante/ponte bancária), que não tem split nenhum.
 * Então: cada venda CONFIRMADA gera automaticamente o registro de
 * 20% devido ao revisor (este arquivo), o relatório aparece no
 * Portal administrador e no painel do revisor, e a HENIZA faz o Pix
 * para a chave que o próprio revisor cadastrou na área logada dele
 * e marca pago aqui, com data e valor registrados. Estorno ou
 * chargeback cancela o devido ainda não pago e reverte o já pago.
 *
 * Regras do cálculo:
 * - Só gera devido se o crédito estiver publicado de verdade:
 *   parecer aprovado + autorização do revisor + publicação do admin
 *   + revisor ativo (o mesmo trio que exibe "Revisado por ...").
 * - 20% sobre o valor efetivamente pago (bolsa parcial paga menos,
 *   então gera menos; bolsa integral é R$ 0, não gera nada).
 * - Produto que junta vários cursos (completa, combo, bolsa de
 *   cursos): 20% só sobre a parte proporcional do curso revisado
 *   (preço avulso do curso ÷ soma dos avulsos do produto × pago).
 * - Mais de um revisor publicado no mesmo item: os 20% dividem
 *   entre eles, nunca 20% para cada um.
 * - Item de revisão sem produto à venda ainda (fiscal, eletrificação,
 *   infantil, trilhas Santé sem produto próprio) não gera devido
 *   até o produto existir e entrar no mapa abaixo.
 */
import crypto from 'crypto';
import { isPostgresEnabled, query } from './pg.js';
import { EDUCA_PRODUCTS } from './educaPrices.js';

export const REVIEWER_PERCENT = 20;

type ItemSaleMap = {
  /** Curso revisado (para bolsa/combo que libera vários cursos). */
  courseId: string | null;
  /** Preço avulso do curso revisado, em centavos. */
  standaloneCents: number;
  /** produto vendido -> soma dos avulsos que compõem o produto. */
  products: Record<string, number>;
};

/**
 * Mapa item de revisão -> venda. Ao criar produto novo para um item
 * (ex.: curso fiscal, eletrificação, apostila infantil), adicionar
 * aqui o produto e o preço avulso — sem isso, venda daquele curso
 * não gera devido (falha fechado, nunca inventa revisor).
 */
export const REVIEW_ITEM_SALES: Record<string, ItemSaleMap> = {
  // Técnica avulsa R$ 97; completa junta técnica + gestão (97 + 97);
  // combo EDUCA completa junta 14 cursos (soma dos avulsos abaixo).
  'oficia-tecnica': {
    courseId: 'mecanica-eletrica-oficia',
    standaloneCents: 9700,
    products: {
      'oficia-mecanica-eletrica': 9700,
      'turma-fundadora': 19400,
      'combo-educa-completa': 140800,
    },
  },
  // Curso Santé de estética (preço definido, venda ainda fechada):
  // quando abrir, a venda já gera o devido do revisor publicado.
  'sante-estetica': {
    courseId: 'gestao-clinicas-estetica-sante-do-portao-ao-lixo',
    standaloneCents: 14700,
    products: {
      'gestao-clinicas-estetica-sante-do-portao-ao-lixo': 14700,
    },
  },
  // Sem produto à venda ainda: entram no mapa quando o produto
  // existir. Listados para ninguém achar que foi esquecimento.
  'eletrificacao-curso': { courseId: null, standaloneCents: 0, products: {} },
  'fiscal-curso': { courseId: null, standaloneCents: 0, products: {} },
  'infantil-aventuras': { courseId: null, standaloneCents: 0, products: {} },
  'infantil-psicomotricidade': { courseId: null, standaloneCents: 0, products: {} },
  'infantil-educacao-fisica': { courseId: null, standaloneCents: 0, products: {} },
  'infantil-ava': { courseId: null, standaloneCents: 0, products: {} },
  'gestao-financeira-pessoal': { courseId: null, standaloneCents: 0, products: {} },
  'gestao-financeira-empresarial': { courseId: null, standaloneCents: 0, products: {} },
};

/** Preço avulso por curso, derivado da tabela aprovada. */
const COURSE_STANDALONE_CENTS: Record<string, number> = {};
for (const p of EDUCA_PRODUCTS) {
  if (p.courseIds.length === 1 && !(p.courseIds[0] in COURSE_STANDALONE_CENTS)) {
    COURSE_STANDALONE_CENTS[p.courseIds[0]] = p.priceCents;
  }
}

export type PublishedReview = { itemId: string; reviewerEmail: string };
export type PayoutDraft = {
  itemId: string;
  reviewerEmail: string;
  saleAmountCents: number;
  baseCents: number;
  percent: number;
  amountCents: number;
};

/**
 * Cálculo puro dos devidos de uma venda confirmada (testável sem
 * banco). Sem crédito publicado, sem produto mapeado ou sem valor
 * pago, devolve lista vazia — nada é inventado.
 */
export function computeReviewerPayouts(input: {
  productId: string;
  courseIds: string[];
  paidCents: number;
  publishedReviews: PublishedReview[];
}): PayoutDraft[] {
  const paid = Math.round(Number(input.paidCents) || 0);
  if (paid <= 0) return [];
  const byItem = new Map<string, string[]>();
  for (const r of input.publishedReviews) {
    const email = String(r.reviewerEmail || '').trim().toLowerCase();
    if (!email || !REVIEW_ITEM_SALES[r.itemId]) continue;
    const list = byItem.get(r.itemId) || [];
    if (!list.includes(email)) list.push(email);
    byItem.set(r.itemId, list);
  }
  const drafts: PayoutDraft[] = [];
  for (const [itemId, emails] of byItem) {
    const map = REVIEW_ITEM_SALES[itemId];
    if (!map.standaloneCents) continue;
    let denominator = map.products[input.productId] || 0;
    if (!denominator && map.courseId && input.courseIds.includes(map.courseId)) {
      // Bolsa de cursos escolhidos / combo fora do mapa: proporcional
      // pela soma dos avulsos dos cursos liberados nesta matrícula.
      denominator = input.courseIds.reduce(
        (sum, id) => sum + (COURSE_STANDALONE_CENTS[id] || 0), 0);
      if (denominator < map.standaloneCents) denominator = map.standaloneCents;
    }
    if (!denominator) continue;
    const baseCents = Math.min(paid,
      Math.round(paid * map.standaloneCents / denominator));
    const totalCents = Math.round(baseCents * REVIEWER_PERCENT / 100);
    if (totalCents <= 0) continue;
    const sorted = [...emails].sort();
    const each = Math.floor(totalCents / sorted.length);
    let remainder = totalCents - each * sorted.length;
    for (const email of sorted) {
      const extra = remainder > 0 ? 1 : 0;
      remainder -= extra;
      if (each + extra <= 0) continue;
      drafts.push({
        itemId, reviewerEmail: email, saleAmountCents: paid,
        baseCents, percent: REVIEWER_PERCENT, amountCents: each + extra,
      });
    }
  }
  return drafts;
}

export type PayoutStatus = 'devido' | 'pago' | 'cancelado' | 'revertido';

/**
 * Transições puras do devido (as mesmas que o banco aplica):
 * devido -> pago (Pix feito e registrado) ou cancelado (estorno/
 * chargeback antes de pagar, ou cancelamento manual do admin);
 * pago -> revertido (estorno/chargeback depois de já ter pago:
 * fica registrado que o valor voltou, para conferência).
 * Qualquer outra transição é recusada.
 */
export function payoutTransition(
  status: string, action: 'pagar' | 'cancelar' | 'estornar'
): PayoutStatus | null {
  if (action === 'pagar') return status === 'devido' ? 'pago' : null;
  if (action === 'cancelar') return status === 'devido' ? 'cancelado' : null;
  if (action === 'estornar') {
    if (status === 'devido') return 'cancelado';
    if (status === 'pago') return 'revertido';
    return null;
  }
  return null;
}

export function payoutTotals(rows: { status: string; amountCents: number; paidAmountCents?: number | null }[]) {
  const totals = { devidoCents: 0, pagoCents: 0, canceladoCents: 0, revertidoCents: 0 };
  for (const r of rows) {
    if (r.status === 'devido') totals.devidoCents += r.amountCents;
    else if (r.status === 'pago') totals.pagoCents += r.paidAmountCents ?? r.amountCents;
    else if (r.status === 'cancelado') totals.canceladoCents += r.amountCents;
    else if (r.status === 'revertido') totals.revertidoCents += r.paidAmountCents ?? r.amountCents;
  }
  return totals;
}

/* ---------------- Chave Pix do revisor ---------------- */

export type PixKeyType = 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria';
export const PIX_KEY_TYPES: { id: PixKeyType; label: string }[] = [
  { id: 'cpf', label: 'CPF' },
  { id: 'cnpj', label: 'CNPJ' },
  { id: 'email', label: 'E-mail' },
  { id: 'telefone', label: 'Telefone (com DDD)' },
  { id: 'aleatoria', label: 'Chave aleatória' },
];

function validCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(digits[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return (rest === 10 ? 0 : rest) === Number(digits[len]);
  };
  return check(9) && check(10);
}

function validCnpj(digits: string): boolean {
  if (!/^\d{14}$/.test(digits) || /^(\d)\1{13}$/.test(digits)) return false;
  const check = (len: number) => {
    let sum = 0;
    let weight = len - 7;
    for (let i = 0; i < len; i++) {
      sum += Number(digits[i]) * weight;
      weight = weight === 2 ? 9 : weight - 1;
    }
    const rest = sum % 11;
    return (rest < 2 ? 0 : 11 - rest) === Number(digits[len]);
  };
  return check(12) && check(13);
}

/**
 * Valida e normaliza a chave Pix cadastrada pelo próprio revisor.
 * Devolve a chave normalizada (só ela é guardada) ou o erro para a
 * tela. Nunca aceita chave vazia nem formato que o banco recusaria.
 */
export function normalizePixKey(
  rawKey: unknown, rawType: unknown
): { ok: true; key: string; type: PixKeyType } | { ok: false; error: string } {
  const type = String(rawType || '').trim().toLowerCase() as PixKeyType;
  const raw = String(rawKey || '').trim();
  if (!raw) return { ok: false, error: 'Informe sua chave Pix.' };
  if (type === 'cpf') {
    const digits = raw.replace(/\D/g, '');
    if (!validCpf(digits)) return { ok: false, error: 'CPF inválido. Confira os 11 dígitos da chave Pix.' };
    return { ok: true, key: digits, type };
  }
  if (type === 'cnpj') {
    const digits = raw.replace(/\D/g, '');
    if (!validCnpj(digits)) return { ok: false, error: 'CNPJ inválido. Confira os 14 dígitos da chave Pix.' };
    return { ok: true, key: digits, type };
  }
  if (type === 'email') {
    const email = raw.toLowerCase().slice(0, 160);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'E-mail da chave Pix inválido.' };
    }
    return { ok: true, key: email, type };
  }
  if (type === 'telefone') {
    let digits = raw.replace(/\D/g, '');
    if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
    if (!/^55[1-9]\d{9,10}$/.test(digits)) {
      return { ok: false, error: 'Telefone inválido. Informe DDD + número, como está cadastrado no Pix.' };
    }
    return { ok: true, key: `+${digits}`, type };
  }
  if (type === 'aleatoria') {
    const key = raw.toLowerCase();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(key)) {
      return { ok: false, error: 'Chave aleatória inválida. Copie a chave inteira do aplicativo do seu banco.' };
    }
    return { ok: true, key, type };
  }
  return { ok: false, error: 'Escolha o tipo da chave Pix (CPF, CNPJ, e-mail, telefone ou aleatória).' };
}

/**
 * Chave mascarada para exibição: a tela nunca mostra a chave
 * inteira. Só o administrador, no ato de pagar, pede a chave
 * completa por ação separada e registrada no servidor.
 */
export function maskPixKey(key: string, type: string): string {
  const k = String(key || '');
  if (!k) return '';
  if (type === 'email') {
    const [user, domain] = k.split('@');
    const head = (user || '').slice(0, 2);
    return `${head}•••@${domain || ''}`;
  }
  if (type === 'telefone') return `+55 •• •••••-${k.slice(-4)}`;
  if (type === 'aleatoria') return `${k.slice(0, 4)}••••-••••-••••-••••-${k.slice(-4)}`;
  const digits = k.replace(/\D/g, '');
  return `•••.•••.•••-${digits.slice(-2)}`;
}

/* ---------------- Banco: livro de devidos ---------------- */

let payoutTableReady = false;
export async function ensureReviewerPayoutTable(): Promise<boolean> {
  if (!isPostgresEnabled()) return false;
  if (payoutTableReady) return true;
  const r = await query(
    `CREATE TABLE IF NOT EXISTS heniza_educa_reviewer_payouts (
       id TEXT PRIMARY KEY,
       enrollment_id TEXT NOT NULL,
       item_id TEXT NOT NULL,
       reviewer_email TEXT NOT NULL,
       product_id TEXT NOT NULL DEFAULT '',
       sale_amount_cents INTEGER NOT NULL,
       base_cents INTEGER NOT NULL,
       percent INTEGER NOT NULL DEFAULT 20,
       amount_cents INTEGER NOT NULL,
       status TEXT NOT NULL DEFAULT 'devido',
       created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
       paid_at TIMESTAMPTZ,
       paid_amount_cents INTEGER,
       paid_by TEXT,
       cancelled_at TIMESTAMPTZ,
       cancel_reason TEXT,
       UNIQUE (enrollment_id, item_id, reviewer_email)
     )`
  );
  if (!r) return false;
  await query(`CREATE INDEX IF NOT EXISTS heniza_educa_reviewer_payouts_reviewer_idx
                 ON heniza_educa_reviewer_payouts (reviewer_email, status)`);
  payoutTableReady = true;
  return true;
}

/**
 * Venda confirmada (matrícula aprovada) -> registra o devido de
 * cada revisor com crédito publicado no curso vendido.
 * Idempotente: reaprovvar a mesma matrícula não duplica (índice
 * único). Falha aqui nunca derruba a liberação do aluno: o erro vai
 * para o log do servidor e o devido pode ser gerado de novo na
 * próxima aprovação/conferência da mesma matrícula.
 */
export async function recordReviewerPayoutsForEnrollment(
  enrollmentId: string
): Promise<number> {
  try {
    if (!(await ensureReviewerPayoutTable())) return 0;
    const enr = await query(
      `SELECT product_id, course_ids, course_id,
              expected_amount_cents, amount_cents
         FROM heniza_educa_enrollments WHERE id = $1 LIMIT 1`,
      [enrollmentId]
    );
    const row = enr?.rows[0] as Record<string, unknown> | undefined;
    if (!row) return 0;
    const productId = String(row.product_id || 'turma-fundadora');
    const courseIds = String(row.course_ids || row.course_id || '')
      .split(',').map((x) => x.trim()).filter(Boolean);
    const paidCents = row.expected_amount_cents != null
      ? Number(row.expected_amount_cents)
      : row.amount_cents != null ? Number(row.amount_cents)
      : (EDUCA_PRODUCTS.find((p) => p.id === productId)?.priceCents || 0);
    if (!paidCents || paidCents <= 0) return 0;
    // Mesmo critério do crédito público: aprovado + autorizado +
    // publicado + revisor ativo. Sem isso, nenhum devido nasce.
    const revs = await query(
      `SELECT r.item_id, r.reviewer_email
         FROM heniza_educa_reviews r
         JOIN heniza_educa_teachers t ON t.email = r.reviewer_email
        WHERE r.status = 'aprovado' AND r.published = true
          AND t.reviewer_credit_authorized = true AND t.active = true`
    );
    if (!revs) return 0;
    const drafts = computeReviewerPayouts({
      productId, courseIds, paidCents,
      publishedReviews: (revs.rows as Record<string, unknown>[]).map((r) => ({
        itemId: String(r.item_id), reviewerEmail: String(r.reviewer_email),
      })),
    });
    let created = 0;
    for (const d of drafts) {
      const inserted = await query(
        `INSERT INTO heniza_educa_reviewer_payouts
           (id, enrollment_id, item_id, reviewer_email, product_id,
            sale_amount_cents, base_cents, percent, amount_cents, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'devido')
         ON CONFLICT (enrollment_id, item_id, reviewer_email) DO NOTHING
         RETURNING id`,
        [crypto.randomUUID(), enrollmentId, d.itemId, d.reviewerEmail,
         productId, d.saleAmountCents, d.baseCents, d.percent, d.amountCents]
      );
      if (inserted?.rows[0]) created += 1;
    }
    return created;
  } catch (e) {
    console.error('[reviewer-payouts] registrar devido falhou:',
      (e as Error)?.message);
    return 0;
  }
}

/**
 * Estorno/chargeback da venda: devido ainda não pago é cancelado;
 * devido já pago vira revertido (o Pix já saiu e a venda voltou —
 * fica registrado para a HENIZA conferir com o revisor).
 */
export async function reverseReviewerPayoutsForEnrollment(
  enrollmentId: string, reason: string
): Promise<void> {
  try {
    if (!(await ensureReviewerPayoutTable())) return;
    await query(
      `UPDATE heniza_educa_reviewer_payouts
          SET status = CASE WHEN status = 'pago' THEN 'revertido' ELSE 'cancelado' END,
              cancelled_at = now(), cancel_reason = $2
        WHERE enrollment_id = $1 AND status IN ('devido', 'pago')`,
      [enrollmentId, reason.slice(0, 300)]
    );
  } catch (e) {
    console.error('[reviewer-payouts] reverter devido falhou:',
      (e as Error)?.message);
  }
}

export type PayoutRow = {
  id: string; enrollmentId: string; itemId: string; reviewerEmail: string;
  reviewerName: string; productId: string; saleAmountCents: number;
  baseCents: number; percent: number; amountCents: number;
  status: string; createdAt: string; paidAt: string; paidAmountCents: number | null;
  paidBy: string; cancelledAt: string; cancelReason: string;
  pixKeyMasked: string; pixKeyType: string; hasPixKey: boolean;
};

function toPayoutRow(r: Record<string, unknown>): PayoutRow {
  const pixKey = String(r.reviewer_pix_key || '');
  const pixKeyType = String(r.reviewer_pix_key_type || '');
  return {
    id: String(r.id),
    enrollmentId: String(r.enrollment_id),
    itemId: String(r.item_id),
    reviewerEmail: String(r.reviewer_email),
    reviewerName: String(r.display_name || ''),
    productId: String(r.product_id || ''),
    saleAmountCents: Number(r.sale_amount_cents || 0),
    baseCents: Number(r.base_cents || 0),
    percent: Number(r.percent || REVIEWER_PERCENT),
    amountCents: Number(r.amount_cents || 0),
    status: String(r.status),
    createdAt: r.created_at ? new Date(String(r.created_at)).toISOString() : '',
    paidAt: r.paid_at ? new Date(String(r.paid_at)).toISOString() : '',
    paidAmountCents: r.paid_amount_cents == null ? null : Number(r.paid_amount_cents),
    paidBy: String(r.paid_by || ''),
    cancelledAt: r.cancelled_at ? new Date(String(r.cancelled_at)).toISOString() : '',
    cancelReason: String(r.cancel_reason || ''),
    // A chave inteira nunca sai nesta listagem: só mascarada.
    pixKeyMasked: maskPixKey(pixKey, pixKeyType),
    pixKeyType,
    hasPixKey: Boolean(pixKey),
  };
}

const PAYOUT_SELECT = `
  SELECT p.*, t.display_name, t.reviewer_pix_key, t.reviewer_pix_key_type
    FROM heniza_educa_reviewer_payouts p
    LEFT JOIN heniza_educa_teachers t ON t.email = p.reviewer_email`;

export async function listReviewerPayouts(
  reviewerEmail?: string
): Promise<PayoutRow[] | null> {
  if (!(await ensureReviewerPayoutTable())) return null;
  const r = reviewerEmail
    ? await query(`${PAYOUT_SELECT} WHERE p.reviewer_email = $1
                    ORDER BY p.created_at DESC LIMIT 200`, [reviewerEmail])
    : await query(`${PAYOUT_SELECT} ORDER BY p.created_at DESC LIMIT 300`);
  if (!r) return null;
  return (r.rows as Record<string, unknown>[]).map(toPayoutRow);
}

/** Admin marca o Pix como pago, com data e valor registrados. */
export async function markReviewerPayoutPaid(
  id: string, paidAmountCents: number | null, paidBy: string
): Promise<{ ok: boolean; error?: string }> {
  if (!(await ensureReviewerPayoutTable())) {
    return { ok: false, error: 'Banco indisponível agora. Nada foi marcado.' };
  }
  const cur = await query(
    `SELECT status, amount_cents FROM heniza_educa_reviewer_payouts WHERE id = $1`,
    [id]
  );
  const row = cur?.rows[0] as Record<string, unknown> | undefined;
  if (!row) return { ok: false, error: 'Devido não encontrado.' };
  if (!payoutTransition(String(row.status), 'pagar')) {
    return { ok: false, error: `Este devido está "${String(row.status)}" e não pode ser marcado como pago.` };
  }
  const amount = paidAmountCents == null
    ? Number(row.amount_cents) : Math.round(paidAmountCents);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Informe o valor do Pix pago (maior que zero).' };
  }
  const r = await query(
    `UPDATE heniza_educa_reviewer_payouts
        SET status = 'pago', paid_at = now(), paid_amount_cents = $2, paid_by = $3
      WHERE id = $1 AND status = 'devido' RETURNING id`,
    [id, amount, paidBy]
  );
  if (!r?.rows[0]) return { ok: false, error: 'Não consegui marcar agora. Confira o relatório e tente de novo.' };
  return { ok: true };
}

/** Admin cancela um devido ainda não pago (ex.: estorno parcial). */
export async function cancelReviewerPayout(
  id: string, reason: string, cancelledBy: string
): Promise<{ ok: boolean; error?: string }> {
  if (!(await ensureReviewerPayoutTable())) {
    return { ok: false, error: 'Banco indisponível agora. Nada foi cancelado.' };
  }
  const r = await query(
    `UPDATE heniza_educa_reviewer_payouts
        SET status = 'cancelado', cancelled_at = now(), cancel_reason = $2
      WHERE id = $1 AND status = 'devido' RETURNING id`,
    [id, `${reason || 'Cancelado pela HENIZA'} (por ${cancelledBy})`.slice(0, 300)]
  );
  if (!r?.rows[0]) {
    return { ok: false, error: 'Só devido ainda não pago pode ser cancelado. Confira o status no relatório.' };
  }
  return { ok: true };
}
