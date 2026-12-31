import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import ReviewCredits from './ReviewCredits';

/**
 * Utilidade pública da HENIZA Holding: explicação gratuita da
 * Reforma Tributária. Não é curso, sem certificado, sem promessa
 * de economia e sem substituir contador. Fontes conferidas em
 * 20/12/2026; revisor real ainda não nomeado, declarado na página.
 * A lista de espera do curso fiscal usa o mesmo cadastro das
 * introduções gratuitas, com consentimento explícito.
 */

const TIMELINE = [
  { year: '2026', title: 'Ano de teste', body: 'CBS de 0,9% e IBS de 0,1% destacados na nota, sem recolhimento para quem cumpre as obrigações acessórias. O Simples Nacional ficou fora do destaque de teste.' },
  { year: '2027', title: 'A virada federal', body: 'CBS cobrada de verdade e fim do PIS e da Cofins. IPI zerado para a maior parte dos produtos, exceto Zona Franca de Manaus, e início do Imposto Seletivo. O IBS segue simbólico, 0,1%.' },
  { year: '2029–2032', title: 'ICMS e ISS encolhem', body: 'As alíquotas de ICMS e ISS caem para 90%, 80%, 70% e 60% das atuais, ano a ano, enquanto o IBS cresce na mesma proporção.' },
  { year: '2033', title: 'Modelo cheio', body: 'ICMS e ISS extintos. O consumo passa a ser tributado por CBS, IBS e Imposto Seletivo.' },
];

function Block({ title, minute, account, deep }: { title: string; minute: string; account: string; deep: string }) {
  return (
    <section className="rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
      <h2 className="font-display text-xl font-black text-white">{title}</h2>
      <p className="mt-3 text-[11px] font-black uppercase tracking-[0.2em] text-tech-destaque">Entendi em 1 minuto</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-200">{minute}</p>
      <p className="mt-4 text-[11px] font-black uppercase tracking-[0.2em] text-tech-destaque">A conta na tela</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">{account}</p>
      <details className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
        <summary className="cursor-pointer text-sm font-black text-white">Aprofunda se quiser</summary>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">{deep}</p>
      </details>
    </section>
  );
}

function WaitlistForm() {
  const [email, setEmail] = useState('');
  const [segment, setSegment] = useState('oficina-autopecas');
  const [intent, setIntent] = useState('talvez');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    setMessage('');
    try {
      const response = await fetch('/api/course-intros', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          courseId: 'fiscal-tributario-reforma',
          consent,
          website,
          segment,
          intent,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || 'Não deu para entrar na lista agora.');
      setStatus('done');
      setMessage(data.message || 'Você entrou na lista.');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : 'Não deu para entrar na lista agora.');
    }
  };

  if (status === 'done') {
    return (
      <div role="status" className="rounded-3xl border border-tech-destaque/40 bg-tech-destaque/10 p-5">
        <CheckCircle2 className="h-7 w-7 text-tech-destaque" />
        <h2 className="mt-2 text-lg font-black text-white">Lista confirmada</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-200">{message}</p>
      </div>
    );
  }

  const field = 'mt-1.5 min-h-[52px] w-full rounded-2xl border border-tech-borda bg-black/40 px-4 text-base text-white outline-none focus:border-[#FACC15]';
  return (
    <form onSubmit={submit} className="rounded-3xl border border-[#FACC15]/35 bg-[#FACC15]/5 p-5">
      <Mail className="h-7 w-7 text-[#FACC15]" />
      <h2 className="mt-2 text-lg font-black text-white">Lista de espera do curso fiscal</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">
        O curso Fiscal e Tributário na Prática está em desenho, ainda não está à venda e só abre
        depois de revisor real nomeado. Entrar na lista não cria obrigação de compra.
      </p>
      <label className="mt-4 block text-xs font-black uppercase tracking-wider text-slate-300" htmlFor="reforma-email">Seu e-mail</label>
      <input id="reforma-email" type="email" autoComplete="email" required value={email}
        onChange={(e) => setEmail(e.target.value)} placeholder="voce@exemplo.com" className={field} />
      <label className="mt-4 block text-xs font-black uppercase tracking-wider text-slate-300" htmlFor="reforma-segmento">Você é</label>
      <select id="reforma-segmento" value={segment} onChange={(e) => setSegment(e.target.value)} className={field}>
        <option value="oficina-autopecas">Oficina ou autopeças</option>
        <option value="comercio">Comércio</option>
        <option value="clinica-servico">Clínica ou serviço</option>
        <option value="outro">Outro</option>
      </select>
      <label className="mt-4 block text-xs font-black uppercase tracking-wider text-slate-300" htmlFor="reforma-intencao">
        Se o curso custasse R$ 97, você pagaria?
      </label>
      <select id="reforma-intencao" value={intent} onChange={(e) => setIntent(e.target.value)} className={field}>
        <option value="sim">Sim</option>
        <option value="talvez">Talvez</option>
        <option value="nao">Não</option>
      </select>
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website}
        onChange={(e) => setWebsite(e.target.value)} className="hidden" />
      <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-200">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 accent-[#FACC15]" />
        <span>Autorizo a HENIZA EDUCA a usar este e-mail só para avisar sobre o curso fiscal e próximas explicações gratuitas.</span>
      </label>
      {status === 'error' && (
        <p role="alert" className="mt-3 rounded-2xl border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-100">{message}</p>
      )}
      <button type="submit" disabled={status === 'sending'}
        className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-5 py-3 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:cursor-wait disabled:opacity-60 sm:w-auto">
        {status === 'sending' ? 'Entrando na lista…' : 'Quero entrar na lista'}
        <ArrowRight className="h-4 w-4" />
      </button>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">Você pode pedir a remoção do e-mail quando quiser.</p>
    </form>
  );
}

export default function UtilidadePublicaReforma() {
  return (
    <div className="mx-auto w-full max-w-3xl overflow-x-clip px-4 py-6 sm:py-10">
      <div className="sticky top-0 z-10 -mx-4 border-b border-[#FACC15]/30 bg-black/85 px-4 py-2.5 text-center text-[11px] font-black uppercase tracking-wider text-[#FACC15] backdrop-blur">
        Utilidade pública · explicação gratuita · não é curso · sem certificado · não substitui seu contador
      </div>

      <a href="https://www.heniza.com" className="mt-6 inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> HENIZA Holding
      </a>
      <p className="mt-6 text-[11px] font-black uppercase tracking-[0.26em] text-tech-destaque">Utilidade pública</p>
      <h1 className="mt-2 font-display text-3xl font-black leading-tight text-white sm:text-4xl">
        A Reforma Tributária, explicada sem juridiquês
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-300">
        O que muda no preço, na nota e no caixa de quem vende — da quitanda à empresa grande.
        Sem cadastro para ler, sem preço e sem venda nesta página.
      </p>
      <ReviewCredits itemIds={['fiscal-reforma']} />

      <div className="mt-8 space-y-4">
        <Block
          title="O que sai, o que entra"
          minute="Hoje são vários impostos sobre a venda, cada um com regra própria. A Reforma troca esse conjunto por dois impostos principais sobre o consumo, mais um imposto seletivo para itens específicos prejudiciais à saúde ou ao meio ambiente."
          account="Sai: PIS e Cofins, ICMS, ISS e, para a maior parte dos produtos, o IPI. Entra: CBS, o imposto federal novo; IBS, o de estados e municípios; e o Imposto Seletivo. A troca é gradual, não de uma vez."
          deep="Base: Emenda Constitucional 132/2023, promulgada em 20/12/2023, e Lei Complementar 214/2025, de 16/01/2025, que regulamenta CBS, IBS e Imposto Seletivo. Conferido em 20/12/2026."
        />

        <section className="rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
          <h2 className="font-display text-xl font-black text-white">Linha do tempo honesta</h2>
          <div className="mt-4 space-y-3">
            {TIMELINE.map((item) => (
              <article key={item.year} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <p className="font-mono text-xs font-black tracking-[0.18em] text-tech-destaque">{item.year}</p>
                <h3 className="mt-1 font-black text-white">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{item.body}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            Alíquota de referência da CBS de 2027 fixada pelo Senado em 10,5%, segundo fontes de
            especialistas conferidas em 20/12/2026. Regras de transição dependem de regulamentação;
            esta página declara a data da conferência e é atualizada quando a regra mudar.
          </p>
        </section>

        <Block
          title="O que muda no preço"
          minute="Imposto dentro do preço continua existindo. O que muda é como ele é calculado e mostrado — e comprar com nota passa a valer ainda mais, porque gera crédito."
          account="Exemplo fictício: a quitanda compra com nota e vende na prateleira; a oficina vende peça mais mão de obra na mesma operação. Nos dois casos, preço final é conta, não chute. Ninguém pode prometer que vai baixar ou subir para você."
          deep="Crédito de imposto na compra: no Simples puro o crédito de quem compra é limitado; no regime híbrido pode ser integral, com custo de apuração próprio. É decisão com conta e contador, não com medo."
        />
        <Block
          title="O que muda na nota"
          minute="A nota passa a carregar os campos dos impostos novos durante a transição. Quem emite precisa do sistema atualizado; quem recebe precisa saber ler."
          account="Na nota fictícia, os campos novos aparecem destacados ao lado dos antigos enquanto os dois modelos convivem. Campo e código exatos são conferidos com a fonte vigente e com o contador na hora de emitir — esta explicação ensina a ler, não a emitir por conta."
          deep="Em 2026 os campos de CBS e IBS entraram nos documentos fiscais eletrônicos em calendário escalonado por tipo de documento, com o Simples Nacional por último. Confira o calendário do seu documento com seu contador ou emissor."
        />
        <Block
          title="O que muda no caixa"
          minute="O momento em que o imposto sai do caixa pode mudar: em vez de recolher depois, parte pode sair na hora da venda, no pagamento dividido conhecido como split payment."
          account="Exemplo fictício: vender hoje e o imposto sair na hora, em vez de semanas depois, aperta o capital de giro de quem vive de margem fina. A implantação é gradual e esta página não promete data."
          deep="Para quem está no Simples, a escolha entre ficar dentro ou ir ao híbrido muda crédito, preço para empresa que compra e custo de apuração. Quem vende só ao consumidor final pode ter só custo no híbrido. Decisão com contador, caso a caso."
        />

        <section className="rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
          <h2 className="font-display text-xl font-black text-white">Três situações, três leituras</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ['Quitanda', 'Compra com nota, margem fina, preço na prateleira. Crédito da compra e preço final são a conta central.'],
              ['Oficina', 'Peça mais serviço na mesma operação. Imposto já recolhido antes, como substituição tributária e monofásico, não se paga de novo: segregar é o item maior.'],
              ['Clínica e serviço', 'Pouca compra de mercadoria, pouco crédito. Preço do serviço e contrato carregam a mudança.'],
            ].map(([title, body]) => (
              <article key={title} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <h3 className="font-black text-white">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{body}</p>
              </article>
            ))}
          </div>
          <p className="mt-4 text-sm text-slate-400">Seu caso pode ser outro. Quem enquadra sua empresa é seu contador.</p>
        </section>

        <section className="rounded-3xl border border-red-500/30 bg-red-950/20 p-5 sm:p-6">
          <h2 className="font-display text-xl font-black text-white">O que a Reforma não faz</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-200">
            <li>Não promete imposto menor para todo mundo.</li>
            <li>Não dispensa nota fiscal.</li>
            <li>Não dispensa contador.</li>
            <li>Não muda tudo de uma vez: a transição vai até 2033.</li>
            <li>Vender sem nota não é economia, é custo do risco.</li>
          </ul>
        </section>

        <WaitlistForm />

        <section className="rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
          <ShieldCheck className="h-6 w-6 text-tech-destaque" />
          <h2 className="mt-2 font-display text-lg font-black text-white">Fontes e limites</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Fontes conferidas em 20/12/2026: Emenda Constitucional 132/2023, Lei Complementar
            214/2025 e explicações de especialistas sobre o cronograma 2026–2033 e a alíquota de
            referência da CBS de 2027. Exemplos são fictícios; nenhum dado real foi usado.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Revisão técnica por contador ou tributarista nomeado ainda pendente. Confira com seu
            contador antes de decidir. Explicação gratuita, não é curso, sem certificado, sem
            promessa de economia e sem substituir contador.
          </p>
          <p className="mt-4 flex flex-wrap gap-3 text-sm font-bold">
            <a className="text-tech-destaque hover:underline" href="https://educa.heniza.com/introducoes">Introduções gratuitas da HENIZA EDUCA</a>
            <a className="text-tech-destaque hover:underline" href="https://educa.heniza.com/turma-fundadora">curso OficIA — da recepção à entrega</a>
          </p>
        </section>
      </div>
    </div>
  );
}
