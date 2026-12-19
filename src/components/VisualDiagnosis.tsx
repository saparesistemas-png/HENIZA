import React, { useMemo, useState } from 'react';
import { FileDown, Loader2, Share2 } from 'lucide-react';
import { OpenPart2025Viewer, type Open2025Id } from './OpenPart2025';
import { buildBudgetPdf, downloadBlob } from '../services/budgetPdf';
import type { BudgetItem, OsItem } from './SectorScreens';

/**
 * Diagnóstico visual na aprovação do orçamento: cliente que não
 * entende o defeito não aprova. Mostra a peça viva 2025+ do
 * sistema diagnosticado (mesmas vistas e arquitetura da EDUCA,
 * carregadas sob demanda — sem duplicar peso), o defeito em
 * linguagem simples, o orçamento em PDF e Aprovar/Recusar no
 * mesmo fluxo, com a decisão registrada como na Fase 2.
 * O sistema é detectado do diagnóstico/itens e pode ser corrigido
 * pela equipe nos botões — nada é afirmado ao cliente sem a
 * equipe conferir.
 */

export const VISUAL_SYSTEMS: { id: Open2025Id; label: string; plain: string; keywords: RegExp }[] = [
  {
    id: 'alternador', label: 'Alternador inteligente',
    plain: 'O alternador é quem carrega a bateria com o carro ligado. Nos carros atuais ele conversa com o computador do carro e trabalha junto com o start-stop: quando ele falha, a bateria descarrega, a luz da bateria acende e o carro pode apagar e não pegar mais.',
    keywords: /alternador|regulador de tens|diodo|escova|correia.*carga|carga.*bateria|start.?stop|bateria.*(agm|efb)|sensor ibs|polia livre/i,
  },
  {
    id: 'motor', label: 'Motor turbo / injeção direta',
    plain: 'O motor é o coração do carro: queima o combustível e gera a força para andar. Nos motores atuais, turbo e injeção direta trabalham com pressão alta e eletrônica fina: um defeito aqui faz o carro falhar, perder força, gastar mais e pode danificar peças caras se continuar rodando.',
    keywords: /motor|turbo|bico|inje[çc][ãa]o|vela|bobina|cabe[çc]ote|pist[ãa]o|biela|virabrequim|comando de v[áa]lvula|bomba de (alta|combust)/i,
  },
  {
    id: 'cambio', label: 'Câmbio automático / CVT',
    plain: 'O câmbio é quem passa a força do motor para as rodas, trocando as marchas. Nos automáticos e CVT atuais, o trabalho é feito por óleo sob pressão, correia ou engrenagens e eletrônica: defeito aqui faz o carro trepidar, patinar, demorar para sair ou entrar em modo de emergência.',
    keywords: /c[âa]mbio|transmiss[ãa]o|cvt|conversor de torque|embreagem|marcha|corpo de v[áa]lvula|solenoide/i,
  },
  {
    id: 'freio', label: 'Freio com EPB',
    plain: 'O freio é o que para o carro com segurança. Nos carros atuais, além do disco e da pastilha, há motor elétrico do freio de estacionamento e sensor de ABS em cada roda: defeito aqui alonga a distância de parada, faz ruído e acende luz no painel.',
    keywords: /freio|pastilha|disco de freio|pin[çc]a|epb|abs|fluido de freio|cilindro mestre|servo.?freio/i,
  },
  {
    id: 'direcao', label: 'Direção elétrica EPS',
    plain: 'A direção é o que vira as rodas quando você gira o volante. Nos carros atuais ela é elétrica, com motor e sensores: defeito aqui deixa o volante pesado, faz ruído ao esterçar e acende luz no painel, afetando o controle do carro.',
    keywords: /dire[çc][ãa]o|eps|caixa de dire|cremalheira|terminal de dire|coluna de dire|volante pesado/i,
  },
  {
    id: 'suspensao', label: 'Suspensão',
    plain: 'A suspensão segura o carro no chão e absorve os buracos. Amortecedor, mola, bandeja e buchas trabalham juntos: defeito aqui faz ruído em lombada, desgasta o pneu torto e deixa o carro instável em curva e frenagem.',
    keywords: /suspens[ãa]o|amortecedor|mola|bandeja|bieleta|bucha|piv[ôo]|coxim|batente|barra estabilizadora/i,
  },
];

export function detectVisualSystem(os: OsItem, items: BudgetItem[]): Open2025Id | null {
  const text = [
    os.diagnosis?.problemName || '',
    ...(os.diagnosis?.probableParts || []),
    ...items.map((i) => i.description),
    os.symptom || '',
  ].join(' ');
  let best: Open2025Id | null = null;
  let bestScore = 0;
  for (const sys of VISUAL_SYSTEMS) {
    const hits = text.match(new RegExp(sys.keywords.source, 'gi'))?.length || 0;
    if (hits > bestScore) { bestScore = hits; best = sys.id; }
  }
  return best;
}

const EXPLODED_LOADERS: Record<Open2025Id, () => Promise<{ VIVO: { exploded: string } }>> = {
  alternador: () => import('./open2025/vivo/alternadorVivoData') as unknown as Promise<{ VIVO: { exploded: string } }>,
  motor: () => import('./open2025/vivo/motorVivoData') as unknown as Promise<{ VIVO: { exploded: string } }>,
  cambio: () => import('./open2025/vivo/cambioVivoData') as unknown as Promise<{ VIVO: { exploded: string } }>,
  freio: () => import('./open2025/vivo/freioVivoData') as unknown as Promise<{ VIVO: { exploded: string } }>,
  direcao: () => import('./open2025/vivo/direcaoVivoData') as unknown as Promise<{ VIVO: { exploded: string } }>,
  suspensao: () => import('./open2025/vivo/suspensaoVivoData') as unknown as Promise<{ VIVO: { exploded: string } }>,
};

type Props = {
  os: OsItem;
  items: BudgetItem[];
  total: number;
  dueDate?: string;
  busy: boolean;
  channel: string;
  setChannel: (v: string) => void;
  waitingPart: boolean;
  setWaitingPart: (v: boolean) => void;
  onDecision: (approved: boolean) => void;
  setSuccessToast: (msg: string | null) => void;
};

const inputCls =
  'w-full rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none';
const labelCls = 'block text-xs font-bold text-slate-300 space-y-1.5';
const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

export default function VisualDiagnosis({
  os, items, total, dueDate, busy, channel, setChannel,
  waitingPart, setWaitingPart, onDecision, setSuccessToast,
}: Props) {
  const detected = useMemo(() => detectVisualSystem(os, items), [os, items]);
  const [picked, setPicked] = useState<Open2025Id | null | undefined>(undefined);
  const systemId = picked === undefined ? detected : picked;
  const system = VISUAL_SYSTEMS.find((s) => s.id === systemId) || null;
  const [pdfBusy, setPdfBusy] = useState(false);
  const decision = os.budget?.clientDecision;

  const makePdf = async (): Promise<{ blob: Blob; filename: string } | null> => {
    if (total <= 0 || items.length === 0) {
      setSuccessToast('Monte o orçamento com itens e valores antes de gerar o PDF.');
      return null;
    }
    setPdfBusy(true);
    try {
      let exploded: string | null = null;
      if (systemId) {
        try { exploded = (await EXPLODED_LOADERS[systemId]()).VIVO.exploded; } catch { exploded = null; }
      }
      const blob = await buildBudgetPdf({
        plate: os.plate,
        vehicle: os.vehicle || '',
        customer: os.customer || '',
        symptom: os.symptom || '',
        problemName: os.diagnosis?.problemName || '',
        systemLabel: system?.label || '',
        explanation: system?.plain ||
          'A oficina diagnosticou o defeito acima e montou este orçamento com as peças e a mão de obra necessárias.',
        estimatedTime: os.diagnosis?.estimatedTime || '',
        items,
        total,
        dueDate,
        decision: decision || null,
        explodedImage: exploded,
      });
      return { blob, filename: `orcamento-${os.plate.toLowerCase()}.pdf` };
    } catch {
      setSuccessToast('Não consegui gerar o PDF agora. Tenta de novo.');
      return null;
    } finally {
      setPdfBusy(false);
    }
  };

  const downloadPdf = async () => {
    const pdf = await makePdf();
    if (pdf) {
      downloadBlob(pdf.blob, pdf.filename);
      setSuccessToast('PDF do orçamento gerado. Envia para o cliente junto com a explicação.');
    }
  };

  const sharePdf = async () => {
    const pdf = await makePdf();
    if (!pdf) return;
    const file = new File([pdf.blob], pdf.filename, { type: 'application/pdf' });
    const nav = navigator as Navigator & {
      canShare?: (d: { files: File[] }) => boolean;
      share?: (d: { files: File[]; title: string; text: string }) => Promise<void>;
    };
    if (nav.canShare?.({ files: [file] }) && nav.share) {
      try {
        await nav.share({
          files: [file],
          title: `Orçamento ${os.plate}`,
          text: `Olá${os.customer ? `, ${os.customer}` : ''}! Segue o orçamento do seu carro (${os.plate}) com o diagnóstico explicado e a peça aberta na imagem. Total: ${brl(total)}. Qualquer dúvida, me chama.`,
        });
        return;
      } catch {
        return; // pessoa cancelou o compartilhamento
      }
    }
    downloadBlob(pdf.blob, pdf.filename);
    setSuccessToast('Compartilhamento direto não disponível aqui: baixei o PDF para você enviar.');
  };

  return (
    <div className="space-y-3 rounded-xl border border-tech-destaque/40 bg-tech-fundo p-3">
      <div>
        <p className="text-sm font-black text-white">Diagnóstico visual para o cliente aprovar</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
          Mostre a peça do sistema diagnosticado girando e abrindo, com o defeito em linguagem
          simples. Cliente que entende o defeito aprova o orçamento.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5" aria-label="Sistema do diagnóstico">
        {VISUAL_SYSTEMS.map((s) => (
          <button
            key={s.id} type="button" aria-pressed={systemId === s.id}
            onClick={() => setPicked(s.id)}
            className={`min-h-[40px] min-w-0 rounded-full px-3 py-1.5 text-xs font-bold ${
              systemId === s.id
                ? 'bg-tech-destaque text-tech-fundo'
                : 'border border-tech-borda text-slate-200'}`}
          >
            {s.label}
          </button>
        ))}
        <button
          type="button" aria-pressed={systemId === null}
          onClick={() => setPicked(null)}
          className={`min-h-[40px] min-w-0 rounded-full px-3 py-1.5 text-xs font-bold ${
            systemId === null
              ? 'bg-tech-destaque text-tech-fundo'
              : 'border border-tech-borda text-slate-200'}`}
        >
          Sem peça visual
        </button>
      </div>
      {detected && picked === undefined && (
        <p className="text-[11px] text-slate-500">
          Sistema detectado do diagnóstico — confere e troca nos botões se estiver errado.
        </p>
      )}

      {system ? (
        <>
          <div className="rounded-xl border border-tech-borda bg-tech-cartao p-3 text-sm leading-relaxed text-slate-200">
            <p className="font-black text-white">Em linguagem simples, para o cliente:</p>
            {os.symptom && <p className="mt-1">Você relatou: “{os.symptom}”.</p>}
            {os.diagnosis?.problemName && (
              <p className="mt-1">
                <strong>Diagnóstico da oficina:</strong> {os.diagnosis.problemName}{/[.!?]$/.test(os.diagnosis.problemName.trim()) ? '' : '.'}
                {os.diagnosis.probableParts?.length
                  ? ` Peças envolvidas: ${os.diagnosis.probableParts.join(', ')}.`
                  : ''}
              </p>
            )}
            <p className="mt-1">{system.plain}</p>
            <p className="mt-1">
              Abaixo está a peça aberta: gire, desmonte peça por peça e veja por dentro onde o
              defeito mora. O orçamento completo vai em PDF, total de <strong>{brl(total)}</strong>.
            </p>
          </div>
          <OpenPart2025Viewer systemId={system.id} />
        </>
      ) : (
        <p className="rounded-xl border border-tech-borda bg-tech-cartao p-3 text-sm text-slate-300">
          Nenhum sistema visual escolhido para este diagnóstico. Escolha um sistema acima para
          mostrar a peça ao cliente, ou siga só com o PDF do orçamento.
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button" disabled={pdfBusy || busy} onClick={() => void downloadPdf()}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-tech-destaque/50 bg-tech-cartao px-3 py-3 text-sm font-black text-tech-destaque disabled:opacity-50"
        >
          {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
          Orçamento em PDF
        </button>
        <button
          type="button" disabled={pdfBusy || busy} onClick={() => void sharePdf()}
          className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-3 py-3 text-sm font-black text-slate-100 disabled:opacity-50"
        >
          <Share2 className="h-4 w-4" /> Enviar ao cliente
        </button>
      </div>

      <div className="space-y-2 border-t border-tech-borda pt-3">
        <p className="text-sm font-black text-white">Decisão do cliente</p>
        {decision ? (
          <p className="text-sm text-slate-300">
            {decision.decision === 'aprovado' ? 'Aprovado' : 'Recusado'} por {decision.by} via{' '}
            {decision.channel} em {new Date(decision.at).toLocaleString('pt-BR')} (registrado por{' '}
            {decision.recordedBy}).
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <label className={labelCls}>
                <span>Como ele respondeu</span>
                <select value={channel} onChange={(e) => setChannel(e.target.value)} className={inputCls}>
                  <option value="telefone">Telefone</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="presencial">Presencial</option>
                  <option value="e-mail">E-mail</option>
                </select>
              </label>
              <label className="flex items-end gap-2 pb-3 text-sm font-bold text-slate-200">
                <input
                  type="checkbox" checked={waitingPart}
                  onChange={(e) => setWaitingPart(e.target.checked)} className="h-5 w-5"
                />
                Aguardando peça
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button" disabled={busy || total <= 0}
                onClick={() => onDecision(true)}
                className="min-h-[56px] rounded-xl bg-emerald-500 px-4 py-3 text-base font-black text-tech-fundo disabled:opacity-50"
              >
                Cliente aprovou
              </button>
              <button
                type="button" disabled={busy || total <= 0}
                onClick={() => onDecision(false)}
                className="min-h-[56px] rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-base font-black text-red-300 disabled:opacity-50"
              >
                Cliente recusou
              </button>
            </div>
            <p className="text-[11px] leading-snug text-slate-500">
              A decisão fica registrada com nome, canal, data e quem registrou. Aprovou, o carro
              vai para a Execução; recusou, volta para a Recepção.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
