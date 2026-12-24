import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import {
  listLocalApprovals,
  refreshApproval,
  confirmPaymentReceipt,
  type ApprovalItem,
} from '../services/rentalApproval';
import { proofSummary, type CheapCheck, type PartProofItem } from '../services/partProof';

type Props = {
  plate: string;
  chassis?: string;
  vehicleLabel: string;
  problemName?: string;
  diagnosticNotes?: string;
  budgetTotal?: number;
  budgetItems?: Array<{ item: string; category?: string; estimatedCost: number }>;
  evidenceImage?: string | null;
  partsProof?: PartProofItem[];
  cheapChecks?: CheapCheck[];
  setSuccessToast: (msg: string | null) => void;
};

const statusLabel: Record<string, string> = {
  pending: 'aguardando aprovação',
  approved: 'aprovado',
  rejected: 'não aprovado',
  expired: 'link vencido',
};

export default function ClientTrustPanel(props: Props) {
  const { plate, setSuccessToast } = props;
  const [open, setOpen] = useState(true);
  const [items, setItems] = useState<Array<ApprovalItem & { url?: string }>>([]);

  const reload = () =>
    setItems(listLocalApprovals().filter((i) => i.kind === 'cliente' && (!plate || i.plate === plate.toUpperCase())));

  useEffect(reload, [plate]);

  return (
    <section className="bg-tech-cartao rounded-2xl border border-emerald-500/30 overflow-hidden">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <div>
            <p className="text-xs font-black text-white uppercase tracking-wide">Link do cliente · aprovação + Pix</p>
            <p className="text-[10px] text-slate-400">Ele vê foto, peças e total, aprova e paga pelo celular</p>
          </div>
        </div>
        <span className="text-[10px] font-bold text-emerald-300">{open ? 'Ocultar' : 'Abrir'}</span>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-tech-borda/60 pt-3">
          <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-200">
            Pix, recebedor, contatos e teto vêm do cadastro da oficina (gestor edita em Minha oficina).
            O link oficial nasce da OS na tela do Financeiro — aqui é só consulta do que já foi gerado.
          </p>
          {props.partsProof && props.partsProof.length > 0 && (
            <p className="text-[11px] text-slate-400">
              Prova da peça no link: {proofSummary(props.partsProof).condemned} condenada(s) com prova
              {proofSummary(props.partsProof).suspected > 0
                ? ` · ${proofSummary(props.partsProof).suspected} suspeita(s) — o cliente vê “confirmar antes de trocar”`
                : ' · nenhuma no palpite'}.
            </p>
          )}
          {items.length > 0 && (
            <ul className="space-y-2 max-h-56 overflow-y-auto">
              {items.slice(0, 8).map((it) => (
                <li key={it.id} className="text-[11px] rounded-lg border border-tech-borda px-2.5 py-2 space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <p className="text-white font-semibold">
                      {it.plate} · {statusLabel[it.status] || it.status}
                      {it.paymentStatus === 'awaiting_receipt' && <span className="text-amber-300"> · aguardando comprovante</span>}
                      {it.paymentStatus === 'confirmed' && <span className="text-emerald-300"> · Pix confirmado ✓</span>}
                    </p>
                    <button type="button" title="Atualizar status" className="text-slate-400 hover:text-white"
                      onClick={async () => { const row = await refreshApproval(it.id); reload(); setSuccessToast(row ? `Status: ${statusLabel[row.status] || row.status}` : 'Não consegui atualizar o status agora (online/login).'); }}>
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-slate-500">{it.problemName || '—'}{it.budgetTotal != null ? ` · R$ ${it.budgetTotal.toFixed(2)}` : ''}{(it.version || 1) > 1 ? ` · versão ${it.version}` : ''}</p>
                  <div className="flex flex-wrap gap-2">
                    {it.status === 'approved' && it.paymentStatus === 'awaiting_receipt' && (
                      <button type="button" className="text-[10px] px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 font-bold"
                        onClick={async () => { const r = await confirmPaymentReceipt(it.id, it.budgetTotal); reload(); setSuccessToast(r.item ? 'Recebimento confirmado — baixa feita na OS.' : (r.error || 'Não confirmou. A baixa não foi feita.')); }}>
                        Confirmar recebimento do Pix
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[10px] text-slate-500">A baixa do Pix é manual: o cliente manda o comprovante e você confirma aqui — a baixa anda a OS oficial no Financeiro. Link novo (serviço extra) nasce da OS na tela do Financeiro.</p>
        </div>
      )}
    </section>
  );
}
