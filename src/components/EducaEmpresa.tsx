import React, { useEffect, useState } from 'react';
import { ArrowLeft, Building2, ShieldCheck } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';

/**
 * HENIZA EDUCA — Portal da empresa (mínimo, autorizado pelo Tael em
 * 2027-01-01). A empresa cadastra a demanda de formação/competência
 * no Banco Integrado de Oportunidades. Não é vaga pública: a demanda
 * nasce privada, a HENIZA verifica/modera antes de qualquer conexão
 * e não promete candidato, emprego ou contratação. Gratuito.
 */

const inputCls =
  'w-full rounded-2xl border border-tech-borda bg-black/40 px-4 py-3 text-base text-white placeholder:text-slate-500 outline-none focus:border-[#FACC15]';
const labelCls = 'block text-xs font-black uppercase tracking-widest text-slate-400';

const KINDS = [
  ['formacao_equipe', 'Formação para a equipe atual'],
  ['lacuna_treinamento', 'Lacuna de treinamento percebida'],
  ['dificuldade_contratar', 'Dificuldade para contratar (sem vaga pública)'],
  ['problema_negocio', 'Problema do negócio que pede capacitação'],
] as const;

export default function EducaEmpresa() {
  const [form, setForm] = useState({
    organizationName: '', organizationSegment: '', contactName: '',
    contactRole: '', email: '', whatsapp: '', region: '',
    demandKind: 'formacao_equipe', competencyTags: '', demandDetails: '',
    headcount: '', website: '',
  });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => { document.title = 'Portal da empresa · HENIZA EDUCA'; }, []);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg('Enviando a demanda…');
    try {
      const res = await fetch('/api/course-intros?action=employer-demand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, headcount: Number(form.headcount) || 0, consent }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setMsg(json?.error || 'Não deu para enviar agora. Nada foi confirmado; tente de novo.');
        return;
      }
      setDone(true);
      setMsg(json.message || 'Demanda recebida. A HENIZA vai verificar antes de qualquer conexão.');
    } catch {
      setMsg('Servidor indisponível agora. Nada foi confirmado; confira a internet e tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen overflow-x-clip bg-tech-fundo px-4 py-8 font-sans text-white">
      <div className="mx-auto w-full max-w-3xl">
        <a href="/" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-slate-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Voltar à EDUCA
        </a>
        <div className="mt-4 flex items-center gap-3">
          <DaughterLogo id="educa" size={52} />
          <div>
            <h1 className="text-2xl font-black sm:text-3xl">Portal da empresa</h1>
            <p className="text-sm text-slate-400">HENIZA EDUCA · cadastro gratuito de demanda</p>
          </div>
        </div>

        <section className="mt-6 rounded-3xl border border-[#FACC15]/40 bg-tech-cartao/70 p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-black">
            <Building2 className="h-5 w-5 text-[#FACC15]" /> O que a sua empresa precisa?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Conte a demanda de formação ou competência da sua empresa. Ela entra no Banco
            Integrado de Oportunidades da HENIZA EDUCA — o mesmo banco dos alunos — para a
            HENIZA entender onde formar gente faz diferença de verdade.
          </p>
          <p className="mt-3 flex gap-2 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm leading-relaxed text-slate-300">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#00FF66]" />
            <span>
              <strong className="text-white">Não é vaga pública.</strong> Sua demanda fica privada:
              nenhum aluno ou candidato vê, e nenhum contato é compartilhado. A HENIZA verifica a
              empresa primeiro e só depois, se fizer sentido, faz a conexão. Sem promessa de
              candidato, emprego ou contratação.
            </span>
          </p>
          <ol className="mt-4 space-y-1.5 text-sm text-slate-300">
            <li><strong className="text-white">1.</strong> Você cadastra a demanda aqui (grátis, sem login).</li>
            <li><strong className="text-white">2.</strong> A HENIZA verifica a empresa e a demanda.</li>
            <li><strong className="text-white">3.</strong> Se houver caminho — formação, turma ou conexão — a HENIZA responde pelo contato informado.</li>
          </ol>
        </section>

        {done ? (
          <section role="status" className="mt-4 rounded-3xl border border-[#00FF66]/50 bg-[#00FF66]/10 p-5 sm:p-6">
            <h2 className="text-base font-black text-[#00FF66]">Demanda recebida ✓</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{msg}</p>
            <a href="/cursos" className="mt-4 inline-flex min-h-[48px] items-center rounded-2xl border border-[#FACC15]/60 px-5 py-3 text-sm font-black text-[#FACC15]">
              Ver os cursos para equipes
            </a>
          </section>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="emp-org" className={labelCls}>Nome da empresa *</label>
                <input id="emp-org" required value={form.organizationName} onChange={set('organizationName')}
                  className={`${inputCls} mt-1.5`} placeholder="Ex.: Oficina Central" autoComplete="organization" />
              </div>
              <div>
                <label htmlFor="emp-seg" className={labelCls}>Segmento da empresa</label>
                <input id="emp-seg" value={form.organizationSegment} onChange={set('organizationSegment')}
                  className={`${inputCls} mt-1.5`} placeholder="Ex.: oficina mecânica, clínica, comércio" />
              </div>
              <div>
                <label htmlFor="emp-name" className={labelCls}>Seu nome *</label>
                <input id="emp-name" required value={form.contactName} onChange={set('contactName')}
                  className={`${inputCls} mt-1.5`} placeholder="Quem está cadastrando" autoComplete="name" />
              </div>
              <div>
                <label htmlFor="emp-role" className={labelCls}>Seu cargo</label>
                <input id="emp-role" value={form.contactRole} onChange={set('contactRole')}
                  className={`${inputCls} mt-1.5`} placeholder="Ex.: dono, gerente, RH" autoComplete="organization-title" />
              </div>
              <div>
                <label htmlFor="emp-email" className={labelCls}>E-mail de resposta *</label>
                <input id="emp-email" type="email" required value={form.email} onChange={set('email')}
                  className={`${inputCls} mt-1.5`} placeholder="empresa@email.com" autoComplete="email" />
              </div>
              <div>
                <label htmlFor="emp-wa" className={labelCls}>WhatsApp com DDD *</label>
                <input id="emp-wa" type="tel" required value={form.whatsapp} onChange={set('whatsapp')}
                  className={`${inputCls} mt-1.5`} placeholder="(00) 00000-0000" autoComplete="tel" />
              </div>
              <div>
                <label htmlFor="emp-region" className={labelCls}>Cidade / UF</label>
                <input id="emp-region" value={form.region} onChange={set('region')}
                  className={`${inputCls} mt-1.5`} placeholder="Ex.: Caraguatatuba/SP" />
              </div>
              <div>
                <label htmlFor="emp-head" className={labelCls}>Quantas pessoas envolve?</label>
                <input id="emp-head" type="number" min={0} max={10000} inputMode="numeric"
                  value={form.headcount} onChange={set('headcount')}
                  className={`${inputCls} mt-1.5`} placeholder="Ex.: 5" />
              </div>
            </div>
            <div>
              <label htmlFor="emp-kind" className={labelCls}>Tipo de demanda *</label>
              <select id="emp-kind" value={form.demandKind} onChange={set('demandKind')} className={`${inputCls} mt-1.5`}>
                {KINDS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="emp-tags" className={labelCls}>Competências procuradas * (separadas por vírgula)</label>
              <input id="emp-tags" required value={form.competencyTags} onChange={set('competencyTags')}
                className={`${inputCls} mt-1.5`} placeholder="Ex.: diagnóstico automotivo, atendimento, orçamento" />
            </div>
            <div>
              <label htmlFor="emp-details" className={labelCls}>Descreva a demanda *</label>
              <textarea id="emp-details" required rows={5} value={form.demandDetails} onChange={set('demandDetails')}
                className={`${inputCls} mt-1.5`} placeholder="O que está faltando hoje, o que já tentou e o que mudaria se essa competência existisse na equipe?" />
            </div>
            {/* Campo-armadilha invisível para robôs. */}
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
              value={form.website} onChange={set('website')}
              className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm leading-relaxed text-slate-300">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#FACC15]" />
              <span>
                Autorizo a HENIZA EDUCA a guardar esta demanda em privado, verificar a empresa e
                responder pelo e-mail/WhatsApp informados. Entendi que não é vaga pública e que
                não há promessa de candidato ou contratação.
              </span>
            </label>
            {msg && (
              <p role="status" className="break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{msg}</p>
            )}
            <button type="submit" disabled={busy}
              className="inline-flex min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-60">
              {busy ? 'Enviando…' : 'Cadastrar demanda (grátis)'}
            </button>
            <p className="text-xs leading-relaxed text-slate-500">
              Reenviar com o mesmo e-mail e a mesma competência atualiza a demanda e ela volta
              para verificação. Dúvidas: contato@heniza.com
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
