import React, { useEffect, useRef, useState } from 'react';
import { Wrench, Zap, ShieldCheck, BookOpen, Award, ArrowRight, X, Send } from 'lucide-react';

// Mascote Hênio (recorte da folha aprovada em workspace/your_files/mascote-henio),
// embutido leve para o piloto não depender de arquivo binário novo no repo.
const HENIO_IMG = 'data:image/webp;base64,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';

/**
 * Página de busca (SEO) para quem procura "curso de mecânico" ou
 * "curso de mecânica automotiva" no Google. Piloto 2026-12-28 aprovado
 * por Tael: peças/desenhos tecnológicos em transparência leve nas bordas
 * (nunca atrás do texto) e assistente Hênio no canto respondendo dúvidas
 * só com informação verdadeira desta página. Sem IA nesta versão piloto:
 * respostas prontas e rotuladas, nada inventado; fora do que sabe,
 * manda para contato@heniza.com. Honestidade: curso livre, sem diploma/MEC.
 */

type Msg = { de: 'henio' | 'visitante'; texto: string };

const RESPOSTAS: { chaves: string[]; texto: string }[] = [
  {
    chaves: ['preço', 'preco', 'quanto', 'valor', 'custa', '97'],
    texto: 'Promocional, sem prazo anunciado: técnica R$ 97 (só para os primeiros 100 alunos dela), gestão sem técnica R$ 97 (regular R$ 162) e completa R$ 179 (regular R$ 259) — menos que as duas separadas. São 12 meses de acesso, sem mensalidade.',
  },
  {
    chaves: ['trilha', 'diferença', 'diferenca', 'completo', 'gestão', 'gestao', 'mecânica', 'mecanica', 'elétrica', 'eletrica', 'recepção', 'recepcao', 'finanças', 'financas'],
    texto: 'São três opções: OficIA | Mecânica - Elétrica & Tecnologias aplicadas é só a parte técnica (38 lições, 11,3h) por R$ 97; gestão sem a parte técnica é recepção, finanças e gestão (19 lições) por R$ 97 promocional; OficIA | Gestão & Operação é o completo (57 lições) por R$ 179 promocional, regular R$ 259.',
  },
  {
    chaves: ['certificado', 'diploma', 'mec', 'reconhecido'],
    texto: 'Tem certificado verificável de curso livre de aperfeiçoamento, com código de verificação pública e a carga das seções cursadas. Não é diploma técnico nem reconhecimento do MEC.',
  },
  {
    chaves: ['pagar', 'pagamento', 'pix', 'cartão', 'cartao', 'parcela'],
    texto: 'Dá para pagar no Pix ou no cartão, na página da Turma Fundadora. Eu não cobro nada por aqui: quem decide e paga é você, lá na página.',
  },
  {
    chaves: ['garantia', 'reembolso', 'devolver', 'desistir'],
    texto: 'A garantia é de 7 dias a partir da liberação do acesso, com reembolso conforme os termos da página da Turma Fundadora.',
  },
  {
    chaves: ['tempo', 'duração', 'duracao', 'horas', 'acesso', 'meses'],
    texto: 'A trilha técnica tem 11,3h online certificadas, com prática guiada à parte. O acesso dura 12 meses a partir da liberação, sem renovação automática.',
  },
  {
    chaves: ['grátis', 'gratis', 'gratuita', 'introdução', 'introducao', 'testar', 'conhecer'],
    texto: 'Tem introdução gratuita para conhecer antes de decidir: é o botão "Ver introdução gratuita" aqui na página, sem cadastro para assistir.',
  },
  {
    chaves: ['iniciante', 'zero', 'começando', 'comecando', 'experiência', 'experiencia'],
    texto: 'Não é formação completa de mecânico do zero: é aperfeiçoamento de quem já trabalha ou está entrando na oficina, com método de diagnóstico antes da troca da peça.',
  },
];

function responder(pergunta: string): string {
  const p = pergunta.toLowerCase();
  for (const r of RESPOSTAS) {
    if (r.chaves.some((c) => p.includes(c))) return r.texto;
  }
  return 'Essa eu não sei responder só com o que está nesta página, e não vou inventar. Manda sua dúvida para contato@heniza.com que a HENIZA responde.';
}

function FundoTecnologico() {
  // Desenhos em transparência leve, presos às bordas e fora do fluxo do
  // texto: pointer-events-none, aria-hidden e overflow-hidden no pai
  // garantem leitura limpa e nada de rolagem horizontal no celular.
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Engrenagem grande no canto superior direito */}
      <svg className="absolute -right-24 -top-24 h-72 w-72 text-emerald-400 opacity-[0.10]" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle cx="50" cy="50" r="16" />
        <circle cx="50" cy="50" r="30" strokeDasharray="4 5" />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i * Math.PI) / 6;
          return <line key={i} x1={50 + 30 * Math.cos(a)} y1={50 + 30 * Math.sin(a)} x2={50 + 42 * Math.cos(a)} y2={50 + 42 * Math.sin(a)} strokeWidth="5" />;
        })}
      </svg>
      {/* Circuito na borda esquerda */}
      <svg className="absolute -left-10 top-[34%] h-80 w-40 text-emerald-300 opacity-[0.09]" viewBox="0 0 80 160" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M8 8 V70 H44 V120 H72" />
        <path d="M8 44 H30 V96 H58" />
        <path d="M20 152 V110 H52" />
        <circle cx="8" cy="8" r="3.5" fill="currentColor" stroke="none" />
        <circle cx="72" cy="120" r="3.5" fill="currentColor" stroke="none" />
        <circle cx="58" cy="96" r="3.5" fill="currentColor" stroke="none" />
        <circle cx="52" cy="110" r="3.5" fill="currentColor" stroke="none" />
        <rect x="34" y="60" width="20" height="20" rx="3" />
      </svg>
      {/* Motor estilizado no canto inferior direito */}
      <svg className="absolute -bottom-16 -right-16 h-64 w-64 text-amber-300 opacity-[0.08]" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M30 78 V46 H48 L56 34 H84 V46 H96 V78 H84 V92 H40 V78 Z" />
        <path d="M48 46 V78 M84 46 V78 M40 92 V104 H84 V92" />
        <circle cx="66" cy="62" r="9" />
        <path d="M20 60 H30 M96 60 H108" />
      </svg>
      {/* Engrenagem menor na borda esquerda, mais abaixo */}
      <svg className="absolute -left-16 bottom-[18%] h-44 w-44 text-emerald-400 opacity-[0.07]" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="50" cy="50" r="14" />
        <circle cx="50" cy="50" r="27" strokeDasharray="4 5" />
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i * Math.PI) / 5;
          return <line key={i} x1={50 + 27 * Math.cos(a)} y1={50 + 27 * Math.sin(a)} x2={50 + 38 * Math.cos(a)} y2={50 + 38 * Math.sin(a)} strokeWidth="5" />;
        })}
      </svg>
      {/* Brilho tecnológico suave no topo, longe do texto */}
      <div className="absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(52,211,153,0.14),transparent_65%)]" />
    </div>
  );
}

function AssistenteHenio() {
  const [aberto, setAberto] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    { de: 'henio', texto: 'Oi! Eu sou o Hênio, o robô gênio da HENIZA. Pergunta aí sobre preço, trilhas, certificado, pagamento ou garantia do curso.' },
  ]);
  const [texto, setTexto] = useState('');
  const fimRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [msgs, aberto]);

  const perguntar = (pergunta: string) => {
    const q = pergunta.trim();
    if (!q) return;
    setMsgs((m) => [...m, { de: 'visitante', texto: q }, { de: 'henio', texto: responder(q) }]);
    setTexto('');
  };

  const rapidas = ['Quanto custa?', 'Qual a diferença das trilhas?', 'Tem certificado?', 'Como pago?', 'E a garantia?'];

  return (
    <div className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
      {aberto && (
        <section aria-label="Assistente Hênio" className="flex max-h-[70vh] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-emerald-800 bg-[#06231a] shadow-2xl shadow-black/60">
          <header className="flex items-center gap-3 border-b border-emerald-900 bg-emerald-950/70 px-4 py-3">
            <img src={HENIO_IMG} alt="Hênio, robô gênio da HENIZA" className="h-12 w-12 rounded-full border border-amber-300/60 object-cover object-top" />
            <div className="min-w-0 flex-1">
              <p className="font-black leading-tight">Hênio</p>
              <p className="text-xs leading-snug text-emerald-200/80">Respondo com as informações desta página, sem IA nesta versão piloto.</p>
            </div>
            <button type="button" onClick={() => setAberto(false)} aria-label="Fechar assistente" className="rounded-full p-2 text-emerald-200 hover:bg-emerald-900">
              <X className="h-5 w-5" />
            </button>
          </header>
          <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3">
            {msgs.map((m, i) => (
              <p key={i} className={m.de === 'henio'
                ? 'mr-8 rounded-2xl rounded-bl-md bg-emerald-900/70 px-3 py-2 text-sm leading-relaxed text-emerald-50'
                : 'ml-8 rounded-2xl rounded-br-md bg-amber-300 px-3 py-2 text-sm font-semibold leading-relaxed text-amber-950'}>
                {m.texto}
              </p>
            ))}
            <div ref={fimRef} />
          </div>
          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {rapidas.map((q) => (
              <button key={q} type="button" onClick={() => perguntar(q)} className="rounded-full border border-emerald-700 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-900">
                {q}
              </button>
            ))}
          </div>
          <form className="flex gap-2 border-t border-emerald-900 px-4 py-3" onSubmit={(e) => { e.preventDefault(); perguntar(texto); }}>
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Sua dúvida sobre o curso" aria-label="Sua dúvida sobre o curso"
              className="min-w-0 flex-1 rounded-xl border border-emerald-800 bg-black/30 px-3 py-2.5 text-sm text-white placeholder:text-slate-400" />
            <button type="submit" aria-label="Enviar pergunta" className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-3 font-black text-emerald-950">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto}
        className="inline-flex min-h-[56px] items-center gap-2 rounded-full border border-amber-300/70 bg-[#06231a] py-1.5 pl-1.5 pr-4 font-black text-emerald-50 shadow-xl shadow-black/50">
        <img src={HENIO_IMG} alt="" className="h-11 w-11 rounded-full object-cover object-top" />
        Pergunte ao Hênio
      </button>
    </div>
  );
}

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
    <main className="relative min-h-screen overflow-x-clip bg-[#04120a] text-white">
      <FundoTecnologico />
      <div className="relative z-10 mx-auto w-full max-w-3xl px-5 py-10 pb-28">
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
          <div className="rounded-2xl border border-emerald-900 bg-emerald-950/60 p-4 backdrop-blur-sm">
            <Wrench className="h-5 w-5 text-emerald-300" />
            <p className="mt-2 font-black">38 lições só técnicas</p>
            <p className="text-sm text-slate-300">11 seções de mecânica e elétrica do OficIA | Gestão & Operação, curso completo de 57 lições, com peças vivas que giram e desmontam.</p>
          </div>
          <div className="rounded-2xl border border-emerald-900 bg-emerald-950/60 p-4 backdrop-blur-sm">
            <Zap className="h-5 w-5 text-emerald-300" />
            <p className="mt-2 font-black">11,3h online certificadas</p>
            <p className="text-sm text-slate-300">Carga só das seções técnicas cursadas, registrada no certificado da trilha. Prática guiada à parte.</p>
          </div>
          <div className="rounded-2xl border border-emerald-900 bg-emerald-950/60 p-4 backdrop-blur-sm">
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

        <div className="mt-10 rounded-2xl border border-amber-900 bg-amber-950/40 p-5 backdrop-blur-sm">
          <p className="text-lg font-black">Preço promocional, sem prazo anunciado</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-200">
            <li><strong>Técnica R$ 97</strong> — só para os primeiros 100 alunos desta opção</li>
            <li><strong>Gestão sem técnica R$ 97</strong> — regular R$ 162</li>
            <li><strong>Completa R$ 179</strong> — regular R$ 259, menos que as duas separadas</li>
          </ul>
          <p className="mt-2 text-sm text-slate-300">
            12 meses de acesso, garantia de 7 dias, Pix ou cartão.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <a href="/turma-fundadora?opcao=tecnica"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 font-black text-emerald-950">
              Escolher minha opção <ArrowRight className="h-5 w-5" />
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
      <AssistenteHenio />
    </main>
  );
}
