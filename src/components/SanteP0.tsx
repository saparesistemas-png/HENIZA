import React, { useMemo, useState } from 'react';
import { submitCoursePractice, type EscolaPracticeItem, type FreeCourse } from '../services/platform';
import ReviewCredits from './ReviewCredits';

/**
 * Painel P0 do curso Gestão para Clínicas de Estética SANTÉ
 * (correções da banca de especialistas, 19/12/2026):
 * - simulador financeiro-tributário jogável (anexo, Fator R, DAS,
 *   preço com imposto no denominador, equilíbrio e pacote diferido);
 * - prática mínima conferida registrada no servidor, que condiciona
 *   o certificado novo (sem foto de paciente/prontuário);
 * - fontes datadas e nota honesta de revisão.
 * Estimativa de estudo: não substitui contador, responsável técnico,
 * conselho profissional nem vigilância sanitária local.
 */

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const pct = (v: number) => `${(v * 100).toFixed(2).replace('.', ',')}%`;

// Tabelas do Simples Nacional (LC 123/2006): faixa de RBT12, alíquota
// nominal e parcela a deduzir. Alíquota efetiva = (RBT12 x nominal
// - dedução) / RBT12.
const ANEXO_III: [number, number, number][] = [
  [180000, 0.06, 0], [360000, 0.112, 9360], [720000, 0.135, 17640],
  [1800000, 0.16, 35640], [3600000, 0.21, 125640], [4800000, 0.33, 648000],
];
const ANEXO_V: [number, number, number][] = [
  [180000, 0.155, 0], [360000, 0.18, 4500], [720000, 0.195, 9900],
  [1800000, 0.205, 17100], [3600000, 0.23, 62100], [4800000, 0.305, 540000],
];
function aliquotaEfetiva(tabela: [number, number, number][], rbt12: number): number {
  const faixa = tabela.find(([limite]) => rbt12 <= limite) || tabela[tabela.length - 1];
  if (rbt12 <= 0) return faixa[1];
  return Math.max(0, (rbt12 * faixa[1] - faixa[2]) / rbt12);
}

function Slider({ label, value, min, max, step, format, onChange }: {
  label: string; value: number; min: number; max: number; step: number;
  format: (v: number) => string; onChange: (v: number) => void;
}) {
  return (
    <label className="block text-xs font-bold text-slate-300">
      <span className="flex items-center justify-between gap-2">
        <span>{label}</span>
        <span className="font-black text-tech-destaque">{format(value)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 min-h-[44px] w-full accent-emerald-400" />
    </label>
  );
}

export function SanteFinanceSimulator() {
  const [receita, setReceita] = useState(60000);
  const [folhaPct, setFolhaPct] = useState(30);
  const [saudePct, setSaudePct] = useState(50);
  const [custoDireto, setCustoDireto] = useState(120);
  const [comissaoPct, setComissaoPct] = useState(10);
  const [cartaoPct, setCartaoPct] = useState(2);
  const [margemPct, setMargemPct] = useState(15);
  const [fixo, setFixo] = useState(32500);
  const [pacotePreco, setPacotePreco] = useState(2000);
  const [pacoteSessoes, setPacoteSessoes] = useState(10);
  const [pacoteFeitas, setPacoteFeitas] = useState(3);

  const r = useMemo(() => {
    const rbt12 = receita * 12;
    const fatorR = folhaPct / 100;
    const aliqIII = aliquotaEfetiva(ANEXO_III, rbt12);
    const aliqV = aliquotaEfetiva(ANEXO_V, rbt12);
    const aliqSaude = fatorR >= 0.28 ? aliqIII : aliqV;
    const aliqMista = aliqIII * (1 - saudePct / 100) + aliqSaude * (saudePct / 100);
    const das = receita * aliqMista;
    const dasErrado = receita * (saudePct > 0 ? aliqV : aliqIII);
    const denominador = 1 - aliqMista - comissaoPct / 100 - cartaoPct / 100 - margemPct / 100;
    const preco = denominador > 0.05 ? custoDireto / denominador : NaN;
    const margemContribuicao = 1 - aliqMista - 0.15 - comissaoPct / 100 - cartaoPct / 100;
    const equilibrio = margemContribuicao > 0.05 ? fixo / margemContribuicao : NaN;
    const porSessao = pacoteSessoes > 0 ? pacotePreco / pacoteSessoes : 0;
    const receitaPacote = porSessao * Math.min(pacoteFeitas, pacoteSessoes);
    const saldoPacote = Math.max(0, pacotePreco - receitaPacote);
    return { rbt12, fatorR, aliqIII, aliqV, aliqSaude, aliqMista, das, dasErrado,
      preco, margemContribuicao, equilibrio, porSessao, receitaPacote, saldoPacote };
  }, [receita, folhaPct, saudePct, custoDireto, comissaoPct, cartaoPct, margemPct, fixo,
    pacotePreco, pacoteSessoes, pacoteFeitas]);

  const cell = 'rounded-lg border border-tech-borda bg-tech-fundo/60 p-2.5';
  return (
    <div className="rounded-xl border border-tech-destaque/40 bg-tech-destaque/5 p-3.5">
      <p className="text-sm font-black text-white">🧮 Simulador financeiro-tributário — mexa nos números</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        Estética (CNAE 9602-5/02) cai no Anexo III sem Fator R. Serviço de saúde segue o
        Fator R: folha de 12 meses ≥ 28% da receita leva ao Anexo III; abaixo, Anexo V.
        Receita mista se segrega. Estimativa de estudo com as tabelas do Simples —
        confirme enquadramento e DAS com o contador.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Slider label="Receita mensal" value={receita} min={5000} max={200000} step={1000}
          format={brl} onChange={setReceita} />
        <Slider label="Folha de 12 meses sobre a receita (Fator R)" value={folhaPct} min={0} max={60} step={1}
          format={(v) => `${v}%`} onChange={setFolhaPct} />
        <Slider label="Parte da receita que é serviço de saúde" value={saudePct} min={0} max={100} step={5}
          format={(v) => `${v}%`} onChange={setSaudePct} />
        <Slider label="Custo direto + tempo do procedimento" value={custoDireto} min={20} max={800} step={10}
          format={brl} onChange={setCustoDireto} />
        <Slider label="Comissão" value={comissaoPct} min={0} max={30} step={1}
          format={(v) => `${v}%`} onChange={setComissaoPct} />
        <Slider label="Taxa de cartão" value={cartaoPct} min={0} max={8} step={0.5}
          format={(v) => `${String(v).replace('.', ',')}%`} onChange={setCartaoPct} />
        <Slider label="Margem desejada" value={margemPct} min={0} max={40} step={1}
          format={(v) => `${v}%`} onChange={setMargemPct} />
        <Slider label="Custo fixo mensal" value={fixo} min={5000} max={120000} step={500}
          format={brl} onChange={setFixo} />
      </div>
      <div className="mt-3 grid gap-2 text-sm text-slate-200 sm:grid-cols-2">
        <div className={cell}>
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">Fator R e anexo da saúde</p>
          <p className="mt-1 font-black text-white">
            {pct(r.fatorR)} → {r.fatorR >= 0.28 ? 'Anexo III' : 'Anexo V'}
          </p>
          <p className="text-xs text-slate-400">
            Efetiva Anexo III {pct(r.aliqIII)} · Anexo V {pct(r.aliqV)} · mista {pct(r.aliqMista)}
            {' '}(RBT12 {brl(r.rbt12)})
          </p>
        </div>
        <div className={cell}>
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">DAS estimado do mês</p>
          <p className="mt-1 font-black text-white">{brl(r.das)}</p>
          <p className="text-xs text-slate-400">
            Se a parte de saúde caísse no Anexo V: {brl(r.dasErrado)}
            {r.dasErrado > r.das ? ` — diferença de ${brl(r.dasErrado - r.das)} por mês` : ''}
          </p>
        </div>
        <div className={cell}>
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">Preço com imposto no denominador</p>
          <p className="mt-1 font-black text-white">{Number.isFinite(r.preco) ? brl(r.preco) : 'Percentuais somam demais'}</p>
          <p className="text-xs text-slate-400">
            Custo {brl(custoDireto)} ÷ (1 − imposto − comissão − cartão − margem).
            Somar imposto sobre o custo cobra menos que o imposto do preço final.
          </p>
        </div>
        <div className={cell}>
          <p className="text-xs font-black uppercase tracking-wide text-slate-400">Ponto de equilíbrio</p>
          <p className="mt-1 font-black text-white">
            {Number.isFinite(r.equilibrio) ? `${brl(r.equilibrio)} de receita/mês` : 'Margem de contribuição negativa'}
          </p>
          <p className="text-xs text-slate-400">
            Custo fixo {brl(fixo)} ÷ margem de contribuição {pct(r.margemContribuicao)}
            {' '}(com insumos estimados em 15%). Abaixo disso, agenda cheia ainda quebra.
          </p>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Slider label="Preço do pacote" value={pacotePreco} min={200} max={10000} step={100}
          format={brl} onChange={setPacotePreco} />
        <Slider label="Sessões do pacote" value={pacoteSessoes} min={1} max={30} step={1}
          format={(v) => `${v}`} onChange={setPacoteSessoes} />
        <Slider label="Sessões já realizadas" value={pacoteFeitas} min={0} max={30} step={1}
          format={(v) => `${v}`} onChange={setPacoteFeitas} />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-200">
        Pacote é dívida de sessões: {brl(r.porSessao)} por sessão · receita reconhecida{' '}
        <strong className="text-white">{brl(r.receitaPacote)}</strong> · saldo a realizar{' '}
        <strong className="text-white">{brl(r.saldoPacote)}</strong> de sala, profissional e
        insumo ainda devidos. Perda total de sessão paga e não realizada é cláusula abusiva
        (CDC, art. 51); compra fora do estabelecimento tem arrependimento de 7 dias (art. 49).
      </p>
    </div>
  );
}

const RUBRIC_PRACTICE = [
  'Fiz sem expor dado, foto ou prontuário de cliente real',
  'Registrei fato, número ou fonte conferida — sem palpite',
  'A conclusão combina com a evidência e declara o limite',
];

export function SantePracticePanel({ token, course, practice, onSaved }: {
  token: string;
  course: FreeCourse;
  practice: EscolaPracticeItem[];
  onSaved: (practice: EscolaPracticeItem[], certs?: unknown) => void;
}) {
  const artifacts = course.practiceArtifacts || [];
  const mine = practice.filter((p) => p.courseId === course.id);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [rubrics, setRubrics] = useState<Record<string, boolean[]>>({});
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  if (!artifacts.length) return null;
  const doneCount = artifacts.filter((a) => mine.some((p) => p.artifactId === a.id)).length;

  const submit = async (artifactId: string) => {
    const evidence = (drafts[artifactId] || '').trim();
    const rubric = rubrics[artifactId] || RUBRIC_PRACTICE.map(() => false);
    if (evidence.length < 40 || !rubric.every(Boolean)) {
      setMsg('Para entregar: evidência escrita com pelo menos 40 caracteres e os três itens da rubrica conferidos. Sem foto de paciente ou prontuário.');
      return;
    }
    setBusy(artifactId); setMsg('');
    const r = await submitCoursePractice(token, course.id, artifactId, evidence, rubric);
    setBusy('');
    if (!r.ok) { setMsg(r.error || 'Não deu para registrar a prática agora.'); return; }
    const next = Array.isArray(r.data.practice) ? (r.data.practice as EscolaPracticeItem[]) : mine;
    onSaved(next, r.data.courseCertificates);
    setMsg(typeof r.data.message === 'string' ? r.data.message : 'Prática registrada no servidor.');
  };

  return (
    <div className="rounded-xl border-2 border-tech-destaque/50 bg-tech-destaque/5 p-3.5">
      <p className="text-sm font-black text-white">
        ✋ Prática mínima conferida — {doneCount} de {artifacts.length} artefatos entregues
      </p>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        O certificado novo deste curso só é emitido com os {artifacts.length} artefatos
        registrados no servidor, além das aulas e das provas. Conferência por rubrica
        estruturada e amostragem anonimizada — não é supervisão presencial. Valores podem
        ser simulados; nunca envie dado, foto ou prontuário de cliente real.
      </p>
      <div className="mt-3 space-y-3">
        {artifacts.map((a) => {
          const saved = mine.find((p) => p.artifactId === a.id);
          const rubric = rubrics[a.id] || RUBRIC_PRACTICE.map(() => false);
          return (
            <div key={a.id} className="rounded-lg border border-tech-borda bg-tech-fundo/60 p-3">
              <p className="text-sm font-black text-white">{saved ? '✓ ' : ''}{a.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{a.task}</p>
              {saved && (
                <p className="mt-1 text-xs font-semibold text-tech-destaque">
                  Registrado no servidor em {new Date(saved.updatedAt).toLocaleString('pt-BR')}.
                  Você pode atualizar a evidência abaixo.
                </p>
              )}
              <label className="mt-2 block text-xs font-bold text-slate-300">
                Evidência escrita (o que você fez, número/fonte conferida e conclusão)
                <textarea rows={3} value={drafts[a.id] ?? saved?.evidence ?? ''}
                  onChange={(e) => setDrafts({ ...drafts, [a.id]: e.target.value })}
                  placeholder="Descreva o artefato, o número ou a fonte conferida e a conclusão. Sem dado de cliente real."
                  className="mt-1 w-full rounded-lg border border-tech-borda bg-tech-fundo px-3 py-2 text-sm text-white" />
              </label>
              <fieldset className="mt-2">
                <legend className="text-xs font-bold text-slate-300">Rubrica — confira antes de entregar</legend>
                <div className="mt-1.5 space-y-1.5">
                  {RUBRIC_PRACTICE.map((item, i) => (
                    <label key={item} className="flex min-h-[36px] cursor-pointer items-center gap-2.5 rounded-lg border border-tech-borda bg-tech-fundo/60 px-3 py-2 text-sm text-slate-200">
                      <input type="checkbox" checked={rubric[i]}
                        onChange={(e) => setRubrics({ ...rubrics,
                          [a.id]: rubric.map((v, j) => (j === i ? e.target.checked : v)) })} />
                      {item}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="button" disabled={busy === a.id} onClick={() => void submit(a.id)}
                className="mt-2 inline-flex min-h-[44px] items-center rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo disabled:opacity-50">
                {saved ? 'Atualizar artefato' : 'Entregar artefato'}
              </button>
            </div>
          );
        })}
      </div>
      {msg && <p role="status" className="mt-2 text-sm font-semibold text-tech-destaque">{msg}</p>}
    </div>
  );
}

const SANTE_REVIEW_ITEMS = ['sante-estetica','sante-beleza','sante-medicos','sante-dentistas','sante-psicologia','sante-fisioterapia','sante-nutricao','sante-terapias','sante-fonoaudiologia','sante-terapia-ocupacional','sante-podologia','sante-personal','juridico-modelos'];

export function SanteSourcesBox({ course }: { course: FreeCourse }) {
  if (!course.sources?.length && !course.reviewNote) {
    return <ReviewCredits itemIds={SANTE_REVIEW_ITEMS} showTitle />;
  }
  return (
    <div className="rounded-xl border border-tech-borda bg-tech-cartao p-3.5 text-sm leading-relaxed text-slate-300">
      <p className="font-black text-white">📚 Fontes datadas e revisão honesta</p>
      {course.reviewNote && <p className="mt-1">{course.reviewNote}</p>}
      <ReviewCredits itemIds={SANTE_REVIEW_ITEMS} showTitle />
      {!!course.sources?.length && (
        <ul className="mt-2 space-y-1 text-xs">
          {course.sources.map((s) => (
            <li key={s} className="flex gap-2"><span className="text-tech-destaque">▸</span>{s}</li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-slate-400">
        Carga honesta: a carga online certificada é calculada do conteúdo e das
        avaliações deste curso (5 minutos por avaliação de seção e 10 na final,
        sem inflar prova). Prática mínima conferida e prática guiada de
        aprofundamento são declaradas à parte.
      </p>
      <p className="mt-2 text-xs text-slate-400">
        Segurança não compensa na avaliação: questão de linha vermelha (triagem,
        intercorrência, escopo, crise e não-venda, resíduo e processamento) reprova a
        tentativa mesmo com nota geral acima de 60. O banco de casos é sorteado a cada tentativa.
      </p>
    </div>
  );
}
