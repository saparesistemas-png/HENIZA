import React, { useRef, useState } from 'react';
import {
  CAPA_VIDEO,
  LOGO_OFICIA,
  TELA_COTACAO,
  TELA_DIAGNOSTICO,
  TELA_GESTAO,
} from './oficiaVisitacaoAssets';

/**
 * Visitação da OficIA gestora — propaganda aprovada pelo Tael em
 * 2026-12-20 ("Pode publicar"). Leva o interessado ao vídeo
 * introdutório e mostra as telas reais do sistema em prova.
 * Verdade comercial: teste grátis de 7 dias aberto (2026-12-22). Modelo: sem mensalidade, 2% só da
 * OS aprovada, paga e entregue, extrato transparente e teto
 * mensal por porte (valor do piloto a definir).
 * Curso OficIA é outro produto, da HENIZA EDUCA.
 */

const FLOW: Array<[string, string]> = [
  ['Recepção', 'O carro entra e o relato do cliente fica registrado desde o primeiro minuto.'],
  ['Diagnóstico', 'O defeito é investigado e registrado antes de virar preço.'],
  ['Orçamento', 'Peças e serviço montados com o diagnóstico à vista, não de cabeça.'],
  ['Aprovação do cliente', 'O cliente entende o defeito em linguagem simples e aprova — ou recusa, e o carro volta à Recepção com o registro da recusa.'],
  ['Execução', 'O serviço acontece com a aprovação registrada. Aguardando peça? A execução fica travada, à vista de todos.'],
  ['Pagamento', 'O financeiro fecha a conta do que foi aprovado e executado.'],
  ['Entrega', 'O carro sai com o histórico completo do que foi feito — e do porquê.'],
];

const SECTORS: Array<[string, string, string]> = [
  ['Oficina', 'OFI', 'O chão da oficina: diagnóstico, execução e o registro do que foi feito no carro.'],
  ['Recepção', 'REC', 'A entrada do carro e o relato do cliente, organizados desde a chegada.'],
  ['Financeiro', 'FIN', 'Orçamento, aprovação, cotação de peças e pagamento, com os números à vista.'],
  ['Equipe', 'PES', 'As pessoas da oficina, cada uma com seu acesso ao seu setor.'],
  ['Gestão', 'GES', 'A oficina inteira numa tela: carros por etapa, gargalos e dinheiro — com o agente apontando onde travou.'],
];

type Screen = {
  title: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  crop?: boolean;
  heading: string;
  text: string;
};

const SCREENS: Screen[] = [
  {
    title: 'Gestão — a oficina numa tela',
    src: TELA_GESTAO,
    alt: 'Tela de Gestão da OficIA com dados de teste: carros no pátio, travados, valores a receber e vencidos, ticket médio, aprovação de orçamento, entregas, equipe com login e o agente GES',
    width: 780,
    height: 1688,
    heading: 'Gestão: a oficina numa tela',
    text: 'Carros no pátio, travados, a receber, vencido, ticket médio e aprovação de orçamento. Embaixo, o GES: pergunte “como está a oficina hoje?” e ele aponta o gargalo com os números do sistema. Você aprova antes de qualquer mudança.',
  },
  {
    title: 'Diagnóstico visual para o cliente',
    src: TELA_DIAGNOSTICO,
    alt: 'Tela de diagnóstico visual com dados de teste: defeito de freio explicado em linguagem simples para o cliente aprovar, com a peça do freio para girar e desmontar',
    width: 390,
    height: 1200,
    heading: 'Diagnóstico visual para o cliente aprovar',
    text: 'O defeito explicado em linguagem simples, com a peça do sistema diagnosticado girando e abrindo peça por peça. Cliente que entende o defeito aprova o orçamento com confiança.',
  },
  {
    title: 'Cotação de peças com o fornecedor',
    src: TELA_COTACAO,
    alt: 'Tela de cotação de peças com dados de teste: fornecedor responde disponibilidade, preço, prazo, marca e código de cada peça, taxa de entrega e validade da proposta',
    width: 390,
    height: 1500,
    crop: true,
    heading: 'Cotação de peças com o fornecedor',
    text: 'Do orçamento, a oficina dispara um link por fornecedor. Ele responde preço, prazo, disponibilidade, marca e código vendo só a peça e o veículo — nunca o cliente. As respostas voltam lado a lado para a oficina comparar.',
  },
];

const CSS = `
.vst { --bg:#03130b; --panel:#08241a; --panel2:#0a2e20; --line:rgba(52,230,150,.22); --line2:rgba(52,230,150,.45); --green:#2ee68c; --text:#eafff3; --muted:#a9cbb6; --amber:#ffd23f; --amberText:#2a1e00; background:radial-gradient(900px 480px at 85% -120px, rgba(46,230,140,.16), transparent 60%), radial-gradient(700px 420px at -160px 38%, rgba(14,159,92,.12), transparent 60%), var(--bg); color:var(--text); font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; line-height:1.55; min-height:100vh; overflow-x:hidden; }
.vst * { box-sizing:border-box; }
.vst img,.vst video { max-width:100%; display:block; }
.vst-banner { position:sticky; top:0; z-index:50; background:var(--amber); color:var(--amberText); text-align:center; font-weight:800; font-size:.92rem; line-height:1.35; padding:10px 14px; }
.vst-wrap { width:min(1080px,100% - 40px); margin:0 auto; }
.vst-hero { padding:34px 0 8px; }
.vst-hero-grid { display:grid; gap:28px; align-items:center; }
.vst-logo { width:min(300px,68vw); height:auto; border-radius:18px; border:1px solid var(--line); }
.vst-hero h1 { font-size:clamp(2rem,7.5vw,3.4rem); line-height:1.05; font-weight:900; margin:22px 0 12px; }
.vst-accent { color:var(--green); }
.vst-lede { font-size:1.12rem; color:var(--muted); margin:0 0 18px; max-width:34rem; }
.vst-lede strong,.vst-points strong { color:var(--text); }
.vst-points { list-style:none; margin:0 0 24px; padding:0; display:grid; gap:10px; color:var(--muted); }
.vst-points li { display:flex; gap:10px; align-items:flex-start; }
.vst-points li::before { content:""; flex:0 0 auto; width:9px; height:9px; margin-top:9px; border-radius:50%; background:var(--green); box-shadow:0 0 10px rgba(46,230,140,.8); }
.vst-btn { display:inline-flex; align-items:center; justify-content:center; min-height:52px; padding:13px 24px; border-radius:999px; font-weight:800; font-size:1rem; text-decoration:none; border:1px solid transparent; }
.vst-btn-primary { background:var(--green); color:#03240f; }
.vst-btn-ghost { background:transparent; color:var(--green); border-color:var(--line2); }
.vst-ctas { display:flex; flex-wrap:wrap; gap:12px; }
.vst-video-shell { position:relative; width:min(400px,100%); margin:0 auto; border-radius:24px; overflow:hidden; border:1px solid var(--line2); background:#000; box-shadow:0 24px 60px rgba(0,0,0,.55); }
.vst-video-shell video { width:100%; aspect-ratio:9/16; object-fit:cover; background:#000; }
.vst-play { position:absolute; inset:0; width:100%; border:0; background:linear-gradient(180deg,transparent 55%,rgba(0,0,0,.45)); display:flex; align-items:flex-end; justify-content:center; padding-bottom:34px; min-height:44px; cursor:pointer; }
.vst-disc { width:76px; height:76px; border-radius:50%; background:var(--green); color:#03240f; display:grid; place-items:center; font-size:1.7rem; padding-left:5px; }
.vst-play-label { position:absolute; bottom:8px; left:0; right:0; text-align:center; color:#fff; font-weight:700; font-size:.9rem; text-shadow:0 1px 6px rgba(0,0,0,.8); }
.vst-caption { text-align:center; color:var(--muted); font-size:.95rem; margin:14px auto 0; max-width:400px; }
.vst section { padding:52px 0 4px; }
.vst-head { max-width:44rem; }
.vst-head h2 { font-size:clamp(1.6rem,5.5vw,2.3rem); font-weight:900; line-height:1.12; margin:0 0 10px; }
.vst-head p { color:var(--muted); font-size:1.05rem; margin:0; }
.vst-head strong { color:var(--text); }
.vst-flow { list-style:none; margin:30px 0 0; padding:0; position:relative; max-width:720px; }
.vst-flow::before { content:""; position:absolute; left:21px; top:14px; bottom:14px; width:2px; background:linear-gradient(180deg,var(--green),rgba(46,230,140,.15)); }
.vst-flow li { position:relative; display:flex; gap:18px; padding:0 0 22px; }
.vst-num { flex:0 0 auto; width:44px; height:44px; border-radius:50%; background:var(--panel2); border:1px solid var(--line2); color:var(--green); font-weight:900; display:grid; place-items:center; position:relative; z-index:1; }
.vst-flow h3 { margin:7px 0 3px; font-size:1.12rem; font-weight:800; }
.vst-flow p { margin:0; color:var(--muted); }
.vst-note { margin:22px 0 0; max-width:720px; background:var(--panel); border:1px solid var(--line); border-radius:18px; padding:16px 18px; color:var(--muted); }
.vst-note strong { color:var(--text); }
.vst-sectors { display:grid; gap:14px; margin-top:30px; }
.vst-sector { background:var(--panel); border:1px solid var(--line); border-radius:18px; padding:20px; }
.vst-sector-top { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:8px; }
.vst-sector h3 { margin:0; font-size:1.2rem; font-weight:800; }
.vst-chip { flex:0 0 auto; font-weight:900; letter-spacing:.06em; color:#03240f; background:var(--green); border-radius:999px; padding:4px 13px; font-size:.88rem; }
.vst-sector p { margin:0; color:var(--muted); }
.vst-rule { margin-top:18px; background:linear-gradient(135deg,var(--panel2),var(--panel)); border:1px solid var(--line2); border-radius:18px; padding:22px; }
.vst-rule h3 { margin:0 0 8px; font-size:1.25rem; font-weight:900; }
.vst-rule p { margin:0 0 16px; color:var(--muted); }
.vst-rule strong { color:var(--text); }
.vst-decision { display:flex; flex-wrap:wrap; gap:10px; }
.vst-decision span { border:1px solid var(--line2); border-radius:999px; padding:9px 18px; font-weight:800; background:rgba(46,230,140,.07); }
.vst-screens { display:grid; gap:26px; margin-top:30px; }
.vst-screen { margin:0; }
.vst-shot { position:relative; border-radius:18px; overflow:hidden; border:1px solid var(--line); background:#000; }
.vst-shot button { display:block; width:100%; padding:0; border:0; background:none; min-height:44px; cursor:pointer; }
.vst-shot img { width:100%; height:auto; }
.vst-shot img.vst-crop { aspect-ratio:39/97; object-fit:cover; object-position:top; }
.vst-tag { position:absolute; top:12px; left:12px; background:var(--amber); color:var(--amberText); font-weight:800; font-size:.8rem; border-radius:999px; padding:5px 12px; pointer-events:none; }
.vst-zoom-hint { position:absolute; bottom:12px; right:12px; background:rgba(0,0,0,.72); color:#fff; font-weight:700; font-size:.82rem; border-radius:999px; padding:6px 13px; pointer-events:none; }
.vst-screen figcaption { padding:16px 2px 0; }
.vst-screen figcaption h3 { margin:0 0 5px; font-size:1.18rem; font-weight:800; }
.vst-screen figcaption p { margin:0; color:var(--muted); }
.vst-screens-note { margin-top:24px; color:var(--muted); max-width:44rem; }
.vst-screens-note strong { color:var(--text); }
.vst-status { margin-top:30px; border:1px solid rgba(255,210,63,.45); background:rgba(255,210,63,.06); border-radius:18px; padding:22px; }
.vst-status h3 { margin:0 0 10px; font-size:1.25rem; font-weight:900; }
.vst-status ul { margin:0; padding-left:20px; color:var(--muted); display:grid; gap:7px; }
.vst-status strong { color:var(--text); }
.vst-course { margin-top:30px; background:linear-gradient(150deg,var(--panel2),var(--panel) 65%); border:1px solid var(--line2); border-radius:24px; padding:28px 24px; }
.vst-other { display:inline-block; font-weight:800; font-size:.85rem; letter-spacing:.04em; color:var(--green); border:1px solid var(--line2); border-radius:999px; padding:5px 14px; margin-bottom:16px; }
.vst-course h2 { margin:0 0 10px; font-size:clamp(1.55rem,5.5vw,2.15rem); font-weight:900; line-height:1.14; }
.vst-course p { color:var(--muted); font-size:1.05rem; margin:0 0 22px; max-width:40rem; }
.vst-course strong { color:var(--text); }
.vst-fine { margin:18px 0 0 !important; font-size:.92rem !important; }
.vst footer { margin-top:56px; border-top:1px solid var(--line); padding:26px 0 40px; color:var(--muted); font-size:.95rem; text-align:center; }
.vst footer strong { color:var(--text); letter-spacing:.05em; }
.vst-lightbox { position:fixed; inset:0; z-index:100; background:#010a05; display:flex; flex-direction:column; padding:16px; }
.vst-lb-bar { display:flex; align-items:center; justify-content:space-between; gap:14px; width:min(560px,100%); margin:0 auto 12px; }
.vst-lb-title { font-weight:800; }
.vst-lb-tag { color:var(--amber); font-weight:700; font-size:.85rem; }
.vst-lb-close { flex:0 0 auto; width:48px; height:48px; border-radius:50%; border:1px solid var(--line2); background:var(--panel2); color:var(--text); font-size:1.25rem; cursor:pointer; }
.vst-lb-scroll { overflow-y:auto; }
.vst-lb-scroll img { width:min(560px,100%); margin:0 auto; border-radius:14px; }
@media (min-width:860px) { .vst-hero{padding-top:52px} .vst-hero-grid{grid-template-columns:1.15fr .85fr;gap:48px} .vst-sectors{grid-template-columns:repeat(2,1fr)} .vst-sector:last-child{grid-column:span 2} .vst-screens{grid-template-columns:repeat(3,1fr);align-items:start} .vst-course{padding:40px} }
`;

export default function OficiaVisitacao() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [open, setOpen] = useState<Screen | null>(null);

  async function playVideo() {
    const video = videoRef.current;
    if (!video || loadingVideo) return;
    try {
      if (!video.src) {
        setLoadingVideo(true);
        const mod = await import('./oficiaVisitacaoVideo');
        video.src = mod.VIDEO_INTRODUTORIO;
      }
      await video.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    } finally {
      setLoadingVideo(false);
    }
  }

  return (
    <div className="vst">
      <style>{CSS}</style>
      <div className="vst-banner">
        OficIA gestora · teste grátis de 7 dias aberto para oficinas · sem cartão
      </div>
      <main className="vst-wrap">
        <header className="vst-hero">
          <div className="vst-hero-grid">
            <div>
              <img
                className="vst-logo"
                src={LOGO_OFICIA}
                alt="Logo da OficIA: engrenagem e perfil humano com circuitos em verde, com o nome OficIA e o lema auxiliar operacional inteligente para oficinas"
                width={945}
                height={962}
              />
              <h1>
                O carro voltou.
                <br />
                <span className="vst-accent">Culpa do mecânico?</span>
              </h1>
              <p className="vst-lede">
                Nem sempre. Muitas vezes é o processo que falhou no caminho: diagnóstico sem
                registro, orçamento que o cliente não entendeu, peça que ninguém cotou. A{' '}
                <strong>OficIA gestora</strong>, da <strong>HENIZA</strong>, está sendo construída
                para organizar esse caminho inteiro — da recepção à entrega.
              </p>
              <ul className="vst-points">
                <li>
                  <span>
                    <strong>Um fluxo só para o carro</strong>, etapa por etapa, sem pular nenhuma
                    sem registro.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>Cada setor vê só o que lhe interessa</strong>: Oficina, Recepção,
                    Financeiro, Equipe e Gestão.
                  </span>
                </li>
                <li>
                  <span>
                    <strong>Agentes que sugerem, pessoa que decide.</strong> Nada é enviado, cobrado
                    ou aprovado sozinho.
                  </span>
                </li>
              </ul>
              <div className="vst-ctas">
                <a className="vst-btn vst-btn-primary" href="#telas">
                  Ver as telas
                </a>
                <a className="vst-btn vst-btn-ghost" href="#fluxo">
                  Como o carro anda
                </a>
              </div>
            </div>
            <div>
              <div className="vst-video-shell">
                <video
                  ref={videoRef}
                  poster={CAPA_VIDEO}
                  preload="none"
                  playsInline
                  controls={playing}
                  aria-label="Vídeo introdutório da OficIA gestora: o carro voltou, culpa do mecânico?"
                  onEnded={() => setPlaying(false)}
                />
                {!playing && (
                  <button
                    className="vst-play"
                    type="button"
                    onClick={playVideo}
                    aria-label="Assistir ao vídeo introdutório da OficIA gestora"
                  >
                    <span className="vst-disc" aria-hidden="true">
                      ▶
                    </span>
                    <span className="vst-play-label">
                      {loadingVideo ? 'Carregando o vídeo…' : 'Assistir ao vídeo introdutório'}
                    </span>
                  </button>
                )}
              </div>
              <p className="vst-caption">
                Vídeo introdutório da OficIA gestora, em prova. Toque para assistir com
                som.
              </p>
            </div>
          </div>
        </header>

        <section id="fluxo" aria-labelledby="vst-fluxo-titulo">
          <div className="vst-head">
            <h2 id="vst-fluxo-titulo">O caminho do carro, sem etapa pulada</h2>
            <p>
              Setor não é etapa. O carro anda por um fluxo explícito, e{' '}
              <strong>nenhuma etapa é pulada sem registro</strong>. É assim que a oficina sabe onde
              cada carro está — e por que ele voltou, se voltar.
            </p>
          </div>
          <ol className="vst-flow">
            {FLOW.map(([title, text], i) => (
              <li key={title}>
                <span className="vst-num" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="vst-note">
            Quando o carro volta, a pergunta muda: em vez de <strong>“culpa de quem?”</strong>, a
            oficina abre o histórico e vê <strong>em que etapa o processo falhou</strong>.
          </p>
        </section>

        <section aria-labelledby="vst-setores-titulo">
          <div className="vst-head">
            <h2 id="vst-setores-titulo">Cinco setores, cinco agentes</h2>
            <p>
              Cada setor enxerga só o que lhe interessa e tem o seu agente. O agente lê o contexto
              do setor, sugere — e para aí.
            </p>
          </div>
          <div className="vst-sectors">
            {SECTORS.map(([name, agent, text]) => (
              <article className="vst-sector" key={agent}>
                <div className="vst-sector-top">
                  <h3>{name}</h3>
                  <span className="vst-chip">{agent}</span>
                </div>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <div className="vst-rule">
            <h3>Agente sugere. Pessoa decide.</h3>
            <p>
              OFI, REC, FIN, PES e GES <strong>nunca enviam, cobram ou aprovam sozinhos</strong>.
              Toda sugestão volta para uma pessoa, que responde de um destes três jeitos:
            </p>
            <div className="vst-decision" aria-label="As três respostas possíveis a uma sugestão do agente">
              <span>Aprovar</span>
              <span>Ajustar</span>
              <span>Recusar</span>
            </div>
          </div>
        </section>

        <section id="telas" aria-labelledby="vst-telas-titulo">
          <div className="vst-head">
            <h2 id="vst-telas-titulo">Telas reais do sistema em prova</h2>
            <p>
              Estas são telas do sistema em prova, com <strong>dados de teste</strong>. Toque
              numa tela para ampliar e ler com calma.
            </p>
          </div>
          <div className="vst-screens">
            {SCREENS.map((screen) => (
              <figure className="vst-screen" key={screen.title}>
                <div className="vst-shot">
                  <button
                    type="button"
                    onClick={() => setOpen(screen)}
                    aria-label={`Ampliar a tela: ${screen.title}`}
                  >
                    <img
                      className={screen.crop ? 'vst-crop' : undefined}
                      src={screen.src}
                      alt={screen.alt}
                      width={screen.width}
                      height={screen.height}
                      loading="lazy"
                    />
                  </button>
                  <span className="vst-tag">Dados de teste</span>
                  <span className="vst-zoom-hint">Toque para ampliar</span>
                </div>
                <figcaption>
                  <h3>{screen.heading}</h3>
                  <p>{screen.text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="vst-screens-note">
            Os valores que aparecem nas telas são{' '}
            <strong>dados de teste de orçamentos fictícios</strong> — não são preço da OficIA
            gestora. O modelo é <strong>sem mensalidade: 2% só da OS aprovada, paga e
            entregue</strong>, com extrato transparente e teto mensal por porte (valor do
            piloto a definir).
          </p>
          <div className="vst-status">
            <h3>Onde a OficIA gestora está, sem rodeio</h3>
            <ul>
              <li>
                <strong>Teste grátis de 7 dias aberto.</strong> Qualquer oficina pode se
                cadastrar em oficia.heniza.com e usar a gestora por 7 dias, sem cartão e
                sem cobrança automática.
              </li>
              <li>
                <strong>Durante o teste os 2% não são cobrados.</strong> Depois, continua sem
                mensalidade: 2% só da OS aprovada, paga e entregue, pelo extrato — sem
                apagar seus dados.
              </li>
              <li>
                <strong>Modelo:</strong> sem mensalidade, 2% só da OS aprovada, paga e
                entregue, extrato transparente e teto mensal por porte (valor do piloto a
                definir).
              </li>
              <li>As telas acima são reais do sistema em prova, rodando com dados de teste.</li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="vst-curso-titulo">
          <div className="vst-course">
            <span className="vst-other">OUTRO PRODUTO · HENIZA EDUCA</span>
            <h2 id="vst-curso-titulo">Quer aprender o método agora? Isso é o curso OficIA.</h2>
            <p>
              A gestora está em teste grátis aberto para oficinas, e o{' '}
              <strong>curso OficIA da HENIZA EDUCA</strong> já existe — é um produto diferente:
              formação para quem trabalha e gere oficina, no mesmo padrão de processo que você viu
              nesta visitação. Comece pela introdução gratuita, sem cadastro para ler.
            </p>
            <div className="vst-ctas">
              <a
                className="vst-btn vst-btn-primary"
                href="https://educa.heniza.com/introducoes"
                target="_blank"
                rel="noopener"
              >
                Ler a introdução gratuita do curso
              </a>
              <a
                className="vst-btn vst-btn-ghost"
                href="https://educa.heniza.com/turma-fundadora"
                target="_blank"
                rel="noopener"
              >
                Conhecer a Turma Fundadora do curso
              </a>
            </div>
            <p className="vst-fine">
              Introdução gratuita e Turma Fundadora são do <strong>curso</strong> OficIA, não da
              gestora. A OficIA gestora tem teste grátis de 7 dias aberto em oficia.heniza.com.
            </p>
          </div>
        </section>

        <footer>
          <strong>HENIZA</strong> — fala-se “eniza” · OficIA gestora · teste grátis de 7
          dias aberto para oficinas, sem cartão
        </footer>
      </main>

      {open && (
        <div className="vst-lightbox" role="dialog" aria-modal="true" aria-label={open.title}>
          <div className="vst-lb-bar">
            <div>
              <div className="vst-lb-title">{open.title}</div>
              <div className="vst-lb-tag">Tela do sistema em prova · dados de teste</div>
            </div>
            <button
              className="vst-lb-close"
              type="button"
              onClick={() => setOpen(null)}
              aria-label="Fechar tela ampliada"
            >
              ✕
            </button>
          </div>
          <div className="vst-lb-scroll">
            <img src={open.src} alt={open.alt} />
          </div>
        </div>
      )}
    </div>
  );
}
