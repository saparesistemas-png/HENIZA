import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Copy,
  GraduationCap,
  Mail,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';

/**
 * Turma Fundadora EDUCA OficIA — primeira oferta da HENIZA EDUCA,
 * aprovada pelo Tael em 2026-12-20: venda no CPF, R$ 97 no Pix,
 * chave pix@heniza.com (cadastrada por ele no banco dele).
 * Página honesta: curso livre, sem diploma nem MEC, sem aluno,
 * depoimento ou número inventado. Pagamento manual com
 * conferência do nome do recebedor e liberação em até 1 dia útil.
 */

const PIX_KEY = 'pix@heniza.com';
const RECEIVER = 'Natanael Souza';
const SUPPORT_EMAIL = 'pix@heniza.com';

const INCLUDES = [
  'Curso OficIA completo — da recepção à entrega, com 57 lições',
  'Peças vivas dos 6 sistemas (alternador, motor turbo, câmbio, freio, direção e suspensão) que giram e desmontam peça por peça',
  'Apostila ilustrada de 333 páginas',
  '16,7h online certificadas + prática guiada à parte',
  'Certificado verificável após as lições e a prova com nota mínima 60',
  '12 meses de acesso, sem mensalidade e sem renovação automática',
];

const NOT_THIS = [
  'Não é diploma técnico e não tem reconhecimento do MEC: é curso livre de aperfeiçoamento, com certificado de conclusão verificável.',
  'As peças vivas são vistas representativas sem marca, para entender o conjunto — não são o modelo fiel de um carro específico.',
  'Não promete emprego, cliente ou faturamento. Entrega método e processo de oficina, da recepção à entrega.',
];

const STEPS = [
  'Faça o Pix de R$ 97 para a chave pix@heniza.com e confira se o recebedor aparece como Natanael Souza antes de confirmar.',
  'Envie o comprovante e o e-mail que você quer usar no curso para pix@heniza.com.',
  'O acesso é liberado manualmente em até 1 dia útil após a conferência do pagamento.',
  'Se algo der errado, o suporte responde em até 1 dia útil pelo mesmo e-mail.',
];

export default function EducaTurmaFundadora() {
  const [copied, setCopied] = useState(false);

  async function copyPixKey() {
    try {
      await navigator.clipboard.writeText(PIX_KEY);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="relative isolate min-h-screen bg-tech-fundo font-sans text-tech-texto">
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
            <BookOpen className="h-3.5 w-3.5" /> Introdução gratuita do OficIA
          </a>
        </div>

        <section className="mt-4 text-center">
          <div className="flex justify-center">
            <DaughterLogo id="educa" size={56} />
          </div>
          <p className="mt-5 text-[11px] font-black uppercase tracking-[0.25em] text-[#FACC15]">
            Turma Fundadora · HENIZA EDUCA
          </p>
          <h1 className="mt-2 text-4xl font-black tracking-tight text-white font-display sm:text-5xl">
            OficIA — da recepção <span className="text-[#FACC15]">à entrega</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            O curso completo de método e processo de oficina: recepção, diagnóstico,
            orçamento, aprovação do cliente, execução, pagamento e entrega — com peça
            viva que desmonta na tela, apostila ilustrada e certificado verificável.
          </p>
          <div className="mx-auto mt-6 max-w-md rounded-3xl border border-[#FACC15]/40 bg-[#FACC15]/5 p-5">
            <p className="text-4xl font-black text-white font-display">
              R$ 97 <span className="text-base font-bold text-slate-300">no Pix</span>
            </p>
            <p className="mt-1 text-sm text-slate-300">
              Pagamento único · 12 meses de acesso · garantia de 7 dias
            </p>
            <a
              href="#pagamento"
              className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black shadow-[0_0_30px_rgba(250,204,21,0.35)] transition hover:opacity-90"
            >
              <GraduationCap className="h-5 w-5" /> Quero entrar na Turma Fundadora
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
            {INCLUDES.map((item) => (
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
            {STEPS.map((step, index) => (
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
                <Copy className="h-3.5 w-3.5" /> {copied ? 'Copiada' : 'Copiar chave'}
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Valor: <strong className="text-white">R$ 97,00</strong> · Recebedor: <strong className="text-white">{RECEIVER}</strong>.
              Confira o nome do recebedor no seu banco antes de confirmar o Pix.
            </p>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Turma Fundadora OficIA — comprovante Pix')}&body=${encodeURIComponent('Olá, fiz o Pix de R$ 97 da Turma Fundadora OficIA. Segue o comprovante em anexo. Meu e-mail para o acesso é: ')}`}
              className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 sm:w-auto"
            >
              <Mail className="h-5 w-5" /> Enviar comprovante
            </a>
          </div>
        </section>

        <section aria-label="Garantia" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-3xl border border-tech-borda bg-tech-cartao/60 p-5">
            <ShieldCheck className="h-6 w-6 text-[#FACC15]" />
            <h3 className="mt-2 text-sm font-black text-white">Garantia de 7 dias</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              Se em até 7 dias após a liberação do acesso você decidir que o curso não é
              para você, peça o reembolso pelo e-mail {SUPPORT_EMAIL} e devolvemos os
              R$ 97 integralmente pelo Pix.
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
              O pagamento é Pix manual e o acesso é liberado manualmente em até 1 dia útil
              após a conferência, para o e-mail que você informar.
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
              integral pelo Pix para a mesma conta de origem.
            </p>
          </div>
        </section>

        <p className="mt-10 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-600">
          HENIZA EDUCA · Turma Fundadora OficIA · educa.heniza.com
        </p>
      </main>
    </div>
  );
}
