import React, { useEffect } from 'react';
import { Wrench, Zap, ShieldCheck, BookOpen, Award, ArrowRight } from 'lucide-react';

/**
 * Página de busca (SEO) para quem procura "curso de mecânico" ou
 * "curso de mecânica automotiva" no Google. Conteúdo real do curso,
 * sem promessa de posição: SEO coloca a página elegível e relevante;
 * primeiro lugar garantido só anúncio pago compra, e nem assim é
 * promessa nossa. Honestidade: curso livre, sem diploma/MEC.
 */
export default function EducaCursoMecanico() {
  useEffect(() => {
    document.title = 'Curso de mecânico online — mecânica e elétrica automotiva | HENIZA EDUCA';
  }, []);
  const secoes = [
    'Triagem e diagnóstico: do relato ao plano de teste',
    'Elétrica: base que decide diagnóstico',
    'Scanner e injeção com método',
    'Freios: diagnóstico, serviço bem feito e prova',
    'Suspensão e direção: encontrar o defeito, trocar e entregar',
    'Motor e câmbio: noções essenciais sem condenar no palpite',
    'Prova da peça: condenar só com prova',
    'Elétrica moderna e injeção flex: a frota de hoje',
    'Sistemas completos: freio com EPB, ar-condicionado, motor e câmbio',
  ];
  return (
    <main className="min-h-screen bg-[#04120a] text-white">
      <div className="mx-auto w-full max-w-3xl px-5 py-10">
        <p className="text-sm font-black uppercase tracking-widest text-emerald-300">HENIZA EDUCA</p>
        <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl">
          Curso de mecânico online: mecânica e elétrica automotiva
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-200">
          Procurando um curso de mecânica automotiva para trabalhar melhor na oficina?
          A trilha <strong>OficIA | Mecânica - Elétrica & Tecnologias aplicadas</strong> da HENIZA EDUCA é só a parte técnica:
          diagnóstico com prova, elétrica, scanner, freios, suspensão, motor e câmbio —
          sem recepção, finanças e gestão. Quem quiser o método inteiro faz o curso
          completo OficIA | Gestão & Operação, da recepção à entrega.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-4">
            <Wrench className="h-5 w-5 text-emerald-300" />
            <p className="mt-2 font-black">38 lições só técnicas</p>
            <p className="text-sm text-slate-300">11 seções de mecânica e elétrica do OficIA | Gestão & Operação, curso completo de 57 lições, com peças vivas que giram e desmontam.</p>
          </div>
          <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-4">
            <Zap className="h-5 w-5 text-emerald-300" />
            <p className="mt-2 font-black">11,3h online certificadas</p>
            <p className="text-sm text-slate-300">Carga só das seções técnicas cursadas, registrada no certificado da trilha. Prática guiada à parte.</p>
          </div>
          <div className="rounded-2xl border border-emerald-900 bg-emerald-950/40 p-4">
            <Award className="h-5 w-5 text-emerald-300" />
            <p className="mt-2 font-black">Certificado verificável</p>
            <p className="text-sm text-slate-300">Curso livre de aperfeiçoamento, com código de verificação pública. Não é diploma técnico nem reconhecimento do MEC.</p>
          </div>
        </div>

        <h2 className="mt-10 text-2xl font-black">O que o OficIA | Mecânica - Elétrica & Tecnologias aplicadas ensina</h2>
        <ul className="mt-4 space-y-2">
          {secoes.map((s) => (
            <li key={s} className="flex gap-2 text-slate-200">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" /> {s}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-slate-400">
          Não é formação completa de mecânico do zero: é aperfeiçoamento de quem já
          trabalha ou está entrando na oficina, com método de diagnóstico antes da troca
          da peça. Elétrica moderna, injeção e motor/câmbio entram como noções e método,
          não como domínio de todos os sistemas.
        </p>

        <div className="mt-10 rounded-2xl border border-amber-900 bg-amber-950/30 p-5">
          <p className="text-lg font-black">Turma Fundadora: R$ 97 só para os primeiros 100 alunos</p>
          <p className="mt-1 text-sm text-slate-300">
            12 meses de acesso, garantia de 7 dias, Pix ou cartão. Depois dos 100 alunos,
            entra o preço regular.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <a href="/turma-fundadora"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 font-black text-emerald-950">
              Entrar na Turma Fundadora <ArrowRight className="h-5 w-5" />
            </a>
            <a href="/introducoes/diagnostico-automotivo-essencial"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-emerald-800 px-5 font-black text-emerald-200">
              <BookOpen className="h-5 w-5" /> Ver introdução gratuita
            </a>
          </div>
        </div>

        <p className="mt-8 text-xs leading-relaxed text-slate-500">
          HENIZA EDUCA — forma, treina e certifica no padrão HENIZA. Contato:
          contato@heniza.com
        </p>
      </div>
    </main>
  );
}
