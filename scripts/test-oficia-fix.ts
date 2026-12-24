/**
 * Regressão dos achados OficIA (varredura 2026-12-23):
 * 1 entrega/retorno com RBAC · 2 prova sem match não condena ·
 * 3 decisão divergente link×OS devolve null · 4 trial do convite/legado ·
 * 5 anti-abuso falha fechado (rodar também com DATABASE_URL inválida) ·
 * 6 baixa Pix anda a OS · 8 endpoints fantasma removidos.
 * Uso: npx tsx scripts/test-oficia-fix.ts
 *      DATABASE_URL=postgres://x:x@127.0.0.1:1/x npx tsx scripts/test-oficia-fix.ts --pg-fail
 */
import fs from 'fs';

let failures = 0;
const check = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'ok' : 'FALHOU'} - ${name}${extra ? ` (${extra})` : ''}`);
  if (!ok) failures += 1;
};

async function pgFailMode() {
  const { trialAlreadyUsed, createWorkshop } = await import('../api/_lib/platformStore.js');
  let threw = false;
  try {
    await trialAlreadyUsed({ email: 'alguem@oficina.example' });
  } catch { threw = true; }
  check('5 anti-abuso lança com Postgres fora (falha fechado)', threw);
  threw = false;
  try {
    await createWorkshop({ name: 'Oficina Teste Falha', email: 'a@b.example' }, 'teste');
  } catch { threw = true; }
  check('5 oficina não nasce em memória com Postgres configurado', threw);
}

async function main() {
  if (process.argv.includes('--pg-fail')) {
    await pgFailMode();
  } else {
    const sector = await import('../api/_lib/sectorStore.js');
    const platform = await import('../api/_lib/platformStore.js');
    const wid = 'oficina-teste-fix';
    const recepcao = { name: 'Rec', sector: 'recepcao' as const };
    const oficina = { name: 'Mec', sector: 'diagnostico' as const };
    const execucao = { name: 'Mec', sector: 'execucao' as const };
    const financeiro = { name: 'Fin', sector: 'orcamento' as const };

    const os = await sector.createOs(wid, { plate: 'ABC1D23', vehicle: 'Carro', customer: 'Cliente', symptom: 'barulho' }, recepcao);
    check('OS criada', Boolean(os));
    if (!os) throw new Error('sem OS');
    await sector.moveOs(wid, { action: 'send-oficina', id: os.id }, recepcao);
    await sector.moveOs(wid, { action: 'diagnosis-approved', id: os.id, diagnosis: { problemName: 'Freio' } }, oficina);
    const saved = await sector.moveOs(wid, {
      action: 'budget-save', id: os.id, markSent: true,
      items: [
        { description: 'Pastilha de freio', kind: 'peca', qty: 1, unitPrice: 200 },
        { description: 'Disco de freio', kind: 'peca', qty: 1, unitPrice: 300 },
      ],
    }, financeiro);
    check('orçamento enviado', saved.status === 200, saved.error);

    // 2) prova de peça que não está no orçamento: erro visível, nada condenado
    const wrong = await sector.moveOs(wid, {
      action: 'proof-record', id: os.id, description: 'Amortecedor', kind: 'medicao', measured: '1', expected: '2',
    }, oficina);
    check('2 prova sem match retorna 400', wrong.status === 400, wrong.error);
    const afterWrong = await sector.getOsFlow(wid, os.id);
    check('2 nenhuma peça condenada no erro',
      Boolean(afterWrong?.budget?.items.every((i) => i.proofStatus !== 'condenada')));
    const noDesc = await sector.moveOs(wid, {
      action: 'proof-record', id: os.id, kind: 'medicao', measured: '1', expected: '2',
    }, oficina);
    check('2 prova sem identificar peça retorna 400', noDesc.status === 400);
    const right = await sector.moveOs(wid, {
      action: 'proof-record', id: os.id, description: 'Disco de freio', kind: 'medicao', measured: '18mm', expected: '22mm',
    }, oficina);
    check('2 prova da peça certa condena só ela', right.status === 200
      && right.os?.budget?.items.find((i) => i.description === 'Disco de freio')?.proofStatus === 'condenada'
      && right.os?.budget?.items.find((i) => i.description === 'Pastilha de freio')?.proofStatus === 'suspeita');

    // 3) decisão divergente link×OS não finge concordância
    const decided = await sector.applyClientDecisionToOs(wid, os.id, 'approved', 'Cliente');
    check('3 decisão do link anda a OS', decided?.stage === 'execucao');
    const divergent = await sector.applyClientDecisionToOs(wid, os.id, 'rejected', 'Cliente');
    check('3 decisão divergente devolve null (erro visível)', divergent === null);
    const idempotent = await sector.applyClientDecisionToOs(wid, os.id, 'approved', 'Cliente');
    check('3 mesma decisão é idempotente', Boolean(idempotent));

    // 6) baixa Pix pelo link anda a OS até entrega
    await sector.moveOs(wid, { action: 'execution-ready', id: os.id }, execucao);
    const pixShort = await sector.applyPixConfirmedToOs(wid, os.id, 100);
    check('6 Pix menor que o total não baixa', pixShort === null);
    const pix = await sector.applyPixConfirmedToOs(wid, os.id, 500);
    check('6 baixa Pix libera entrega', pix?.stage === 'entrega' && pix?.budget?.status === 'pago');
    const pixAgain = await sector.applyPixConfirmedToOs(wid, os.id, 500);
    check('6 baixa repetida idempotente', Boolean(pixAgain));

    // 1) entrega/retorno só Recepção/gestor
    const deliverWrong = await sector.moveOs(wid, { action: 'deliver', id: os.id }, oficina);
    check('1 Oficina não entrega (403)', deliverWrong.status === 403, deliverWrong.error);
    const deliverFin = await sector.moveOs(wid, { action: 'deliver', id: os.id }, financeiro);
    check('1 Financeiro não entrega (403)', deliverFin.status === 403);
    const delivered = await sector.moveOs(wid, { action: 'deliver', id: os.id }, recepcao);
    check('1 Recepção entrega', delivered.status === 200 && delivered.os?.stage === 'entregue');
    const returnWrong = await sector.moveOs(wid, { action: 'return-recorded', id: os.id, reason: 'barulho voltou' }, financeiro);
    check('1 Financeiro não registra retorno (403)', returnWrong.status === 403);
    const returned = await sector.moveOs(wid, { action: 'return-recorded', id: os.id, reason: 'barulho voltou' }, recepcao);
    check('1 Recepção registra retorno', returned.status === 200);

    // 4) trial: período gravado e legado 'teste' sem datas
    const now = Date.now();
    check('4 trial gravado ativo', platform.trialInfo({
      trialStartedAt: new Date(now).toISOString(),
      trialEndsAt: new Date(now + 7 * 86400000).toISOString(),
    }, now).active);
    check('4 legado convite (teste sem datas) dentro dos 7 dias é trial',
      platform.trialInfo({ status: 'teste', createdAt: new Date(now - 86400000).toISOString() }, now).active);
    check('4 legado depois dos 7 dias não é trial ativo',
      !platform.trialInfo({ status: 'teste', createdAt: new Date(now - 8 * 86400000).toISOString() }, now).active);
    check('4 oficina ativa sem trial não ganha trial',
      !platform.trialInfo({ status: 'ativa', createdAt: new Date(now).toISOString() }, now).active);

    // 5) anti-abuso enxerga trial já usado (memória, sem Postgres)
    await platform.createWorkshop(
      { name: 'Oficina Trial Usado', email: 'trial@oficina.example', trialDays: 7 }, 'teste');
    check('5 mesmo e-mail não ganha segundo trial',
      await platform.trialAlreadyUsed({ email: 'trial@oficina.example' }));

    // 8) endpoints fantasma fora das rotas
    const misc = fs.readFileSync(new URL('../api/misc.ts', import.meta.url), 'utf8');
    const vercel = fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8');
    const server = fs.readFileSync(new URL('../server.ts', import.meta.url), 'utf8');
    const sync = fs.readFileSync(new URL('../api/sync.ts', import.meta.url), 'utf8');
    check('8 sem rota budgets/history/stock',
      !misc.includes("r === 'budgets'") && !vercel.includes('/api/budgets')
      && !vercel.includes('/api/history') && !vercel.includes('/api/stock')
      && !server.includes('/api/budgets'));
    check('8 sync não aceita tipo fantasma com ok:true',
      sync.includes('Tipo de sync não suportado'));
  }
  console.log(failures ? `\n${failures} falha(s)` : '\nTudo ok');
  process.exit(failures ? 1 : 0);
}

void main();
