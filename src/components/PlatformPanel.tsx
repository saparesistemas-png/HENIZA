import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Building2,
  Car,
  Check,
  ChevronDown,
  CirclePlay,
  Copy,
  GraduationCap,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import {
  WORKSHOP_STATUS_LABELS,
  createInvite,
  createWorkshop,
  fetchEscola,
  formatProofAccuracy,
  normalizeEscolaStats,
  emptyManagerForm,
  emptyWorkshopForm,
  fetchPlatform,
  setWorkshopStatus,
  updateWorkshop,
  validateManagerForm,
  validateWorkshopForm,
  workshopToForm,
  type ManagerFormData,
  type PlatformInvite,
  type Workshop,
  type WorkshopFormData,
  type EscolaStats,
  type WorkshopStatus,
} from '../services/platform';
import { ManagerFields, WorkshopFields, fieldCls, labelCls } from './WorkshopFormFields';
import { authHeaders } from '../services/onlineSession';

/**
 * Plataforma HENIZA (platformAdmin) × Minha oficina (gestor).
 * Usuário de setor não chega aqui: o acesso só é oferecido a
 * platformAdmin/gestor no OficIAWorkspace, e o servidor é quem manda
 * no formato da resposta (lista de oficinas × oficina própria).
 */

type Props = {
  platformAdmin?: boolean;
  onWorkshopUpdated?: (workshop: Workshop) => void;
  setSuccessToast: (msg: string | null) => void;
};

const STATUS_BADGE: Record<WorkshopStatus, string> = {
  teste: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  ativa: 'bg-tech-destaque/15 text-tech-destaque border-tech-destaque/40',
  suspensa: 'bg-red-500/15 text-red-300 border-red-500/40',
};

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('pt-BR');
}

function StatusBadge({ status }: { status: WorkshopStatus }) {
  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${STATUS_BADGE[status] || STATUS_BADGE.teste}`}
    >
      {WORKSHOP_STATUS_LABELS[status] || status}
    </span>
  );
}

function WorkshopMeta({ workshop }: { workshop: Workshop }) {
  const place = [workshop.city, workshop.state].filter(Boolean).join('/');
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
      {place && (
        <span className="inline-flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-tech-destaque" /> {place}
        </span>
      )}
      {typeof workshop.usersCount === 'number' && (
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5 text-tech-destaque" /> {workshop.usersCount}{' '}
          {workshop.usersCount === 1 ? 'usuário' : 'usuários'}
        </span>
      )}
      {typeof workshop.osCount === 'number' && (
        <span className="inline-flex items-center gap-1">
          <Car className="h-3.5 w-3.5 text-tech-destaque" /> {workshop.osCount} OS
        </span>
      )}
      {workshop.document && <span className="font-mono">{workshop.document}</span>}
      {workshop.whatsapp && <span>{workshop.whatsapp}</span>}
      {workshop.email && <span className="break-all">{workshop.email}</span>}
    </div>
  );
}

const primaryBtn =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-tech-destaque px-5 py-3 text-sm font-black text-tech-fundo transition hover:bg-tech-destaque/90 disabled:cursor-not-allowed disabled:opacity-50';
const ghostBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-tech-borda bg-tech-fundo px-4 py-2.5 text-xs font-bold text-slate-200 transition hover:border-tech-destaque/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Caixa da HENIZA no modelo 2%: configurar Pix recebedor/alíquota/teto,
 * ver por oficina/mês, fechar competência e registrar baixa manual.
 * A chave Pix mora só no servidor — nunca no código.
 */
function FeeAdminCard({ setSuccessToast }: { setSuccessToast: (m: string) => void }) {
  const [config, setConfig] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [form, setForm] = useState({ rate: '2', cap: '999', pixKey: '', pixReceiver: '' });
  const [payAmounts, setPayAmounts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const money = (c: number) => `R$ ${((c || 0) / 100).toFixed(2).replace('.', ',')}`;

  const load = useCallback(async () => {
    const res = await fetch('/api/platform?fee=1', { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) {
      setConfig(json.config); setRows(json.rows || []);
      setForm({
        rate: String((json.config.rateBps || 200) / 100),
        cap: String((json.config.capCents || 99900) / 100),
        pixKey: json.config.pixKey || '', pixReceiver: json.config.pixReceiver || '',
      });
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const post = async (body: Record<string, unknown>, okMsg: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/platform', {
        method: 'POST', headers: authHeaders(), body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não deu agora.');
      setSuccessToast(okMsg);
      await load();
    } catch (e) {
      setSuccessToast(e instanceof Error ? e.message : 'Não deu agora.');
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-2xl border border-tech-destaque/40 bg-tech-destaque/5 p-4">
      <h4 className="text-sm font-black text-white">
        Caixa HENIZA · OficIA sem mensalidade, 2% do que passar
      </h4>
      <p className="mt-1 text-xs leading-relaxed text-slate-400">
        Cada oficina recebe no Pix dela. Aqui você configura o Pix da HENIZA, a alíquota e o
        teto mensal, fecha a competência e registra a baixa quando o Pix cair.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className={labelCls}>
          <span>Chave Pix da HENIZA</span>
          <input value={form.pixKey} onChange={(e) => setForm({ ...form, pixKey: e.target.value })}
            placeholder="Chave que a oficina usa para pagar a HENIZA" className={fieldCls} />
        </label>
        <label className={labelCls}>
          <span>Nome do recebedor (como aparece no banco)</span>
          <input value={form.pixReceiver} onChange={(e) => setForm({ ...form, pixReceiver: e.target.value })}
            placeholder="Nome exato do recebedor" className={fieldCls} />
        </label>
        <label className={labelCls}>
          <span>Alíquota %</span>
          <input value={form.rate} inputMode="decimal"
            onChange={(e) => setForm({ ...form, rate: e.target.value })} className={fieldCls} />
        </label>
        <label className={labelCls}>
          <span>Teto mensal por oficina (R$)</span>
          <input value={form.cap} inputMode="decimal"
            onChange={(e) => setForm({ ...form, cap: e.target.value })} className={fieldCls} />
        </label>
      </div>
      <button type="button" disabled={busy} className={`${primaryBtn} mt-3`}
        onClick={() => void post({
          action: 'fee-config',
          rateBps: Math.round((Number(form.rate.replace(',', '.')) || 0) * 100),
          capCents: Math.round((Number(form.cap.replace(',', '.')) || 0) * 100),
          pixKey: form.pixKey, pixReceiver: form.pixReceiver,
        }, 'Configuração dos 2% salva.')}>
        Salvar configuração
      </button>
      {config && !config.pixKey && (
        <p className="mt-2 text-xs font-bold text-amber-200">
          Pix da HENIZA ainda não configurado: o extrato da oficina mostra “aguardando configuração”.
        </p>
      )}
      <div className="mt-4 space-y-2">
        {rows.length === 0 ? (
          <p className="text-sm text-slate-400">Nenhuma OS cobrável ainda — só entra OS aprovada, paga e entregue.</p>
        ) : rows.map((r) => {
          const key = `${r.workshopId}|${r.competence}`;
          return (
            <div key={key} className="rounded-xl border border-tech-borda bg-tech-fundo p-3 text-sm">
              <p className="font-black text-white">
                {r.workshopId} · {r.competence} · {r.status}
              </p>
              <p className="text-slate-300">
                Passou {money(r.baseCents)} em {r.entries} OS · devido {money(r.dueCents)}
                {' '}· pago {money(r.paidCents)} · saldo <strong className="text-tech-destaque">{money(r.balanceCents)}</strong>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {r.status === 'aberto' && (
                  <button type="button" disabled={busy} className={ghostBtn}
                    onClick={() => void post(
                      { action: 'fee-close', workshopId: r.workshopId, competence: r.competence },
                      'Competência fechada.')}>
                    Fechar competência
                  </button>
                )}
                {r.status === 'fechado' && (
                  <>
                    <input value={payAmounts[key] || ''} inputMode="decimal" aria-label="Valor recebido"
                      placeholder="Valor recebido R$"
                      onChange={(e) => setPayAmounts({ ...payAmounts, [key]: e.target.value })}
                      className="min-h-[44px] w-40 rounded-xl border border-tech-borda bg-tech-cartao px-3 py-2 text-sm font-bold text-white" />
                    <button type="button" disabled={busy} className={ghostBtn}
                      onClick={() => void post({
                        action: 'fee-payment', workshopId: r.workshopId, competence: r.competence,
                        amount: Number((payAmounts[key] || '').replace(',', '.')) || 0,
                      }, 'Baixa registrada.')}>
                      Registrar baixa do Pix
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function PlatformPanel({ platformAdmin, onWorkshopUpdated, setSuccessToast }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workshops, setWorkshops] = useState<Workshop[] | null>(null);
  const [invites, setInvites] = useState<PlatformInvite[]>([]);
  const [ownWorkshop, setOwnWorkshop] = useState<Workshop | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // Convite
  const [inviteNote, setInviteNote] = useState('');
  const [inviteDays, setInviteDays] = useState('7');
  const [createdCode, setCreatedCode] = useState<{ code: string; expiresAt?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Criar oficina + gestor (admin)
  const [showCreate, setShowCreate] = useState(false);
  // Oficina criada pelo admin nasce sem contribuir: quem autoriza é o
  // gestor, depois, em "Minha oficina".
  const [newWorkshop, setNewWorkshop] = useState<WorkshopFormData>(() => ({
    ...emptyWorkshopForm(),
    contributeAnonymous: false,
  }));
  const [newManager, setNewManager] = useState<ManagerFormData>(emptyManagerForm);

  // Edição (admin: por oficina; gestor: a própria)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<WorkshopFormData>(emptyWorkshopForm);
  const [ownForm, setOwnForm] = useState<WorkshopFormData | null>(null);

  const [baseStats, setBaseStats] = useState<EscolaStats | undefined>(undefined);
  // Convite por setor (Fase 1): pessoa cria o login e cai na tela dela.
  const [teamSector, setTeamSector] = useState('recepcao');
  const [teamCode, setTeamCode] = useState<{ code: string; screen: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<'todas' | WorkshopStatus>('todas');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchPlatform();
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    if (Array.isArray(result.data.workshops)) {
      setWorkshops(result.data.workshops);
      setInvites(result.data.invites || []);
      setOwnWorkshop(null);
      // Crescimento da base anonimizada: vem no platform ou na Escola.
      const fromPlatform = normalizeEscolaStats(result.data.stats);
      if (fromPlatform) {
        setBaseStats(fromPlatform);
      } else {
        const escola = await fetchEscola('');
        if (escola.ok && escola.data.stats) setBaseStats(escola.data.stats);
      }
    } else if (result.data.workshop) {
      setWorkshops(null);
      setOwnWorkshop(result.data.workshop);
      setOwnForm(workshopToForm(result.data.workshop));
    } else {
      setError('O servidor não retornou os dados da oficina.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // O formato da resposta manda; a prop só decide o título enquanto carrega.
  const isPlatformAdmin = workshops !== null || (loading && Boolean(platformAdmin));

  const counts = useMemo(() => {
    const list = workshops || [];
    return {
      total: list.length,
      teste: list.filter((w) => w.status === 'teste').length,
      ativa: list.filter((w) => w.status === 'ativa').length,
      suspensa: list.filter((w) => w.status === 'suspensa').length,
    };
  }, [workshops]);

  const visibleWorkshops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (workshops || []).filter((w) => {
      if (statusFilter !== 'todas' && w.status !== statusFilter) return false;
      if (!q) return true;
      return [w.name, w.city, w.state, w.document, w.email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [workshops, statusFilter, search]);

  const handleCreateInvite = async () => {
    const days = Number.parseInt(inviteDays, 10);
    if (!Number.isFinite(days) || days < 1 || days > 90) {
      setError('Validade do convite: informe de 1 a 90 dias.');
      return;
    }
    setBusy('invite');
    setError('');
    const result = await createInvite(inviteNote, days);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCreatedCode({ code: result.data.invite.code, expiresAt: result.data.invite.expiresAt });
    setCopied(false);
    setInviteNote('');
    void load();
  };

  const copyCode = async () => {
    if (!createdCode) return;
    try {
      await navigator.clipboard.writeText(createdCode.code);
      setCopied(true);
      setSuccessToast('Código de convite copiado. Envie para a oficina.');
    } catch {
      setError('Não deu para copiar automaticamente. Selecione o código e copie na mão.');
    }
  };

  const handleTeamInvite = async () => {
    setBusy('team-invite');
    setError('');
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ action: 'create-sector-invite', sector: teamSector }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Não deu para gerar o convite agora.');
      setTeamCode({ code: json.invite.code, screen: json.invite.screen });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não deu para gerar o convite agora.');
    } finally {
      setBusy(null);
    }
  };

  const handleCreateWorkshop = async () => {
    const invalid = validateWorkshopForm(newWorkshop) || validateManagerForm(newManager);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy('create');
    setError('');
    const result = await createWorkshop(newWorkshop, newManager);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSuccessToast(
      `Oficina "${newWorkshop.name.trim()}" criada. O gestor entra com o e-mail e a senha cadastrados.`,
    );
    setNewWorkshop({ ...emptyWorkshopForm(), contributeAnonymous: false });
    setNewManager(emptyManagerForm());
    setShowCreate(false);
    void load();
  };

  const handleSetStatus = async (workshop: Workshop, status: WorkshopStatus) => {
    if (
      status === 'suspensa' &&
      !window.confirm(
        `Suspender "${workshop.name}"? Ninguém da oficina consegue entrar até você reativar.`,
      )
    ) {
      return;
    }
    setBusy(`status-${workshop.id}`);
    setError('');
    const result = await setWorkshopStatus(workshop.id, status);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSuccessToast(
      status === 'suspensa'
        ? `Oficina "${workshop.name}" suspensa.`
        : `Oficina "${workshop.name}" ${workshop.status === 'suspensa' ? 'reativada' : 'ativada'}.`,
    );
    void load();
  };

  const startEdit = (workshop: Workshop) => {
    setEditingId(workshop.id);
    setEditForm(workshopToForm(workshop));
    setError('');
  };

  const handleSaveEdit = async (workshop: Workshop) => {
    const invalid = validateWorkshopForm(editForm);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(`edit-${workshop.id}`);
    setError('');
    const result = await updateWorkshop(workshop.id, editForm);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEditingId(null);
    setSuccessToast(`Dados de "${editForm.name.trim()}" salvos.`);
    void load();
  };

  const handleSaveOwn = async () => {
    if (!ownWorkshop || !ownForm) return;
    const invalid = validateWorkshopForm(ownForm);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy('own');
    setError('');
    const result = await updateWorkshop(ownWorkshop.id, ownForm);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const updated: Workshop = result.data.workshop || {
      ...ownWorkshop,
      name: ownForm.name.trim(),
      city: ownForm.city.trim() || null,
      state: ownForm.state.trim().toUpperCase() || null,
      whatsapp: ownForm.whatsapp.trim() || null,
      email: ownForm.email.trim() || null,
      pixKey: ownForm.pixKey.trim() || null,
      color: ownForm.color,
      contributeAnonymous: ownForm.contributeAnonymous,
    };
    setOwnWorkshop(updated);
    setOwnForm(workshopToForm(updated));
    onWorkshopUpdated?.(updated);
    setSuccessToast('Dados da sua oficina salvos.');
  };

  return (
    <section
      aria-label={isPlatformAdmin ? 'Plataforma HENIZA' : 'Minha oficina'}
      className="rounded-2xl border border-tech-destaque/30 bg-tech-cartao p-4 shadow-lg sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-tech-destaque/40 bg-tech-fundo text-tech-destaque">
            {isPlatformAdmin ? <ShieldCheck className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="text-base font-black text-white">
              {isPlatformAdmin ? 'Plataforma HENIZA' : 'Minha oficina'}
            </h3>
            <p className="text-xs text-slate-400">
              {isPlatformAdmin
                ? 'Todas as oficinas do OficIA — separado da operação da sua oficina.'
                : 'Dados que aparecem para o cliente e nos links de aprovação.'}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className={ghostBtn}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-500/50 bg-red-950/60 p-3.5 text-sm font-semibold text-red-200"
        >
          {error}
        </div>
      )}

      <div className="mt-5 rounded-2xl border border-tech-destaque/30 bg-tech-destaque/5 p-4">
        <h4 className="flex items-center gap-2 text-sm font-black text-white">
          <Users className="h-4 w-4 text-tech-destaque" /> Convidar pessoa da equipe
        </h4>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          Escolhe a tela da pessoa e gera o código. Ela abre a OficIA, toca em “Tenho convite”,
          cria o login dela e cai direto na tela do setor. Código de uso único, vale 7 dias.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block">
            <span className={labelCls}>Tela da pessoa</span>
            <select value={teamSector} onChange={(e) => setTeamSector(e.target.value)} className={fieldCls}>
              <option value="recepcao">Recepção</option>
              <option value="diagnostico">Oficina (mecânico)</option>
              <option value="orcamento">Financeiro</option>
              <option value="gestor">Gestão</option>
            </select>
          </label>
          <button type="button" onClick={() => void handleTeamInvite()} disabled={busy === 'team-invite'} className={primaryBtn}>
            <Ticket className="h-4 w-4" /> Gerar convite
          </button>
        </div>
        {teamCode && (
          <div className="mt-3 rounded-xl border border-tech-destaque/40 bg-tech-fundo p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Código para a tela {teamCode.screen} — aparece só agora, copia e manda para a pessoa
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <code className="break-all font-mono text-base font-black text-tech-destaque">{teamCode.code}</code>
              <button
                type="button"
                className={ghostBtn}
                onClick={() => {
                  void navigator.clipboard.writeText(teamCode.code).then(
                    () => setSuccessToast('Código copiado. Manda para a pessoa.'),
                    () => setError('Não deu para copiar. Copia o código na mão.')
                  );
                }}
              >
                <Copy className="h-4 w-4" /> Copiar
              </button>
            </div>
          </div>
        )}
      </div>

      {loading && !workshops && !ownWorkshop ? (
        <p className="py-8 text-center text-sm text-slate-400">Carregando…</p>
      ) : isPlatformAdmin ? (
        <div className="mt-5 space-y-6">
          {/* Resumo */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                ['todas', 'Oficinas', counts.total],
                ['ativa', 'Ativas', counts.ativa],
                ['teste', 'Em teste', counts.teste],
                ['suspensa', 'Suspensas', counts.suspensa],
              ] as const
            ).map(([key, label, value]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                aria-pressed={statusFilter === key}
                className={`rounded-xl border px-3 py-3 text-left transition ${
                  statusFilter === key
                    ? 'border-tech-destaque bg-tech-destaque/15'
                    : 'border-tech-borda bg-tech-fundo hover:border-tech-destaque/40'
                }`}
              >
                <span className="block text-xl font-black text-white">{value}</span>
                <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {label}
                </span>
              </button>
            ))}
          </div>

          <FeeAdminCard setSuccessToast={setSuccessToast} />

          {/* Crescimento da base que aprende (anonimizada, sem oficina/cliente) */}
          {baseStats &&
            (baseStats.totalCases !== undefined ||
              baseStats.codes !== undefined ||
              formatProofAccuracy(baseStats.proofAccuracy)) && (
              <div className="rounded-2xl border border-tech-destaque/30 bg-tech-destaque/5 p-4">
                <h4 className="flex items-center gap-2 text-sm font-black text-white">
                  <GraduationCap className="h-4 w-4 text-tech-destaque" /> Base que aprende
                  (HENIZA EDUCA)
                </h4>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-tech-borda bg-tech-fundo px-2 py-3">
                    <span className="block text-xl font-black text-white">
                      {baseStats.totalCases ?? '—'}
                    </span>
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Casos anonimizados
                    </span>
                  </div>
                  <div className="rounded-xl border border-tech-borda bg-tech-fundo px-2 py-3">
                    <span className="block text-xl font-black text-white">
                      {baseStats.codes ?? '—'}
                    </span>
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Códigos de falha
                    </span>
                  </div>
                  <div className="rounded-xl border border-tech-borda bg-tech-fundo px-2 py-3">
                    <span className="block text-xl font-black text-white">
                      {formatProofAccuracy(baseStats.proofAccuracy) ?? '—'}
                    </span>
                    <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      Acerto da prova
                    </span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  Só estatísticas da rede: nenhuma oficina, placa ou cliente aparece aqui.
                  {baseStats.contributingWorkshops !== undefined &&
                    ` ${baseStats.contributingWorkshops} ${
                      baseStats.contributingWorkshops === 1
                        ? 'oficina contribuindo'
                        : 'oficinas contribuindo'
                    } com casos anonimizados.`}
                </p>
              </div>
            )}

          {/* Convite */}
          <div className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4">
            <h4 className="flex items-center gap-2 text-sm font-black text-white">
              <Ticket className="h-4 w-4 text-tech-destaque" /> Convidar uma oficina
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Gere o código e envie para a oficina. Ela cadastra a oficina e o gestor em
              “Cadastrar minha oficina”, na tela de login.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px_auto] sm:items-end">
              <label className="block">
                <span className={labelCls}>Para quem é (anotação sua)</span>
                <input
                  value={inviteNote}
                  onChange={(e) => setInviteNote(e.target.value)}
                  placeholder="Ex.: Oficina do Zé — Caraguá"
                  className={fieldCls}
                />
              </label>
              <label className="block">
                <span className={labelCls}>Vale por (dias)</span>
                <input
                  value={inviteDays}
                  onChange={(e) => setInviteDays(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                  inputMode="numeric"
                  className={`${fieldCls} text-center`}
                />
              </label>
              <button
                type="button"
                onClick={() => void handleCreateInvite()}
                disabled={busy === 'invite'}
                className={primaryBtn}
              >
                <Ticket className="h-4 w-4" /> {busy === 'invite' ? 'Gerando…' : 'Gerar código'}
              </button>
            </div>

            {createdCode && (
              <div className="mt-4 rounded-xl border-2 border-tech-destaque/60 bg-tech-destaque/10 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-tech-destaque">
                  Código de convite — aparece só agora, copie e envie
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <code className="break-all font-mono text-2xl font-black tracking-widest text-white">
                    {createdCode.code}
                  </code>
                  <button type="button" onClick={() => void copyCode()} className={primaryBtn}>
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copiado' : 'Copiar código'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreatedCode(null)}
                    className={ghostBtn}
                    aria-label="Esconder código"
                  >
                    <X className="h-4 w-4" /> Esconder
                  </button>
                </div>
                {createdCode.expiresAt && (
                  <p className="mt-2 text-xs text-slate-400">
                    Vale até {formatDate(createdCode.expiresAt)}.
                  </p>
                )}
              </div>
            )}

            {invites.length > 0 && (
              <ul className="mt-4 space-y-1.5 text-xs text-slate-400">
                {invites.map((invite) => (
                  <li
                    key={invite.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg border border-tech-borda bg-tech-cartao px-3 py-2"
                  >
                    <span className="font-semibold text-slate-200">{invite.note || 'Sem anotação'}</span>
                    <span>criado em {formatDate(invite.createdAt)}</span>
                    <span>vence em {formatDate(invite.expiresAt)}</span>
                    <span className={invite.usedAt ? 'font-bold text-tech-destaque' : ''}>
                      {invite.usedAt ? `usado em ${formatDate(invite.usedAt)}` : 'ainda não usado'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Criar oficina + gestor */}
          <div className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4">
            <button
              type="button"
              onClick={() => setShowCreate(!showCreate)}
              aria-expanded={showCreate}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left"
            >
              <span className="flex items-center gap-2 text-sm font-black text-white">
                <Plus className="h-4 w-4 text-tech-destaque" /> Criar oficina e gestor direto
              </span>
              <ChevronDown
                className={`h-5 w-5 text-slate-400 transition ${showCreate ? 'rotate-180' : ''}`}
              />
            </button>
            {showCreate && (
              <div className="mt-4 space-y-5">
                <div>
                  <h5 className="mb-3 text-xs font-black uppercase tracking-wide text-tech-destaque">
                    Dados da oficina
                  </h5>
                  <WorkshopFields
                    value={newWorkshop}
                    onChange={(patch) => setNewWorkshop((f) => ({ ...f, ...patch }))}
                    idPrefix="platform-new"
                  />
                </div>
                <div>
                  <h5 className="mb-3 text-xs font-black uppercase tracking-wide text-tech-destaque">
                    Gestor da oficina (quem entra primeiro)
                  </h5>
                  <ManagerFields
                    value={newManager}
                    onChange={(patch) => setNewManager((f) => ({ ...f, ...patch }))}
                    idPrefix="platform-new"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleCreateWorkshop()}
                  disabled={busy === 'create'}
                  className={`${primaryBtn} w-full sm:w-auto`}
                >
                  <Building2 className="h-4 w-4" />
                  {busy === 'create' ? 'Criando…' : 'Criar oficina'}
                </button>
              </div>
            )}
          </div>

          {/* Lista de oficinas */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-sm font-black text-white">
                Oficinas {statusFilter !== 'todas' && `· ${WORKSHOP_STATUS_LABELS[statusFilter]}`}
              </h4>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome, cidade, CNPJ…"
                aria-label="Buscar oficina"
                className={`${fieldCls} sm:max-w-xs`}
              />
            </div>
            {visibleWorkshops.length === 0 ? (
              <p className="mt-4 rounded-xl border border-tech-borda bg-tech-fundo p-4 text-sm text-slate-400">
                Nenhuma oficina aqui ainda. Gere um código de convite ou crie a primeira oficina
                acima.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {visibleWorkshops.map((workshop) => (
                  <li
                    key={workshop.id}
                    className="rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          aria-hidden
                          className="mt-1 h-4 w-4 shrink-0 rounded-full border border-white/30"
                          style={{ backgroundColor: workshop.color || '#00ff66' }}
                        />
                        <div className="min-w-0">
                          <p className="break-words text-base font-black text-white">{workshop.name}</p>
                          <WorkshopMeta workshop={workshop} />
                          <p className="mt-1 text-[11px] text-slate-500">
                            Desde {formatDate(workshop.createdAt)}
                            {workshop.pixKey ? ` · Pix: ${workshop.pixKey}` : ''}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={workshop.status} />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {workshop.status !== 'ativa' && (
                        <button
                          type="button"
                          onClick={() => void handleSetStatus(workshop, 'ativa')}
                          disabled={busy === `status-${workshop.id}`}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-tech-destaque px-4 py-2.5 text-xs font-black text-tech-fundo disabled:opacity-50"
                        >
                          <CirclePlay className="h-4 w-4" />
                          {workshop.status === 'suspensa' ? 'Reativar oficina' : 'Ativar oficina'}
                        </button>
                      )}
                      {workshop.status !== 'suspensa' && (
                        <button
                          type="button"
                          onClick={() => void handleSetStatus(workshop, 'suspensa')}
                          disabled={busy === `status-${workshop.id}`}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-500/50 bg-red-500/10 px-4 py-2.5 text-xs font-black text-red-300 disabled:opacity-50"
                        >
                          <Ban className="h-4 w-4" /> Suspender
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          editingId === workshop.id ? setEditingId(null) : startEdit(workshop)
                        }
                        className={ghostBtn}
                      >
                        <Pencil className="h-4 w-4" /> Editar dados
                      </button>
                    </div>

                    {editingId === workshop.id && (
                      <div className="mt-4 space-y-4 border-t border-tech-borda pt-4">
                        <WorkshopFields
                          value={editForm}
                          onChange={(patch) => setEditForm((f) => ({ ...f, ...patch }))}
                          idPrefix={`platform-edit-${workshop.id}`}
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSaveEdit(workshop)}
                            disabled={busy === `edit-${workshop.id}`}
                            className={primaryBtn}
                          >
                            <Save className="h-4 w-4" />
                            {busy === `edit-${workshop.id}` ? 'Salvando…' : 'Salvar dados'}
                          </button>
                          <button type="button" onClick={() => setEditingId(null)} className={ghostBtn}>
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : ownWorkshop && ownForm ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-tech-borda bg-tech-fundo/60 p-4">
            <div className="flex min-w-0 items-start gap-3">
              <span
                aria-hidden
                className="mt-1 h-4 w-4 shrink-0 rounded-full border border-white/30"
                style={{ backgroundColor: ownWorkshop.color || '#00ff66' }}
              />
              <div className="min-w-0">
                <p className="break-words text-base font-black text-white">{ownWorkshop.name}</p>
                <WorkshopMeta workshop={ownWorkshop} />
              </div>
            </div>
            <StatusBadge status={ownWorkshop.status} />
          </div>
          {ownWorkshop.status === 'teste' && (
            <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-sm text-amber-200">
              Sua oficina está em período de teste. Fale com a HENIZA para ativar de vez.
            </p>
          )}
          <WorkshopFields
            value={ownForm}
            onChange={(patch) => setOwnForm((f) => (f ? { ...f, ...patch } : f))}
            idPrefix="own-workshop"
            showAddress={false}
            showConsent
          />
          <button
            type="button"
            onClick={() => void handleSaveOwn()}
            disabled={busy === 'own'}
            className={`${primaryBtn} w-full sm:w-auto`}
          >
            <Save className="h-4 w-4" /> {busy === 'own' ? 'Salvando…' : 'Salvar dados da oficina'}
          </button>
        </div>
      ) : (
        !error && (
          <p className="py-8 text-center text-sm text-slate-400">
            Nenhum dado de oficina retornado pelo servidor.
          </p>
        )
      )}
    </section>
  );
}
