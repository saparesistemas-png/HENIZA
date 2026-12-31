import React, { useEffect, useMemo, useState } from 'react';
import ReviewCredits from './ReviewCredits';

/**
 * AVA Gestão Financeira — piloto da HENIZA EDUCA
 * (educa.heniza.com/financeira). Dois cursos vindos do protótipo
 * Flask do Tael, integrados ao login que já existe na EDUCA.
 * Piloto aguardando revisão de economista/gestor; sem venda até a revisão
 * e o preço definidos por Tael.
 */

const AVA_TOKEN_KEY = 'universidade_ava_token';
const AVA_TOKEN_EXP_KEY = 'universidade_ava_token_exp';
const AVA_USER_KEY = 'universidade_ava_user';

type Modulo = { titulo: string; conteudo: string; atividade: string };
type Curso = {
  id: string;
  nome: string;
  descricao: string;
  objetivo: string;
  modulos: Modulo[];
};

const CURSOS: Curso[] = [
  {
    id: 'pessoal',
    nome: 'Gestão Financeira Pessoal e Familiar',
    descricao: 'Organização, escolhas, planejamento e decisões financeiras.',
    objetivo:
      'Compreender a própria realidade financeira, organizar recursos, antecipar compromissos, avaliar alternativas e tomar decisões conscientes no contexto pessoal e familiar.',
    modulos: [
      { titulo: 'Diagnóstico da realidade financeira', conteudo: 'Mapeamento da situação atual, fontes de renda, compromissos, hábitos financeiros e dificuldades recorrentes.', atividade: 'Produzir um diagnóstico financeiro inicial.' },
      { titulo: 'Organização das receitas e despesas', conteudo: 'Rendas fixas e variáveis, despesas essenciais e não essenciais, periodicidade dos pagamentos e organização dos registros.', atividade: 'Construir um mapa mensal de receitas e despesas.' },
      { titulo: 'Fluxo de caixa pessoal e familiar', conteudo: 'Datas de recebimento, vencimentos, saldo projetado e a diferença entre renda mensal e dinheiro efetivamente disponível.', atividade: 'Montar uma linha do tempo financeira.' },
      { titulo: 'Consumo e comportamento financeiro', conteudo: 'Decisões de consumo, influência emocional, publicidade, prioridades, impulsividade e critérios de escolha.', atividade: 'Analisar situações reais de decisão de compra.' },
      { titulo: 'Dívidas e compromissos financeiros', conteudo: 'Tipos de dívida, custo do crédito, juros, prazos, renegociação e consequências de novos compromissos.', atividade: 'Comparar alternativas em um caso simulado.' },
      { titulo: 'Planejamento e orçamento familiar', conteudo: 'Planejamento por objetivos, distribuição de recursos, despesas compartilhadas e acordos familiares.', atividade: 'Criar um orçamento familiar ajustável.' },
      { titulo: 'Reserva financeira e imprevistos', conteudo: 'Previsibilidade, despesas extraordinárias, proteção contra imprevistos e planejamento de curto e médio prazo.', atividade: 'Simular a ocorrência de uma despesa inesperada.' },
      { titulo: 'Crédito, juros e parcelamentos', conteudo: 'Funcionamento dos juros, custo total, parcelamento, crédito rotativo e comparação entre formas de pagamento.', atividade: 'Comparar o custo total de diferentes condições.' },
      { titulo: 'Metas e projetos de vida', conteudo: 'Transformação de objetivos em planos, prazos, recursos necessários e acompanhamento da evolução.', atividade: 'Elaborar um plano financeiro para uma meta.' },
      { titulo: 'Proteção e segurança financeira', conteudo: 'Fraudes, golpes, segurança digital, proteção de dados e cuidados com contratos e serviços financeiros.', atividade: 'Avaliar situações de risco financeiro.' },
      { titulo: 'Simulação de cenários e decisões', conteudo: 'Análise de alternativas, mudanças de renda, despesas inesperadas, parcelamentos e consequências futuras.', atividade: 'Construir e comparar três cenários financeiros.' },
      { titulo: 'Projeto integrador e avaliação', conteudo: 'Integração dos conhecimentos, revisão do diagnóstico, plano de ação e acompanhamento dos resultados.', atividade: 'Apresentar um plano financeiro pessoal ou familiar.' },
    ],
  },
  {
    id: 'empresarial',
    nome: 'Gestão Financeira Empresarial',
    descricao: 'Caixa, custos, resultados e decisões para pequenos negócios.',
    objetivo:
      'Compreender a situação financeira de um negócio, organizar informações, interpretar resultados, projetar o caixa e avaliar decisões operacionais e financeiras.',
    modulos: [
      { titulo: 'Diagnóstico financeiro do negócio', conteudo: 'Realidade financeira, fontes de receita, compromissos, dificuldades de caixa e qualidade das informações disponíveis.', atividade: 'Produzir um diagnóstico financeiro empresarial.' },
      { titulo: 'Organização financeira e controles', conteudo: 'Registros, documentos, categorias, centros de custo, conciliação e rotinas básicas de controle.', atividade: 'Estruturar um sistema simples de registros.' },
      { titulo: 'Fluxo de caixa empresarial', conteudo: 'Entradas, saídas, datas previstas e realizadas, projeções e períodos de insuficiência de caixa.', atividade: 'Construir uma projeção de caixa.' },
      { titulo: 'Faturamento, receita e recebimentos', conteudo: 'Diferenças entre venda, faturamento, receita reconhecida e dinheiro efetivamente recebido.', atividade: 'Analisar um caso com vendas a prazo.' },
      { titulo: 'Custos e despesas', conteudo: 'Custos fixos e variáveis, despesas operacionais, custos diretos e indiretos e critérios de classificação.', atividade: 'Classificar os gastos de uma empresa simulada.' },
      { titulo: 'Formação de preços e margem', conteudo: 'Preço, custos, margem de contribuição, despesas e viabilidade de produtos e serviços.', atividade: 'Simular a formação de preço de um serviço.' },
      { titulo: 'Capital de giro e ciclo financeiro', conteudo: 'Prazos de recebimento e pagamento, estoques, necessidade de capital de giro e impacto do crescimento sobre o caixa.', atividade: 'Simular o efeito de atrasos de clientes.' },
      { titulo: 'Contas a pagar e receber', conteudo: 'Organização de vencimentos, cobrança, inadimplência, negociação e planejamento dos pagamentos.', atividade: 'Criar um calendário financeiro operacional.' },
      { titulo: 'Resultado e indicadores financeiros', conteudo: 'Interpretação de receitas, custos, despesas, resultado, margem e indicadores básicos de acompanhamento.', atividade: 'Interpretar um relatório financeiro simplificado.' },
      { titulo: 'Crédito, investimentos e expansão', conteudo: 'Financiamentos, aquisição de equipamentos, contratação, expansão e impacto dos compromissos futuros.', atividade: 'Comparar alternativas de investimento simuladas.' },
      { titulo: 'Previsão e cenários empresariais', conteudo: 'Projeções, sazonalidade, queda de vendas, aumento de custos, atraso de clientes e contingência.', atividade: 'Criar cenários conservador, provável e otimista.' },
      { titulo: 'Projeto integrador e avaliação', conteudo: 'Integração dos controles, análise dos resultados, planejamento de caixa e plano de ação.', atividade: 'Apresentar um plano financeiro empresarial.' },
    ],
  },
];

function tokenValido(): boolean {
  try {
    const pares: Array<[string, string]> = [
      [AVA_TOKEN_KEY, AVA_TOKEN_EXP_KEY],
      ['heniza_online_token', 'heniza_online_token_exp'],
    ];
    return pares.some(([k, expK]) => {
      const t = localStorage.getItem(k);
      const exp = Number(localStorage.getItem(expK) || 0);
      return Boolean(t && exp && Date.now() < exp);
    });
  } catch {
    return false;
  }
}

function emailAtual(): string {
  try {
    const u = JSON.parse(localStorage.getItem(AVA_USER_KEY) || '{}');
    return String(u?.email || 'aluno').toLowerCase();
  } catch {
    return 'aluno';
  }
}

const verde = '#176b45';

export default function EducaFinanceira() {
  const [logado, setLogado] = useState<boolean>(() => tokenValido());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState('');
  const [cursoId, setCursoId] = useState<string | null>(null);
  const [moduloAberto, setModuloAberto] = useState<number | null>(null);
  const [feitos, setFeitos] = useState<Record<string, number[]>>({});

  useEffect(() => {
    document.title = 'Gestão Financeira — HENIZA EDUCA';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => { meta.remove(); };
  }, []);

  const chaveProgresso = useMemo(
    () => `educa-financeira-progresso-${emailAtual()}`,
    [logado],
  );

  useEffect(() => {
    if (!logado) return;
    try {
      setFeitos(JSON.parse(localStorage.getItem(chaveProgresso) || '{}'));
    } catch {
      setFeitos({});
    }
  }, [logado, chaveProgresso]);

  const alternarFeito = (curso: string, modulo: number) => {
    setFeitos((prev) => {
      const atual = new Set<number>(prev[curso] || []);
      if (atual.has(modulo)) atual.delete(modulo); else atual.add(modulo);
      const novo = { ...prev, [curso]: [...atual].sort((a, b) => a - b) };
      try { localStorage.setItem(chaveProgresso, JSON.stringify(novo)); } catch { /* segue */ }
      return novo;
    });
  };

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErro('');
    try {
      let res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      let json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json?.token) {
        res = await fetch('/api/educa-finance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'login', email: email.trim().toLowerCase(), password }),
        });
        json = await res.json().catch(() => null);
      }
      if (!res.ok || !json?.ok || !json?.token) {
        setErro(json?.error || 'E-mail ou senha inválidos.');
        return;
      }
      try {
        localStorage.setItem(AVA_TOKEN_KEY, json.token);
        localStorage.setItem(AVA_TOKEN_EXP_KEY, String(json.expiresAt || Date.now() + 12 * 3600 * 1000));
        localStorage.setItem(AVA_USER_KEY, JSON.stringify({
          name: json.user?.name,
          email: json.user?.email,
          workshopName: json.user?.workshopName || json.user?.workshop,
          sector: json.user?.sector,
        }));
      } catch { /* entra nesta visita mesmo assim */ }
      setPassword('');
      setLogado(true);
    } catch {
      setErro('Servidor indisponível. Confira a internet e tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  const base: React.CSSProperties = {
    minHeight: '100dvh',
    background: 'linear-gradient(180deg,#eaf3ee,#f7faf8)',
    padding: '20px 16px 40px',
    fontFamily: 'system-ui, sans-serif',
    color: '#202820',
    boxSizing: 'border-box',
  };
  const cartao: React.CSSProperties = {
    background: '#fff',
    borderRadius: 18,
    padding: '20px 18px',
    margin: '14px auto',
    maxWidth: 760,
    boxShadow: '0 2px 10px rgba(23,107,69,.10)',
    boxSizing: 'border-box',
  };
  const botao: React.CSSProperties = {
    display: 'inline-block',
    background: verde,
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    padding: '13px 18px',
    fontSize: 16,
    fontWeight: 800,
    cursor: 'pointer',
  };

  if (!logado) {
    return (
      <main style={{ ...base, display: 'grid', placeItems: 'center' }}>
        <form onSubmit={entrar} style={{ ...cartao, width: 'min(420px,100%)', margin: 0 }}>
          <p style={{ margin: 0, fontWeight: 800, color: verde, letterSpacing: 1 }}>EDUCA HENIZA · PILOTO</p>
          <h1 style={{ margin: '8px 0 6px', fontSize: 28, lineHeight: 1.15 }}>Gestão Financeira</h1>
          <p style={{ margin: '0 0 18px', lineHeight: 1.5 }}>
            Entre com o login que você já tem na EDUCA para estudar os dois
            cursos: Pessoal e Familiar e Empresarial.
          </p>
          <label style={{ display: 'block', fontWeight: 700, marginBottom: 12 }}>
            E-mail
            <input type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ display: 'block', width: '100%', marginTop: 6, padding: '14px 16px', fontSize: 17, borderRadius: 12, border: '2px solid #b9d8c2', boxSizing: 'border-box' }} />
          </label>
          <label style={{ display: 'block', fontWeight: 700, marginBottom: 16 }}>
            Senha
            <input type="password" required autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ display: 'block', width: '100%', marginTop: 6, padding: '14px 16px', fontSize: 17, borderRadius: 12, border: '2px solid #b9d8c2', boxSizing: 'border-box' }} />
          </label>
          {erro && <p role="alert" style={{ color: '#b3261e', fontWeight: 700 }}>{erro}</p>}
          <button type="submit" disabled={busy} style={{ ...botao, width: '100%', cursor: busy ? 'wait' : 'pointer' }}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
          <p style={{ margin: '16px 0 0', fontSize: 13, lineHeight: 1.5, color: '#4c6656' }}>
            Piloto aguardando revisão de economista/gestor. Ainda não está à venda.
          </p>
          <ReviewCredits itemIds={['gestao-financeira-pessoal', 'gestao-financeira-empresarial', 'finance-lab']} showTitle />
        </form>
      </main>
    );
  }

  const curso = CURSOS.find((c) => c.id === cursoId) || null;

  return (
    <main style={base}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <p style={{ margin: 0, fontWeight: 800, color: verde, letterSpacing: 1 }}>EDUCA HENIZA · PILOTO</p>
        <h1 style={{ margin: '6px 0 4px', fontSize: 30 }}>Gestão Financeira</h1>
        <p style={{ margin: 0, color: '#4c6656', lineHeight: 1.5 }}>
          Piloto aguardando revisão de economista/gestor. Sem venda por enquanto.
        </p>
      </div>

      {!curso && CURSOS.map((c) => {
        const pct = Math.round(((feitos[c.id]?.length || 0) / c.modulos.length) * 100);
        return (
          <section key={c.id} style={cartao}>
            <h2 style={{ margin: '0 0 6px', color: verde, fontSize: 22 }}>{c.nome}</h2>
            <p style={{ margin: '0 0 8px', lineHeight: 1.5 }}>{c.descricao}</p>
            <p style={{ margin: '0 0 8px', lineHeight: 1.5, color: '#4b5563' }}>{c.objetivo}</p>
            <p style={{ margin: '0 0 6px', fontWeight: 700 }}>
              12 módulos · 80 horas · Progresso: {pct}%
            </p>
            <div style={{ background: '#dce8df', height: 12, borderRadius: 10, overflow: 'hidden', marginBottom: 14 }}>
              <div style={{ background: verde, height: '100%', width: `${pct}%` }} />
            </div>
            <button style={botao} onClick={() => { setCursoId(c.id); setModuloAberto(null); }}>
              {pct > 0 ? 'Continuar estudando' : 'Estudar'}
            </button>
          </section>
        );
      })}

      {curso && (
        <>
          <section style={cartao}>
            <button style={{ ...botao, background: '#eaf3ee', color: verde }}
              onClick={() => setCursoId(null)}>← Voltar aos cursos</button>
            <h2 style={{ margin: '14px 0 6px', color: verde, fontSize: 24 }}>{curso.nome}</h2>
            <p style={{ margin: 0, lineHeight: 1.5 }}>{curso.objetivo}</p>
            <p style={{ fontWeight: 700 }}>
              Progresso: {Math.round(((feitos[curso.id]?.length || 0) / curso.modulos.length) * 100)}%
            </p>
            <div style={{ background: '#dce8df', height: 12, borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ background: verde, height: '100%', width: `${((feitos[curso.id]?.length || 0) / curso.modulos.length) * 100}%` }} />
            </div>
          </section>

          {curso.modulos.map((m, i) => {
            const numero = i + 1;
            const feito = (feitos[curso.id] || []).includes(numero);
            const aberto = moduloAberto === numero;
            return (
              <section key={numero} style={cartao}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 800, color: verde }}>
                  MÓDULO {numero} {feito ? '· CONCLUÍDO ✓' : ''}
                </p>
                <h3 style={{ margin: '6px 0 10px', fontSize: 19 }}>{m.titulo}</h3>
                {!aberto && (
                  <button style={botao} onClick={() => setModuloAberto(numero)}>
                    {feito ? 'Revisar módulo' : 'Estudar módulo'}
                  </button>
                )}
                {aberto && (
                  <>
                    <p style={{ lineHeight: 1.6 }}><b>Conteúdo:</b> {m.conteudo}</p>
                    <p style={{ lineHeight: 1.6 }}><b>Atividade prática:</b> {m.atividade}</p>
                    <p style={{ lineHeight: 1.6, color: '#4b5563' }}>
                      Relacione os conceitos com uma situação prática da sua vida
                      financeira e registre como eles ajudam a compreendê-la.
                      Exemplos numéricos são simulações didáticas.
                    </p>
                    <button style={{ ...botao, background: feito ? '#eaf3ee' : verde, color: feito ? verde : '#fff' }}
                      onClick={() => alternarFeito(curso.id, numero)}>
                      {feito ? 'Desmarcar conclusão' : 'Marcar como concluído'}
                    </button>
                  </>
                )}
              </section>
            );
          })}
        </>
      )}
    </main>
  );
}
