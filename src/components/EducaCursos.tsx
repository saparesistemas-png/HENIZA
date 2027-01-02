import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Copy, MessageSquareWarning, RefreshCw, ShieldCheck } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';
import ReviewCredits from './ReviewCredits';
import { EDUCA_PRODUCTS, formatBRL, type EducaProduct } from '../../api/_lib/educaPrices';
import { EDUCA_SEGMENTS, NICHE_BY_PRODUCT, segmentForProduct } from './EducaSegments';

/**
 * HENIZA EDUCA — cursos à venda (tabela aprovada pelo Tael em
 * 2026-12-22). Compra no Pix pix@heniza.com com o mesmo agente
 * financeiro do curso OficIA, generalizado por curso/combo:
 * comprovante conferido libera código de acesso por 12 meses.
 * SANTÉ aparece com preço definido mas sem venda até reconstrução
 * e revisão terminarem. Cartão só aparece se o servidor confirmar
 * Asaas ativo. Curso atualizável: atualizações incluídas nos
 * 12 meses + canal de sugestão/reclamação por curso.
 */

const PIX_KEY = 'pix@heniza.com';
const RECEIVER = 'Natanael Souza';

type Result = { ok: boolean; status?: string; accessCode?: string; emailed?: boolean; message?: string; error?: string };

export default function EducaCursos() {
  const sellable = useMemo(() => EDUCA_PRODUCTS.filter((p) => p.sellable), []);
  const [selectedId, setSelectedId] = useState('turma-fundadora');
  const selected: EducaProduct = sellable.find((p) => p.id === selectedId) || sellable[0];
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [cardEnabled, setCardEnabled] = useState(false);
  const [installments, setInstallments] = useState(1);
  const [copyMsg, setCopyMsg] = useState('');
  const [cardBusy, setCardBusy] = useState(false);
  const [cardMsg, setCardMsg] = useState('');
  const [fbCourse, setFbCourse] = useState('');
  const [fbKind, setFbKind] = useState<'sugestao' | 'reclamacao'>('sugestao');
  const [fbMessage, setFbMessage] = useState('');
  const [fbEmail, setFbEmail] = useState('');
  const [fbBusy, setFbBusy] = useState(false);
  const [fbResult, setFbResult] = useState<Result | null>(null);
  const [segmentFilter, setSegmentFilter] = useState<string>('todos');
  // Checkout só abre com intenção de compra: nunca solto no catálogo/banco de desejo.
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [wish, setWish] = useState<EducaProduct | null>(null);
  const [wishName, setWishName] = useState(''); const [wishEmail, setWishEmail] = useState('');
  const [wishWhats, setWishWhats] = useState(''); const [wishConsent, setWishConsent] = useState(false);
  const [wishBusy, setWishBusy] = useState(false); const [wishMsg, setWishMsg] = useState('');
  const segmentCount = (slug: string) =>
    EDUCA_SEGMENTS.find((seg) => seg.slug === slug)?.productIds
      .filter((id) => !EDUCA_PRODUCTS.find((p) => p.id === id)?.combo).length || 0;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const segmento = params.get('segmento');
    if (segmento && EDUCA_SEGMENTS.some((seg) => seg.slug === segmento)) setSegmentFilter(segmento);
    // Links antigos por trilha caem no primeiro segmento dela.
    const trilha = params.get('trilha');
    const legacy: Record<string, string> = { Tech: 'oficina-mecanico', Cult: 'musica', Art: 'arte', 'SANTÉ': 'sante' };
    if (!segmento && trilha && legacy[trilha]) setSegmentFilter(legacy[trilha]);
    const curso = params.get('curso');
    if (curso && sellable.some((p) => p.id === curso)) { setSelectedId(curso); setCheckoutOpen(true); }
    if (params.get('cartao')) setCheckoutOpen(true);
    if (params.get('cartao') === 'ok') {
      setResult({ ok: true, message: 'Pagamento no cartão recebido. O código de acesso chega no seu e-mail assim que o Asaas confirmar — não pague de novo no Pix.' });
    } else if (params.get('cartao')) {
      setResult({ ok: false, error: 'O pagamento no cartão não foi concluído e nenhum acesso foi liberado por essa tentativa. Você pode tentar outro cartão abaixo ou pagar no Pix. Se o banco mostrar cobrança mesmo assim, escreva para contato@heniza.com antes de pagar outra vez.' });
    }
    fetch('/api/educa-finance', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'card-config' }),
    }).then((r) => r.json()).then((j) => setCardEnabled(Boolean(j?.cardEnabled)))
      .catch(() => setCardEnabled(false));
  }, [sellable]);

  async function copyPix() {
    try {
      await navigator.clipboard.writeText(PIX_KEY);
      setCopied(true); setCopyMsg('Chave Pix copiada ✓');
      setTimeout(() => { setCopied(false); setCopyMsg(''); }, 3000);
    } catch {
      setCopied(false);
      setCopyMsg(`Não consegui copiar automaticamente — copie à mão: ${PIX_KEY}`);
    }
  }

  async function copyAccessCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopyMsg('Código de acesso copiado ✓ guarde até criar sua senha.');
    } catch {
      setCopyMsg('Não consegui copiar o código automaticamente — selecione o código na tela e copie à mão.');
    }
  }

  async function submitReceipt(e: React.FormEvent) {
    e.preventDefault();
    if (!receipt) { setResult({ ok: false, error: 'Anexe a foto ou captura do comprovante Pix.' }); return; }
    setSending(true); setResult(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read'));
        reader.readAsDataURL(receipt);
      });
      const res = await fetch('/api/educa-finance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit', productId: selected.id,
          name: name.trim(), email: email.trim().toLowerCase(),
          mimeType: receipt.type || 'image/jpeg',
          imageBase64: dataUrl.split(',')[1] || '',
        }),
      });
      const json = (await res.json().catch(() => null)) as Result | null;
      setResult(json || { ok: false, error: 'Servidor indisponível. Tente de novo ou fale com contato@heniza.com.' });
    } catch {
      setResult({ ok: false, error: 'Não consegui enviar. Confira a internet e tente de novo, ou envie o comprovante para contato@heniza.com.' });
    } finally { setSending(false); }
  }

  async function payByCard() {
    if (cardBusy) return;
    if (!name.trim() || !email.trim()) { setCardMsg('Preencha nome e e-mail aqui em cima antes de pagar no cartão.'); return; }
    setCardBusy(true); setCardMsg('');
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'card-checkout', productId: selected.id,
          name: name.trim(), email: email.trim().toLowerCase(), installments }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.invoiceUrl) { window.location.href = json.invoiceUrl; return; }
      setCardMsg(json?.error || 'Não consegui abrir o cartão agora. Pague no Pix aqui em cima.');
    } catch { setCardMsg('Não consegui abrir o cartão agora. Confira a internet ou pague no Pix.'); }
    finally { setCardBusy(false); }
  }

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    setFbBusy(true); setFbResult(null);
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'feedback-submit', courseId: fbCourse,
          kind: fbKind, message: fbMessage.trim(), email: fbEmail.trim().toLowerCase() }),
      });
      const json = (await res.json().catch(() => null)) as Result | null;
      setFbResult(json || { ok: false, error: 'Servidor indisponível. Tente de novo.' });
      if (json?.ok) setFbMessage('');
    } catch { setFbResult({ ok: false, error: 'Não consegui enviar. Confira a internet e tente de novo.' }); }
    finally { setFbBusy(false); }
  }

  async function submitWish(e: React.FormEvent) {
    e.preventDefault(); if (!wish) return; setWishBusy(true); setWishMsg('');
    try {
      const res = await fetch('/api/course-intros', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'catalogo-desejo', courseId: wish.courseIds[0], wishTitle: wish.title, name: wishName.trim(),
          email: wishEmail.trim().toLowerCase(), whatsapp: wishWhats.trim(), consent: wishConsent }) });
      const j = await res.json().catch(() => null);
      setWishMsg(j?.message || j?.error || 'Não deu para gravar agora. Tente de novo.');
      if (j?.ok) { setWishName(''); setWishEmail(''); setWishWhats(''); setWishConsent(false); }
    } catch { setWishMsg('Não consegui enviar. Confira a internet e tente de novo.'); }
    finally { setWishBusy(false); }
  }
  const inputCls = 'w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-white placeholder:text-slate-500';

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <main className="mx-auto max-w-4xl animate-fadeIn px-3 py-6 sm:px-4 sm:py-10">
        <a href="/" className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition">
          <ArrowLeft className="h-3.5 w-3.5" /> HENIZA EDUCA
        </a>
        <section className="mt-4 text-center">
          <div className="flex justify-center"><DaughterLogo id="educa" size={56} /></div>
          <h1 className="mt-5 text-4xl font-black tracking-tight text-white font-display sm:text-5xl">
            Catálogo completo por segmento <span className="text-[#FACC15]">EDUCA</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Cursos livres completos, com apostila ilustrada, prova e certificado de conclusão
            verificável — um certificado por curso, só no fim. Cada segmento tem sua vitrine: escolha sua profissão, sem misturar. Não é diploma técnico nem
            reconhecimento do MEC. 12 meses de acesso, garantia de 7 dias e
            <strong className="text-white"> atualizações do curso incluídas durante todo o acesso</strong>.
          </p>
          <a href="/introducoes" className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-black text-[#FACC15] hover:underline">
            <BookOpen className="h-4 w-4" /> Comece pelas introduções gratuitas, sem login
          </a>
          <button type="button" onClick={() => { setSegmentFilter('novos-oficios');
              setTimeout(() => document.getElementById('segmento-novos-oficios')?.scrollIntoView({ behavior: 'smooth' }), 50); }}
            className="mx-auto mt-4 flex min-h-[56px] w-full max-w-xl items-center justify-center rounded-3xl border border-[#FACC15]/70 bg-[#FACC15]/10 px-5 py-3 text-center text-sm font-black text-[#FACC15] hover:bg-[#FACC15]/20">
            ✨ Chegando: novos ofícios, redes sociais, videogames e habilidades que vendem — vote no banco de desejo
          </button>
        </section>

        <nav aria-label="Filtrar por segmento" className="mt-8 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setSegmentFilter('todos')} aria-pressed={segmentFilter === 'todos'}
            className={`min-h-[48px] rounded-full border px-5 py-2.5 text-sm font-black transition ${
              segmentFilter === 'todos' ? 'border-[#FACC15] bg-[#FACC15] text-black'
                : 'border-white/20 text-slate-200 hover:border-[#FACC15]/60'}`}>
            Todos os segmentos
          </button>
          {EDUCA_SEGMENTS.map((seg) => (
            <button key={seg.slug} type="button" onClick={() => setSegmentFilter(seg.slug)} aria-pressed={segmentFilter === seg.slug}
              className={`min-h-[48px] rounded-full border px-5 py-2.5 text-sm font-black transition ${
                segmentFilter === seg.slug ? 'border-[#FACC15] bg-[#FACC15] text-black'
                  : 'border-white/20 text-slate-200 hover:border-[#FACC15]/60'}`}>
              {seg.label}{segmentCount(seg.slug) ? ` · ${segmentCount(seg.slug)}` : ''}
            </button>
          ))}
        </nav>

        {(segmentFilter === 'todos' ? EDUCA_SEGMENTS : EDUCA_SEGMENTS.filter((seg) => seg.slug === segmentFilter)).map((seg) => {
          const items = seg.productIds
            .map((id) => EDUCA_PRODUCTS.find((p) => p.id === id))
            .filter((p): p is EducaProduct => Boolean(p));
          return (
            <section key={seg.slug} id={`segmento-${seg.slug}`} aria-label={`Segmento ${seg.label}`} className="mt-10">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-black text-white font-display">{seg.label}</h2>
                <span className="rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-widest"
                  style={{ color: seg.color, background: `${seg.color}1a` }}>{seg.badge}</span>
              </div>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">{seg.audience}</p>
              {seg.info && seg.wishItems && (
                <div className="mt-4 rounded-3xl border border-[#FACC15]/60 bg-gradient-to-br from-[#FACC15]/15 via-tech-cartao/80 to-transparent p-5">
                  <p className="text-base font-black text-white">✨ {seg.slug === 'videogames' ? 'Qual jogo você quer dominar?' : seg.slug === 'redes-sociais-negocios' ? 'Qual rede combina com o seu negócio?' : 'Qual profissão você quer aprender?'}</p>
                  <p className="mt-1 text-sm font-bold text-slate-300">{seg.info}</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {seg.wishItems.map((w) => (
                      <article key={w.id} className="rounded-2xl border border-[#FACC15]/40 bg-black/30 p-4">
                        <h3 className="text-base font-black text-white">{w.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-300">{w.hook}</p>
                        <p className="mt-2 text-[11px] font-black uppercase tracking-widest text-[#FACC15]">Em breve · sem venda ainda</p>
                        <button type="button" onClick={() => {
                            setCheckoutOpen(false); setWish({ id: w.id, title: w.title, trail: seg.label, courseIds: [w.id],
                              priceCents: 0, fullPriceCents: 0, sellable: false }); setWishMsg('');
                            setTimeout(() => document.getElementById('banco-desejo')?.scrollIntoView({ behavior: 'smooth' }), 50); }}
                          className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#FACC15] px-4 py-3 text-sm font-black uppercase tracking-wider text-black hover:opacity-90">
                          ♡ Quero esse — avisa-me
                        </button>
                      </article>))}
                  </div>
                </div>
              )}
              {seg.info && !seg.wishItems && (
                <div className="mt-4 rounded-3xl border border-white/10 bg-tech-cartao/80 p-5">
                  <p className="text-sm font-bold text-slate-300">{seg.info}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(seg.slug === 'financas'
                      ? [{ id: 'gestao-financeira-pessoal-familiar', title: 'Gestão Financeira Pessoal e Familiar' },
                         { id: 'gestao-financeira-empresarial', title: 'Gestão Financeira Empresarial' }]
                      : [{ id: 'infantil-4-6', title: 'Infantil 4 a 6 anos' }]).map((w) => (
                      <button key={w.id} type="button" onClick={() => {
                          setCheckoutOpen(false); setWish({ id: w.id, title: w.title, trail: seg.label, courseIds: [w.id],
                            priceCents: 0, fullPriceCents: 0, sellable: false }); setWishMsg('');
                          setTimeout(() => document.getElementById('banco-desejo')?.scrollIntoView({ behavior: 'smooth' }), 50); }}
                        className="inline-flex min-h-[48px] items-center rounded-2xl border border-[#FACC15]/60 px-4 py-3 text-sm font-black text-[#FACC15] hover:bg-[#FACC15]/10">
                        ♡ {w.title} — avisa-me
                      </button>))}
                  </div>
                </div>
              )}
              {!!items.length && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {items.map((p) => (
            <article key={p.id} className={`rounded-3xl border p-5 ${selected.id === p.id && checkoutOpen && p.sellable
              ? 'border-[#00FF66]/70 bg-[#00FF66]/5' : 'border-white/10 bg-tech-cartao/80'}`}>
              <p className="text-[11px] font-black uppercase tracking-widest text-slate-400">
                {NICHE_BY_PRODUCT[p.id] || segmentForProduct(p.id)?.label || p.trail}{p.combo ? ' · combo do segmento' : ''}
              </p>
              <h2 className="mt-1 text-base font-black text-white">{p.title}</h2>
              {p.note && <p className="mt-1 text-xs leading-relaxed text-slate-400">{p.note}</p>}
              <p className="mt-3 text-2xl font-black text-white">
                {formatBRL(p.priceCents)}{' '}
                <span className="text-sm font-bold text-slate-400">{cardEnabled ? 'no Pix ou cartão em até 3x' : 'no Pix'}</span>
                {p.fullPriceCents > p.priceCents && (
                  <span className="ml-2 text-sm font-bold text-slate-500 line-through">{formatBRL(p.fullPriceCents)}</span>
                )}
              </p>
              <p className="text-xs text-slate-500">
                Preço de lançamento · 12 meses de acesso · garantia de 7 dias
                {p.courseIds.length > 1 ? ` · libera ${p.courseIds.length} cursos` : ''}
              </p>
              {p.sellable ? (
                <button type="button" onClick={() => {
                  setSelectedId(p.id); setResult(null); setCheckoutOpen(true);
                  setTimeout(() => document.getElementById('comprar')?.scrollIntoView({ behavior: 'smooth' }), 50);
                }}
                  className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#00FF66] px-4 py-3 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90">
                  {selected.id === p.id && checkoutOpen ? 'Checkout aberto abaixo' : 'Quero este'}
                </button>
              ) : (
                <p className="mt-4 rounded-2xl border border-white/10 px-4 py-3 text-center text-sm font-bold text-slate-400">
                  Ainda não está à venda
                </p>
              )}
              <button type="button" onClick={() => { setCheckoutOpen(false); setWish(p); setWishMsg('');
                  setTimeout(() => document.getElementById('banco-desejo')?.scrollIntoView({ behavior: 'smooth' }), 50); }}
                className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-[#FACC15]/60 px-4 py-3 text-sm font-black text-[#FACC15] hover:bg-[#FACC15]/10">
                ♡ Banco de desejo — avisa-me
              </button>
            </article>
          ))}
              </div>
              )}
            </section>
          );
        })}

        {wish && (
        <section id="banco-desejo" aria-label="Banco de desejo" className="mt-10 rounded-3xl border border-[#FACC15]/50 bg-[#FACC15]/5 p-5">
          <h2 className="text-xl font-black text-white font-display">Banco de desejo: {wish.title}</h2>
          <p className="mt-2 text-sm text-slate-300">Deixe nome, e-mail e WhatsApp. Você recebe a confirmação do voto por e-mail na hora. Se o tema abrir, avisamos por e-mail — sem spam e sem promessa: voto não vira curso sozinho.</p>
          <form onSubmit={(e) => void submitWish(e)} className="mt-4 grid gap-3">
            <input className={inputCls} placeholder="Seu nome" value={wishName} onChange={(e) => setWishName(e.target.value)} required />
            <input className={inputCls} type="email" placeholder="Seu e-mail" value={wishEmail} onChange={(e) => setWishEmail(e.target.value)} required />
            <input className={inputCls} type="tel" inputMode="tel" placeholder="WhatsApp com DDD" value={wishWhats} onChange={(e) => setWishWhats(e.target.value)} required />
            <label className="flex items-start gap-2 text-sm text-slate-300">
              <input type="checkbox" className="mt-1 h-5 w-5" checked={wishConsent} onChange={(e) => setWishConsent(e.target.checked)} required />
              Autorizo a HENIZA EDUCA a confirmar meu voto e avisar-me por e-mail sobre este tema, e a guardar meu WhatsApp para contato sobre ele.
            </label>
            <button type="submit" disabled={wishBusy} className="inline-flex min-h-[52px] items-center justify-center rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black disabled:opacity-50">
              {wishBusy ? 'Guardando…' : 'Entrar no banco de desejo'}
            </button>
          </form>
          {wishMsg && <p role="status" className="mt-3 rounded-2xl border border-[#00FF66]/50 bg-[#00FF66]/10 px-4 py-3 text-sm font-bold leading-relaxed text-white">{wishMsg}</p>}
        </section>)}
        {checkoutOpen && (
        <section id="comprar" aria-label="Comprar" className="mt-10 rounded-3xl border border-[#00FF66]/40 bg-[#00FF66]/5 p-5">
          <h2 className="text-xl font-black text-white font-display">Comprar: {selected.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Faça o Pix de <strong className="text-white">{formatBRL(selected.priceCents)}</strong> para{' '}
            <strong className="text-white">{PIX_KEY}</strong> e confira se o recebedor aparece como{' '}
            <strong className="text-white">{RECEIVER}</strong> antes de confirmar. Depois envie o
            comprovante aqui: nosso agente financeiro confere valor, recebedor e data na hora e
            libera seu código de acesso por 12 meses. Se algo não bater, a HENIZA confere à mão
            e avisa em até 1 dia útil. Garantia de 7 dias: se não for pra você, devolvemos.
          </p>
          <button type="button" onClick={() => void copyPix()}
            className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 px-4 py-2 text-sm font-bold text-white hover:bg-white/10">
            <Copy className="h-4 w-4" /> {copied ? 'Chave copiada ✓' : `Copiar chave Pix ${PIX_KEY}`}
          </button>
          {copyMsg && <p role="status" className="mt-2 text-sm font-bold text-[#00FF66]">{copyMsg}</p>}
          <form onSubmit={(e) => void submitReceipt(e)} className="mt-4 grid gap-3">
            <input className={inputCls} placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} required />
            <input className={inputCls} type="email" placeholder="E-mail do acesso (é nele que o código chega)" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <label className="text-sm font-bold text-slate-300">
              Comprovante do Pix (foto ou captura)
              <input className={`${inputCls} mt-1`} type="file" accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setReceipt(e.target.files?.[0] || null)} required />
            </label>
            <button type="submit" disabled={sending}
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#00FF66] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-50">
              <ShieldCheck className="h-5 w-5" /> {sending ? 'Conferindo…' : 'Enviar comprovante e liberar'}
            </button>
          </form>
          {cardEnabled && (
            <div className="mt-3 rounded-2xl border border-white/10 bg-black/20 p-3">
              <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                Ou pague no cartão de crédito — {formatBRL(selected.priceCents)}, mesmo preço do Pix
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[1, 2, 3].map((n) => (
                  <button key={n} type="button" onClick={() => setInstallments(n)}
                    aria-pressed={installments === n}
                    className={`min-h-[48px] rounded-xl border px-4 py-2 text-xs font-black uppercase tracking-wide transition ${
                      installments === n
                        ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                        : 'border-white/15 text-slate-300 hover:border-[#FACC15]/60'}`}>
                    {n}x sem juros{n > 1 ? ` de ${formatBRL(Math.round(selected.priceCents / n))}` : ''}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => void payByCard()} disabled={cardBusy}
                className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl border border-white/25 px-4 py-3 text-sm font-black text-white hover:bg-white/10 disabled:opacity-50">
                {cardBusy ? 'Abrindo…' : `Pagar no cartão ${installments > 1 ? `em ${installments}x sem juros` : 'à vista'} (Asaas)`}
              </button>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Pagamento na página segura do Asaas; nenhum dado do cartão passa pela HENIZA.
                Confirmado o pagamento, o código de acesso chega no seu e-mail.
              </p>
              {cardMsg && <p role="status" className="mt-2 text-sm font-bold text-[#FACC15]">{cardMsg}</p>}
            </div>
          )}
          {result && (
            <div role="status" className={`mt-4 rounded-2xl border p-4 text-sm leading-relaxed ${result.ok
              ? 'border-[#00FF66]/50 bg-[#00FF66]/10 text-emerald-100' : 'border-red-400/50 bg-red-400/10 text-red-100'}`}>
              <p className="flex items-start gap-2">
                {result.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                <span>{result.message || result.error}</span>
              </p>
              {result.accessCode && (
                <>
                  <p className="mt-2">Seu código de acesso: <strong className="text-lg tracking-widest">{result.accessCode}</strong>
                    {result.emailed ? ' (também enviado ao seu e-mail)' : ''}. Entre em educa.heniza.com,
                    toque em “Entrar com código de acesso”, crie sua senha e comece.</p>
                  <button type="button" onClick={() => void copyAccessCode(result.accessCode || '')}
                    className="mt-2 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#FACC15]/60 px-4 py-2 text-xs font-black uppercase tracking-wide text-[#FACC15]">
                    <Copy className="h-4 w-4" /> Copiar código de acesso
                  </button>
                </>
              )}
            </div>
          )}
        </section>

        )}
        <section aria-label="Curso atualizável" className="mt-6 rounded-3xl border border-white/10 bg-tech-cartao/80 p-5">
          <h2 className="flex items-center gap-2 text-lg font-black text-white">
            <RefreshCw className="h-5 w-5 text-[#FACC15]" /> Curso vivo, não curso parado
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Quem compra recebe as atualizações do curso durante os 12 meses de acesso, sem pagar
            de novo e sem perder progresso. E quem estuda ajuda a melhorar: sugira ou reclame
            aqui embaixo — a HENIZA lê todas as mensagens.
          </p>
          <form onSubmit={(e) => void submitFeedback(e)} className="mt-4 grid gap-3">
            <select className={inputCls} value={fbCourse} onChange={(e) => setFbCourse(e.target.value)} required>
              <option value="">Escolha o curso…</option>
              {EDUCA_PRODUCTS.filter((p) => !p.combo).map((p) => (
                <option key={p.id} value={p.courseIds[0]}>{p.title}</option>
              ))}
            </select>
            <div className="flex gap-2">
              {(['sugestao', 'reclamacao'] as const).map((k) => (
                <button key={k} type="button" onClick={() => setFbKind(k)}
                  className={`min-h-[44px] flex-1 rounded-xl px-3 py-2 text-sm font-black ${fbKind === k
                    ? 'bg-[#FACC15] text-black' : 'border border-white/20 text-slate-300'}`}>
                  {k === 'sugestao' ? 'Sugerir melhoria' : 'Reclamar'}
                </button>
              ))}
            </div>
            <textarea className={inputCls} rows={4} value={fbMessage} onChange={(e) => setFbMessage(e.target.value)}
              placeholder="Conte o que melhorar ou o que deu errado — lição, apostila, prova, tela…" required />
            <input className={inputCls} type="email" value={fbEmail} onChange={(e) => setFbEmail(e.target.value)}
              placeholder="Seu e-mail (opcional, para respondermos)" />
            <button type="submit" disabled={fbBusy}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-50">
              <MessageSquareWarning className="h-5 w-5" /> {fbBusy ? 'Enviando…' : 'Enviar para a HENIZA'}
            </button>
          </form>
          {fbResult && (
            <p role="status" className={`mt-3 text-sm font-bold ${fbResult.ok ? 'text-[#00FF66]' : 'text-red-300'}`}>
              {fbResult.message || fbResult.error}
            </p>
          )}
        </section>

        <ReviewCredits itemIds={['eletrificacao-curso', 'fiscal-curso']} showTitle />
        <footer className="mt-10 text-center text-xs leading-relaxed text-slate-500">
          HENIZA EDUCA · curso livre, sem diploma técnico nem MEC · certificado de conclusão
          verificável, um por curso, só no fim · suporte em até 1 dia útil: contato@heniza.com
        </footer>
      </main>
    </div>
  );
}
