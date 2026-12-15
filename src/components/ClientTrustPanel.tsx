import React, { useEffect, useState } from 'react';
import { Link2, RefreshCw, Copy, Check, ShieldCheck } from 'lucide-react';
import {
  createApprovalRequest,
  listLocalApprovals,
  refreshApproval,
  confirmPaymentReceipt,
  whatsappClientLink,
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

const CFG_KEY = 'oficia_cliente_cfg_v1';
const statusLabel: Record<string, string> = {
  pending: 'aguardando aprovação',
  approved: 'aprovado',
  rejected: 'não aprovado',
  expired: 'link vencido',
};

export default function ClientTrustPanel(props: Props) {
  const { plate, vehicleLabel, budgetTotal, setSuccessToast } = props;
  const [open, setOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Array<ApprovalItem & { url?: string }>>([]);
  const [lastUrl, setLastUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pixKey, setPixKey] = useState('henizacult@gmail.com');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [deadline, setDeadline] = useState('');
  const [approvalCeiling, setApprovalCeiling] = useState(800);

  useEffect(() => {
    try {
      const cfg = JSON.parse(localStorage.getItem(CFG_KEY) || '{}');
      if (cfg.pixKey) setPixKey(cfg.pixKey);
      if (cfg.whatsapp) setWhatsapp(cfg.whatsapp);
      if (cfg.email) setEmail(cfg.email);
      if (Number(cfg.approvalCeiling) > 0) setApprovalCeiling(Number(cfg.approvalCeiling));
    } catch { /* padrão */ }
  }, []);

  const reload = () =>
    setItems(listLocalApprovals().filter((i) => i.kind === 'cliente' && (!plate || i.plate === plate.toUpperCase())));

  useEffect(reload, [plate]);

  const saveCfg = (next: Record<string, string>) => {
    try {
      const cfg = { pixKey, whatsapp, email, approvalCeiling: String(approvalCeiling), ...next };
      localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    } catch { /* */ }
  };

  const create = async (parent?: ApprovalItem) => {
    if (!plate || plate.length < 5) {
      setSuccessToast('Informe a placa antes de gerar o link do cliente.');
      return;
    }
    setLoading(true);
    try {
      const evidence = props.evidenceImage
        ? [{ label: 'Foto do que foi encontrado', dataUrl: props.evidenceImage.startsWith('data:') ? props.evidenceImage : `data:image/jpeg;base64,${props.evidenceImage}` }]
        : undefined;
      const res = await createApprovalRequest({
        plate,
        chassis: props.chassis,
        vehicleLabel,
        problemName: props.problemName,
        diagnosticNotes: props.diagnosticNotes,
        budgetTotal,
        budgetItems: props.budgetItems,
        kind: 'cliente',
        pixKey: pixKey.trim() || undefined,
        contactWhatsapp: whatsapp.trim() || undefined,
        contactEmail: email.trim() || undefined,
        deadlineText: deadline.trim() || undefined,
        evidence,
        partsProof: props.partsProof,
        cheapChecks: props.cheapChecks,
        version: parent ? (parent.version || 1) + 1 : 1,
        parentId: parent?.id,
      });
      if (!res.ok || !res.url) {
        setSuccessToast(res.error || 'Não gerou o link (precisa estar online e logado).');
        return;
      }
      setLastUrl(res.url);
      reload();
      setSuccessToast(parent ? 'Link novo gerado — a aprovação anterior continua registrada.' : 'Link do cliente gerado — manda no WhatsApp dele.');
    } finally {
      setLoading(false);
    }
  };

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setSuccessToast('Link copiado.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSuccessToast('Falha ao copiar.');
    }
  };

  const inputCls = 'w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white';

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
          <label className="block text-xs text-slate-400 space-y-1">
            <span>Chave Pix da oficina (pode trocar — fica salva neste aparelho)</span>
            <input className={inputCls} value={pixKey} onChange={(e) => { setPixKey(e.target.value); saveCfg({ pixKey: e.target.value }); }} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-slate-400 space-y-1">
              <span>WhatsApp p/ comprovante</span>
              <input className={inputCls} value={whatsapp} placeholder="5511999999999" onChange={(e) => { setWhatsapp(e.target.value); saveCfg({ whatsapp: e.target.value }); }} />
            </label>
            <label className="block text-xs text-slate-400 space-y-1">
              <span>Prazo</span>
              <input className={inputCls} value={deadline} placeholder="Ex.: pronto sexta" onChange={(e) => setDeadline(e.target.value)} />
            </label>
          </div>
          <label className="block text-xs text-slate-400 space-y-1">
            <span>E-mail p/ comprovante (opcional)</span>
            <input className={inputCls} value={email} onChange={(e) => { setEmail(e.target.value); saveCfg({ email: e.target.value }); }} />
          </label>

          <label className="block text-xs text-slate-400 space-y-1">
            <span>Teto de aprovação da oficina (R$) — até esse valor, aprova na hora; passou, confere com o gestor antes de mexer</span>
            <input className={inputCls} type="number" min="0" step="50" value={approvalCeiling} onChange={(e) => { const v = Number(e.target.value) || 0; setApprovalCeiling(v); saveCfg({ approvalCeiling: String(v) }); }} />
          </label>
          {budgetTotal != null && budgetTotal > 0 && (
            <p className={budgetTotal <= approvalCeiling
              ? 'text-[11px] font-bold text-emerald-300 border border-emerald-500/30 bg-emerald-500/10 rounded-lg px-3 py-2'
              : 'text-[11px] font-bold text-amber-300 border border-amber-500/30 bg-amber-500/10 rounded-lg px-3 py-2'}>
              {budgetTotal <= approvalCeiling
                ? `Total de R$ ${budgetTotal.toFixed(2)} dentro do teto de R$ ${approvalCeiling.toFixed(2)} — aprova na hora, sem travar no balcão.`
                : `Total de R$ ${budgetTotal.toFixed(2)} acima do teto de R$ ${approvalCeiling.toFixed(2)} — conferência do gestor antes de mexer no carro.`}
            </p>
          )}

          {props.partsProof && props.partsProof.length > 0 && (
            <p className="text-[11px] text-slate-400">
              Prova da peça no link: {proofSummary(props.partsProof).condemned} condenada(s) com prova
              {proofSummary(props.partsProof).suspected > 0
                ? ` · ${proofSummary(props.partsProof).suspected} suspeita(s) — o cliente vê “confirmar antes de trocar”`
                : ' · nenhuma no palpite'}.
            </p>
          )}
          <button type="button" disabled={loading} onClick={() => void create()} className="w-full py-2.5 rounded-xl bg-emerald-500 text-tech-fundo text-xs font-black disabled:opacity-50">
            {loading ? 'Gerando…' : 'Gerar link do cliente'}
          </button>

          {lastUrl && (
            <div className="rounded-xl border border-tech-borda bg-tech-fundo/50 p-3 space-y-2">
              <p className="text-[10px] text-slate-500 break-all">{lastUrl}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void copy(lastUrl)} className="text-[10px] px-2 py-1 rounded border border-tech-borda text-slate-300 flex items-center gap-1">
                  {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copiar link
                </button>
                <a href={whatsappClientLink(lastUrl, vehicleLabel, budgetTotal)} target="_blank" rel="noreferrer" className="text-[10px] px-2 py-1 rounded border border-emerald-500/30 text-emerald-200 flex items-center gap-1">
                  <Link2 className="w-3 h-3" /> Mandar no WhatsApp
                </a>
              </div>
            </div>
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
                      onClick={async () => { const row = await refreshApproval(it.id); reload(); if (row) setSuccessToast(`Status: ${statusLabel[row.status] || row.status}`); }}>
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-slate-500">{it.problemName || '—'}{it.budgetTotal != null ? ` · R$ ${it.budgetTotal.toFixed(2)}` : ''}{(it.version || 1) > 1 ? ` · versão ${it.version}` : ''}</p>
                  <div className="flex flex-wrap gap-2">
                    {it.status === 'approved' && it.paymentStatus === 'awaiting_receipt' && (
                      <button type="button" className="text-[10px] px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 font-bold"
                        onClick={async () => { const row = await confirmPaymentReceipt(it.id); reload(); setSuccessToast(row ? 'Recebimento confirmado — baixa feita.' : 'Não confirmou (online/login).'); }}>
                        Confirmar recebimento do Pix
                      </button>
                    )}
                    <button type="button" className="text-[10px] px-2 py-1 rounded border border-tech-borda text-slate-300" onClick={() => void create(it)}>
                      Serviço extra: gerar link novo
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[10px] text-slate-500">A baixa do Pix é manual: o cliente manda o comprovante e você confirma aqui. Nada é cobrado sem ele aprovar no link.</p>
        </div>
      )}
    </section>
  );
}
