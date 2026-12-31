import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import {
  answerEscolaQuiz,
  completeEscolaLesson,
  adminUpdateCourse,
  fetchEscola,
  formatProofAccuracy,
  type EscolaLesson,
  type EscolaProgressItem,
  type EscolaStats,
  type EscolaStudent,
  type EscolaTrack,
  type CourseCertificate,
  type ExamAttempt,
  type EscolaPracticeItem,
  type FreeCourse,
} from '../services/platform';
import { ApostilaButton, CertificateActions, CourseIllustration, ExamPanel, InteractiveDiagram } from './CourseExperience';
import { SchematicDiagram } from './CourseSchematic';
import { MusicSectionLab } from './MusicEarLab';
import { StringSectionLab } from './StringLab';
import { PianoSectionLab } from './PianoLab';
import { ViolaSectionLab } from './ViolaLab';
import { Lesson3DPanel, lesson3DModel } from './Lesson3D';
import { isCourseRebuilding, REBUILDING_LABEL, REBUILDING_NOTE } from '../../api/_lib/courseStatus';
import { SanteFinanceSimulator, SantePracticePanel, SanteSourcesBox } from './SanteP0';
import { fieldCls } from './WorkshopFormFields';
import OficIAAssistant from './OficIAAssistant';
import { CargoTrackPicker, InitialDiagnostic, LessonAudio, PracticeEvidence, SpacedReview, TRACK_SECTIONS, loadCargoTrack, scheduleReview, type CargoTrack } from './EducaLearningCycle';
import HenizaConnectedBackground from './HenizaConnectedBackground';

/**
 * HENIZA EDUCA — AVA da filha de formação da Holding (educa.heniza.com).
 * Login próprio do AVA com o mesmo e-mail/senha do usuário da oficina;
 * sessão guardada só neste endereço. O material complementar de casos
 * só mostra caso real fechado e anonimizado (mínimo de 3 parecidos);
 * os casos dentro das lições são exemplos ilustrativos de bancada.
 */

const AVA_TOKEN_KEY = 'universidade_ava_token';
const AVA_TOKEN_EXP_KEY = 'universidade_ava_token_exp';
const AVA_USER_KEY = 'universidade_ava_user';
const STEP_LABELS = ['Sintoma', 'Teste', 'Prova', 'Causa'];

/** Trilhas do AVA logado, na mesma ordem e nomes da entrada da EDUCA.
 *  Só agrupa a lista com cabeçalho: não muda acesso nem ordem dentro
 *  da trilha. Curso fora do mapa cai em "Outros cursos", nunca some. */
const COURSE_TRAILS: { label: string; color: string; ids: string[] }[] = [
  { label: 'Tech · Oficina e IA', color: '#00FF66', ids: ['diagnostico-automotivo-essencial', 'mecanica-eletrica-oficia', 'gestao-operacao-oficia', 'ia-tech-comecando-sem-mito', 'ia-tech-do-prompt-ao-projeto', 'ia-tech-arquitetura-e-governanca'] },
  { label: 'Cult · Música, Teoria e instrumentos', color: '#E879F9', ids: ['musica-cult-da-ideia-ao-lancamento', 'teoria-musical-cult-do-som-ao-arranjo', 'violao-cult-da-madeira-ao-som', 'cavaquinho-cult-da-madeira-a-roda', 'piano-cult-da-madeira-ao-som', 'viola-caipira-cult-da-madeira-ao-som'] },
  { label: 'Art · Pintura, Fotografia, Bordado e Crochê', color: '#FB923C', ids: ['pintura-art-do-olhar-a-obra', 'fotografia-art-do-olhar-ao-portfolio', 'bordado-art-do-risco-a-peca', 'croche-art-do-fio-a-peca'] },
  { label: 'SANTÉ · Gestão de clínicas de estética', color: '#2DD4BF', ids: ['gestao-clinicas-estetica-sante-do-portao-ao-lixo'] },
];
const trailIndexOf = (courseId: string) => {
  const i = COURSE_TRAILS.findIndex((t) => t.ids.includes(courseId));
  return i === -1 ? COURSE_TRAILS.length : i;
};

type AvaUser = { name?: string; email?: string; workshopName?: string; sector?: string };

function getAvaToken(): string | null {
  try {
    const t = localStorage.getItem(AVA_TOKEN_KEY);
    const exp = Number(localStorage.getItem(AVA_TOKEN_EXP_KEY) || 0);
    if (!t || !exp || Date.now() > exp) {
      clearAvaSession();
      return null;
    }
    return t;
  } catch {
    return null;
  }
}

function clearAvaSession() {
  try {
    localStorage.removeItem(AVA_TOKEN_KEY);
    localStorage.removeItem(AVA_TOKEN_EXP_KEY);
    localStorage.removeItem(AVA_USER_KEY);
  } catch {
    /* */
  }
}

export const formatHours = (h: number) =>
  `${String(Math.round(h * 10) / 10).replace('.', ',').replace(',0', '')}h`;

/** Guias rápidos de bancada do curso OficIA (material de referência vivo,
 * fora da carga horária e das avaliações): sensores do motor e luzes do
 * painel, com as artes realistas HENIZA. Pedido do Tael em 2026-12-23. */
const GUIAS_OFICIA: { title: string; img: string; alt: string; rows: [string, string, string][] }[] = [
  {
    title: 'Sensores do motor e suas falhas',
    img: '/cursos/guias/sensores-motor.svg',
    alt: 'Guia HENIZA dos 9 sensores do motor com foto realista, sintoma e medição de cada um',
    rows: [
      ['O2 · Sonda lambda', 'Consumo alto, mistura errada', 'Medir: oscilação ~0,1–0,9 V no scanner'],
      ['MAP · Pressão do coletor', 'Lenta irregular, perda de força', 'Medir: vácuo + tensão variando'],
      ['CKP · Rotação do virabrequim', 'Não pega, morre quente', 'Medir: sinal/osciloscópio, não só resistência'],
      ['ECT · Temperatura do motor', 'Partida difícil, ventoinha louca', 'Medir: resistência × temperatura real'],
      ['MAF · Fluxo de ar', 'Engasgo, perda de potência', 'Medir: g/s no scanner + conector'],
      ['KS · Detonação', 'Grilo, avanço cortado', 'Conferir: torque, combustível, sinal'],
      ['TPS · Posição da borboleta', 'Falha ao acelerar', 'Medir: varredura sem buracos'],
      ['ÓLEO · Pressão do óleo', 'Luz acesa no painel', 'Provar: manômetro antes de condenar'],
      ['VSS · Velocidade', 'Velocímetro/câmbio errando', 'Medir: pulsos do sinal'],
    ],
  },
  {
    title: 'Luz da injeção: o sensor avisa, a ECU decide',
    img: '/cursos/guias/diagrama-ecu.svg',
    alt: 'Diagrama HENIZA: sensores realistas mandam sinal para a ECU, que acende a luz da injeção',
    rows: [
      ['Código de falha', 'Aponta o caminho do teste', 'Não condena a peça: meça antes de trocar'],
    ],
  },
  {
    title: 'Luzes do painel e o que fazer',
    img: '/cursos/guias/luzes-painel.svg',
    alt: 'Guia HENIZA das luzes do painel com o que fazer em cada uma',
    rows: [
      ['INJ · Injeção/motor', 'Piscando: reduza e pare', 'Fixa: escaneie logo, não ignore'],
      ['ABS', 'Freio comum funciona, sem ABS', 'Cuidado e oficina'],
      ['BAT · Bateria/carga', 'Alternador não carrega', 'Desligue acessórios, oficina já'],
      ['ÓLEO · Pressão do óleo', 'PARE e desligue', 'Confira o nível. Não rode assim'],
      ['TEMP · Temperatura', 'Superaqueceu: pare e desligue', 'Não abra a tampa quente'],
      ['AIR · Airbag', 'Pode não abrir na batida', 'Oficina o quanto antes'],
      ['DIR · Direção assistida', 'Volante pesado', 'Reduza a velocidade e procure oficina'],
      ['PNEU · Pressão dos pneus', 'Calibre os 4', 'Confira se há furo ou vazamento'],
      ['REV · Revisão', 'Manutenção vencida', 'Agende — não deixe acumular'],
    ],
  },
  {
    title: 'Diagnóstico por barulho: suspensão e direção',
    img: '/cursos/guias/barulho-suspensao.svg',
    alt: 'Guia HENIZA: 9 peças de suspensão e direção, o barulho de cada uma e a prova antes de condenar',
    rows: [
      ['Bieleta', 'Toc-toc seco em ondulação', 'Prova: folga na articulação, roda suspensa'],
      ['Buchas da estabilizadora', 'Rangido / estalo seco', 'Prova: trinca e movimento da barra'],
      ['Pivô da bandeja', 'Cloc em manobra e buraco', 'Prova: folga com alavanca + coifa'],
      ['Buchas da bandeja', 'Batida surda ao frear/arrancar', 'Prova: trinca e deslocamento com alavanca'],
      ['Bandeja (conjunto)', 'Batida + carro puxando', 'Prova: buchas e pivô medidos, não chute'],
      ['Terminal de direção', 'Toc ao virar, folga no volante', 'Prova: balançar roda 3-9h, folga no terminal'],
      ['Barra axial', 'Toc dentro da coifa', 'Prova: folga axial com coifa afastada'],
      ['Caixa de direção', 'Cloc ao esterçar, folga no centro', 'Prova: folga entrada/saída + vazamento'],
      ['Coxim do amortecedor', 'Estalo virando parado', 'Prova: rolamento travando, mola salta'],
    ],
  },
];

function GuiasRapidosOficia() {
  return (
    <div className="rounded-xl border border-tech-borda bg-tech-cartao/60 p-3.5">
      <p className="text-sm font-black text-white">📌 Guias rápidos de bancada</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        Material de referência para consultar no serviço — não entra na carga horária nem nas avaliações.
        Vermelha = pare. Amarela = atenção. Prova antes de condenar peça.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {GUIAS_OFICIA.map((g) => (
          <details key={g.title} className="overflow-hidden rounded-xl border border-tech-borda bg-black/30">
            <summary className="cursor-pointer list-none">
              <img src={g.img} alt={g.alt} loading="lazy" className="aspect-[4/5] w-full object-cover object-top" />
              <span className="block px-3 py-2 text-xs font-black text-tech-destaque">{g.title} · tocar para abrir</span>
            </summary>
            <div className="space-y-2 px-3 pb-3">
              {g.rows.map(([a, b, c]) => (
                <p key={a} className="text-xs leading-relaxed text-slate-200">
                  <strong className="text-white">{a}</strong> — {b}. <span className="text-tech-destaque">{c}</span>
                </p>
              ))}
              <a href={g.img} target="_blank" rel="noreferrer" className="inline-block text-xs font-black text-tech-destaque underline">
                Abrir arte em tamanho cheio
              </a>
            </div>
          </details>
        ))}
      </div>
      <BancoBarulhos />
    </div>
  );
}

/** Banco de Barulhos HENIZA: 21 peças, som ilustrativo sintetizado no
 * navegador (ilustração didática, NÃO é gravação real) + quando aparece,
 * causa barata primeiro e prova antes de condenar. Pedido do Tael 2026-12-23. */
const BARULHOS: { id: string; peca: string; som: string; quando: string; barata: string; prova: string; urgencia: string; tipo: string }[] = [
  { id: "rolamento-roda", peca: "Rolamento de roda", som: "Ronco/zumbido contínuo que sobe com a velocidade", quando: "Andando reto; muda em curva (piora no lado carregado)", barata: "Pneu escalonado, pedra/escudo do freio", prova: "Curva leve p/ cada lado; roda no ar girar e ouvir/sentir aspereza; comparar lados", urgencia: "Alta se ronco forte/folga", tipo: "ronco" },
  { id: "correia-acessorios", peca: "Correia de acessórios", som: "Chiado agudo/guicho", quando: "Partida a frio, ao ligar ar, farol ou esterçar até o batente", barata: "Correia ressecada/vitrificada, sujeira, desalinhamento", prova: "Névoa de água: se cala segundos é borracha-polia; inspeção trincas/brilho", urgencia: "Média", tipo: "chiado" },
  { id: "tensor-polias", peca: "Tensor e polias", som: "Grilo ritmado, batuque ou zumbido constante", quando: "Marcha lenta/acelerada; tensor oscila, rolamento é constante", barata: "Tensor fraco, rolamento de rolete seco", prova: "Estetoscópio mecânico; sem correia girar cada polia na mão (motor desligado)", urgencia: "Média/alta", tipo: "grilo" },
  { id: "bomba-agua", peca: "Bomba d'água", som: "Zumbido/ronco metálico, às vezes chiado", quando: "Segue rotação do motor; pode vazar", barata: "Correia/tensor confundem; vazamento pequeno", prova: "Marcas de fluido sob polia, folga no eixo, estetoscópio; nível do reservatório", urgencia: "Alta (superaquecimento)", tipo: "zumbido" },
  { id: "homocinetica", peca: "Junta homocinética fixa", som: "Tec-tec/clec-clec ritmado", quando: "Curva fechada acelerando, manobra; some reto", barata: "Coifa rasgada sem graxa é causa-raiz comum", prova: "Círculo fechado/reverse com volante no batente, cada lado; inspecionar coifa", urgencia: "Média/alta", tipo: "tectec" },
  { id: "pivo-bandeja", peca: "Pivô / bandeja", som: "Batida seca/estalo forte", quando: "Buraco, lombada, manobra, frenagem", barata: "Bucha de bandeja, terminal de direção", prova: "Roda no ar: folga 12-6h pivô/rolamento, 9-3h direção; alavanca com cuidado", urgencia: "Alta (segurança)", tipo: "batida" },
  { id: "amortecedor", peca: "Amortecedor/coxim", som: "Pancada surda, fim de curso", quando: "Depressão/desnível; coxim bate em cima", barata: "Batente esfarelado, coxim, mola", prova: "Empurrar canto e soltar: oscilar >1 vez condena; vazamento no corpo", urgencia: "Média", tipo: "pancada" },
  { id: "bieleta-buchas", peca: "Bieleta / buchas estabilizadora", som: "Toc-toc rápido, rangido cama velha", quando: "Paralelepípedo 20-40km/h, lombada", barata: "Bucha ressecada (mais barata que bieleta)", prova: "Sacudir bieleta, inspeção coifas/buchas; isolar um lado", urgencia: "Média", tipo: "toctoc" },
  { id: "freio-pastilha", peca: "Pastilha (indicador desgaste)", som: "Chiado fino e constante ao frear leve", quando: "Só freando", barata: "Ferrugem superficial após chuva (some), sujeira", prova: "Medir espessura da pastilha; olhar indicador; disco riscado", urgencia: "Agendar logo", tipo: "chiadofino" },
  { id: "freio-metal", peca: "Freio metal-metal", som: "Raspagem/groaning metálico", quando: "Freando, piora", barata: "Pedra presa, escudo empenado", prova: "Inspeção visual pastilha/disco imediata; não rodar", urgencia: "Pare / urgente", tipo: "raspagem" },
  { id: "bronzina-motor", peca: "Bronzina biela/mancal", som: "Batida grave surda no ritmo da rotação", quando: "Sob carga, quente, luz óleo pode acender", barata: "Acessório batendo imita; óleo baixo", prova: "Pressão de óleo com manômetro; retirar correia acessórios isola; não acelerar", urgencia: "Pare / urgente", tipo: "batidagrave" },
  { id: "tucho", peca: "Tucho/comando válvulas", som: "Tique-taque rápido de cima", quando: "Frio, some quente; segue rotação", barata: "Óleo baixo/velho, injetor, vazamento escapamento", prova: "Nível/viscosidade óleo, estetoscópio na tampa, pressão óleo", urgencia: "Média", tipo: "tiquetaque" },
  { id: "escapamento", peca: "Escapamento/coletor", som: "Puf-puf/tic, ronco, chocalho defletor", quando: "Acelerando, frio; chocalho em lenta", barata: "Defletor solto, coxim escapamento", prova: "Inspeção junta/flexível, fumaça/fuligem, apertar defletor", urgencia: "Baixa/média", tipo: "puf" },
  { id: "alternador", peca: "Alternador (rolamento/polia roda-livre)", som: "Zumbido/uivo, chiado partida, chocalho ao desligar", quando: "Segue rotação; cresce com carga elétrica", barata: "Correia/tensor", prova: "Ligar farol/desembaçador: se cresce, alternador; medir carga 13,8-14,4V aprox.", urgencia: "Média/alta", tipo: "uivo" },
  { id: "motor-partida", peca: "Motor de partida/bateria", som: "Cliques rápidos ou um clique sem girar", quando: "Ao virar chave", barata: "Bateria fraca, terminal oxidado (mais barato)", prova: "Tensão bateria, limpar terminais, teste queda tensão", urgencia: "Média", tipo: "clique" },
  { id: "cambio", peca: "Câmbio", som: "Ronco/uivo numa marcha, raspagem ao engatar", quando: "Numa marcha específica ou ao trocar", barata: "Óleo câmbio baixo/velho, embreagem", prova: "Nível/estado óleo, comparar marchas, ponto morto rolando", urgencia: "Média/alta", tipo: "uivo" },
  { id: "diferencial", peca: "Diferencial", som: "Uivo que sobe com velocidade, muda acelerar/desacelerar", quando: "Estrada, carga vs alívio", barata: "Pneu/rolamento roda confundem", prova: "Óleo diferencial, folga pinhão, teste carga/alívio", urgencia: "Média/alta", tipo: "uivo" },
  { id: "corrente-comando", peca: "Corrente de comando", som: "Matraca/chocalho na frente", quando: "Partida a frio, lenta", barata: "Tensor hidráulico, óleo baixo", prova: "Óleo/pressão, estetoscópio tampa frontal, histórico km", urgencia: "Alta", tipo: "matraca" },
  { id: "direcao-hidraulica", peca: "Direção hidráulica", som: "Gemido/uivo ao esterçar", quando: "Volante virando, pior no batente", barata: "Fluido baixo (causa barata), correia", prova: "Nível/cor fluido, vazamentos, não segurar no batente", urgencia: "Média", tipo: "gemido" },
  { id: "coxim-motor", peca: "Coxim motor/câmbio", som: "Tranco único ao arrancar/parar/trocar", quando: "Arrancada, ré, troca de marcha", barata: "Folga semieixo, escapamento batendo", prova: "Inspeção borracha rachada, motor balança excessivo ao acelerar freado", urgencia: "Média", tipo: "tranco" },
  { id: "embreagem", peca: "Embreagem (rolamento de encosto / platô)", som: "Rangido/chiado ao pisar no pedal; ronco que aparece ou some ao pisar", quando: "Pedal acionado, marcha lenta ou troca de marcha", barata: "Cabo de embreagem seco/desregulado, pedal e garfo sem lubrificação", prova: "Pisar e soltar em neutro ouvindo a mudança; conferir curso do pedal e cabo antes de abrir câmbio", urgencia: "Média", tipo: "rangido" },
];

let barulhoCtx: AudioContext | null = null;
let barulhoNodes: AudioNode[] = [];
function pararBarulho() {
  barulhoNodes.forEach((n) => { try { (n as OscillatorNode).stop?.(); } catch { /* já parou */ } try { n.disconnect(); } catch { /* ok */ } });
  barulhoNodes = [];
}
function tocarBarulho(tipo: string) {
  pararBarulho();
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  barulhoCtx = barulhoCtx || new AC();
  const ctx = barulhoCtx;
  void ctx.resume();
  const t0 = ctx.currentTime + 0.03;
  const master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  barulhoNodes.push(master);
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const ch = noiseBuf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const noise = (dur: number, type: BiquadFilterType, freq: number, q: number, gain: number, at = 0, freqEnd?: number) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t0 + at); f.Q.value = q;
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t0 + at + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0 + at);
    g.gain.linearRampToValueAtTime(gain, t0 + at + 0.05);
    g.gain.setValueAtTime(gain, t0 + at + Math.max(0.06, dur - 0.12));
    g.gain.linearRampToValueAtTime(0, t0 + at + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0 + at); src.stop(t0 + at + dur + 0.05);
    barulhoNodes.push(src, f, g);
  };
  const tone = (dur: number, f0: number, f1: number, gain: number, type: OscillatorType = 'sine', at = 0) => {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t0 + at);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + at + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0 + at);
    g.gain.linearRampToValueAtTime(gain, t0 + at + 0.04);
    g.gain.setValueAtTime(gain, t0 + at + Math.max(0.05, dur - 0.1));
    g.gain.linearRampToValueAtTime(0, t0 + at + dur);
    o.connect(g); g.connect(master); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
    barulhoNodes.push(o, g);
  };
  const pulsos = (n: number, intervalo: number, fn: (at: number) => void) => { for (let i = 0; i < n; i++) fn(i * intervalo); };
  switch (tipo) {
    case 'ronco': noise(2.4, 'lowpass', 220, 2, 0.5, 0, 420); tone(2.4, 90, 170, 0.22, 'sawtooth'); break;
    case 'chiado': tone(2.2, 2600, 3400, 0.1); noise(2.2, 'bandpass', 4200, 6, 0.16); break;
    case 'chiadofino': tone(2.4, 5200, 5000, 0.07); noise(2.4, 'bandpass', 6000, 8, 0.08); break;
    case 'grilo': pulsos(14, 0.16, (at) => tone(0.09, 3800, 4200, 0.12, 'sine', at)); break;
    case 'zumbido': tone(2.4, 320, 480, 0.16, 'sawtooth'); noise(2.4, 'bandpass', 900, 3, 0.14); break;
    case 'uivo': tone(2.6, 500, 1100, 0.14, 'sine'); tone(2.6, 1000, 2200, 0.05, 'sine'); break;
    case 'gemido': tone(2.4, 300, 620, 0.15, 'sawtooth'); noise(2.4, 'bandpass', 700, 4, 0.1); break;
    case 'tectec': pulsos(10, 0.24, (at) => { noise(0.05, 'highpass', 1800, 1, 0.4, at); tone(0.06, 700, 300, 0.18, 'square', at); }); break;
    case 'toctoc': pulsos(12, 0.2, (at) => { tone(0.09, 240, 120, 0.3, 'sine', at); noise(0.04, 'lowpass', 700, 1, 0.25, at); }); break;
    case 'tiquetaque': pulsos(20, 0.12, (at) => noise(0.03, 'highpass', 2600, 1, 0.3, at)); break;
    case 'matraca': pulsos(26, 0.09, (at) => noise(0.04, 'bandpass', 1500, 2, 0.32, at)); break;
    case 'clique': pulsos(9, 0.16, (at) => noise(0.03, 'highpass', 2200, 1, 0.4, at)); break;
    case 'batida': pulsos(4, 0.65, (at) => { tone(0.22, 150, 60, 0.5, 'sine', at); noise(0.08, 'lowpass', 500, 1, 0.4, at); }); break;
    case 'pancada': pulsos(3, 0.85, (at) => { tone(0.35, 110, 45, 0.55, 'sine', at); noise(0.15, 'lowpass', 350, 1, 0.35, at); }); break;
    case 'tranco': tone(0.4, 130, 50, 0.55, 'sine'); noise(0.12, 'lowpass', 450, 1, 0.4); tone(0.3, 100, 45, 0.4, 'sine', 1.1); break;
    case 'batidagrave': pulsos(9, 0.28, (at) => tone(0.18, 95, 55, 0.5, 'sine', at)); break;
    case 'raspagem': noise(2.4, 'bandpass', 1100, 1.2, 0.4, 0, 700); tone(2.4, 420, 300, 0.06, 'sawtooth'); break;
    case 'puf': pulsos(8, 0.3, (at) => noise(0.14, 'lowpass', 600, 1, 0.42, at)); tone(2.4, 80, 120, 0.14, 'sawtooth'); break;
    case 'rangido': tone(2.4, 850, 1350, 0.09, 'sawtooth'); tone(2.4, 2300, 3400, 0.05, 'sine'); noise(2.4, 'bandpass', 2600, 5, 0.12); tone(2.4, 140, 140, 0.12, 'sine'); break;
    default: noise(2, 'lowpass', 800, 1, 0.3);
  }
}

function BancoBarulhos() {
  const [tocando, setTocando] = useState<string | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const parar = useCallback(() => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    pararBarulho();
    setTocando(null);
  }, []);
  // Sair da tela/fechar o curso para o som: nada tocando órfão.
  useEffect(() => parar, [parar]);
  const tocar = (id: string, tipo: string) => {
    if (tocando === id) { parar(); return; }
    if (timerRef.current) window.clearTimeout(timerRef.current);
    tocarBarulho(tipo);
    setTocando(id);
    timerRef.current = window.setTimeout(() => {
      pararBarulho();
      setTocando((atual) => (atual === id ? null : atual));
    }, 2800);
  };
  return (
    <div className="mt-4 rounded-xl border border-tech-borda bg-black/30 p-3">
      <p className="text-xs font-black text-tech-destaque">🔊 Banco de Barulhos HENIZA — 21 peças</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">
        Toque na peça para ouvir e abrir o guia. <strong className="text-white">Som ilustrativo sintetizado — ilustração didática, não é gravação real.</strong>{' '}
        Barulho aponta suspeita; quem condena é a prova.
      </p>
      <div className="mt-2 space-y-1.5">
        {BARULHOS.map((b) => (
          <div key={b.id} className="overflow-hidden rounded-lg border border-tech-borda/70 bg-tech-cartao/50">
            <div className="flex items-center gap-2 px-2.5 py-2">
              <button
                type="button"
                onClick={() => tocar(b.id, b.tipo)}
                aria-label={`Ouvir som ilustrativo de ${b.peca}`}
                className="inline-flex min-h-[48px] min-w-[104px] shrink-0 items-center justify-center rounded-full bg-tech-destaque px-4 py-3 text-sm font-black text-black"
              >
                {tocando === b.id ? '⏸ Parar' : '▶ Ouvir'}
              </button>
              <button type="button" onClick={() => setAberto(aberto === b.id ? null : b.id)} className="min-h-[48px] min-w-0 flex-1 text-left">
                <span className="block truncate text-xs font-black text-white">{b.peca}</span>
                <span className="block truncate text-[11px] text-slate-400">{b.som}</span>
              </button>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${/pare|urgente|alta/i.test(b.urgencia) ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'}`}>
                {b.urgencia}
              </span>
            </div>
            {aberto === b.id && (
              <div className="space-y-1.5 px-3 pb-3 text-xs leading-relaxed text-slate-200">
                <p><strong className="text-white">Quando aparece:</strong> {b.quando}</p>
                <p><strong className="text-white">Causa barata primeiro:</strong> {b.barata}</p>
                <p><strong className="text-tech-destaque">Prova antes de condenar:</strong> {b.prova}</p>
                <p className="text-[11px] text-slate-400">Som ilustrativo sintetizado para treinar o ouvido — não é gravação real da peça.</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Conteúdo aprofundado da lição: quadros curtos de bancada. */
function DeepLesson({ lesson }: { lesson: FreeCourse['modules'][number]['lessons'][number] }) {
  const d = lesson.deep;
  if (!d) return null;
  const musica = lesson.id.startsWith('curso:musica-');
  const arte = ['curso:pintura-', 'curso:fotografia-', 'curso:bordado-', 'curso:croche-'].some((p) => lesson.id.startsWith(p));
  const sante = lesson.id.startsWith('curso:estetica-');
  const ia = lesson.id.startsWith('curso:ia-');
  const aluno = musica || arte || ia || sante || lesson.id.startsWith('curso:teoria-')
    || ['curso:violao-', 'curso:cavaco-', 'curso:piano-', 'curso:viola-'].some((p) => lesson.id.startsWith(p));
  const head = 'text-xs font-black uppercase tracking-wide text-tech-destaque';
  return (
    <div className="space-y-4">
      <div>
        <p className={head}>{aluno ? '🗣️ O aluno diz → o que significa' : '🗣️ O cliente diz → o que significa'}</p>
        <div className="mt-1.5 overflow-hidden rounded-lg border border-tech-borda">
          {d.symptoms.map(([client, tech], i) => (
            <div key={i} className="grid gap-1 border-b border-tech-borda/60 p-2.5 last:border-0 sm:grid-cols-2">
              <span className="text-slate-200">“{client}”</span>
              <span className="text-slate-400">→ {tech}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <p className={head}>{aluno ? '🔍 Diagnóstico — simples primeiro' : '🔍 Causas prováveis — barata primeiro'}</p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5">
          {d.causes.map((c, i) => <li key={i}>{c}</li>)}
        </ol>
        <p className="mt-2 rounded-lg border border-red-500/40 bg-red-500/10 p-2.5 text-red-200">
          <strong>{aluno ? '🚫 Não pule de cara:' : '🚫 Não troque de cara:'}</strong> {d.dontSwap}
        </p>
      </div>
      <div>
        <p className={head}>{aluno ? '🧪 Exercício passo a passo' : '🧪 Teste passo a passo: sintoma → teste → decisão'}</p>
        <div className="mt-1.5 space-y-2">
          {d.tests.map(([test, expected, decision], i) => (
            <div key={i} className="rounded-lg border border-tech-borda bg-tech-fundo/50 p-2.5">
              <p><strong className="text-white">{i + 1}. {aluno ? 'Faça' : 'Teste'}:</strong> {test}</p>
              <p className="mt-1"><strong className="text-tech-destaque">Esperado:</strong> {expected}</p>
              <p className="mt-1"><strong className="text-amber-200">Se não bater:</strong> {decision}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className={head}>⚠️ Erros comuns e retrabalho</p>
          <ul className="mt-1.5 space-y-1">
            {d.mistakes.map((m, i) => <li key={i} className="flex gap-2"><span className="text-amber-300">•</span>{m}</li>)}
          </ul>
        </div>
        <div>
          <p className={head}>🧰 Ferramentas</p>
          <ul className="mt-1.5 space-y-1">
            {d.tools.map((t, i) => <li key={i} className="flex gap-2"><span className="text-tech-destaque">•</span>{t}</li>)}
          </ul>
        </div>
      </div>
      <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-2.5 text-amber-100">
        <strong>{musica ? '🎧 Cuidado:' : arte || sante ? '🦺 Segurança e cuidado:' : ia ? '🛡️ Segurança e cuidado:' : '🦺 Segurança:'}</strong> {d.safety.join(' ')}
      </p>
      <p className="rounded-lg border border-tech-borda bg-tech-fundo/50 p-2.5">
        <strong className="text-white">{musica ? '🎛️ Caso de estúdio:' : arte ? '🎨 Caso de ateliê:' : sante ? '🏥 Caso da clínica:' : ia ? '💡 Caso prático:' : '🔧 Caso de bancada:'}</strong> {d.caseStudy}
      </p>
      <p className="rounded-lg border border-tech-destaque/40 bg-tech-destaque/5 p-2.5">
        <strong className="text-tech-destaque">✋ Prática guiada ({d.practiceMinutes} min):</strong> {d.practice}
      </p>
      <div>
        <p className={head}>📖 Glossário rápido</p>
        <dl className="mt-1.5 space-y-1">
          {d.glossary.map(([term, meaning], i) => (
            <div key={i} className="flex flex-wrap gap-x-2">
              <dt className="font-bold text-white">{term}:</dt><dd className="text-slate-400">{meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="rounded-lg bg-tech-destaque/15 p-3 font-bold text-white">
        ⏱️ Resumo de 1 minuto: {d.summary}
      </p>
    </div>
  );
}

function normalizeText(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function shuffled<T>(list: T[], seed: string): T[] {
  const arr = [...list];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function LessonCard({
  lesson,
  progressItem,
  onComplete,
  onQuiz,
  busy,
}: {
  lesson: EscolaLesson;
  progressItem?: EscolaProgressItem;
  onComplete: (lesson: EscolaLesson) => void;
  onQuiz: (lesson: EscolaLesson, answer: string) => Promise<string>;
  busy: boolean;
}) {
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState('');
  const [quizBusy, setQuizBusy] = useState(false);
  const done = Boolean(progressItem?.completedAt);
  const options = useMemo(
    () => shuffled((lesson.causes || []).map((c) => c.cause), lesson.id),
    [lesson.causes, lesson.id]
  );

  return (
    <article
      className={`rounded-2xl border p-4 ${done ? 'border-tech-destaque/50 bg-tech-destaque/5' : 'border-tech-borda bg-tech-fundo/60'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="min-w-0 flex-1 text-base font-black leading-snug text-white">{lesson.title}</h4>
        {typeof lesson.cases === 'number' && lesson.cases > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-tech-destaque/40 bg-tech-destaque/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-tech-destaque">
            <ShieldCheck className="h-3.5 w-3.5" />
            {lesson.cases} {lesson.cases === 1 ? 'caso real' : 'casos reais'} anonimizados
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
        {lesson.system && (
          <span className="rounded-full bg-tech-destaque/15 px-2.5 py-1 uppercase tracking-wide text-tech-destaque">
            {lesson.system}
          </span>
        )}
        {lesson.dtc && (
          <span className="rounded-full border border-tech-borda bg-tech-cartao px-2.5 py-1 font-mono text-slate-200">
            {lesson.dtc}
          </span>
        )}
        {lesson.model && (
          <span className="rounded-full border border-tech-borda bg-tech-cartao px-2.5 py-1 text-slate-300">
            {lesson.model}
          </span>
        )}
        {done && (
          <span className="inline-flex items-center gap-1 rounded-full bg-tech-destaque px-2.5 py-1 font-black text-tech-fundo">
            <CheckCircle2 className="h-3.5 w-3.5" /> Concluída
          </span>
        )}
        {progressItem?.quizCorrect !== undefined && (
          <span className="rounded-full border border-tech-borda bg-tech-cartao px-2.5 py-1 text-slate-300">
            Quiz: {progressItem.quizCorrect ? 'acertou ✓' : 'errou — tenta de novo'}
          </span>
        )}
      </div>

      {lesson.summary && <p className="mt-3 text-sm leading-relaxed text-slate-300">{lesson.summary}</p>}

      {lesson.steps.length > 0 && (
        <ol className="mt-3 space-y-2">
          {lesson.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-slate-200">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-tech-destaque text-[11px] font-black text-tech-fundo">
                {i + 1}
              </span>
              <span className="leading-relaxed">
                {STEP_LABELS[i] && lesson.steps.length <= STEP_LABELS.length && (
                  <strong className="text-tech-destaque">{STEP_LABELS[i]}: </strong>
                )}
                {step}
              </span>
            </li>
          ))}
        </ol>
      )}

      {lesson.commonMistake && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm leading-relaxed text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Erro comum:</strong> {lesson.commonMistake}
          </span>
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {!done && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onComplete(lesson)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo transition hover:bg-tech-destaque/90 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" /> Marcar como concluída
          </button>
        )}
        {options.length >= 2 && (
          <button
            type="button"
            onClick={() => setQuizOpen(!quizOpen)}
            aria-expanded={quizOpen}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-destaque/40 px-4 py-2.5 text-xs font-black text-tech-destaque transition hover:bg-tech-destaque/10"
          >
            <Trophy className="h-4 w-4" /> Quiz rápido
          </button>
        )}
      </div>

      {quizOpen && options.length >= 2 && (
        <div className="mt-3 rounded-xl border border-tech-borda bg-tech-cartao p-3.5">
          <p className="text-sm font-bold text-white">
            Nos casos reais desta lição, qual causa mais se confirmou?
          </p>
          <div className="mt-2.5 grid gap-2">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                disabled={quizBusy}
                onClick={async () => {
                  setQuizBusy(true);
                  setQuizFeedback(await onQuiz(lesson, option));
                  setQuizBusy(false);
                }}
                className="min-h-[44px] rounded-lg border border-tech-borda bg-tech-fundo px-3.5 py-2.5 text-left text-sm font-semibold text-slate-200 transition hover:border-tech-destaque/50 hover:text-white disabled:opacity-50"
              >
                {option}
              </button>
            ))}
          </div>
          {quizFeedback && (
            <p role="status" className="mt-3 text-sm leading-relaxed text-tech-destaque">
              {quizFeedback}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

export default function EscolaAVA() {
  const [token, setToken] = useState<string | null>(() => getAvaToken());
  const [avaUser, setAvaUser] = useState<AvaUser | null>(() => {
    try {
      const raw = localStorage.getItem(AVA_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [showCodeForm, setShowCodeForm] = useState(false);
  const [financeQueue, setFinanceQueue] = useState<Array<Record<string, unknown>>>([]);
  const [cardWaiting, setCardWaiting] = useState<Array<Record<string, unknown>>>([]);
  const [financeRecent, setFinanceRecent] = useState<Array<Record<string, unknown>>>([]);
  const [financeError, setFinanceError] = useState('');
  const [financeLoaded, setFinanceLoaded] = useState(false);
  const [copyMsg, setCopyMsg] = useState('');
  const [courseAdminBusy, setCourseAdminBusy] = useState('');
  const [courseAdminMsg, setCourseAdminMsg] = useState<Record<string, string>>({});
  const [bankPairings, setBankPairings] = useState<Array<Record<string, unknown>>>([]);
  const [bankConfirmations, setBankConfirmations] = useState<Array<Record<string, unknown>>>([]);
  const [financeMsg, setFinanceMsg] = useState('');
  const [financeBusy, setFinanceBusy] = useState('');
  const [scholarships, setScholarships] = useState<Array<Record<string, unknown>>>([]);
  const [scholarshipUses, setScholarshipUses] = useState<Array<Record<string, unknown>>>([]);
  const [courseFeedback, setCourseFeedback] = useState<Array<Record<string, unknown>>>([]);
  const [feedbackBusyId, setFeedbackBusyId] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<Record<string, string>>({});
  const [feedbackDone, setFeedbackDone] = useState('');
  const [bolsaPercent, setBolsaPercent] = useState(100);
  const [bolsaSeats, setBolsaSeats] = useState('1');
  const [bolsaDays, setBolsaDays] = useState('7');
  const [bolsaEmail, setBolsaEmail] = useState('');
  const [bolsaReason, setBolsaReason] = useState('');
  const [bolsaCreated, setBolsaCreated] = useState<{ code: string; link: string } | null>(null);
  const [panel, setPanel] = useState<Record<string, any> | null>(null);
  const [profRequests, setProfRequests] = useState<any[]>([]);
  const [panelError, setPanelError] = useState('');

  const [lessons, setLessons] = useState<EscolaLesson[]>([]);
  const [backendTracks, setBackendTracks] = useState<EscolaTrack[] | undefined>(undefined);
  const [stats, setStats] = useState<EscolaStats | undefined>(undefined);
  const [student, setStudent] = useState<EscolaStudent | undefined>(undefined);
  const [progress, setProgress] = useState<EscolaProgressItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [searchedQuery, setSearchedQuery] = useState('');
  const [trail, setTrail] = useState<string>('todas');
  const [busyLesson, setBusyLesson] = useState('');
  const [courses, setCourses] = useState<FreeCourse[]>([]);
  const [courseCerts, setCourseCerts] = useState<CourseCertificate[]>([]);
  const [examAttempts, setExamAttempts] = useState<ExamAttempt[]>([]);
  const [practice, setPractice] = useState<EscolaPracticeItem[]>([]);
  const [aggregate, setAggregate] = useState<{ students: number; lessonsCompleted: number;
    exams?: { attempts: number; passed: number; avgScore: number; finalsPassed: number } } | undefined>(undefined);
  const [openCourse, setOpenCourse] = useState(
    () => new URLSearchParams(window.location.search).get('curso') || ''
  );
  const [cargoTrack, setCargoTrack] = useState<CargoTrack>(() => loadCargoTrack());
  const [openLesson, setOpenLesson] = useState('');
  const verifyCode = new URLSearchParams(window.location.search).get('certificado') || '';
  const [verifyState, setVerifyState] = useState<'loading' | 'valid' | 'not-found' | 'error'>('loading');
  const [verifiedCert, setVerifiedCert] = useState<CourseCertificate | null>(null);
  useEffect(() => {
    if (!verifyCode) return;
    fetch(`/api/certificado?code=${encodeURIComponent(verifyCode)}`)
      .then((r) => r.json())
      .then((j) => {
        if (j?.ok && j.certificate) { setVerifiedCert(j.certificate as CourseCertificate); setVerifyState('valid'); }
        else setVerifyState('not-found');
      })
      .catch(() => setVerifyState('error'));
  }, [verifyCode]);

  const logout = useCallback((message = '') => {
    clearAvaSession();
    setToken(null);
    setAvaUser(null);
    setLessons([]);
    setProgress([]);
    setCourseCerts([]);
    setStudent(undefined);
    if (message) setLoginError(message);
  }, []);

  const load = useCallback(
    async (q: string, tok: string) => {
      setLoading(true);
      const result = await fetchEscola(q, tok);
      setLoading(false);
      if (!result.ok) {
        if (/login|sessão|desativado|suspensa/i.test(result.error)) {
          logout(result.error);
          return;
        }
        setError(result.error);
        return;
      }
      setError('');
      setLessons(result.data.lessons);
      setBackendTracks(result.data.tracks);
      if (result.data.stats) setStats(result.data.stats);
      if (result.data.student) setStudent(result.data.student);
      if (result.data.progress) setProgress(result.data.progress);
      if (result.data.courses) setCourses(result.data.courses);
      if (result.data.courseCertificates) setCourseCerts(result.data.courseCertificates);
      if (result.data.examAttempts) setExamAttempts(result.data.examAttempts);
      if (result.data.practice) setPractice(result.data.practice);
      if (result.data.aggregate) setAggregate(result.data.aggregate);
      setSearchedQuery(q.trim());
    },
    [logout]
  );

  useEffect(() => {
    document.title = 'HENIZA EDUCA — formar, treinar e certificar';
    if (token) void load('', token);
    // Só na entrada do AVA.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveSession = async (json: { token: string; expiresAt?: number; user?: Record<string, string> }) => {
    const user: AvaUser = {
      name: json.user?.name,
      email: json.user?.email,
      workshopName: json.user?.workshopName || json.user?.workshop,
      sector: json.user?.sector,
    };
    try {
      localStorage.setItem(AVA_TOKEN_KEY, json.token);
      localStorage.setItem(AVA_TOKEN_EXP_KEY, String(json.expiresAt || Date.now() + 12 * 3600 * 1000));
      localStorage.setItem(AVA_USER_KEY, JSON.stringify(user));
    } catch {
      /* */
    }
    setPassword('');
    setAccessCode('');
    setAvaUser(user);
    setToken(json.token);
    await load('', json.token);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      let json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json?.token) {
        // Aluno externo do curso OficIA entra com e-mail + senha
        // criada a partir do código de acesso.
        const resAluno = await fetch('/api/educa-finance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'login', email: email.trim().toLowerCase(), password }),
        });
        const jsonAluno = await resAluno.json().catch(() => null);
        if (!resAluno.ok || !jsonAluno?.ok || !jsonAluno?.token) {
          setLoginError(json?.error || 'E-mail ou senha inválidos.');
          return;
        }
        json = jsonAluno;
      }
      await saveSession(json);
    } catch {
      setLoginError('Servidor indisponível. Confira a internet e tente de novo.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'redeem',
          email: email.trim().toLowerCase(),
          code: accessCode.trim(),
          password,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json?.token) {
        setLoginError(json?.error || 'Código inválido. Confira o e-mail e o código recebido.');
        return;
      }
      await saveSession(json);
    } catch {
      setLoginError('Servidor indisponível. Confira a internet e tente de novo.');
    } finally {
      setLoginBusy(false);
    }
  };

  const loadFinanceQueue = useCallback(async (tok: string) => {
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ action: 'queue' }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setFinanceError(json?.error ||
          `Não consegui carregar a fila financeira (erro ${res.status}). Ela NÃO está vazia — toque em Tentar de novo.`);
        return;
      }
      setFinanceError('');
      setFinanceLoaded(true);
      if (Array.isArray(json.enrollments)) setFinanceQueue(json.enrollments);
      if (Array.isArray(json.cardWaiting)) setCardWaiting(json.cardWaiting);
      if (Array.isArray(json.recent)) setFinanceRecent(json.recent);
      if (Array.isArray(json.bankPairings)) setBankPairings(json.bankPairings);
      if (Array.isArray(json.bankConfirmations)) setBankConfirmations(json.bankConfirmations);
      if (Array.isArray(json.scholarships)) setScholarships(json.scholarships);
      if (Array.isArray(json.scholarshipUses)) setScholarshipUses(json.scholarshipUses);
      if (Array.isArray(json.feedback)) setCourseFeedback(json.feedback);
    } catch {
      setFinanceError('Servidor indisponível ao carregar a fila financeira. Ela NÃO está vazia — confira a internet e toque em Tentar de novo.');
    }
  }, []);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyMsg(`${label} copiado ✓`);
    } catch {
      setCopyMsg(`Não consegui copiar ${label.toLowerCase()} automaticamente — selecione o texto na tela e copie à mão.`);
    }
    window.setTimeout(() => setCopyMsg(''), 4000);
  };

  const decideFinance = async (id: string, action: 'approve' | 'reject' | 'bank-pair-activate' | 'bank-pair-revoke' | 'scholarship-cancel' | 'feedback-resolve') => {
    if (!token || financeBusy) return;
    setFinanceBusy(`${action}:${id}`);
    setFinanceMsg(action === 'bank-pair-activate' ? 'Ativando a ponte…' : 'Registrando…');
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action, id }),
      });
      const json = await res.json().catch(() => null);
      setFinanceMsg(json?.message || json?.error ||
        `Não consegui registrar (erro ${res.status}). Confira a internet e toque de novo; se repetir, avise o Heninho.`);
      await loadFinanceQueue(token);
    } catch {
      setFinanceMsg('Servidor indisponível agora. Confira a internet e toque de novo; nada foi ativado neste toque.');
    } finally {
      setFinanceBusy('');
    }
  };

  // Marcar sugestão/reclamação resolvida: resposta visível ao lado do
  // botão tocado (processando → sucesso sai da lista / erro com motivo),
  // nunca só numa mensagem longe do toque.
  const resolveFeedback = async (id: string) => {
    if (!token || feedbackBusyId) return;
    setFeedbackBusyId(id);
    setFeedbackMsg((m) => ({ ...m, [id]: 'Marcando como resolvida…' }));
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'feedback-resolve', id }),
      });
      const json = await res.json().catch(() => null);
      if (json?.ok) {
        setCourseFeedback((list) => list.map((x) =>
          String(x.id) === id ? { ...x, status: 'resolved' } : x));
        setFeedbackDone('Resolvida ✓ saiu da fila.');
        await loadFinanceQueue(token);
      } else {
        setFeedbackMsg((m) => ({ ...m, [id]: json?.error ||
          `Não consegui marcar (erro ${res.status}). Confira a internet e toque de novo; se repetir, avise o Heninho.` }));
      }
    } catch {
      setFeedbackMsg((m) => ({ ...m, [id]: 'Servidor indisponível agora. Confira a internet e toque de novo; nada foi marcado neste toque.' }));
    } finally {
      setFeedbackBusyId('');
    }
  };

  const loadPanel = useCallback(async (tok: string) => {
    try {
      const res = await fetch('/api/course-intros?action=panel', {
        headers: { Authorization: `Bearer ${tok}` },
      });
      const json = await res.json().catch(() => null);
      if (json?.ok && json.panel) { setPanel(json.panel); setPanelError(''); }
      else setPanelError(json?.error || 'Não deu para carregar o painel agora.');
      const profRes = await fetch('/api/educa-people', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
        body: JSON.stringify({ action: 'admin-review-requests' }),
      });
      const profJson = await profRes.json().catch(() => null);
      if (Array.isArray(profJson?.requests)) setProfRequests(profJson.requests);
    } catch { setPanelError('Não deu para carregar o painel agora.'); }
  }, []);

  useEffect(() => {
    if (token && student?.platformAdmin) { void loadFinanceQueue(token); void loadPanel(token); }
  }, [token, student?.platformAdmin, loadFinanceQueue, loadPanel]);

  const createScholarship = async () => {
    if (!token || financeBusy) return;
    setFinanceBusy('scholarship-create');
    setFinanceMsg('Criando bolsa…');
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'scholarship-create', percent: bolsaPercent,
          seats: Number(bolsaSeats) || 1, validDays: Number(bolsaDays) || 7,
          boundEmail: bolsaEmail.trim(), reason: bolsaReason.trim() }),
      });
      const json = await res.json().catch(() => null);
      setFinanceMsg(json?.message || json?.error || `Não consegui criar (erro ${res.status}).`);
      if (json?.ok && json.code) setBolsaCreated({ code: String(json.code), link: String(json.link || '') });
      await loadFinanceQueue(token);
    } catch {
      setFinanceMsg('Servidor indisponível agora. Confira a internet e toque de novo.');
    } finally { setFinanceBusy(''); }
  };

  const handleComplete = async (lesson: EscolaLesson) => {
    if (!token) return;
    setBusyLesson(lesson.id);
    const result = await completeEscolaLesson(token, lesson.id);
    setBusyLesson('');
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (Array.isArray(result.data.progress)) setProgress(result.data.progress as EscolaProgressItem[]);
    if (Array.isArray(result.data.courseCertificates)) {
      setCourseCerts(result.data.courseCertificates as CourseCertificate[]);
    }
  };

  const handleQuiz = async (lesson: EscolaLesson, answer: string): Promise<string> => {
    if (!token) return 'Faça login de novo.';
    const result = await answerEscolaQuiz(token, lesson.id, answer);
    if (!result.ok) return result.error;
    if (Array.isArray(result.data.progress)) setProgress(result.data.progress as EscolaProgressItem[]);
    return String(result.data.explanation || (result.data.correct ? 'Acertou!' : 'Não foi essa.'));
  };

  const trails = useMemo(() => {
    if (backendTracks?.length) {
      return backendTracks.map((track) => ({ system: track.label, count: track.lessons }));
    }
    const bySystem = new Map<string, number>();
    for (const lesson of lessons) {
      if (!lesson.system) continue;
      bySystem.set(lesson.system, (bySystem.get(lesson.system) || 0) + 1);
    }
    return [...bySystem.entries()]
      .map(([system, count]) => ({ system, count }))
      .sort((a, b) => b.count - a.count || a.system.localeCompare(b.system));
  }, [lessons, backendTracks]);

  const visibleLessons = useMemo(
    () =>
      trail === 'todas'
        ? lessons
        : lessons.filter(
            (lesson) => lesson.system && normalizeText(lesson.system) === normalizeText(trail)
          ),
    [lessons, trail]
  );

  const progressByLesson = useMemo(
    () => new Map(progress.map((p) => [p.lessonId, p])),
    [progress]
  );
  const completedCount = lessons.filter((l) => progressByLesson.get(l.id)?.completedAt).length;
  const progressPct = lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0;
  const proofAccuracy = formatProofAccuracy(stats?.proofAccuracy);
  const displayName = student?.name || avaUser?.name || 'Aluno';
  const displayWorkshop = student?.workshopName || avaUser?.workshopName;

  return (
    <div className="relative isolate min-h-screen bg-tech-fundo font-sans text-tech-texto">
      {/* H conectado a 95% de transparência no fundo da Universidade. */}
      <HenizaConnectedBackground />
      <div className="h-1 bg-gradient-to-r from-tech-destaque via-slate-300 to-tech-destaque shadow-[0_0_12px_#00FF66]" />
      <header className="sticky top-0 z-30 border-b border-tech-borda bg-tech-cartao shadow-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-tech-destaque/40 bg-tech-fundo text-tech-destaque">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-black leading-tight text-white">HENIZA EDUCA</h1>
              <p className="text-[11px] font-bold uppercase tracking-widest text-tech-destaque">
                filha da HENIZA Holding · educa.heniza.com
              </p>
            </div>
          </div>
          {token && (
            <div className="flex items-center gap-2">
              <span className="hidden max-w-[220px] truncate text-xs font-bold text-slate-300 sm:inline">
                {displayName}
                {displayWorkshop ? ` · ${displayWorkshop}` : ''}
              </span>
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-tech-borda bg-tech-fundo px-3.5 py-2 text-xs font-black text-slate-200 transition hover:border-red-400/50 hover:text-red-300"
              >
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-2.5 py-5 sm:px-4">
        {verifyCode && (
          <div role="status" className="mx-auto mb-4 max-w-2xl rounded-2xl border border-tech-destaque/40 bg-tech-cartao p-5 text-sm leading-relaxed text-slate-200">
            <p className="flex items-center gap-2 text-base font-black text-white">
              <ShieldCheck className="h-5 w-5 text-tech-destaque" /> Conferência pública de certificado
            </p>
            {verifyState === 'loading' && <p className="mt-2">Conferindo o código…</p>}
            {verifyState === 'not-found' && (
              <p className="mt-2 font-semibold text-red-200">
                Certificado não encontrado para o código <span className="font-mono">{verifyCode}</span>. Confira o código.
              </p>
            )}
            {verifyState === 'error' && <p className="mt-2">Não deu para conferir agora. Tente de novo.</p>}
            {verifyState === 'valid' && verifiedCert && (
              <>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-tech-destaque px-3 py-1 text-xs font-black text-tech-fundo">
                  <CheckCircle2 className="h-4 w-4" /> Certificado válido
                </p>
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div><dt className="text-xs font-black uppercase tracking-wide text-slate-400">Aluno</dt>
                    <dd className="font-bold text-white">{verifiedCert.name}</dd></div>
                  <div><dt className="text-xs font-black uppercase tracking-wide text-slate-400">Curso</dt>
                    <dd className="font-bold text-white">{verifiedCert.courseTitle}</dd></div>
                  <div><dt className="text-xs font-black uppercase tracking-wide text-slate-400">Carga online certificada</dt>
                    <dd className="font-bold text-white">{formatHours(verifiedCert.hours)}{verifiedCert.practiceHours ? ` + até ${formatHours(verifiedCert.practiceHours)} de prática guiada evidenciada e autoavaliada, não supervisionada` : ''}</dd></div>
                  <div><dt className="text-xs font-black uppercase tracking-wide text-slate-400">Emissão</dt>
                    <dd className="font-bold text-white">{new Date(verifiedCert.issuedAt).toLocaleDateString('pt-BR')}</dd></div>
                  <div><dt className="text-xs font-black uppercase tracking-wide text-slate-400">Código</dt>
                    <dd className="font-mono font-bold text-tech-destaque">{verifiedCert.code}</dd></div>
                  <div><dt className="text-xs font-black uppercase tracking-wide text-slate-400">Trilha</dt>
                    <dd className="font-bold text-white">{verifiedCert.courseTitle.startsWith('IA Tech') ? 'Tech · IA' : verifiedCert.courseTitle.includes('Cult') ? 'Cult' : verifiedCert.courseTitle.includes('Art') ? 'Art' : 'Tech · Oficina'}</dd></div>
                </dl>
                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  Curso livre de aperfeiçoamento profissional — certificado de conclusão das lições e avaliações online da HENIZA EDUCA. A prática guiada é recomendada e não foi conferida pelo AVA, por isso não entra na carga certificada.
                  Não é diploma técnico, não é universidade formal e não tem reconhecimento do MEC.
                </p>
              </>
            )}
          </div>
        )}
        {!token ? (
          <div className="mx-auto my-10 max-w-lg rounded-2xl border-2 border-tech-destaque/40 bg-tech-cartao p-6 shadow-2xl sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-tech-destaque/40 bg-tech-destaque/15 text-tech-destaque">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-center text-xl font-black text-white">Entrar na EDUCA</h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-slate-300">
              Use o mesmo e-mail e senha do seu usuário HENIZA. A sessão do AVA é separada da operação.
            </p>
            <form onSubmit={handleLogin} className="mt-5 space-y-3">
              <div>
                <label htmlFor="ava-email" className="mb-1 block text-xs font-black uppercase tracking-wide text-slate-400">
                  E-mail
                </label>
                <input
                  id="ava-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@email.com"
                  className={fieldCls}
                />
              </div>
              <div>
                <label htmlFor="ava-password" className="mb-1 block text-xs font-black uppercase tracking-wide text-slate-400">
                  Senha
                </label>
                <input
                  id="ava-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha HENIZA"
                  className={fieldCls}
                />
              </div>
              {loginError && (
                <p role="alert" className="rounded-xl border border-red-500/50 bg-red-950/60 p-3 text-sm font-semibold text-red-200">
                  {loginError}
                </p>
              )}
              <button
                type="submit"
                disabled={loginBusy}
                className="min-h-[52px] w-full rounded-xl bg-tech-destaque px-5 py-3.5 text-sm font-black uppercase tracking-wider text-tech-fundo transition hover:bg-tech-destaque/90 disabled:opacity-50"
              >
                {loginBusy ? 'Entrando…' : 'Entrar no AVA'}
              </button>
            </form>
            <div className="mt-4 rounded-xl border border-[#FACC15]/40 bg-[#FACC15]/5 p-3">
              <button
                type="button"
                onClick={() => setShowCodeForm((v) => !v)}
                className="min-h-[44px] w-full text-sm font-black text-[#FACC15] hover:underline"
              >
                Entrar com código de acesso
              </button>
              {showCodeForm && (
                <form onSubmit={handleRedeem} className="mt-2 space-y-3">
                  <p className="text-xs leading-relaxed text-slate-300">
                    Use o mesmo e-mail do pagamento, o código recebido e crie sua senha
                    (mínimo 8 caracteres). Depois é só entrar acima com e-mail e senha.
                  </p>
                  <input
                    required value={accessCode} onChange={(e) => setAccessCode(e.target.value)}
                    placeholder="Código de acesso (ex.: ABCD-EFGH-JKLM)" autoComplete="one-time-code"
                    className={fieldCls}
                  />
                  <button
                    type="submit" disabled={loginBusy}
                    className="min-h-[52px] w-full rounded-xl bg-[#FACC15] px-5 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-50"
                  >
                    {loginBusy ? 'Liberando…' : 'Liberar meu curso'}
                  </button>
                </form>
              )}
            </div>
            <p className="mt-4 text-center text-xs leading-relaxed text-slate-400">
              Sem acesso? Peça à HENIZA ou ao gestor da sua equipe para cadastrar seu usuário. Usuário desativado não entra.
            </p>
            <p className="mt-4 rounded-xl border border-tech-borda bg-tech-fundo/60 p-3 text-center text-xs leading-relaxed text-slate-300">
              Cursos livres de aperfeiçoamento por trilha — Tech, Cult, Art e SANTÉ — com certificado de conclusão online. A prática guiada é recomendada à parte e não é conferida pelo AVA.
              Não é diploma técnico nem reconhecimento do MEC. Quem já é da rede entra com o login acima;
              quem é de fora pode pedir acesso à HENIZA.{' '}
              <a className="font-bold text-tech-destaque hover:underline"
                 href="mailto:henizacult@gmail.com?subject=HENIZA%20EDUCA%20%E2%80%94%20quero%20acesso%20a%20curso%20livre">
                Quero acesso
              </a>
            </p>
            <p className="mt-3 text-center text-xs">
              <a href="https://www.heniza.com" className="font-bold text-tech-destaque hover:underline">
                ← Voltar à HENIZA
              </a>
            </p>
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-4 shadow-lg sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-white">Olá, {displayName}</h2>
                  <p className="text-xs text-slate-400">
                    Cursos livres organizados por trilha: Tech (Oficina e IA), Cult, Art e SANTÉ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void load(searchedQuery, token)}
                  disabled={loading}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-fundo px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:border-tech-destaque/50 hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Atualizar
                </button>
              </div>

              {student?.platformAdmin && (
                <div className="mt-5 rounded-2xl border border-tech-destaque/40 bg-tech-destaque/5 p-4">
                  <h3 className="text-base font-black text-white">Portal administrador</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Tudo num lugar só: visitas, cadastrados nas introduções gratuitas,
                    inscritos e matriculados por curso. Só você vê esta tela.
                    Visita é contagem por dia e página, sem rastrear pessoa, e começou
                    a contar na publicação deste painel.
                  </p>
                  {panelError && (
                    <p role="alert" className="mt-2 text-sm font-bold text-[#FACC15]">
                      {panelError}{' '}
                      <button type="button" disabled={!token}
                        onClick={() => { if (token) void loadPanel(token); }}
                        className="min-h-[44px] underline">Tentar de novo</button>
                    </p>
                  )}
                  {!panel && !panelError && <p className="mt-2 text-sm text-slate-300">Carregando números…</p>}
                  {panel && (
                    <>
                      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {[
                          ['Visitas hoje', panel.visits?.today ?? 0],
                          ['Visitas 7 dias', panel.visits?.last7 ?? 0],
                          ['Visitas total', panel.visits?.total ?? 0],
                          ['Pessoas cadastradas', panel.people ?? 0],
                          ['Inscritos (lista)', panel.inscritosTotal ?? 0],
                          ['Matriculados', panel.matriculadosTotal ?? 0],
                          ['Alunos ativos', aggregate?.students ?? 0],
                          ['Aulas concluídas', aggregate?.lessonsCompleted ?? 0],
                        ].map(([label, value]) => (
                          <div key={String(label)} className="rounded-xl border border-white/10 bg-black/30 p-3">
                            <p className="text-xl font-black text-white">{String(value)}</p>
                            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{String(label)}</p>
                          </div>
                        ))}
                      </div>
                      <p className="mt-4 text-sm font-black text-white">Profissionais inscritos</p>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {[
                          ['Profissionais inscritos', profRequests.length],
                          ['Pendentes de aprovação', profRequests.filter((r: any) => ['pendente', 'espera'].includes(String(r.status))).length],
                          ['Profissionais aprovados', profRequests.filter((r: any) => String(r.status) === 'aprovado').length],
                        ].map(([label, value]) => (
                          <a key={String(label)} href="/administrador#solicitacoes" className="rounded-xl border border-[#00FF66]/40 bg-black/30 p-3 hover:bg-black/50">
                            <p className="text-xl font-black text-white">{String(value)}</p>
                            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{String(label)}</p>
                          </a>
                        ))}
                      </div>
                      {profRequests.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-300">Nenhum profissional inscrito ainda. Toque num cartão acima para ver as solicitações.</p>
                      ) : (
                        <div className="mt-2 space-y-1">
                          {Object.entries(profRequests.reduce((acc: Record<string, any>, r: any) => {
                            const label = String(r.professionLabel || 'Outra área');
                            acc[label] = acc[label] || { inscritos: 0, pendentes: 0, aprovados: 0 };
                            acc[label].inscritos += 1;
                            if (['pendente', 'espera'].includes(String(r.status))) acc[label].pendentes += 1;
                            if (String(r.status) === 'aprovado') acc[label].aprovados += 1;
                            return acc;
                          }, {})).map(([label, v]: [string, any]) => (
                            <a key={label} href="/administrador#solicitacoes" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-200 hover:bg-black/40">
                              <span className="min-w-0 flex-1">{label}</span>
                              <span className="text-xs font-bold text-slate-300">inscritos {v.inscritos} · pendentes {v.pendentes} · aprovados {v.aprovados}</span>
                            </a>
                          ))}
                        </div>
                      )}
                      <p className="mt-4 text-sm font-black text-white">Por curso</p>
                      <div className="mt-2 space-y-1">
                        {(panel.byCourse || []).map((c: any) => (
                          <div key={c.courseId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-200">
                            <span className="min-w-0 flex-1">{c.title}</span>
                            <span className="text-xs font-bold text-slate-300">inscritos {c.inscritos} · matriculados {c.matriculados}</span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-4 text-sm font-black text-white">Cadastrados nas introduções gratuitas</p>
                      {(panel.waitlist || []).length === 0 && (
                        <p className="mt-1 text-xs text-slate-300">Ninguém cadastrado ainda.</p>
                      )}
                      <div className="mt-2 space-y-1">
                        {(panel.waitlist || []).slice(0, 50).map((w: any, i: number) => (
                          <div key={`${w.email}-${w.courseId}-${i}`} className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-200">
                            <span className="font-bold text-white">{w.email}</span>
                            <span className="block text-xs text-slate-400">
                              {w.courseTitle} · {w.createdAt ? new Date(w.createdAt).toLocaleDateString('pt-BR') : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                      {(panel.waitlist || []).length > 50 && (
                        <p className="mt-1 text-xs text-slate-400">Mostrando os 50 mais recentes.</p>
                      )}
                    </>
                  )}
                </div>
              )}

              {student?.platformAdmin && (
                <div className="mt-5 rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/5 p-4">
                  <h3 className="text-base font-black text-white">Agente financeiro · cursos EDUCA</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Comprovante que o agente não liberou sozinho espera aqui. Aprovar gera o
                    código e envia para o e-mail do comprador.
                  </p>
                  {financeMsg && <p role="status" className="mt-2 text-sm font-bold text-[#FACC15]">{financeMsg}</p>}
                  {financeError && (
                    <p role="alert" className="mt-2 rounded-xl border border-red-500/50 bg-red-950/50 px-3 py-2 text-sm font-bold text-red-100">
                      {financeError}{' '}
                      <button type="button" disabled={!token}
                        onClick={() => { if (token) void loadFinanceQueue(token); }}
                        className="min-h-[44px] underline">Tentar de novo</button>
                    </p>
                  )}
                  {!financeLoaded && !financeError && (
                    <p role="status" className="mt-2 text-sm text-slate-300">Carregando a fila financeira…</p>
                  )}
                  <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
                    <p className="text-sm font-black text-white">Sugestões e reclamações dos cursos</p>
                    {feedbackDone && <p role="status" className="mt-1 text-sm font-bold text-[#00FF66]">{feedbackDone}</p>}
                    {courseFeedback.filter((x) => x.status === 'open').length === 0 && (
                      <p className="mt-1 text-xs text-slate-300">Nenhuma mensagem aberta. O canal fica em educa.heniza.com/cursos.</p>
                    )}
                    {courseFeedback.filter((x) => x.status === 'open').map((x) => (
                      <div key={String(x.id)} className="mt-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-slate-200">
                        <p className="text-xs font-black uppercase tracking-wide text-[#FACC15]">
                          {x.kind === 'reclamacao' ? 'Reclamação' : 'Sugestão'} · {String(x.course_id)}
                        </p>
                        <p className="mt-1 leading-relaxed">{String(x.message)}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {x.email ? String(x.email) : 'sem e-mail'}
                          {x.created_at ? ` · ${new Date(String(x.created_at)).toLocaleDateString('pt-BR')}` : ''}
                        </p>
                        <button type="button" disabled={!!feedbackBusyId}
                          onClick={() => void resolveFeedback(String(x.id))}
                          className="mt-2 min-h-[44px] rounded-xl bg-[#00FF66] px-4 py-2 text-xs font-black uppercase tracking-wide text-black disabled:opacity-50">
                          {feedbackBusyId === String(x.id) ? 'Marcando…' : 'Marcar resolvida'}
                        </button>
                        {feedbackMsg[String(x.id)] && (
                          <p role="status" className="mt-2 text-sm font-bold text-[#FACC15]">{feedbackMsg[String(x.id)]}</p>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
                    <p className="text-sm font-black text-white">Ponte da notificação bancária</p>
                    {financeMsg && <p role="status" className="mt-2 rounded-lg bg-[#FACC15]/15 px-3 py-2 text-sm font-bold text-[#FACC15]">{financeMsg}</p>}
                    {bankPairings.length === 0 && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        Desligada. Quando o Heninho iniciar o pareamento, a impressão digital aparece
                        aqui para você conferir e ativar num toque. Com ela ligada, Pix confirmado pela notificação do seu banco libera o caso compatível da fila pelo valor esperado.
                      </p>
                    )}
                    {bankPairings.map((x) => (
                      <div key={String(x.id)} className="mt-2 text-sm text-slate-200">
                        <p className="text-xs leading-relaxed text-slate-300">
                          {String(x.label)} · impressão digital{' '}
                          <span className="font-mono font-bold text-[#FACC15]">{String(x.fingerprint)}</span>
                          {' · '}{x.status === 'active' ? 'ligada — aguardando notificação de Pix' : 'aguardando sua ativação'}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {x.status === 'pending' && (
                            <button type="button" disabled={!!financeBusy} onClick={() => void decideFinance(String(x.id), 'bank-pair-activate')}
                              className="min-h-[44px] rounded-xl bg-[#00FF66] px-4 py-2 text-xs font-black uppercase tracking-wide text-black disabled:opacity-50">
                              {financeBusy.startsWith('bank-pair-activate') ? 'Ativando…' : 'Conferi a impressão — ativar ponte'}
                            </button>
                          )}
                          <button type="button" disabled={!!financeBusy} onClick={() => void decideFinance(String(x.id), 'bank-pair-revoke')}
                            className="min-h-[44px] rounded-xl border border-red-400/60 px-4 py-2 text-xs font-black uppercase tracking-wide text-red-300 disabled:opacity-50">
                            Desligar ponte
                          </button>
                        </div>
                      </div>
                    ))}
                    {bankConfirmations.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-black uppercase tracking-wide text-slate-400">Últimas confirmações do banco</p>
                        {bankConfirmations.map((x) => (
                          <p key={String(x.id)} className="text-xs leading-relaxed text-slate-300">
                            {new Date(String(x.notified_at)).toLocaleString('pt-BR')} · {String(x.bank_app)} ·{' '}
                            R$ {(Number(x.amount_cents) / 100).toFixed(2).replace('.', ',')} de {String(x.payer_name)} ·{' '}
                            {x.decision === 'released' ? 'confirmado pelo banco — curso liberado'
                              : x.decision === 'already_released' ? 'confirmado pelo banco — já estava liberado'
                              : x.decision === 'ambiguous' ? 'ambíguo — nada liberado sozinho'
                              : 'sem caso compatível na fila'}
                            {x.reason ? ` · ${String(x.reason)}` : ''}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
                    <p className="text-sm font-black text-white">Bolsas de estudo</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      Arraste a barra: 100% é bolsa integral (entra sem pagar);
                      menos que isso, a pessoa paga só o resto da opção escolhida
                      (técnica ou gestão R$ 97, completa promocional R$ 179).
                      Só você cria bolsa — nenhum agente concede sozinho.
                    </p>
                    <label className="mt-3 block text-xs font-black uppercase tracking-wide text-slate-400">
                      Bolsa de {bolsaPercent}%{bolsaPercent === 100
                        ? ' · integral, não paga nada'
                        : ` · paga R$ ${(97 * (100 - bolsaPercent) / 100).toFixed(2).replace('.', ',')} nas separadas ou R$ ${(179 * (100 - bolsaPercent) / 100).toFixed(2).replace('.', ',')} na completa`}
                      <input type="range" min={0} max={100} step={1} value={bolsaPercent}
                        onChange={(e) => setBolsaPercent(Number(e.target.value))}
                        aria-label="Porcentagem da bolsa"
                        className="mt-2 min-h-[44px] w-full accent-[#FACC15]" />
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                        Vagas
                        <input type="number" min={1} max={100} value={bolsaSeats}
                          onChange={(e) => setBolsaSeats(e.target.value)}
                          className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-base font-semibold text-white" />
                      </label>
                      <label className="block text-xs font-black uppercase tracking-wide text-slate-400">
                        Validade (dias)
                        <input type="number" min={1} max={365} value={bolsaDays}
                          onChange={(e) => setBolsaDays(e.target.value)}
                          className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-base font-semibold text-white" />
                      </label>
                    </div>
                    <label className="mt-2 block text-xs font-black uppercase tracking-wide text-slate-400">
                      Só para este e-mail (opcional)
                      <input type="email" value={bolsaEmail} onChange={(e) => setBolsaEmail(e.target.value)}
                        placeholder="pessoa@email.com"
                        className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-base font-semibold normal-case tracking-normal text-white placeholder:text-slate-500" />
                    </label>
                    <label className="mt-2 block text-xs font-black uppercase tracking-wide text-slate-400">
                      Motivo, só você vê (opcional)
                      <input value={bolsaReason} onChange={(e) => setBolsaReason(e.target.value)}
                        placeholder="Ex.: aluno da escola parceira"
                        className="mt-1 min-h-[52px] w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-base font-semibold normal-case tracking-normal text-white placeholder:text-slate-500" />
                    </label>
                    <button type="button" disabled={!!financeBusy || bolsaPercent < 1}
                      onClick={() => void createScholarship()}
                      className="mt-3 min-h-[52px] w-full rounded-xl bg-[#FACC15] px-4 py-3 text-xs font-black uppercase tracking-wide text-black disabled:opacity-50 sm:w-auto">
                      {financeBusy === 'scholarship-create' ? 'Criando…' : 'Criar bolsa'}
                    </button>
                    {bolsaCreated && (
                      <div className="mt-3 rounded-xl border border-[#00FF66]/40 bg-[#00FF66]/10 p-3 text-sm text-slate-100">
                        <p>Código: <span className="font-mono text-lg font-black text-white">{bolsaCreated.code}</span></p>
                        <p className="mt-1 break-all text-xs">{bolsaCreated.link}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button type="button"
                            onClick={() => void copyText(bolsaCreated.code, 'Código da bolsa')}
                            className="min-h-[44px] rounded-xl border border-[#FACC15]/60 px-3 py-2 text-xs font-black uppercase tracking-wide text-[#FACC15]">
                            Copiar código
                          </button>
                          <button type="button"
                            onClick={() => void copyText(bolsaCreated.link, 'Link da bolsa')}
                            className="min-h-[44px] rounded-xl border border-[#FACC15]/60 px-3 py-2 text-xs font-black uppercase tracking-wide text-[#FACC15]">
                            Copiar link
                          </button>
                        </div>
                        {copyMsg && <p role="status" className="mt-2 text-sm font-bold text-[#00FF66]">{copyMsg}</p>}
                      </div>
                    )}
                    {scholarships.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-xs font-black uppercase tracking-wide text-slate-400">Bolsas criadas</p>
                        {scholarships.map((x) => {
                          const expired = Date.parse(String(x.valid_until)) <= Date.now();
                          const full = Number(x.seats_used) >= Number(x.seats_total);
                          const state = x.status !== 'active' ? 'cancelada'
                            : expired ? 'vencida' : full ? 'esgotada' : 'ativa';
                          return (
                            <div key={String(x.id)} className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-slate-200">
                              <p className="font-mono font-black text-white">{String(x.code)}</p>
                              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                                {Number(x.percent) === 100 ? 'Integral' : `${String(x.percent)}%`} · vagas {String(x.seats_used)}/{String(x.seats_total)}
                                {' · vale até '}{new Date(String(x.valid_until)).toLocaleDateString('pt-BR')}
                                {' · '}{state}
                                {x.bound_email ? ` · só para ${String(x.bound_email)}` : ''}
                                {x.reason ? ` · ${String(x.reason)}` : ''}
                              </p>
                              {state === 'ativa' && (
                                <button type="button" disabled={!!financeBusy}
                                  onClick={() => void decideFinance(String(x.id), 'scholarship-cancel')}
                                  className="mt-2 min-h-[44px] rounded-xl border border-red-400/60 px-3 py-2 text-xs font-black uppercase tracking-wide text-red-300 disabled:opacity-50">
                                  {financeBusy === `scholarship-cancel:${String(x.id)}` ? 'Cancelando…' : 'Cancelar bolsa'}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {scholarshipUses.length > 0 && (
                      <div className="mt-3 space-y-1">
                        <p className="text-xs font-black uppercase tracking-wide text-slate-400">Quem entrou por bolsa</p>
                        {scholarshipUses.map((x, i) => (
                          <p key={i} className="text-xs leading-relaxed text-slate-300">
                            {new Date(String(x.created_at)).toLocaleString('pt-BR')} · {String(x.name)} · {String(x.email)}
                            {' · '}{String(x.code)} · {Number(x.percent) === 100
                              ? 'integral'
                              : `${String(x.percent)}% — pagou R$ ${(Number(x.amount_cents) / 100).toFixed(2).replace('.', ',')}`}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 space-y-2">
                    <p className="text-sm font-black text-white">Comprovantes aguardando conferência ({financeQueue.length})</p>
                    {financeLoaded && financeQueue.length === 0 && (
                      <p className="text-sm text-slate-400">Nenhum comprovante aguardando conferência.</p>
                    )}
                    {financeQueue.map((x) => (
                      <div key={String(x.id)} className="rounded-xl border border-white/10 bg-black/30 p-3 text-sm text-slate-200">
                        <p className="font-black text-white">{String(x.name)} · {String(x.email)}</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {x.amount_cents != null ? `Valor lido: R$ ${(Number(x.amount_cents) / 100).toFixed(2).replace('.', ',')} · ` : ''}
                          {new Date(String(x.created_at)).toLocaleString('pt-BR')}
                          {' · aguardando conferência ou notificação do banco'}
                          {x.reason ? ` · Motivo: ${String(x.reason)}` : ''}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button type="button" disabled={!!financeBusy}
                            onClick={() => void decideFinance(String(x.id), 'approve')}
                            className="min-h-[48px] rounded-xl bg-[#00FF66] px-4 py-2 text-xs font-black uppercase tracking-wide text-black disabled:opacity-50">
                            {financeBusy === `approve:${String(x.id)}` ? 'Liberando…' : 'Aprovar e liberar'}
                          </button>
                          <button type="button" disabled={!!financeBusy}
                            onClick={() => void decideFinance(String(x.id), 'reject')}
                            className="min-h-[48px] rounded-xl border border-red-400/60 px-4 py-2 text-xs font-black uppercase tracking-wide text-red-300 disabled:opacity-50">
                            {financeBusy === `reject:${String(x.id)}` ? 'Recusando…' : 'Recusar'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {cardWaiting.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <p className="text-sm font-black text-white">Cartão aberto, aguardando confirmação do Asaas ({cardWaiting.length})</p>
                      <p className="text-xs leading-relaxed text-slate-400">
                        Sem botão de aprovar de propósito: cartão aberto pode ter sido abandonado e não foi pago.
                        Se pagar, o Asaas confirma e libera sozinho; se recusar, sai daqui e o comprador é avisado.
                      </p>
                      {cardWaiting.map((x) => (
                        <div key={String(x.id)} className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-slate-300">
                          <p className="font-bold text-slate-100">{String(x.name)} · {String(x.email)}</p>
                          <p className="mt-1 text-xs">
                            {x.expected_amount_cents != null ? `Esperado: R$ ${(Number(x.expected_amount_cents) / 100).toFixed(2).replace('.', ',')} · ` : ''}
                            aberto em {new Date(String(x.created_at)).toLocaleString('pt-BR')} · aguardando o Asaas
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                  {financeRecent.length > 0 && (
                    <p className="mt-3 text-xs text-slate-400">
                      Últimos 50 decididos: liberados {financeRecent.filter((x) => x.status === 'approved').length} ·
                      recusados {financeRecent.filter((x) => x.status === 'rejected').length} ·
                      outros {financeRecent.filter((x) => x.status !== 'approved' && x.status !== 'rejected').length}
                      {' '}· aguardando conferência: {financeQueue.length} · cartão aguardando: {cardWaiting.length}
                    </p>
                  )}
                </div>
              )}

              {courses.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-base font-black text-white">Cursos livres por trilha</h3>
                  <p className="text-xs leading-relaxed text-slate-400">
                    Escolha a trilha e o curso: cada um tem perspectiva por seção, prática guiada evidenciada e autoavaliada (não supervisionada),
                    avaliação em cada seção com nota mínima 60 para avançar e prova final que libera o
                    certificado HENIZA EDUCA imprimível, só no final. Não é diploma técnico nem reconhecimento do MEC.
                    {aggregate && <> Alunos ativos: <strong className="text-tech-destaque">{aggregate.students}</strong> · aulas concluídas: <strong className="text-tech-destaque">{aggregate.lessonsCompleted}</strong>
                    {aggregate.exams && <> · avaliações: <strong className="text-tech-destaque">{aggregate.exams.attempts}</strong> (aprovadas {aggregate.exams.passed}, nota média {aggregate.exams.avgScore}, finais aprovadas {aggregate.exams.finalsPassed})</>}.</>}
                  </p>
                  {courseCerts.length > 0 && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {courseCerts.map((cert) => (
                        <div key={cert.code} className="rounded-xl border border-tech-destaque/40 bg-tech-destaque/10 p-3.5 text-sm">
                          <p className="font-black text-white">🏆 Certificado do curso concluído — {cert.courseTitle}</p>
                          <p className="text-xs leading-relaxed text-slate-300">
                            {formatHours(cert.hours)} de carga online no certificado{cert.practiceHours ? ` + até ${formatHours(cert.practiceHours)} de prática evidenciada e autoavaliada, não supervisionada` : ''} · {new Date(cert.issuedAt).toLocaleDateString('pt-BR')} · código{' '}
                            <span className="font-mono font-bold text-tech-destaque">{cert.code}</span>
                          </p>
                          <a className="text-xs font-bold text-tech-destaque hover:underline"
                             href={`https://educa.heniza.com/?certificado=${cert.code}`}>
                            Link público de conferência
                          </a>
                          <CertificateActions cert={cert} studentName={displayName} />
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 grid gap-3">
                    {[...courses]
                      .sort((a, b) => trailIndexOf(a.id) - trailIndexOf(b.id))
                      .map((course, courseIdx, orderedCourses) => {
                      const trailIdx = trailIndexOf(course.id);
                      const showTrailHeader =
                        courseIdx === 0 || trailIndexOf(orderedCourses[courseIdx - 1].id) !== trailIdx;
                      const trail = COURSE_TRAILS[trailIdx];
                      const ids = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
                      const doneIds = ids.filter((id) => progressByLesson.get(id)?.completedAt).length;
                      const open = openCourse === course.id;
                      const myAttempts = examAttempts.filter((a) => a.courseId === course.id);
                      const bestScore = (kind: 'section' | 'final', sectionIndex = 0) => {
                        const list = myAttempts.filter((a) => a.kind === kind && a.sectionIndex === sectionIndex);
                        return list.length ? Math.max(...list.map((a) => a.score)) : undefined;
                      };
                      const attemptCount = (kind: 'section' | 'final', sectionIndex = 0) =>
                        myAttempts.filter((a) => a.kind === kind && a.sectionIndex === sectionIndex).length;
                      const sectionOk = (i: number) => myAttempts.some((a) => a.kind === 'section' && a.sectionIndex === i && a.passed);
                      const allSectionsOk = course.modules.every((_, i) => sectionOk(i));
                      const reviewLesson = (lessonId: string) => {
                        setOpenCourse(course.id);
                        setOpenLesson(lessonId);
                        setTimeout(() => document.getElementById(`lesson-${lessonId}`)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
                      };
                      return (
                        <React.Fragment key={course.id}>
                        {showTrailHeader && (
                          <h4 className="mt-2 flex flex-wrap items-center gap-2 text-sm font-black uppercase tracking-wide text-white">
                            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: trail?.color ?? '#94A3B8' }} />
                            Trilha {trail?.label ?? 'Outros cursos'}
                          </h4>
                        )}
                        <article className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-3 sm:p-4">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h4 className="min-w-0 flex-1 font-black leading-snug text-white">{course.title}</h4>
                            {course.system && <span className="rounded-full border border-tech-destaque/40 px-2.5 py-1 text-[11px] font-black text-slate-200">{course.system}</span>}
                            {isCourseRebuilding(course.id) && <span className="rounded-full border border-amber-400/60 bg-amber-400/10 px-2.5 py-1 text-[11px] font-black text-amber-200">🏗️ {REBUILDING_LABEL}</span>}
                            <span className="rounded-full bg-tech-destaque/15 px-2.5 py-1 text-[11px] font-black text-tech-destaque">{formatHours(course.hours)} de conteúdo online{course.recommendedPracticeHours ? ` + até ${formatHours(course.recommendedPracticeHours)} prática recomendada` : ''}</span>
                          </div>
                          {course.subtitle && <p className="mt-1 text-sm font-bold text-tech-destaque">{course.subtitle}</p>}
                          {isCourseRebuilding(course.id) && (
                            <p className="mt-2 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100">
                              🏗️ {REBUILDING_NOTE}
                            </p>
                          )}
                          <p className="mt-2 text-sm leading-relaxed text-slate-300">{course.objective}</p>
                          <p className="mt-1 text-xs text-slate-400">
                            Para: {course.audience} · Pré-requisito: {course.prerequisite} · {ids.length} aulas · carga online calculada do conteúdo e das avaliações, registrada no certificado após a prova final; prática guiada evidenciada à parte, autoavaliada e não supervisionada
                            {!course.published && ' · OCULTO (admin)'}
                          </p>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-tech-cartao">
                            <div className="h-full bg-tech-destaque" style={{ width: `${ids.length ? (doneIds / ids.length) * 100 : 0}%` }} />
                          </div>
                          <p className="mt-1 text-xs font-bold text-slate-300">
                            {doneIds} de {ids.length} aulas concluídas
                            {myAttempts.length > 0 && <> · notas: {course.modules.map((_, i) => {
                              const b = bestScore('section', i);
                              return `seção ${i + 1} ${b === undefined ? '—' : b}`;
                            }).join(' · ')} · final {bestScore('final') ?? '—'}</>}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button type="button" onClick={() => setOpenCourse(open ? '' : course.id)}
                              className="inline-flex min-h-[44px] items-center rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo">
                              {open ? 'Fechar curso' : doneIds ? 'Continuar curso' : 'Começar curso'}
                            </button>
                            <ApostilaButton course={course} />
                            {student?.platformAdmin && (
                              <button type="button" disabled={!!courseAdminBusy} onClick={async () => {
                                  if (!token || courseAdminBusy) return;
                                  setCourseAdminBusy(`publish:${course.id}`);
                                  setCourseAdminMsg((m) => ({ ...m, [course.id]: course.published ? 'Ocultando…' : 'Publicando…' }));
                                  try {
                                    const r = await adminUpdateCourse(token, course.id, { published: !course.published });
                                    if (r.ok && Array.isArray(r.data.courses)) {
                                      setCourses(r.data.courses as FreeCourse[]);
                                      setCourseAdminMsg((m) => ({ ...m, [course.id]: course.published ? 'Curso ocultado ✓' : 'Curso publicado ✓' }));
                                    } else {
                                      setCourseAdminMsg((m) => ({ ...m, [course.id]: `Não consegui ${course.published ? 'ocultar' : 'publicar'}: ${r.error || 'erro do servidor'}. Nada mudou — tente de novo.` }));
                                    }
                                  } catch {
                                    setCourseAdminMsg((m) => ({ ...m, [course.id]: 'Servidor indisponível. Nada mudou — confira a internet e tente de novo.' }));
                                  } finally { setCourseAdminBusy(''); }
                                }}
                                className="inline-flex min-h-[48px] items-center rounded-xl border border-tech-borda px-4 py-2.5 text-xs font-black text-slate-200 disabled:opacity-50">
                                {courseAdminBusy === `publish:${course.id}` ? 'Salvando…' : course.published ? 'Ocultar (admin)' : 'Publicar (admin)'}
                              </button>
                            )}
                            {student?.platformAdmin && (
                              <button type="button" disabled={!!courseAdminBusy} onClick={async () => {
                                  if (!token || courseAdminBusy) return;
                                  const title = window.prompt('Título do curso', course.title); if (!title) return;
                                  // Carga online certificada é calculada do conteúdo/avaliações; prática recomendada fica à parte. Não editável.
                                  const objective = window.prompt('Descrição/objetivo', course.objective) || course.objective;
                                  setCourseAdminBusy(`edit:${course.id}`);
                                  setCourseAdminMsg((m) => ({ ...m, [course.id]: 'Salvando edição…' }));
                                  try {
                                    const r = await adminUpdateCourse(token, course.id, { title, objective });
                                    if (r.ok && Array.isArray(r.data.courses)) {
                                      setCourses(r.data.courses as FreeCourse[]);
                                      setCourseAdminMsg((m) => ({ ...m, [course.id]: 'Edição salva ✓' }));
                                    } else {
                                      setCourseAdminMsg((m) => ({ ...m, [course.id]: `Não consegui salvar: ${r.error || 'erro do servidor'}. Nada mudou — tente de novo.` }));
                                    }
                                  } catch {
                                    setCourseAdminMsg((m) => ({ ...m, [course.id]: 'Servidor indisponível. Nada mudou — confira a internet e tente de novo.' }));
                                  } finally { setCourseAdminBusy(''); }
                                }}
                                className="inline-flex min-h-[48px] items-center rounded-xl border border-tech-borda px-4 py-2.5 text-xs font-black text-slate-200 disabled:opacity-50">
                                {courseAdminBusy === `edit:${course.id}` ? 'Salvando…' : 'Editar (admin)'}
                              </button>
                            )}
                            {student?.platformAdmin && courseAdminMsg[course.id] && (
                              <p role="status" className="w-full text-sm font-bold text-[#FACC15]">{courseAdminMsg[course.id]}</p>
                            )}
                          </div>
                          {open && token && (
                            <div className="mt-4 space-y-4">
                              {course.id === 'diagnostico-automotivo-essencial' && (
                                <>
                                  <InitialDiagnostic onPick={setCargoTrack} />
                                  <CargoTrackPicker value={cargoTrack} onChange={setCargoTrack} />
                                  <SpacedReview
                                    sections={course.modules.map((m, i) => ({ key: `${course.id}:${i}`, title: m.title }))
                                      .filter((_, i) => sectionOk(i))}
                                    onReview={(key) => {
                                      const i = Number(key.split(':').pop());
                                      const first = course.modules[i]?.lessons[0];
                                      if (first) reviewLesson(first.id);
                                    }} />
                                </>
                              )}
                              {course.id === 'diagnostico-automotivo-essencial' && (
                                <div role="alert" className="rounded-xl border-2 border-red-500/60 bg-red-950/50 p-3.5 text-sm leading-relaxed text-red-100">
                                  <p className="font-black text-white">⛔ Regra de parada — antes de qualquer prática</p>
                                  <p className="mt-1"><strong>Híbrido, elétrico ou 48 V:</strong> cabo ou conector laranja é alta tensão. Reconheça e não toque: não solte conector, não meça e não desmonte sem formação e procedimento do fabricante.</p>
                                  <p className="mt-1"><strong>Airbag e pré-tensionador:</strong> não meça resistência, não solte conector com bateria ligada e respeite o tempo de descarga e a cinta do volante do manual. Sem preparo, não toque.</p>
                                  <p className="mt-1"><strong>Elevador:</strong> confira capacidade, pontos de apoio do modelo, travas engatadas e área livre antes de subir; nunca trabalhe sob carro só no macaco.</p>
                                </div>
                              )}
                              {course.id === 'diagnostico-automotivo-essencial' && <GuiasRapidosOficia />}
                              {course.id === 'gestao-clinicas-estetica-sante-do-portao-ao-lixo' && (
                                <>
                                  <SanteSourcesBox course={course} />
                                  <SanteFinanceSimulator />
                                  <SantePracticePanel token={token} course={course} practice={practice}
                                    onSaved={(next, certs) => {
                                      setPractice(next);
                                      if (Array.isArray(certs)) setCourseCerts(certs as CourseCertificate[]);
                                    }} />
                                </>
                              )}
                              {course.modules.map((mod, mi) => {
                                const locked = mi > 0 && !sectionOk(mi - 1);
                                const modDone = mod.lessons.every((l) => progressByLesson.get(l.id)?.completedAt);
                                return (
                                <div key={mod.title} className={locked ? 'opacity-70' : ''}>
                                  <p className="text-xs font-black uppercase tracking-wide text-tech-destaque">
                                    Seção {mi + 1} — {mod.title}{TRACK_SECTIONS[cargoTrack]?.includes(mi) ? ' · ★ sua trilha' : ''}
                                    {locked && ' · 🔒 aprove na seção anterior (nota ≥ 60) para avançar'}
                                    {sectionOk(mi) && ' · ✓ aprovada'}
                                  </p>
                                  {mod.intro && (
                                    <div className="mt-2 rounded-xl border border-tech-destaque/30 bg-tech-destaque/5 p-3.5 text-sm leading-relaxed text-slate-300">
                                      <p className="text-xs font-black uppercase tracking-wide text-tech-destaque">
                                        Perspectiva desta seção{mod.introMinutes ? ` · leitura de ${mod.introMinutes} min` : ''}
                                      </p>
                                      <p className="mt-1.5">{mod.intro.perspectiva}</p>
                                      <p className="mt-2.5 text-xs font-black uppercase tracking-wide text-slate-400">Ao final, você vai saber</p>
                                      <ul className="mt-1 space-y-1">
                                        {mod.intro.competencias.map((c) => (
                                          <li key={c} className="flex gap-2"><span className="text-tech-destaque">▸</span>{c}</li>
                                        ))}
                                      </ul>
                                      <p className="mt-2.5"><strong className="text-white">Por que importa:</strong> {mod.intro.importancia}</p>
                                      <p className="mt-1.5"><strong className="text-white">Na cadeia:</strong> {mod.intro.fluxo}</p>
                                      <p className="mt-1.5 text-amber-200"><strong>Erro que esta seção evita:</strong> {mod.intro.erroEvita}</p>
                                      <p className="mt-1.5"><strong className="text-white">Como saber que aprendeu:</strong> {mod.intro.comoSaber}</p>
                                    </div>
                                  )}
                                  {(() => {
                                    // Cena/modelo 3D é da seção e aparece uma vez só,
                                    // no topo — não repetido em cada lição. Modelo 3D
                                    // registrado (LESSON_EXTRA.model3d) pareia com a
                                    // cena da mesma lição como vista alternativa; sem
                                    // cena, o painel 3D entra avulso ao lado da
                                    // ilustração. Chave sem registro não mostra nada.
                                    const sceneIds = [...new Set(mod.lessons
                                      .map((l) => l.scene).filter(Boolean) as string[])];
                                    const modelByScene = new Map<string, string>();
                                    const standaloneModels: string[] = [];
                                    for (const l of mod.lessons) {
                                      if (!l.model3d || !lesson3DModel(l.model3d)) continue;
                                      if (l.scene && sceneIds.includes(l.scene)) modelByScene.set(l.scene, l.model3d);
                                      else if (!standaloneModels.includes(l.model3d)) standaloneModels.push(l.model3d);
                                    }
                                    const hasVisual = sceneIds.length > 0 || standaloneModels.length > 0;
                                    return (
                                      <div className="mt-2 space-y-2">
                                        <p className="text-[11px] font-black uppercase tracking-wide text-slate-400">
                                          Passo 1 · Veja {standaloneModels.length && !sceneIds.length ? 'o modelo 3D e a ilustração da seção' : 'a ilustração da seção'}{hasVisual ? ' e toque nos pontos' : ' e os pontos numerados'}. Passo 2 · Abra as lições abaixo, uma de cada vez.
                                        </p>
                                        {sceneIds.map((sceneId) => (
                                          <div key={sceneId}>
                                            <InteractiveDiagram sceneId={sceneId} model3dKey={modelByScene.get(sceneId)} />
                                          </div>
                                        ))}
                                        {standaloneModels.map((modelKey) => (
                                          <div key={modelKey}>
                                            <Lesson3DPanel modelKey={modelKey} />
                                          </div>
                                        ))}
                                        {!sceneIds.length && (
                                          <CourseIllustration
                                            courseId={course.id}
                                            sectionTitle={mod.title}
                                            sectionIndex={mi}
                                          />
                                        )}
                                      </div>
                                    );
                                  })()}
                                  <MusicSectionLab courseId={course.id} sectionIndex={mi} />
                                  <StringSectionLab courseId={course.id} sectionIndex={mi} />
                                  <PianoSectionLab courseId={course.id} sectionIndex={mi} />
                                  <ViolaSectionLab courseId={course.id} sectionIndex={mi} />
                                  <div className="mt-2 space-y-2">
                                    {mod.lessons.map((lesson) => {
                                      const done = Boolean(progressByLesson.get(lesson.id)?.completedAt);
                                      const lOpen = openLesson === lesson.id;
                                      return (
                                        <div key={lesson.id} id={`lesson-${lesson.id}`} className="rounded-xl border border-tech-borda bg-tech-cartao p-3 sm:p-3.5">
                                          <button type="button" onClick={() => setOpenLesson(lOpen ? '' : lesson.id)}
                                            className="flex min-h-[48px] w-full flex-col items-start justify-center gap-0.5 text-left sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                                            <span className="text-sm font-bold text-white">{done ? '✓ ' : locked ? '🔒 ' : ''}{lesson.title}</span>
                                            <span className="shrink-0 text-xs text-slate-400">
                                              {lesson.minutes} min{lesson.readingMinutes !== undefined && lesson.practiceMinutes !== undefined
                                                ? ` (leitura ${lesson.readingMinutes} + prática ${lesson.practiceMinutes}${lesson.schematicMinutes ? ` + esquema ${lesson.schematicMinutes}` : ''}${lesson.sceneMinutes ? ` + cena ${lesson.sceneMinutes}` : ''}${lesson.model3dMinutes ? ` + modelo 3D ${lesson.model3dMinutes}` : ''})` : ''}
                                            </span>
                                          </button>
                                          {lOpen && (
                                            <div className="mt-3 space-y-2 text-sm leading-relaxed text-slate-300">
                                              {lesson.body.map((para, i) => <p key={i}>{para}</p>)}
                                              <LessonAudio title={lesson.title} paragraphs={lesson.body} />
                                              <DeepLesson lesson={lesson} />
                                              {(lesson.schematics || []).map((schematic) => (
                                                <div key={schematic.id}>
                                                  <SchematicDiagram schematic={schematic} />
                                                </div>
                                              ))}
                                              {lesson.difficulty && (
                                                <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-amber-200">
                                                  <strong>Dificuldade comum:</strong> {lesson.difficulty}
                                                </p>
                                              )}
                                              {lesson.tip && (
                                                <p className="rounded-lg border border-tech-destaque/40 bg-tech-destaque/5 p-2.5 text-tech-destaque">
                                                  <strong>{course.id === 'diagnostico-automotivo-essencial' ? 'Dica de bancada:' : 'Dica prática:'}</strong> {lesson.tip}
                                                </p>
                                              )}
                                              {lesson.deep && (
                                                <PracticeEvidence lessonId={lesson.id}
                                                  practice={lesson.deep.practice}
                                                  practiceMinutes={lesson.deep.practiceMinutes}
                                                  workshop={course.id === 'diagnostico-automotivo-essencial'} />
                                              )}
                                              <ul className="space-y-1">
                                                {lesson.checklist.map((item) => (
                                                  <li key={item} className="flex gap-2"><span className="text-tech-destaque">▸</span>{item}</li>
                                                ))}
                                              </ul>
                                              {!done && !locked && (
                                                <button type="button" disabled={busyLesson === lesson.id}
                                                  onClick={() => void handleComplete({ id: lesson.id } as EscolaLesson)}
                                                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo disabled:opacity-50">
                                                  <CheckCircle2 className="h-4 w-4" /> Concluir aula
                                                </button>
                                              )}
                                              {!done && locked && (
                                                <p className="text-xs font-bold text-amber-200">
                                                  Seção bloqueada: tire pelo menos 60 na avaliação da seção anterior para avançar.
                                                </p>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                  <div className="mt-3">
                                    <ExamPanel token={token} course={course} kind="section" sectionIndex={mi}
                                      enabled={!locked && modDone}
                                      disabledReason={locked
                                        ? 'Seção bloqueada: aprove na avaliação anterior (nota mínima 60) para avançar.'
                                        : 'Conclua todas as aulas desta seção para liberar a avaliação.'}
                                      bestScore={bestScore('section', mi)}
                                      attemptsCount={attemptCount('section', mi)}
                                      onReviewLesson={reviewLesson}
                                      onDone={(attempts, certs) => {
                                        setExamAttempts(attempts);
                                        if (certs) setCourseCerts(certs);
                                        if (attempts.some((a) => a.courseId === course.id && a.kind === 'section' && a.sectionIndex === mi && a.passed)) {
                                          scheduleReview(`${course.id}:${mi}`);
                                        }
                                      }} />
                                  </div>
                                </div>
                                );
                              })}
                              <ExamPanel token={token} course={course} kind="final"
                                enabled={allSectionsOk && doneIds === ids.length}
                                disabledReason="Prova final liberada após concluir as aulas e aprovar em todas as seções (nota mínima 60 em cada)."
                                bestScore={bestScore('final')}
                                attemptsCount={attemptCount('final')}
                                onReviewLesson={reviewLesson}
                                onDone={(attempts, certs) => {
                                  setExamAttempts(attempts);
                                  if (certs) setCourseCerts(certs);
                                }} />
                              {myAttempts.length > 0 && (
                                <div className="rounded-xl border border-tech-borda bg-tech-cartao p-3.5 text-xs leading-relaxed text-slate-300">
                                  <p className="font-black text-white">Suas notas neste curso</p>
                                  <ul className="mt-1 space-y-0.5">
                                    {myAttempts.slice(0, 8).map((a, i) => (
                                      <li key={i}>
                                        {a.kind === 'final' ? 'Prova final' : `Seção ${a.sectionIndex + 1}`} — nota {a.score}
                                        {' '}({a.passed ? 'aprovado ✓' : 'abaixo de 60 — revisar'}) ·{' '}
                                        {new Date(a.createdAt).toLocaleDateString('pt-BR')}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}
                        </article>
                        </React.Fragment>
                      );
                      })}
                  </div>
                </div>
              )}

              <details className="mt-6 rounded-2xl border border-tech-borda bg-tech-fundo/40 p-3 sm:p-4">
                <summary className="min-h-[44px] cursor-pointer text-base font-black text-white">
                  Tech · Oficina — material complementar: casos reais fechados da rede, quando houver
                </summary>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Dentro da trilha Tech · Oficina, sem competir com os cursos: só aparece caso real
                  fechado e anonimizado da rede (mínimo de 3 parecidos) — sem placa, cliente ou nome
                  da oficina. Os casos escritos dentro das lições do curso são exemplos ilustrativos.
                </p>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                  <span>
                    Seu progresso: {completedCount} de {lessons.length} lições
                  </span>
                  <span className="text-tech-destaque">{progressPct}%</span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-tech-fundo">
                  <div
                    className="h-full rounded-full bg-tech-destaque transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {stats && (stats.totalCases !== undefined || stats.codes !== undefined || proofAccuracy) && (
                <div className="mt-4 flex flex-wrap gap-2 text-xs font-bold text-slate-300">
                  {stats.totalCases !== undefined && (
                    <span className="rounded-full border border-tech-borda bg-tech-fundo px-3 py-1.5">
                      <strong className="text-tech-destaque">{stats.totalCases}</strong> casos
                      anonimizados na base
                    </span>
                  )}
                  {stats.codes !== undefined && (
                    <span className="rounded-full border border-tech-borda bg-tech-fundo px-3 py-1.5">
                      <strong className="text-tech-destaque">{stats.codes}</strong> códigos de falha
                    </span>
                  )}
                  {proofAccuracy && (
                    <span className="rounded-full border border-tech-borda bg-tech-fundo px-3 py-1.5">
                      Prova da peça que resolveu:{' '}
                      <strong className="text-tech-destaque">{proofAccuracy}</strong>
                    </span>
                  )}
                </div>
              )}

              <h3 className="mt-4 text-sm font-black uppercase tracking-wide text-tech-destaque">Buscar nas lições da Oficina</h3>
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setTrail('todas');
                  void load(query, token);
                }}
              >
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Buscar por código (ex.: P0300), modelo ou sintoma"
                    aria-label="Buscar lição por código, modelo ou sintoma"
                    className={`${fieldCls} pl-11`}
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl bg-tech-destaque px-5 py-3 text-sm font-black text-tech-fundo transition hover:bg-tech-destaque/90 disabled:opacity-50"
                >
                  <Search className="h-4 w-4" /> Buscar
                </button>
              </form>

              {trails.length > 0 && (
                <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label="Trilhas por sistema">
                  <button
                    type="button"
                    onClick={() => setTrail('todas')}
                    aria-pressed={trail === 'todas'}
                    className={`min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 text-xs font-black ${
                      trail === 'todas'
                        ? 'bg-tech-destaque text-tech-fundo'
                        : 'border border-tech-borda bg-tech-fundo text-slate-300'
                    }`}
                  >
                    Todas as trilhas ({lessons.length})
                  </button>
                  {trails.map(({ system, count }) => (
                    <button
                      key={system}
                      type="button"
                      onClick={() => setTrail(system)}
                      aria-pressed={trail === system}
                      className={`min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 text-xs font-black ${
                        trail === system
                          ? 'bg-tech-destaque text-tech-fundo'
                          : 'border border-tech-borda bg-tech-fundo text-slate-300'
                      }`}
                    >
                      {system} ({count})
                    </button>
                  ))}
                </div>
              )}

              {error && (
                <div role="alert" className="mt-4 rounded-xl border border-red-500/50 bg-red-950/60 p-3.5 text-sm font-semibold text-red-200">
                  {error}
                </div>
              )}

              {loading && lessons.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">Carregando as lições…</p>
              ) : visibleLessons.length === 0 && !error ? (
                <div className="mt-4 rounded-2xl border border-tech-borda bg-tech-fundo/60 p-5 text-center">
                  <BookOpen className="mx-auto h-8 w-8 text-tech-destaque" />
                  <p className="mt-3 text-sm font-semibold leading-relaxed text-slate-200">
                    {searchedQuery
                      ? `Nenhuma lição para “${searchedQuery}” ainda.`
                      : 'A EDUCA aprende com casos fechados — feche o primeiro caso com causa real.'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Cada carro fechado com a causa de verdade vira lição para a rede inteira, sem
                    expor placa, cliente ou oficina.
                  </p>
                  {searchedQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        void load('', token);
                      }}
                      className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-tech-destaque/40 px-4 py-2.5 text-xs font-black text-tech-destaque"
                    >
                      Ver todas as lições
                    </button>
                  )}
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
                  {visibleLessons.map((lesson) => (
                    <div key={lesson.id} className="min-w-0">
                      <LessonCard
                        lesson={lesson}
                        progressItem={progressByLesson.get(lesson.id)}
                        onComplete={handleComplete}
                        onQuiz={handleQuiz}
                        busy={busyLesson === lesson.id}
                      />
                    </div>
                  ))}
                </div>
              )}
              </details>
            </section>
            <p className="mt-4 text-center text-xs text-slate-400">
              <a href="https://www.heniza.com" className="font-bold text-tech-destaque hover:underline">
                ← Voltar à HENIZA
              </a>{' '}
              · HENIZA EDUCA, filha da HENIZA Holding
            </p>
          </>
        )}
      </main>
      {token && <OficIAAssistant sector="universidade" viewSector="universidade" token={token} />}
    </div>
  );
}
