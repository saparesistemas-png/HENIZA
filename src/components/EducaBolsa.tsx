import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Copy, GraduationCap, Mail } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';

/**
 * Bolsa de cursos escolhidos (Tael, 2026-12-30): a bolsa vale nos
 * cursos que a pessoa escolheu — não no OficIA. O link aplica a
 * bolsa sozinho ao abrir, mostra os cursos e o valor final
 * (integral = R$ 0,00, sem Pix e sem cartão) e libera todos numa
 * matrícula só pelo caminho oficial do agente financeiro.
 */

const PIX_KEY = 'pix@heniza.com';
const SUPPORT_EMAIL = 'contato@heniza.com';

type BolsaInfo = {
  percent: number;
  finalCents: number;
  priceCents: number;
  courses: { id: string; title: string; priceCents: number }[];
  message: string;
};

type Result = {
  ok: boolean;
  status?: string;
  accessCode?: string;
  emailed?: boolean;
  message?: string;
  error?: string;
};

const brl = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;

export default function EducaBolsa() {
  const [code, setCode] = useState('');
  const [bolsa, setBolsa] = useState<BolsaInfo | null>(null);
  const [msg, setMsg] = useState('Conferindo sua bolsa…');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [copyMsg, setCopyMsg] = useState('');

  const integral = bolsa?.percent === 100;

  async function check(c: string, mail: string) {
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'scholarship-check', code: c.trim(),
          email: mail.trim().toLowerCase() }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && Array.isArray(json.courses) && json.courses.length) {
        setBolsa({ percent: json.percent, finalCents: json.finalCents,
          priceCents: json.priceCents, courses: json.courses, message: json.message });
        setMsg(json.message);
      } else if (json?.ok) {
        setBolsa(null);
        setMsg('Esta bolsa vale para o OficIA. Abra o link da Turma Fundadora que você recebeu.');
      } else {
        setBolsa(null);
        setMsg(json?.error || 'Não consegui conferir o código agora. Tente de novo.');
      }
    } catch {
      setMsg('Não consegui conferir o código agora. Confira a internet e tente de novo.');
    }
  }

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get('bolsa');
    if (fromLink) {
      const c = fromLink.toUpperCase();
      setCode(c);
      void check(c, '');
    } else {
      setMsg('Abra o link de bolsa que você recebeu, ou cole o código aqui embaixo.');
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!bolsa || sending) return;
    setSending(true); setResult(null);
    try {
      const body: Record<string, unknown> = {
        action: 'submit', productId: 'bolsa-cursos-escolhidos',
        name: name.trim(), email: email.trim().toLowerCase(),
        scholarshipCode: code.trim(),
      };
      if (!integral) {
        if (!receipt) {
          setResult({ ok: false, error: 'Anexe a foto ou captura do comprovante Pix.' });
          return;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('read'));
          reader.readAsDataURL(receipt);
        });
        body.mimeType = receipt.type || 'image/jpeg';
        body.imageBase64 = dataUrl.split(',')[1] || '';
      }
      const res = await fetch('/api/educa-finance', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => null)) as Result | null;
      setResult(json || { ok: false, error: `Servidor indisponível. Tente de novo ou fale com ${SUPPORT_EMAIL}.` });
    } catch {
      setResult({ ok: false, error: 'Não consegui enviar. Confira a internet e tente de novo.' });
    } finally { setSending(false); }
  }

  async function copyAccessCode(c: string) {
    try {
      await navigator.clipboard.writeText(c);
      setCopyMsg('Código de acesso copiado ✓ guarde até criar sua senha.');
    } catch {
      setCopyMsg('Não consegui copiar automaticamente — selecione o código na tela e copie à mão.');
    }
  }

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <main className="mx-auto max-w-2xl animate-fadeIn px-3 py-6 sm:px-4 sm:py-10">
        <a href="/" className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition">
          <ArrowLeft className="h-3.5 w-3.5" /> HENIZA EDUCA
        </a>

        <section className="mt-4 text-center">
          <div className="flex justify-center"><DaughterLogo id="educa" size={56} /></div>
          <p className="mt-5 text-[11px] font-black uppercase tracking-[0.25em] text-[#FACC15]">HENIZA EDUCA</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-white font-display sm:text-5xl">
            Sua bolsa de <span className="text-[#FACC15]">estudos</span>
          </h1>
          <p role="status" className="mx-auto mt-3 max-w-xl text-sm font-bold leading-relaxed text-[#FACC15] sm:text-base">
            {msg}
          </p>
        </section>

        {bolsa && (
          <section aria-label="Cursos da sua bolsa" className="mt-8 rounded-3xl border border-white/10 bg-tech-cartao/80 p-5">
            <h2 className="flex items-center gap-2 text-xl font-black text-white font-display">
              <GraduationCap className="h-5 w-5 text-[#FACC15]" /> Cursos da sua bolsa
            </h2>
            <ul className="mt-4 space-y-3">
              {bolsa.courses.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3 text-sm leading-relaxed text-slate-200">
                  <span className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00FF66]" />
                    <span>{c.title}</span>
                  </span>
                  <span className="shrink-0 font-bold text-slate-400">{brl(c.priceCents)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/5 p-4 text-center">
              <p className="text-4xl font-black text-white font-display">
                {brl(bolsa.finalCents)}{' '}
                <span className="text-base font-bold text-slate-300">
                  {integral ? 'com bolsa integral — sem pagamento' : `com bolsa de ${bolsa.percent}% aplicada`}
                </span>
              </p>
              <p className="mt-1 text-sm text-slate-300">
                {bolsa.courses.length} {bolsa.courses.length === 1 ? 'curso' : 'cursos'} · 12 meses de acesso · certificado verificável após as lições e a prova
              </p>
              {integral && (
                <p className="mt-2 text-sm font-bold text-[#00FF66]">Você não paga nada: sem Pix e sem cartão.</p>
              )}
            </div>
          </section>
        )}

        <section aria-label="Liberar sua bolsa" className="mt-6 rounded-3xl border border-[#FACC15]/40 bg-[#FACC15]/5 p-5">
          <h2 className="text-xl font-black text-white font-display">Como funciona</h2>
          <ol className="mt-4 space-y-3">
            {[
              'Sua bolsa já está aplicada aqui em cima — confira os cursos e o valor final.',
              'Informe seu nome e o e-mail que recebeu a bolsa.',
              integral
                ? 'Toque em “Usar bolsa integral e liberar”. O acesso libera na hora, sem pagamento.'
                : `Faça o Pix de ${bolsa ? brl(bolsa.finalCents) : ''} para ${PIX_KEY} (recebedor Natanael Souza), anexe o comprovante e toque em liberar.`,
              `Entre em educa.heniza.com com o código de acesso, crie sua senha e comece. Suporte: ${SUPPORT_EMAIL}.`,
            ].map((step, i) => (
              <li key={step} className="flex items-start gap-3 text-sm leading-relaxed text-slate-200">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FACC15] text-xs font-black text-black">{i + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          <form onSubmit={submit} className="mt-5 space-y-3">
            <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
              Código da bolsa
              <span className="mt-1 flex gap-2">
                <input value={code} autoComplete="off" placeholder="BOLSA-XXXXXX"
                  onChange={(e) => { setCode(e.target.value.toUpperCase()); setBolsa(null); }}
                  className="min-h-[52px] w-full min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold normal-case tracking-normal text-white placeholder:text-slate-500" />
                <button type="button" onClick={() => void check(code, email)} disabled={!code.trim()}
                  className="min-h-[52px] shrink-0 rounded-xl border border-[#FACC15]/60 px-4 py-3 text-xs font-black uppercase tracking-wide text-[#FACC15] transition hover:bg-[#FACC15]/10 disabled:opacity-50">
                  Aplicar
                </button>
              </span>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                Seu nome
                <input required value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Nome completo" autoComplete="name"
                  className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold normal-case tracking-normal text-white placeholder:text-slate-500" />
              </label>
              <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                E-mail do acesso
                <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@email.com" autoComplete="email"
                  className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold normal-case tracking-normal text-white placeholder:text-slate-500" />
              </label>
            </div>
            {bolsa && !integral && (
              <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                Comprovante do Pix (foto ou captura)
                <input required type="file" accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setReceipt(e.target.files?.[0] || null)}
                  className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-sm font-semibold normal-case tracking-normal text-slate-200" />
              </label>
            )}
            <button type="submit" disabled={sending || !bolsa}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-50 sm:w-auto">
              <Mail className="h-5 w-5" />
              {sending ? 'Liberando…' : integral ? 'Usar bolsa integral e liberar' : 'Enviar comprovante e liberar'}
            </button>
            {result && (
              <div role="status" className={`rounded-2xl border p-4 text-sm leading-relaxed ${
                result.status === 'approved'
                  ? 'border-[#00FF66]/50 bg-[#00FF66]/10 text-slate-100'
                  : 'border-[#FACC15]/50 bg-[#FACC15]/10 text-slate-100'}`}>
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
                      Seus cursos ficam no Portal do aluno.
                    </p>
                  </>
                )}
              </div>
            )}
          </form>
        </section>

        <p className="mt-10 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-600">
          HENIZA EDUCA · educa.heniza.com
        </p>
      </main>
    </div>
  );
}
