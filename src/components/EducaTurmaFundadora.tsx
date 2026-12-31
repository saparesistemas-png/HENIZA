import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Copy,
  GraduationCap,
  Mail,
  CreditCard,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';

/**
 * OficIA — da recepção à entrega, primeira oferta da HENIZA EDUCA,
 * aprovada pelo Tael em 2026-12-20: venda no CPF, R$ 97 no Pix,
 * chave pix@heniza.com (cadastrada por ele no banco dele).
 * Página honesta: curso livre, sem diploma nem MEC, sem aluno,
 * depoimento ou número inventado. Agente financeiro confere o
 * comprovante enviado aqui e libera na hora; ambíguo vai para
 * conferência da HENIZA em até 1 dia útil.
 * 2026-12-28 (Tael), promocional sem prazo inventado: as separadas
 * R$ 97 cada (técnica só para os primeiros 100 alunos dela; gestão
 * sem técnica de R$ 162 por R$ 97) e a completa promocional
 * R$ 179, regular R$ 259. Vagas da técnica vêm da contagem real
 * (ação turma-vagas); sem resposta do servidor, só a regra.
 */

const PIX_KEY = 'pix@heniza.com';
const RECEIVER = 'Natanael Souza';
const SUPPORT_EMAIL = 'contato@heniza.com';

type OpcaoId = 'tecnica' | 'gestao' | 'completa';
const OPCOES: { id: OpcaoId; productId: string; nome: string; preco: number;
  regular?: number; resumo: string; inclui: string[] }[] = [
  { id: 'tecnica', productId: 'oficia-mecanica-eletrica',
    nome: 'OficIA | Mecânica - Elétrica & Tecnologias aplicadas', preco: 97,
    resumo: 'Só a parte técnica, sem recepção, finanças e gestão. R$ 97 só para os primeiros 100 alunos desta opção.',
    inclui: [
      '38 lições só técnicas em 11 seções: diagnóstico, elétrica, scanner, freios, suspensão, motor e câmbio',
      'Peças vivas dos 6 sistemas que giram e desmontam peça por peça',
      '11,3h online certificadas, carga registrada no certificado da trilha após a prova final, + prática guiada à parte',
      'Certificado verificável da trilha técnica após as lições e a prova com nota mínima 60',
      '12 meses de acesso, sem mensalidade e sem renovação automática',
    ] },
  { id: 'gestao', productId: 'oficia-gestao-sem-tecnica',
    nome: 'OficIA | Gestão & Operação — sem a parte técnica', preco: 97, regular: 162,
    resumo: 'Recepção, finanças e gestão, sem mecânica e elétrica. Promocional: de R$ 162 por R$ 97.',
    inclui: [
      '19 lições em 7 seções: recepção, aprovação do cliente, execução, entrega, vídeo, finanças, gestão e comercial',
      'Precificação, fluxo de caixa, estoque, equipe e indicadores da oficina',
      '6,1h online certificadas, carga registrada no certificado da trilha após a prova final',
      'Certificado verificável da trilha de gestão após as lições e a prova com nota mínima 60',
      '12 meses de acesso, sem mensalidade e sem renovação automática',
    ] },
  { id: 'completa', productId: 'turma-fundadora',
    nome: 'OficIA | Gestão & Operação', preco: 179, regular: 259,
    resumo: 'Curso completo, da recepção à entrega: técnica + recepção, finanças e gestão. Promocional: de R$ 259 por R$ 179 — menos que as duas separadas (97 + 97).',
    inclui: [
      'OficIA | Gestão & Operação — da recepção à entrega, com 57 lições',
      'Peças vivas dos 6 sistemas (alternador, motor turbo, câmbio, freio, direção e suspensão) que giram e desmontam peça por peça',
      'Apostila ilustrada de 333 páginas',
      '16,7h de conteúdo online, carga registrada no certificado após a prova final, + prática guiada à parte',
      'Certificado verificável após as lições e a prova com nota mínima 60',
      '12 meses de acesso, sem mensalidade e sem renovação automática',
    ] },
];

const NOT_THIS = [
  'Não é diploma técnico e não tem reconhecimento do MEC: é curso livre complementar de aperfeiçoamento, com certificado de conclusão verificável.',
  'As peças vivas são vistas representativas sem marca, para entender o conjunto — não são o modelo fiel de um carro específico.',
  'Não promete emprego, cliente ou faturamento. Entrega método e processo de oficina, da recepção à entrega.',
];



type ReceiptResult = {
  ok: boolean;
  status?: string;
  accessCode?: string;
  emailed?: boolean;
  message?: string;
  error?: string;
};

export default function EducaTurmaFundadora() {
  const [copied, setCopied] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<ReceiptResult | null>(null);
  const [bolsaCode, setBolsaCode] = useState('');
  const [bolsa, setBolsa] = useState<{ percent: number; finalCents: number; message: string } | null>(null);
  const [bolsaMsg, setBolsaMsg] = useState('');
  const [bolsaBusy, setBolsaBusy] = useState(false);
  const [cardEnabled, setCardEnabled] = useState(false);
  const [installments, setInstallments] = useState(1);
  const [cardBusy, setCardBusy] = useState(false);
  const [cardMsg, setCardMsg] = useState('');
  const [cardReturn, setCardReturn] = useState<string | null>(null);
  const [vagasRestantes, setVagasRestantes] = useState<number | null>(null);
  const [opcaoId, setOpcaoId] = useState<OpcaoId>('completa');
  const opcao = OPCOES.find((o) => o.id === opcaoId) || OPCOES[2];
  const integral = bolsa?.percent === 100;
  const finalLabel = bolsa
    ? `R$ ${(bolsa.finalCents / 100).toFixed(2).replace('.', ',')}`
    : `R$ ${opcao.preco.toFixed(2).replace('.', ',')}`;
  const steps = integral
    ? [
        'Aplique o código de bolsa aqui embaixo e confira a bolsa integral.',
        'Informe seu nome e o e-mail que você quer usar no curso e toque em liberar.',
        'O acesso libera na hora, sem pagamento. Se algo não bater, a HENIZA confere à mão e avisa em até 1 dia útil.',
        `Entre em educa.heniza.com com o código de acesso, crie sua senha e comece. Suporte em até 1 dia útil: ${SUPPORT_EMAIL}.`,
      ]
    : [
        cardEnabled
          ? `Pague ${finalLabel} no Pix (chave pix@heniza.com, recebedor Natanael Souza) ou no cartão pelo Asaas aqui embaixo.`
          : `Faça o Pix de ${finalLabel} para a chave pix@heniza.com e confira se o recebedor aparece como Natanael Souza antes de confirmar.`,
        cardEnabled
          ? 'No Pix, envie o comprovante aqui embaixo com seu nome e e-mail. No cartão, o pagamento acontece na página segura do Asaas.'
          : 'Envie o comprovante aqui embaixo, com seu nome e o e-mail que você quer usar no curso.',
        'Nosso agente financeiro confere valor, recebedor e data na hora e libera seu código de acesso. Se algo não bater, a HENIZA confere à mão e avisa em até 1 dia útil.',
        `Entre em educa.heniza.com com o código, crie sua senha e comece. Se algo der errado, o suporte responde em até 1 dia útil em ${SUPPORT_EMAIL}.`,
      ];

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Retorno do checkout Asaas (auditoria 2026-12-21): sem ler ?cartao=ok
    // o comprador voltava a pagina de venda sem confirmacao e podia pagar
    // de novo no Pix achando que tinha falhado.
    const cartao = params.get('cartao');
    if (cartao) setCardReturn(cartao);
    const fromLink = params.get('bolsa');
    const op = params.get('opcao');
    const opId: OpcaoId = (op === 'tecnica' || op === 'gestao' || op === 'completa') ? op : 'completa';
    if (op === 'tecnica' || op === 'gestao' || op === 'completa') setOpcaoId(op);
    if (fromLink) {
      // Link de bolsa aplica sozinho ao abrir (2026-12-30): só preencher
      // o campo fazia a página seguir pedindo pagamento até tocar em
      // "Aplicar" — foi o que aconteceu com a Berenice.
      const code = fromLink.toUpperCase();
      setBolsaCode(code);
      const productId = (OPCOES.find((o) => o.id === opId) || OPCOES[2]).productId;
      void checkBolsa(code, productId, '');
    }
    fetch('/api/educa-finance', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'card-config' }),
    }).then((r) => r.json()).then((j) => setCardEnabled(Boolean(j?.cardEnabled)))
      .catch(() => setCardEnabled(false));
    fetch('/api/educa-finance', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'turma-vagas' }),
    }).then((r) => r.json()).then((j) => {
      if (j?.ok && Number.isFinite(j.remaining)) setVagasRestantes(Math.max(0, Number(j.remaining)));
    }).catch(() => setVagasRestantes(null));
  }, []);

  async function payByCard() {
    if (cardBusy) return;
    if (!buyerName.trim() || !buyerEmail.trim()) {
      setCardMsg('Preencha seu nome e o e-mail do acesso aqui em cima antes de pagar no cartão.');
      return;
    }
    setCardBusy(true); setCardMsg('');
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'card-checkout', productId: opcao.productId, name: buyerName.trim(),
          email: buyerEmail.trim().toLowerCase(), installments,
          scholarshipCode: bolsaCode.trim() }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.invoiceUrl) {
        setCardMsg('Abrindo o pagamento seguro do Asaas…');
        window.location.href = json.invoiceUrl;
        return;
      }
      setCardMsg(json?.error || 'Não consegui abrir o cartão agora. Pague no Pix aqui em cima.');
    } catch {
      setCardMsg('Não consegui abrir o cartão agora. Confira a internet ou pague no Pix.');
    } finally { setCardBusy(false); }
  }

  async function checkBolsa(code: string, productId: string, email: string) {
    if (!code.trim()) return;
    setBolsaBusy(true); setBolsaMsg('Conferindo sua bolsa…');
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'scholarship-check', productId,
          code: code.trim(), email: email.trim().toLowerCase() }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && Array.isArray(json.courses) && json.courses.length) {
        // Bolsa de cursos escolhidos não é do OficIA: vai para a
        // página dela, onde aplica sozinha nos cursos certos.
        window.location.replace(`/bolsa?bolsa=${encodeURIComponent(code.trim().toUpperCase())}`);
        return;
      }
      if (json?.ok) {
        setBolsa({ percent: json.percent, finalCents: json.finalCents, message: json.message });
        setBolsaMsg(json.message);
      } else {
        setBolsa(null);
        setBolsaMsg(json?.error || 'Não consegui conferir o código agora. Tente de novo.');
      }
    } catch {
      setBolsaMsg('Não consegui conferir o código agora. Confira a internet e tente de novo.');
    } finally { setBolsaBusy(false); }
  }

  async function applyBolsa() {
    if (!bolsaCode.trim() || bolsaBusy) return;
    await checkBolsa(bolsaCode, opcao.productId, buyerEmail);
  }

  async function submitReceipt(e: React.FormEvent) {
    e.preventDefault();
    if (integral) {
      setSending(true); setResult(null);
      try {
        const res = await fetch('/api/educa-finance', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'submit', productId: opcao.productId, name: buyerName.trim(),
            email: buyerEmail.trim().toLowerCase(),
            scholarshipCode: bolsaCode.trim() }),
        });
        const json = (await res.json().catch(() => null)) as ReceiptResult | null;
        setResult(json || { ok: false, error: 'Servidor indisponível. Tente de novo ou fale com contato@heniza.com.' });
      } catch {
        setResult({ ok: false, error: 'Não consegui enviar. Confira a internet e tente de novo.' });
      } finally { setSending(false); }
      return;
    }
    if (!receipt) {
      setResult({ ok: false, error: 'Anexe a foto ou captura do comprovante Pix.' });
      return;
    }
    setSending(true);
    setResult(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('read'));
        reader.readAsDataURL(receipt);
      });
      const res = await fetch('/api/educa-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit', productId: opcao.productId,
          name: buyerName.trim(),
          email: buyerEmail.trim().toLowerCase(),
          mimeType: receipt.type || 'image/jpeg',
          imageBase64: dataUrl.split(',')[1] || '',
          scholarshipCode: bolsaCode.trim(),
        }),
      });
      const json = (await res.json().catch(() => null)) as ReceiptResult | null;
      setResult(json || { ok: false, error: 'Servidor indisponível. Tente de novo ou envie para contato@heniza.com.' });
    } catch {
      setResult({ ok: false, error: 'Não consegui enviar. Confira a internet e tente de novo, ou envie o comprovante para contato@heniza.com.' });
    } finally {
      setSending(false);
    }
  }

  const [copyMsg, setCopyMsg] = useState('');

  async function copyPixKey() {
    try {
      await navigator.clipboard.writeText(PIX_KEY);
      setCopied(true);
      setCopyMsg('Chave Pix copiada ✓');
      window.setTimeout(() => { setCopied(false); setCopyMsg(''); }, 3000);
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

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <main className="mx-auto max-w-4xl animate-fadeIn px-3 py-6 sm:px-4 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> HENIZA EDUCA
          </a>
          <a
            href="/introducoes/diagnostico-automotivo-essencial"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-black text-[#FACC15] hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" /> Introdução gratuita da OficIA
          </a>
        </div>


        {cardReturn === 'ok' && (
          <section role="status" className="mt-4 rounded-3xl border border-emerald-400/50 bg-emerald-400/10 p-5 text-left">
            <h2 className="flex items-center gap-2 text-base font-black text-emerald-200">
              <CheckCircle2 className="h-5 w-5" /> Pagamento no cartão recebido — em confirmação
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Obrigado! Assim que o Asaas confirmar o pagamento, seu código de acesso
              chega no e-mail que você informou no checkout. Confira também a caixa de
              spam. <strong>Não pague de novo no Pix</strong> — se o código não chegar em
              até 1 dia útil, escreva para {SUPPORT_EMAIL} com o comprovante do cartão.
            </p>
          </section>
        )}
        {cardReturn && cardReturn !== 'ok' && (
          <section role="status" className="mt-4 rounded-3xl border border-amber-400/50 bg-amber-400/10 p-5 text-left">
            <h2 className="text-base font-black text-amber-200">O pagamento no cartão não foi concluído</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Nenhum acesso foi liberado por essa tentativa e nada foi cobrado por aqui.
              Você pode tentar o cartão de novo abaixo ou pagar no Pix. Se o banco mostrar
              cobrança mesmo assim, escreva para {SUPPORT_EMAIL} antes de pagar outra vez.
            </p>
          </section>
        )}

        <section className="mt-4 text-center">
          <div className="flex justify-center">
            <DaughterLogo id="educa" size={56} />
          </div>
          <p className="mt-5 text-[11px] font-black uppercase tracking-[0.25em] text-[#FACC15]">
            HENIZA EDUCA
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-white font-display sm:text-5xl">
            OficIA — da recepção <span className="text-[#FACC15]">à entrega</span>
          </h1>
          <p className="mt-2 text-sm font-black uppercase tracking-[0.2em] text-[#00FF66]">
            Curso livre complementar para sua empresa mecânica
          </p>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            O curso completo de método e processo de oficina: recepção, diagnóstico,
            orçamento, aprovação do cliente, execução, pagamento e entrega — com peça
            viva que desmonta na tela, apostila ilustrada e certificado verificável.
          </p>
          <div className="mx-auto mt-6 grid max-w-3xl gap-3 text-left sm:grid-cols-3" role="radiogroup" aria-label="Escolha sua opção do OficIA">
            {OPCOES.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={opcaoId === o.id}
                onClick={() => { setOpcaoId(o.id); setResult(null); if (bolsaCode.trim()) void checkBolsa(bolsaCode, o.productId, buyerEmail); else { setBolsa(null); setBolsaMsg(''); } }}
                className={`min-h-[52px] rounded-3xl border p-4 text-left transition ${opcaoId === o.id
                  ? 'border-[#FACC15] bg-[#FACC15]/10' : 'border-white/15 bg-tech-cartao/80 hover:border-[#FACC15]/50'}`}>
                <span className="block text-sm font-black leading-snug text-white">{o.nome}</span>
                <span className="mt-2 block text-3xl font-black text-white font-display">
                  R$ {o.preco}
                  {o.regular ? <span className="ml-2 align-middle text-sm font-bold text-slate-500 line-through">R$ {o.regular}</span> : null}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-slate-300">{o.resumo}</span>
                {o.id === 'tecnica' && vagasRestantes !== null && (
                  <span className="mt-1 block text-xs font-bold text-[#FACC15]">
                    {vagasRestantes > 0
                      ? `Restam ${vagasRestantes} ${vagasRestantes === 1 ? 'vaga' : 'vagas'} neste preço.`
                      : 'As 100 vagas neste preço foram preenchidas.'}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="mx-auto mt-4 max-w-md rounded-3xl border border-[#FACC15]/40 bg-[#FACC15]/5 p-5">
            <p className="text-4xl font-black text-white font-display">
              {bolsa ? finalLabel : `R$ ${opcao.preco}`} <span className="text-base font-bold text-slate-300">{integral ? 'com bolsa integral — sem pagamento' : bolsa ? 'com a bolsa aplicada' : cardEnabled ? 'no Pix ou no cartão' : 'no Pix'}</span>
            </p>
            <p className="mt-1 text-sm text-slate-300">
              {opcao.nome} · pagamento único · 12 meses de acesso · garantia de 7 dias
              {bolsa ? ` · com a bolsa aplicada, o valor final é ${finalLabel}` : ''}
            </p>
            <p className="mt-2 text-sm font-bold leading-relaxed text-[#FACC15]">
              Preço promocional{opcao.regular ? ` (regular R$ ${opcao.regular})` : ''}, sem prazo anunciado.
              {opcao.id === 'tecnica'
                ? ' R$ 97 só para os primeiros 100 alunos desta opção; depois, entra o preço regular.'
                : ''}
            </p>
            <a
              href="#pagamento"
              className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(250,204,21,0.35)] transition hover:opacity-90"
            >
              <GraduationCap className="h-5 w-5" /> Quero entrar no curso
            </a>
            <p className="mt-2 text-xs text-slate-500">
              Sem mensalidade e sem renovação automática.
            </p>
          </div>
        </section>

        <section aria-label="O que inclui" className="mt-10 rounded-3xl border border-white/10 bg-tech-cartao/80 p-5">
          <h2 className="flex items-center gap-2 text-xl font-black text-white font-display">
            <Wrench className="h-5 w-5 text-[#FACC15]" /> O que inclui
          </h2>
          <ul className="mt-4 space-y-3">
            {opcao.inclui.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00FF66]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="O que este curso não é" className="mt-6 rounded-3xl border border-white/10 bg-black/25 p-5">
          <h2 className="flex items-center gap-2 text-xl font-black text-white font-display">
            <ShieldCheck className="h-5 w-5 text-[#FACC15]" /> O que este curso não é
          </h2>
          <ul className="mt-4 space-y-3">
            {NOT_THIS.map((item) => (
              <li key={item} className="text-sm leading-relaxed text-slate-300">
                {item}
              </li>
            ))}
          </ul>
          <a
            href="/introducoes/diagnostico-automotivo-essencial"
            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-black text-[#FACC15] hover:underline"
          >
            Antes de decidir, veja a introdução gratuita <ArrowRight className="h-4 w-4" />
          </a>
        </section>

        <section id="pagamento" aria-label="Como funciona o pagamento" className="mt-6 rounded-3xl border border-[#FACC15]/40 bg-[#FACC15]/5 p-5">
          <h2 className="text-xl font-black text-white font-display">Como funciona</h2>
          <ol className="mt-4 space-y-3">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3 text-sm leading-relaxed text-slate-200">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FACC15] text-xs font-black text-black">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <div className="mt-5 rounded-2xl border border-white/10 bg-black/30 p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">
              Chave Pix (e-mail)
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <code className="break-all text-lg font-black text-white">{PIX_KEY}</code>
              <button
                type="button"
                onClick={copyPixKey}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#FACC15]/60 px-3 py-2 text-xs font-black uppercase tracking-wide text-[#FACC15] transition hover:bg-[#FACC15]/10"
              >
                <Copy className="h-3.5 w-3.5" /> {copied ? 'Copiada ✓' : 'Copiar chave'}
              </button>
            </div>
            {copyMsg && <p role="status" className="mt-2 text-sm font-bold text-[#00FF66]">{copyMsg}</p>}
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Valor: <strong className="text-white">{finalLabel}</strong>{bolsa && !integral ? ' (com bolsa aplicada)' : ''} · Recebedor: <strong className="text-white">{RECEIVER}</strong>.
              Confira o nome do recebedor no seu banco antes de confirmar o Pix.
            </p>
            <form onSubmit={submitReceipt} className="mt-4 space-y-3">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                  Tem código de bolsa?
                  <span className="mt-1 flex gap-2">
                    <input
                      value={bolsaCode}
                      onChange={(e) => { setBolsaCode(e.target.value.toUpperCase()); setBolsa(null); }}
                      placeholder="BOLSA-XXXXXX" autoComplete="off"
                      className="min-h-[52px] w-full min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold normal-case tracking-normal text-white placeholder:text-slate-500"
                    />
                    <button type="button" onClick={() => void applyBolsa()} disabled={bolsaBusy || !bolsaCode.trim()}
                      className="min-h-[52px] shrink-0 rounded-xl border border-[#FACC15]/60 px-4 py-3 text-xs font-black uppercase tracking-wide text-[#FACC15] transition hover:bg-[#FACC15]/10 disabled:opacity-50">
                      {bolsaBusy ? 'Conferindo…' : 'Aplicar'}
                    </button>
                  </span>
                </label>
                {bolsaMsg && <p role="status" className="mt-2 text-sm font-bold text-[#FACC15]">{bolsaMsg}</p>}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                  Seu nome
                  <input
                    required value={buyerName} onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Nome completo" autoComplete="name"
                    className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold normal-case tracking-normal text-white placeholder:text-slate-500"
                  />
                </label>
                <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                  E-mail do acesso
                  <input
                    required type="email" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)}
                    placeholder="voce@email.com" autoComplete="email"
                    className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold normal-case tracking-normal text-white placeholder:text-slate-500"
                  />
                </label>
              </div>
              {!integral && (
              <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                Comprovante do Pix (foto ou captura)
                <input
                  required type="file" accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setReceipt(e.target.files?.[0] || null)}
                  className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm font-semibold normal-case tracking-normal text-slate-200"
                />
              </label>
              )}
              <button
                type="submit" disabled={sending}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-50 sm:w-auto"
              >
                <Mail className="h-5 w-5" /> {sending ? 'Liberando…' : integral ? 'Usar bolsa integral e liberar' : 'Enviar comprovante e liberar'}
              </button>
              {cardEnabled && !integral && (
                <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
                  <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                    Ou pague no cartão de crédito — {finalLabel}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[1, 2, 3].map((n) => (
                      <button key={n} type="button" onClick={() => setInstallments(n)}
                        aria-pressed={installments === n}
                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-black uppercase tracking-wide transition ${
                          installments === n
                            ? 'border-[#FACC15] bg-[#FACC15]/15 text-[#FACC15]'
                            : 'border-white/15 text-slate-300 hover:border-[#FACC15]/60'}`}>
                        {n}x sem juros
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => void payByCard()} disabled={cardBusy}
                    className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-[#FACC15]/70 px-6 py-3.5 text-sm font-black uppercase tracking-wider text-[#FACC15] transition hover:bg-[#FACC15]/10 disabled:opacity-50 sm:w-auto">
                    <CreditCard className="h-5 w-5" /> {cardBusy ? 'Abrindo…' : `Pagar no cartão ${installments > 1 ? `em ${installments}x` : 'à vista'}`}
                  </button>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    O pagamento acontece na página segura do Asaas; nenhum dado do cartão
                    passa pela HENIZA. Confirmado o pagamento, o código de acesso chega
                    no seu e-mail. Mesmo preço do Pix, sem taxa escondida.
                  </p>
                  {cardMsg && <p role="status" className="mt-2 text-sm font-bold text-[#FACC15]">{cardMsg}</p>}
                </div>
              )}
              <p className="text-xs leading-relaxed text-slate-500">
                A conferência é automática e imediata quando valor, recebedor e data batem.
                Comprovante ilegível ou divergente vai para conferência da HENIZA, com aviso
                em até 1 dia útil. Prefere e-mail? Envie para {SUPPORT_EMAIL}.
              </p>
              {result && (
                <div role="status" className={`rounded-2xl border p-4 text-sm leading-relaxed ${
                  result.status === 'approved'
                    ? 'border-[#00FF66]/50 bg-[#00FF66]/10 text-slate-100'
                    : 'border-[#FACC15]/50 bg-[#FACC15]/10 text-slate-100'
                }`}>
                  <p className="font-bold">{result.message || result.error}</p>
                  {result.accessCode && (
                    <>
                      <p className="mt-2">Seu código de acesso:</p>
                      <p className="mt-1 break-all text-2xl font-black tracking-widest text-white">{result.accessCode}</p>
                      <button type="button" onClick={() => void copyAccessCode(result.accessCode || '')}
                        className="mt-2 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#FACC15]/60 px-4 py-2 text-xs font-black uppercase tracking-wide text-[#FACC15]">
                        <Copy className="h-4 w-4" /> Copiar código de acesso
                      </button>
                      {copyMsg && <p role="status" className="mt-2 text-sm font-bold text-[#00FF66]">{copyMsg}</p>}
                      <p className="mt-2 text-slate-300">
                        {result.emailed ? 'Também enviamos para seu e-mail. ' : ''}
                        Entre em <a className="font-black text-[#FACC15] hover:underline" href="/">educa.heniza.com</a>,
                        toque em “Entrar com código de acesso”, informe seu e-mail, o código e crie sua senha.
                        O código é de uso único para criar a senha; guarde até entrar.
                      </p>
                    </>
                  )}
                </div>
              )}
            </form>
          </div>
        </section>

        <section aria-label="Garantia" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5">
            <ShieldCheck className="h-6 w-6 text-[#FACC15]" />
            <h3 className="mt-2 text-sm font-black text-white">Garantia de 7 dias</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              Se em até 7 dias após a liberação do acesso você decidir que o curso não é
              para você, peça o reembolso pelo e-mail {SUPPORT_EMAIL} e devolvemos o valor pago
              {cardEnabled
                ? 'integralmente, pelo mesmo meio do pagamento (Pix ou cartão).'
                : 'integralmente, pelo mesmo meio do pagamento (Pix; cartão quando estiver ativo nesta página).'}
            </p>
          </div>
          <div className="rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5">
            <Award className="h-6 w-6 text-[#FACC15]" />
            <h3 className="mt-2 text-sm font-black text-white">Certificado verificável</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              O certificado de conclusão sai após as lições e a prova com nota mínima 60,
              com código de verificação público. Curso livre, sem diploma e sem MEC.
            </p>
          </div>
        </section>

        <section aria-label="Termos e privacidade" className="mt-6 rounded-3xl border border-white/10 bg-black/25 p-5">
          <h2 className="text-base font-black text-white font-display">Termos e privacidade, em linguagem simples</h2>
          <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-300">
            <p>
              Nesta fase, a venda é feita por pessoa física: {RECEIVER}, fundador da HENIZA.
              {cardEnabled
              ? 'O pagamento pode ser Pix ou cartão de crédito pelo Asaas.'
              : 'O pagamento é no Pix.'} No Pix, o comprovante enviado nesta página é conferido na hora:
              batendo valor, recebedor e data, o acesso libera imediatamente para o e-mail
              informado; caso contrário, a HENIZA confere à mão em até 1 dia útil.
            </p>
            <p>
              Preços promocionais: técnica R$ 97 só para os primeiros 100 alunos
              dela (depois, preço regular), gestão sem técnica de R$ 162 por
              R$ 97 e completa de R$ 259 por R$ 179, sem prazo anunciado.
              Quem já comprou mantém o acesso pelo preço que pagou.
            </p>
            <p>
              O acesso dura 12 meses a partir da liberação, sem mensalidade e sem renovação
              automática. O conteúdo é para o seu uso pessoal de estudo; não redistribua o
              curso, a apostila ou as peças vivas.
            </p>
            <p>
              Usamos seu e-mail e o comprovante só para liberar o acesso, dar suporte e
              cumprir obrigações legais. Não vendemos seus dados. Para pedir correção ou
              exclusão dos seus dados, escreva para {SUPPORT_EMAIL}; o suporte responde em
              até 1 dia útil.
            </p>
            <p>
              A garantia de 7 dias vale a partir da liberação do acesso, com reembolso
              integral pelo mesmo meio do pagamento, para a mesma conta ou cartão de origem.
            </p>
          </div>
        </section>

        <p className="mt-10 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-600">
          HENIZA EDUCA · OficIA | Gestão & Operação · educa.heniza.com
        </p>
        <p className="mt-3 text-center text-xs text-slate-400">
          <a href="https://www.heniza.com/privacidade.html" className="underline">Privacidade</a>
          {' · '}
          <a href="https://www.heniza.com/termos.html" className="underline">Termos</a>
          {' · '}
          <a href="https://x.com/henizaholding" target="_blank" rel="noopener noreferrer" className="underline">X @henizaholding</a>
          {' · '}
          <a href="https://www.instagram.com/heniza_holding/" target="_blank" rel="noopener noreferrer" className="underline">Instagram @heniza_holding</a>
          <a href="https://facebook.com/61594076441522" target="_blank" rel="noopener noreferrer" className="underline">Facebook Heniza Holding</a>
          <a href="https://www.tiktok.com/@user4720623505784" target="_blank" rel="noopener noreferrer" className="underline">TikTok HENIZA</a>
        </p>
      </main>
    </div>
  );
}
