import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, GraduationCap, LogOut, ShieldCheck } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';
import { fetchEscola, type EscolaData } from '../services/platform';

/**
 * HENIZA EDUCA — Portal administrador (pedido do Tael, 2026-12-30).
 * Só o login administrador entra. Organização (2027-01-02, pedido
 * do Tael): Central de Aprovações com o que espera decisão dele
 * separado do que é só acompanhar, contadores de pendentes em
 * cada cartão e inscritos separados por tipo (alunos,
 * profissionais, votantes do banco de desejo e empresas) com
 * busca simples. Nada aprova sozinho: as ações são as mesmas de
 * antes, nos mesmos endpoints; Pix/cartão automáticos não mudam.
 */

const AVA_TOKEN_KEY = 'universidade_ava_token';
const AVA_TOKEN_EXP_KEY = 'universidade_ava_token_exp';
const AVA_USER_KEY = 'universidade_ava_user';

function getToken(): string | null {
  try {
    const t = localStorage.getItem(AVA_TOKEN_KEY);
    const exp = Number(localStorage.getItem(AVA_TOKEN_EXP_KEY) || 0);
    if (!t || !exp || Date.now() > exp) return null;
    return t;
  } catch {
    return null;
  }
}

const inputCls =
  'w-full rounded-2xl border border-tech-borda bg-black/40 px-4 py-3 text-base text-white placeholder:text-slate-500 outline-none focus:border-[#FACC15]';
const labelCls = 'block text-xs font-black uppercase tracking-widest text-slate-400';
const cardCls = 'rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6';

type Row = Record<string, unknown>;
const s = (v: unknown) => String(v ?? '');
const brl = (cents: unknown) => `R$ ${(Number(cents || 0) / 100).toFixed(2).replace('.', ',')}`;
const payoutStatusLabel: Record<string, string> = {
  devido: 'A pagar', pago: 'Pix pago ✓',
  cancelado: 'Cancelado (venda estornada)', revertido: 'Revertido (estorno após o Pix)',
};

export default function EducaAdministrador() {
  const [token, setToken] = useState<string | null>(() => getToken());
  const [data, setData] = useState<EscolaData | null>(null);
  const [panel, setPanel] = useState<Row | null>(null);
  const [teachers, setTeachers] = useState<Row[]>([]);
  const [scholarships, setScholarships] = useState<Row[]>([]);
  const [enrollments, setEnrollments] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [bolsaPercent, setBolsaPercent] = useState(100);
  const [bolsaSeats, setBolsaSeats] = useState('1');
  const [bolsaDays, setBolsaDays] = useState('7');
  const [bolsaEmail, setBolsaEmail] = useState('');
  const [bolsaMsg, setBolsaMsg] = useState('');
  const [bolsaBusy, setBolsaBusy] = useState(false);
  const [reviewItems, setReviewItems] = useState<Row[]>([]);
  const [reviews, setReviews] = useState<Row[]>([]);
  const [reviewRequests, setReviewRequests] = useState<Row[]>([]);
  const [reviewAreas, setReviewAreas] = useState<Row[]>([]);
  const [reviewMsg, setReviewMsg] = useState('');
  const [opportunities, setOpportunities] = useState<Row[]>([]);
  const [oppStages, setOppStages] = useState<Row[]>([]);
  const [oppAudit, setOppAudit] = useState<Row[]>([]);
  const [oppDraft, setOppDraft] = useState<Record<string, Row>>({});
  const [oppMsg, setOppMsg] = useState('');
  const [oppBusy, setOppBusy] = useState('');
  const [employerDemands, setEmployerDemands] = useState<Row[]>([]);
  const [empReason, setEmpReason] = useState<Record<string, string>>({});
  const [empMsg, setEmpMsg] = useState('');
  const [empBusy, setEmpBusy] = useState('');
  const [radarSignals, setRadarSignals] = useState<Row[]>([]);
  const [labItems, setLabItems] = useState<Row[]>([]);
  const [connectionSuggestions, setConnectionSuggestions] = useState<Row[]>([]);
  const [international, setInternational] = useState<Row[]>([]);
  const [connReason, setConnReason] = useState<Record<string, string>>({});
  const [connMsg, setConnMsg] = useState('');
  const [connBusy, setConnBusy] = useState('');
  const [payouts, setPayouts] = useState<Row[]>([]);
  const [payoutTotals, setPayoutTotals] = useState<Row | null>(null);
  const [payoutMsg, setPayoutMsg] = useState('');
  const [payoutBusy, setPayoutBusy] = useState('');
  const [cardWaiting, setCardWaiting] = useState<Row[]>([]);
  const [recentEnrollments, setRecentEnrollments] = useState<Row[]>([]);
  const [financeMsg, setFinanceMsg] = useState('');
  const [financeBusy, setFinanceBusy] = useState('');
  const [inscritoCat, setInscritoCat] = useState<'alunos' | 'profissionais' | 'votantes' | 'empresas'>('alunos');
  const [inscritoBusca, setInscritoBusca] = useState('');
  const hashScrolled = useRef(false);

  const load = useCallback(async (tok: string) => {
    setLoading(true);
    setError('');
    const result = await fetchEscola('', tok);
    if (!result.ok) {
      setLoading(false);
      if (/login|sessão|desativado|suspensa|vencido/i.test(result.error)) setToken(null);
      setError(result.error);
      return;
    }
    setData(result.data);
    if (!result.data.student?.platformAdmin) {
      setLoading(false);
      return;
    }
    try {
      const [panelRes, teachersRes, financeRes] = await Promise.all([
        fetch('/api/course-intros?action=panel', { headers: { Authorization: `Bearer ${tok}` } }),
        fetch('/api/educa-people', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ action: 'admin-list' }),
        }),
        fetch('/api/educa-finance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
          body: JSON.stringify({ action: 'queue' }),
        }),
      ]);
      const panelJson = await panelRes.json().catch(() => null);
      if (panelJson?.ok && panelJson.panel) setPanel(panelJson.panel as Row);
      else setError(panelJson?.error || 'Não deu para carregar os números agora.');
      const oppRes = await fetch('/api/course-intros?action=opportunities', { headers: { Authorization: `Bearer ${tok}` } });
      const oppJson = await oppRes.json().catch(() => null);
      if (Array.isArray(oppJson?.opportunities)) setOpportunities(oppJson.opportunities as Row[]);
      if (Array.isArray(oppJson?.stages)) setOppStages(oppJson.stages as Row[]);
      if (Array.isArray(oppJson?.audit)) setOppAudit(oppJson.audit as Row[]);
      if (Array.isArray(oppJson?.employerDemands)) setEmployerDemands(oppJson.employerDemands as Row[]);
      if (Array.isArray(oppJson?.radarSignals)) setRadarSignals(oppJson.radarSignals as Row[]);
      if (Array.isArray(oppJson?.labItems)) setLabItems(oppJson.labItems as Row[]);
      if (Array.isArray(oppJson?.connectionSuggestions)) setConnectionSuggestions(oppJson.connectionSuggestions as Row[]);
      if (Array.isArray(oppJson?.international)) setInternational(oppJson.international as Row[]);
      const teachersJson = await teachersRes.json().catch(() => null);
      if (Array.isArray(teachersJson?.teachers)) setTeachers(teachersJson.teachers as Row[]);
      const people = async (action: string, extra: Row = {}) => {
        const r = await fetch('/api/educa-people', { method:'POST',
          headers:{'Content-Type':'application/json', Authorization:`Bearer ${tok}`},
          body: JSON.stringify({ action, ...extra }) });
        return r.json().catch(()=>null);
      };
      const revJson = await people('admin-review-list');
      if (Array.isArray(revJson?.items)) setReviewItems(revJson.items as Row[]);
      if (Array.isArray(revJson?.reviews)) setReviews(revJson.reviews as Row[]);
      const reqJson = await people('admin-review-requests');
      if (Array.isArray(reqJson?.requests)) setReviewRequests(reqJson.requests as Row[]); if (Array.isArray(reqJson.areas)) setReviewAreas(reqJson.areas as Row[]);
      const payJson = await people('admin-reviewer-payouts');
      if (Array.isArray(payJson?.payouts)) setPayouts(payJson.payouts as Row[]);
      if (payJson?.totals) setPayoutTotals(payJson.totals as Row);
      const financeJson = await financeRes.json().catch(() => null);
      if (Array.isArray(financeJson?.scholarships)) setScholarships(financeJson.scholarships as Row[]);
      if (Array.isArray(financeJson?.enrollments)) setEnrollments(financeJson.enrollments as Row[]);
      if (Array.isArray(financeJson?.cardWaiting)) setCardWaiting(financeJson.cardWaiting as Row[]);
      if (Array.isArray(financeJson?.recent)) setRecentEnrollments(financeJson.recent as Row[]);
    } catch {
      setError('Servidor indisponível agora. Confira a internet e tente de novo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Portal administrador · HENIZA EDUCA';
    if (token) void load(token);
    // Só na entrada do portal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginBusy) return;
    setLoginBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json?.token) {
        setError(json?.error || 'E-mail ou senha inválidos.');
        return;
      }
      try {
        localStorage.setItem(AVA_TOKEN_KEY, json.token);
        localStorage.setItem(AVA_TOKEN_EXP_KEY, String(json.expiresAt || Date.now() + 12 * 3600 * 1000));
        localStorage.setItem(AVA_USER_KEY, JSON.stringify(json.user || {}));
      } catch { /* */ }
      setPassword('');
      setToken(json.token);
      await load(json.token);
    } catch {
      setError('Servidor indisponível. Confira a internet e tente de novo.');
    } finally {
      setLoginBusy(false);
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem(AVA_TOKEN_KEY);
      localStorage.removeItem(AVA_TOKEN_EXP_KEY);
      localStorage.removeItem(AVA_USER_KEY);
    } catch { /* */ }
    setToken(null);
    setData(null);
    setPanel(null);
  };

  const createScholarship = async () => {
    if (!token || bolsaBusy) return;
    setBolsaBusy(true);
    setBolsaMsg('Criando bolsa…');
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          action: 'scholarship-create', percent: bolsaPercent,
          seats: Number(bolsaSeats) || 1, validDays: Number(bolsaDays) || 7,
          boundEmail: bolsaEmail.trim(), reason: '',
        }),
      });
      const json = await res.json().catch(() => null);
      setBolsaMsg(json?.ok && json.code
        ? `Bolsa criada ✓ Código: ${s(json.code)}${json.link ? ` · ${s(json.link)}` : ''}`
        : (json?.message || json?.error || `Não consegui criar (erro ${res.status}).`));
      if (json?.ok) await load(token);
    } catch {
      setBolsaMsg('Servidor indisponível agora. Nada foi criado neste toque.');
    } finally {
      setBolsaBusy(false);
    }
  };

  // Matrícula pendente: mesma ação de aprovar/recusar que já
  // existia no AVA administradora (api/educa-finance). Cartão
  // aguardando confirmação não entra aqui e não tem botão: ele
  // libera sozinho se o Asaas confirmar, como sempre foi.
  const decideEnrollment = async (x: Row, approve: boolean) => {
    if (!token || financeBusy) return;
    const who = s(x.name) || s(x.email);
    if (!window.confirm(approve
      ? `Liberar o acesso de ${who} (${s(x.email)})? Confira antes se o pagamento caiu. O código de acesso vai por e-mail.`
      : `Recusar a matrícula de ${who} (${s(x.email)})? Nenhum acesso será liberado e a pessoa pode enviar outro comprovante.`)) return;
    setFinanceBusy(s(x.id));
    setFinanceMsg(approve ? 'Liberando acesso…' : 'Recusando…');
    try {
      const res = await fetch('/api/educa-finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: approve ? 'approve' : 'reject', id: s(x.id) }),
      });
      const json = await res.json().catch(() => null);
      setFinanceMsg(json?.message || json?.error || `Não consegui registrar (erro ${res.status}). Nada mudou; tente de novo.`);
      if (json?.ok) await load(token);
    } catch {
      setFinanceMsg('Servidor indisponível agora. Nada mudou neste toque.');
    } finally {
      setFinanceBusy('');
    }
  };
  const publishReview = async (r: Row, publish: boolean) => {
    if (!token) return; setReviewMsg(publish ? 'Publicando crédito…' : 'Retirando crédito…');
    const res = await fetch('/api/educa-people', { method:'POST',
      headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`},
      body: JSON.stringify({ action:'admin-review-publish', itemId:s(r.itemId), reviewerEmail:s(r.reviewerEmail), publish }) });
    const json = await res.json().catch(()=>null);
    setReviewMsg(json?.message || json?.error || 'Não consegui agora. Nada mudou.');
    if (json?.ok) await load(token);
  };
  const decideRequest = async (id: string, approve: boolean) => {
    if (!token) return; setReviewMsg('Registrando…');
    const r = await fetch('/api/educa-people', { method:'POST',
      headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`},
      body: JSON.stringify({ action:'admin-review-request-decide', id, approve }) });
    const json = await r.json().catch(()=>null);
    setReviewMsg(json?.message || json?.error || 'Não consegui decidir agora.');
    if (json?.ok) await load(token);
  };
  const peopleCall = async (body: Row) => {
    const r = await fetch('/api/educa-people', { method:'POST',
      headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`},
      body: JSON.stringify(body) });
    return r.json().catch(()=>null);
  };
  const copyPixKey = async (x: Row) => {
    if (!token) return; setPayoutBusy(s(x.id)); setPayoutMsg('Buscando a chave…');
    try {
      const json = await peopleCall({ action:'admin-reviewer-pix-key', reviewerEmail:s(x.reviewerEmail) });
      if (!json?.ok || !json.pixKey) { setPayoutMsg(json?.error || 'Não consegui buscar a chave agora.'); return; }
      try {
        await navigator.clipboard.writeText(s(json.pixKey));
        setPayoutMsg(`Chave Pix de ${s(json.reviewerName) || s(x.reviewerEmail)} copiada ✓ Cole no seu banco, faça o Pix de ${brl(x.amountCents)} e depois toque em "Marcar Pix pago".`);
      } catch {
        setPayoutMsg(`Chave Pix de ${s(json.reviewerName) || s(x.reviewerEmail)}: ${s(json.pixKey)} — copie, faça o Pix de ${brl(x.amountCents)} e depois toque em "Marcar Pix pago".`);
      }
    } finally { setPayoutBusy(''); }
  };
  const markPayoutPaid = async (x: Row) => {
    if (!token) return;
    if (!window.confirm(`Confirmar que você já fez o Pix de ${brl(x.amountCents)} para ${s(x.reviewerName) || s(x.reviewerEmail)}? Isso registra data e valor no relatório e no painel do revisor.`)) return;
    setPayoutBusy(s(x.id)); setPayoutMsg('Registrando pagamento…');
    try {
      const json = await peopleCall({ action:'admin-reviewer-payout-paid', id:s(x.id) });
      setPayoutMsg(json?.message || json?.error || 'Não consegui registrar agora. Nada mudou.');
      if (json?.ok) await load(token);
    } finally { setPayoutBusy(''); }
  };
  const cancelPayout = async (x: Row) => {
    if (!token) return;
    if (!window.confirm(`Cancelar o devido de ${brl(x.amountCents)} de ${s(x.reviewerName) || s(x.reviewerEmail)}? Use só se a venda voltou (ex.: estorno parcial). Fica registrado com o motivo.`)) return;
    setPayoutBusy(s(x.id)); setPayoutMsg('Cancelando…');
    try {
      const json = await peopleCall({ action:'admin-reviewer-payout-cancel', id:s(x.id), reason:'Cancelado pela HENIZA no administrador' });
      setPayoutMsg(json?.message || json?.error || 'Não consegui cancelar agora. Nada mudou.');
      if (json?.ok) await load(token);
    } finally { setPayoutBusy(''); }
  };
  const oppField = (o: Row, field: string) => {
    const draft = oppDraft[s(o.courseId)];
    return draft && field in draft ? s(draft[field]) : s(o[field]);
  };
  const setOppField = (courseId: string, field: string, value: string) =>
    setOppDraft((prev) => ({ ...prev, [courseId]: { ...(prev[courseId] || {}), [field]: value } }));
  const triageOpportunity = async (o: Row) => {
    if (!token || oppBusy) return;
    const courseId = s(o.courseId);
    setOppBusy(courseId);
    setOppMsg('Registrando triagem…');
    try {
      const res = await fetch('/api/course-intros?action=opportunity-triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          courseId,
          stage: oppField(o, 'stage') || 'signal',
          evidence: oppField(o, 'evidence'),
          confidence: oppField(o, 'confidence') || 'baixa',
          competencyTags: oppField(o, 'competencyTags'),
          reason: oppField(o, 'triageReason'),
        }),
      });
      const json = await res.json().catch(() => null);
      setOppMsg(json?.message || json?.error || 'Não consegui registrar agora. Nada mudou.');
      if (json?.ok) await load(token);
    } catch {
      setOppMsg('Servidor indisponível agora. Nada mudou.');
    } finally {
      setOppBusy('');
    }
  };
  const moderateEmployer = async (d: Row, decision: string) => {
    if (!token || empBusy) return;
    const key = `${s(d.email)}|${s(d.courseId)}`;
    if (decision === 'verified' && !window.confirm(`Verificar ${s(d.organizationName)} e liberar a conexão manual pela HENIZA? Nada será publicado.`)) return;
    setEmpBusy(key);
    setEmpMsg('Registrando moderação…');
    try {
      const res = await fetch('/api/course-intros?action=employer-moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ email: s(d.email), courseId: s(d.courseId), decision, reason: empReason[key] || '' }),
      });
      const json = await res.json().catch(() => null);
      setEmpMsg(json?.message || json?.error || 'Não consegui registrar agora. Nada mudou.');
      if (json?.ok) await load(token);
    } catch {
      setEmpMsg('Servidor indisponível agora. Nada mudou.');
    } finally {
      setEmpBusy('');
    }
  };
  const decideConnection = async (c: Row, decision: string) => {
    if (!token || connBusy) return;
    const key = `${s(c.employerEmail)}|${s(c.employerCourseId)}|${s(c.themeCourseId)}`;
    if (decision === 'approved' && !window.confirm(`Aprovar a conexão manual de ${s(c.organizationName)} com o tema ${s(c.themeCourseId)}? Nenhum contato será enviado sozinho e nenhuma vaga será publicada.`)) return;
    setConnBusy(key);
    setConnMsg('Registrando decisão de conexão…');
    try {
      const res = await fetch('/api/course-intros?action=connection-decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          employerEmail: s(c.employerEmail), employerCourseId: s(c.employerCourseId),
          themeCourseId: s(c.themeCourseId), decision, reason: connReason[key] || '',
        }),
      });
      const json = await res.json().catch(() => null);
      setConnMsg(json?.message || json?.error || 'Não consegui registrar agora. Nada mudou.');
      if (json?.ok) await load(token);
    } catch {
      setConnMsg('Servidor indisponível agora. Nada mudou.');
    } finally {
      setConnBusy('');
    }
  };
  const [wishBusy, setWishBusy] = useState('');
  const [wishMsg, setWishMsg] = useState('');
  const launchWishTheme = async (t: Row) => {
    if (!token || wishBusy) return;
    const title = s(t.title);
    if (!window.confirm(
      `Marcar “${title}” como disponível e avisar os ${s(t.votes)} votante(s) por e-mail agora?\n\n`
      + 'Cada pessoa recebe um único e-mail, só quem votou com consentimento. Quem já foi avisado não recebe de novo.',
    )) return;
    setWishBusy(s(t.courseId));
    setWishMsg('Marcando disponível e avisando votantes por e-mail…');
    try {
      const res = await fetch('/api/course-intros?action=wish-launch-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ courseId: s(t.courseId), title }),
      });
      const json = await res.json().catch(() => null);
      setWishMsg(json?.message || json?.error || 'Não consegui avisar agora. Nada foi marcado neste toque.');
      if (json?.ok) await load(token);
    } catch {
      setWishMsg('Servidor indisponível agora. Nada foi enviado neste toque.');
    } finally {
      setWishBusy('');
    }
  };
  const registerWhatsappOpened = (w: Row) => {
    if (!token) return;
    void fetch('/api/course-intros?action=wish-whatsapp-sent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ courseId: s(w.courseId), email: s(w.email) }),
      keepalive: true,
    }).then(() => load(token)).catch(() => undefined);
  };
  const whatsappLink = (w: Row) => {
    const digits = s(w.whatsapp).replace(/\D/g, '');
    const number = digits.startsWith('55') ? digits : `55${digits}`;
    const first = s(w.name).trim().split(/\s+/)[0] || '';
    const text = `Olá${first ? `, ${first}` : ''}! Aqui é a HENIZA EDUCA. Você votou no banco de desejo para “${s(w.courseTitle)}” e ele ficou disponível. Veja em https://educa.heniza.com/cursos`;
    return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
  };
  const isAdmin = data?.student?.platformAdmin === true;
  const visits = (panel?.visits || {}) as Row;
  const byCourse = Array.isArray(panel?.byCourse) ? (panel.byCourse as Row[]) : [];
  const waitlist = Array.isArray(panel?.waitlist) ? (panel.waitlist as Row[]) : [];
  const pendSolicitacoes = reviewRequests.filter((r)=>['pendente','espera'].includes(s(r.status))).length;
  const profAprovados = reviewRequests.filter((r)=>s(r.status)==='aprovado').length;
  const profPorArea = (() => {
    const map = new Map<string, { inscritos: number; pendentes: number; aprovados: number }>();
    for (const a of reviewAreas) map.set(s(a.label), { inscritos: 0, pendentes: 0, aprovados: 0 });
    for (const r of reviewRequests) {
      const label = s(r.professionLabel) || 'Outra área';
      const cur = map.get(label) || { inscritos: 0, pendentes: 0, aprovados: 0 };
      cur.inscritos += 1;
      if (['pendente','espera'].includes(s(r.status))) cur.pendentes += 1;
      if (s(r.status)==='aprovado') cur.aprovados += 1;
      map.set(label, cur);
    }
    return [...map.entries()].filter(([,v])=>v.inscritos>0)
      .sort((a,b)=>b[1].pendentes-a[1].pendentes || b[1].inscritos-a[1].inscritos);
  })();
  // Votações do banco de desejo: total, por tema e recentes, claros
  // para o Tael ver o sinal real sem caçar na lista de cadastrados.
  const wishVotes = (panel?.wishVotes || {}) as Row;
  const wishByTheme = Array.isArray(wishVotes.byTheme) ? (wishVotes.byTheme as Row[]) : [];
  const wishRecent = Array.isArray(wishVotes.recent) ? (wishVotes.recent as Row[]) : [];
  const wishVoters = Array.isArray(wishVotes.voters) ? (wishVotes.voters as Row[]) : wishRecent;
  const wishMaxVotes = Math.max(1, ...wishByTheme.map((t) => Number(t.votes || 0)));
  const pendPareceres = reviews.filter((r)=>s(r.status)==='aprovado' && !r.published).length;
  const pendPix = payouts.filter((x)=>s(x.status)==='devido').length;
  const pendEmpresas = employerDemands.filter((d)=>['pending','needs_info'].includes(s(d.moderationStatus))).length;
  const pendTriagem = opportunities.filter((o)=>s(o.stage)==='signal').length
    + radarSignals.filter((r)=>s(r.stage)==='signal').length;
  // Central separada em dois grupos para o Tael não confundir
  // pendência com acompanhamento: o contador amarelo é sempre
  // "esperando sua decisão"; bolsa criada e voto são acompanhamento.
  const centralDecisao = [
    ['Professor/revisor esperando aprovação', pendSolicitacoes, '#solicitacoes', 'Quem pediu cadastro e espera você aprovar ou recusar'],
    ['Matrículas esperando conferência', enrollments.length, '#matriculas', 'Pagamento para conferir e liberar ou recusar'],
    ['Pareceres esperando publicar crédito', pendPareceres, '#pareceres', 'Parecer aprovado; crédito só aparece se você publicar'],
    ['Pix de revisor a pagar', pendPix, '#pix-revisor', 'Devidos de 20% esperando você pagar no banco'],
    ['Demandas de empresas esperando verificação', pendEmpresas, '#empresas', 'Verificar, pedir informação ou recusar'],
    ['Triagem de oportunidades', pendTriagem, '#oportunidades', 'Sinais do banco de desejo e do Radar esperando triagem'],
    ['Conexões sugeridas', connectionSuggestions.length, '#radar-lab-conexoes', 'Empresa verificada × tema do banco — você decide'],
  ] as const;
  const totalPendentes = centralDecisao.reduce((sum, [, count]) => sum + count, 0);
  // Inscritos separados por tipo: cada lista vem da sua fonte,
  // sem misturar aluno com profissional, votante ou empresa.
  const alunosCadastrados = waitlist.filter((w) => s(w.source) !== 'catalogo-desejo');
  type InscritoRow = { key: string; title: string; detail: string; status: string; href: string };
  const profStatus: Record<string, string> = {
    pendente: 'Esperando aprovação', espera: 'Lista de espera',
    aprovado: 'Aprovado', recusado: 'Recusado',
  };
  const inscritosPorTipo: Record<typeof inscritoCat, InscritoRow[]> = {
    alunos: [
      ...enrollments.map((x) => ({
        key: `mat-${s(x.id)}`,
        title: s(x.name) || s(x.email),
        detail: `${s(x.email)}${x.product_id ? ` · ${s(x.product_id)}` : ''}${x.created_at ? ` · ${new Date(s(x.created_at)).toLocaleDateString('pt-BR')}` : ''}`,
        status: 'Matrícula pendente', href: '#matriculas',
      })),
      ...alunosCadastrados.map((w, i) => ({
        key: `cad-${s(w.email)}-${s(w.courseId)}-${i}`,
        title: s(w.name) || s(w.email),
        detail: `${s(w.courseTitle)}${w.createdAt ? ` · ${new Date(s(w.createdAt)).toLocaleDateString('pt-BR')}` : ''} · ${s(w.email)}${w.whatsapp ? ` · WhatsApp ${s(w.whatsapp)}` : ''}`,
        status: 'Cadastrado', href: '#inscritos',
      })),
    ],
    profissionais: reviewRequests.map((r) => ({
      key: `prof-${s(r.id)}`,
      title: s(r.name) || s(r.email),
      detail: `${s(r.professionLabel)}${r.formation ? ` · ${s(r.formation)}` : ''} · ${s(r.email)}${r.phone ? ` · ${s(r.phone)}` : ''}`,
      status: profStatus[s(r.status)] || s(r.status), href: '#solicitacoes',
    })),
    votantes: wishVoters.map((w, i) => ({
      key: `voto-${s(w.email)}-${s(w.courseId)}-${i}`,
      title: s(w.name) || s(w.email),
      detail: `Votou em “${s(w.courseTitle)}”${w.createdAt ? ` · ${new Date(s(w.createdAt)).toLocaleDateString('pt-BR')}` : ''} · ${s(w.email)}${w.whatsapp ? ` · WhatsApp ${s(w.whatsapp)}` : ''}`,
      status: w.launched ? 'Tema disponível' : 'Tema em espera', href: '#votacoes',
    })),
    empresas: employerDemands.map((d) => ({
      key: `emp-${s(d.email)}-${s(d.courseId)}`,
      title: s(d.organizationName) || s(d.email),
      detail: `${s(d.demandKindLabel)}${d.region ? ` · ${s(d.region)}` : ''} · contato ${s(d.contactName)} · ${s(d.email)}${d.whatsapp ? ` · WhatsApp ${s(d.whatsapp)}` : ''}`,
      status: s(d.moderationStatusLabel) || s(d.moderationStatus), href: '#empresas',
    })),
  };
  const inscritoCats = [
    ['alunos', 'Alunos', inscritosPorTipo.alunos.length, 'matrículas pendentes + cadastrados em introduções e cursos'],
    ['profissionais', 'Profissionais', inscritosPorTipo.profissionais.length, 'professor/revisor que pediu cadastro'],
    ['votantes', 'Votantes do banco de desejo', inscritosPorTipo.votantes.length, `${Number(wishVotes.totalPeople || 0)} pessoa(s) votando em temas futuros`],
    ['empresas', 'Empresas', inscritosPorTipo.empresas.length, 'demandas do Portal da empresa'],
  ] as const;
  const normBusca = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const busca = normBusca(inscritoBusca.trim());
  const inscritosFiltrados = inscritosPorTipo[inscritoCat].filter((r) =>
    !busca || normBusca(`${r.title} ${r.detail} ${r.status}`).includes(busca));
  const centralAcompanhar = [
    ['Inscritos separados', inscritoCats.reduce((sum, [, , count]) => sum + count, 0), '#inscritos', 'Alunos, profissionais, votantes e empresas, cada um na sua lista'],
    ['Votações do banco de desejo', Number(wishVotes.totalVotes || 0), '#votacoes', 'Quem votou, em qual tema e quando'],
    ['Bolsas criadas', scholarships.length, '#bolsas', 'Criar bolsa nova e acompanhar vagas e validade'],
    ['Lab · pilotos', labItems.length, '#radar-lab-conexoes', 'Temas em experimento, validação ou formação aprovada'],
  ] as const;
  // Vindo do portal (ex.: /administrador#empresas), a lista só
  // existe depois do login carregar: rola até ela uma vez.
  useEffect(() => {
    if (!isAdmin || loading || hashScrolled.current) return;
    const id = window.location.hash.replace('#', '');
    if (!id) return;
    const el = document.getElementById(id);
    if (el) {
      hashScrolled.current = true;
      window.setTimeout(() => el.scrollIntoView({ block: 'start' }), 60);
    }
  }, [isAdmin, loading]);

  return (
    <main className="min-h-screen overflow-x-clip bg-tech-fundo px-4 py-8 text-white">
      <div className="mx-auto w-full max-w-6xl">
        <a href="/" className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-slate-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Voltar à EDUCA
        </a>
        <div className="mt-4 flex items-center gap-3">
          <DaughterLogo id="educa" size={52} />
          <div>
            <h1 className="text-2xl font-black">Portal administrador</h1>
            <p className="text-sm text-slate-400">HENIZA EDUCA · todas as informações num lugar só</p>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-2xl border border-red-500/50 bg-red-950/60 p-4 text-sm font-semibold text-red-200">
            {error}
          </p>
        )}

        {!token ? (
          <form onSubmit={login} className={`${cardCls} mt-6 space-y-4`}>
            <p className="flex items-center gap-2 text-sm font-bold text-slate-200">
              <ShieldCheck className="h-5 w-5 text-[#FACC15]" /> Só o login administrador entra aqui.
            </p>
            <div>
              <label htmlFor="admin-email" className={labelCls}>E-mail</label>
              <input id="admin-email" type="email" required autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)} className={`${inputCls} mt-1.5`} placeholder="seu@email" />
            </div>
            <div>
              <label htmlFor="admin-password" className={labelCls}>Senha</label>
              <input id="admin-password" type="password" required autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)} className={`${inputCls} mt-1.5`} placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loginBusy}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-60">
              {loginBusy ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
        ) : loading && !data ? (
          <p className="mt-6 text-sm text-slate-300">Carregando…</p>
        ) : data && !isAdmin ? (
          <section className={`${cardCls} mt-6`}>
            <p className="text-sm font-bold text-slate-200">
              Este login não é o administrador. O Portal administrador é só para a HENIZA.
            </p>
            <button type="button" onClick={logout}
              className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-slate-500/60 px-5 py-3 text-sm font-black text-white">
              <LogOut className="h-4 w-4" /> Sair e entrar com outro login
            </button>
          </section>
        ) : isAdmin ? (
          <div className="mt-6 space-y-4">
            <section className={cardCls} aria-label="Central de Aprovações">
              <h2 className="text-lg font-black">Central de Aprovações</h2>
              <p className="mt-1 text-sm text-slate-300">
                {totalPendentes > 0
                  ? <><strong className="text-[#FACC15]">{totalPendentes} pendente(s)</strong> esperando sua decisão. Toque num cartão e cai direto na lista certa. Nada aqui aprova sozinho.</>
                  : <>Nada pendente esperando sua decisão agora. Os cartões abaixo mostram zero; acompanhar fica no segundo grupo.</>}
              </p>
              <p className="mt-4 text-xs font-black uppercase tracking-widest text-[#FACC15]">Esperando sua decisão</p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {centralDecisao.map(([label,count,href,desc])=>(
                  <a key={label} href={href} className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-[#FACC15]/40 bg-black/30 p-4 hover:bg-black/50">
                    <span className="min-w-0"><span className="block break-words text-sm font-black text-white">{label}</span><span className="block break-words text-xs text-slate-400">{desc}</span></span>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-center text-lg font-black ${count>0?'bg-[#FACC15] text-black':'bg-white/10 text-slate-400'}`}>
                      {count}<span className="block text-[9px] font-black uppercase tracking-wide">{count>0?'pendente(s)':'nada pendente'}</span>
                    </span>
                  </a>
                ))}
              </div>
              <p className="mt-5 text-xs font-black uppercase tracking-widest text-slate-400">Acompanhar (não é pendência)</p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {centralAcompanhar.map(([label,count,href,desc])=>(
                  <a key={label} href={href} className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-white/15 bg-black/20 p-4 hover:bg-black/40">
                    <span className="min-w-0"><span className="block break-words text-sm font-black text-white">{label}</span><span className="block break-words text-xs text-slate-400">{desc}</span></span>
                    <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-lg font-black text-slate-200">{count}</span>
                  </a>
                ))}
              </div>
            </section>
            <section className={cardCls}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-black">Visão geral</h2>
                <button type="button" onClick={logout}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-slate-500/60 px-4 py-2 text-sm font-black text-white">
                  <LogOut className="h-4 w-4" /> Sair
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ['Visitas hoje', visits.today ?? 0],
                  ['Visitas 7 dias', visits.last7 ?? 0],
                  ['Visitas total', visits.total ?? 0],
                  ['Matriculados (acesso liberado)', panel?.matriculadosTotal ?? 0],
                  ['Pendentes de decisão', totalPendentes],
                  ['Alunos ativos', data?.aggregate?.students ?? 0],
                  ['Aulas concluídas', data?.aggregate?.lessonsCompleted ?? 0],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-2xl border border-white/10 bg-black/30 p-3">
                    <p className="text-xl font-black">{String(value)}</p>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{String(label)}</p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Visita é contagem por dia e página, sem rastrear pessoa. Inscrito não é uma lista só:
                aluno, profissional, votante e empresa ficam separados logo abaixo, em “Inscritos separados”.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {inscritoCats.map(([cat, label, count, desc]) => (
                  <a key={cat} href="#inscritos" onClick={() => setInscritoCat(cat)}
                    className="min-w-0 rounded-2xl border border-white/10 bg-black/30 p-3 hover:bg-black/50">
                    <p className="text-xl font-black">{count}</p>
                    <p className="break-words text-[11px] font-bold uppercase tracking-wide text-slate-300">{label}</p>
                    <p className="mt-1 break-words text-[11px] text-slate-400">{desc}</p>
                  </a>
                ))}
              </div>
              <p className="mt-5 text-sm font-black">Profissionais inscritos</p>
              <div className="mt-2 grid grid-cols-1 gap-2 min-[420px]:grid-cols-3">
                {[
                  ['Profissionais inscritos', reviewRequests.length],
                  ['Pendentes de aprovação', pendSolicitacoes],
                  ['Profissionais aprovados', profAprovados],
                ].map(([label, value]) => (
                  <a key={String(label)} href="#solicitacoes" className="rounded-2xl border border-[#00FF66]/40 bg-black/30 p-3 hover:bg-black/50">
                    <p className="text-xl font-black">{String(value)}</p>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{String(label)}</p>
                  </a>
                ))}
              </div>
              {profPorArea.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">Nenhum profissional inscrito ainda. Toque num cartão acima para ver as solicitações.</p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {profPorArea.map(([label, v]) => (
                    <a key={label} href="#solicitacoes" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm hover:bg-black/40">
                      <span className="min-w-0 flex-1 font-bold">{label}</span>
                      <span className="text-xs font-bold text-slate-300">inscritos {v.inscritos} · pendentes {v.pendentes} · aprovados {v.aprovados}</span>
                    </a>
                  ))}
                </div>
              )}
            </section>

            <section className={cardCls}>
              <h2 id="inscritos" className="scroll-mt-4 text-base font-black">Inscritos separados</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Cada tipo na sua lista: aluno não mistura com profissional, votante do banco de desejo
                nem empresa. Toque num tipo, busque por nome, e-mail, WhatsApp, curso, profissão ou
                empresa, e toque na pessoa para cair na lista onde você decide.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4" role="tablist" aria-label="Tipo de inscrito">
                {inscritoCats.map(([cat, label, count]) => (
                  <button key={cat} type="button" role="tab" aria-selected={inscritoCat === cat}
                    onClick={() => setInscritoCat(cat)}
                    className={`min-h-[56px] min-w-0 rounded-2xl border px-3 py-2.5 text-left ${inscritoCat === cat ? 'border-[#FACC15] bg-[#FACC15]/15' : 'border-white/15 bg-black/20'}`}>
                    <span className="block text-lg font-black">{count}</span>
                    <span className="block break-words text-[11px] font-bold uppercase tracking-wide text-slate-300">{label}</span>
                  </button>
                ))}
              </div>
              <div className="mt-3">
                <label htmlFor="inscrito-busca" className={labelCls}>Buscar nesta lista</label>
                <input id="inscrito-busca" type="search" value={inscritoBusca}
                  onChange={(e) => setInscritoBusca(e.target.value)}
                  className={`${inputCls} mt-1.5`} placeholder="Nome, e-mail, WhatsApp, curso, profissão ou empresa" />
              </div>
              <p className="mt-3 text-xs font-bold text-slate-400">
                {inscritosFiltrados.length} de {inscritosPorTipo[inscritoCat].length} nesta lista
                {inscritosFiltrados.length > 50 ? ' · mostrando os 50 primeiros, refine a busca' : ''}
              </p>
              {inscritosFiltrados.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">
                  {busca ? 'Ninguém com esse termo nesta lista. Apague a busca ou troque o tipo acima.' : 'Ninguém nesta lista ainda.'}
                </p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {inscritosFiltrados.slice(0, 50).map((r) => (
                    <a key={r.key} href={r.href}
                      className="block min-w-0 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm hover:bg-black/40">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 flex-1 break-words font-bold">{r.title}</span>
                        <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-black text-slate-200">{r.status}</span>
                      </span>
                      <span className="mt-0.5 block break-words text-xs leading-relaxed text-slate-400">{r.detail}</span>
                    </a>
                  ))}
                </div>
              )}
            </section>

            <section className={cardCls}>
              <h2 id="votacoes" className="scroll-mt-4 text-base font-black">Votações do banco de desejo</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Cada voto é uma pessoa tocando “Quero esse” num tema do catálogo e deixando nome, e-mail e
                WhatsApp. Voto é sinal de desejo, não venda nem demanda comprovada: tema só vira curso com
                demanda de verdade, revisor real e sua decisão.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {[
                  ['Votos no total', wishVotes.totalVotes ?? 0],
                  ['Pessoas votando', wishVotes.totalPeople ?? 0],
                  ['Temas votados', wishVotes.themesWithVotes ?? 0],
                  ['Votos hoje', wishVotes.votesToday ?? 0],
                  ['Votos em 7 dias', wishVotes.votesLast7 ?? 0],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-2xl border border-[#FACC15]/40 bg-black/30 p-3">
                    <p className="text-xl font-black text-[#FACC15]">{String(value)}</p>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{String(label)}</p>
                  </div>
                ))}
              </div>
              {wishMsg && <p role="status" className="mt-3 break-words rounded-2xl border border-[#00FF66]/50 bg-[#00FF66]/10 px-4 py-3 text-sm font-bold text-white">{wishMsg}</p>}
              <p className="mt-5 text-sm font-black">Ranking por tema</p>
              {wishByTheme.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">
                  Nenhum voto ainda. Quando alguém votar em educa.heniza.com/cursos, o tema aparece aqui
                  com a contagem — e a pessoa recebe a confirmação por e-mail na hora.
                </p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {wishByTheme.map((t) => (
                    <div key={s(t.courseId)} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 flex-1 font-bold">{s(t.title)}</span>
                        <span className="text-xs font-black text-[#FACC15]">
                          {s(t.votes)} voto(s) · {s(t.people)} pessoa(s)
                          {t.lastAt ? ` · último em ${new Date(s(t.lastAt)).toLocaleDateString('pt-BR')}` : ''}
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-[#FACC15]"
                          style={{ width: `${Math.max(4, Math.round((Number(t.votes || 0) / wishMaxVotes) * 100))}%` }} />
                      </div>
                      {t.launched ? (
                        <p className="mt-2 text-xs font-bold text-[#00FF66]">
                          Disponível{t.launchedAt ? ` desde ${new Date(s(t.launchedAt)).toLocaleDateString('pt-BR')}` : ''}
                          {` · e-mail avisado: ${s(t.emailNotified)}/${s(t.votes)}`}
                          {Number(t.emailFailed || 0) > 0 ? ` · falhou: ${s(t.emailFailed)}` : ''}
                          {` · WhatsApp manual aberto: ${s(t.whatsappOpened)}`}
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-slate-400">Ainda não marcado como disponível. Ninguém foi avisado deste tema.</p>
                      )}
                      <button type="button" disabled={wishBusy === s(t.courseId)}
                        onClick={() => void launchWishTheme(t)}
                        className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#00FF66] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-60">
                        {wishBusy === s(t.courseId)
                          ? 'Avisando votantes…'
                          : t.launched
                            ? 'Avisar por e-mail quem ainda não foi avisado'
                            : 'Marcar disponível e avisar votantes por e-mail'}
                      </button>
                      <details className="mt-3">
                        <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-sm font-black text-slate-200">
                          Votantes deste tema e WhatsApp manual
                        </summary>
                        <div className="mt-2 space-y-1.5">
                          {wishVoters.filter((w) => s(w.courseId) === s(t.courseId)).map((w, i) => (
                            <div key={`${s(w.email)}-${i}`} className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm">
                              <span className="font-bold">{s(w.name) || s(w.email)}</span>
                              <span className="block text-xs text-slate-400">
                                {w.createdAt ? new Date(s(w.createdAt)).toLocaleString('pt-BR') : ''}
                                {w.email ? ` · ${s(w.email)}` : ''}{w.whatsapp ? ` · WhatsApp ${s(w.whatsapp)}` : ''}
                                {w.emailNotified ? ' · e-mail avisado ✓' : ''}
                                {w.whatsappOpened ? ' · WhatsApp já aberto ✓' : ''}
                              </span>
                              {t.launched && s(w.whatsapp).replace(/\D/g, '').length >= 10 && (
                                <a href={whatsappLink(w)} target="_blank" rel="noreferrer"
                                  onClick={() => registerWhatsappOpened(w)}
                                  className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#00FF66]/60 px-4 py-2 text-xs font-black uppercase tracking-wider text-[#00FF66] hover:bg-[#00FF66]/10">
                                  Avisar no WhatsApp (manual)
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </details>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-5 text-sm font-black">Votos recentes — quem, tema e data</p>
              {wishRecent.length === 0 ? (
                <p className="mt-2 text-sm text-slate-400">Ninguém votou ainda.</p>
              ) : (
                <div className="mt-2 space-y-1.5">
                  {wishRecent.slice(0, 50).map((w, i) => (
                    <div key={`${s(w.email)}-${s(w.courseId)}-${i}`} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                      <span className="font-bold">{s(w.name) || s(w.email)}</span>
                      <span className="font-bold text-[#FACC15]"> · {s(w.courseTitle)}</span>
                      <span className="block text-xs text-slate-400">
                        {w.createdAt ? new Date(s(w.createdAt)).toLocaleString('pt-BR') : ''}
                        {w.email ? ` · ${s(w.email)}` : ''}{w.whatsapp ? ` · WhatsApp ${s(w.whatsapp)}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className={cardCls}>
              <h2 className="text-base font-black">Cursos</h2>
              <div className="mt-3 space-y-1.5">
                {byCourse.length === 0 && <p className="text-sm text-slate-400">Nenhum curso com inscritos ainda.</p>}
                {byCourse.map((c) => (
                  <div key={s(c.courseId)} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                    <span className="min-w-0 flex-1 font-bold">{s(c.title)}</span>
                    <span className="text-xs font-bold text-slate-300">inscritos {s(c.inscritos)} · matriculados {s(c.matriculados)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className={cardCls}>
              <h2 id="matriculas" className="scroll-mt-4 text-base font-black">Matrículas de alunos</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Aqui só aparece quem espera sua conferência manual. Quem pagou e foi liberado pelo
                caminho automático (Pix confirmado ou cartão confirmado) não fica nesta fila.
                Alunos ativos: <strong className="text-white">{data?.aggregate?.students ?? 0}</strong>
                {' '}· matriculados com acesso liberado: <strong className="text-white">{panel?.matriculadosTotal ?? 0}</strong>
                {' '}· esperando conferência: <strong className="text-white">{enrollments.length}</strong>
                {' '}· cartão aguardando confirmação: <strong className="text-white">{cardWaiting.length}</strong>
              </p>
              {financeMsg && <p role="status" className="mt-3 break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{financeMsg}</p>}
              <p className="mt-4 text-sm font-black">Esperando sua conferência ({enrollments.length})</p>
              {enrollments.length === 0 ? (
                <p className="mt-1 text-sm text-slate-400">Nenhuma matrícula esperando conferência. Nada para aprovar aqui agora.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {enrollments.map((x) => (
                    <div key={s(x.id)} className="min-w-0 rounded-xl border border-[#FACC15]/40 bg-black/20 px-3 py-3 text-sm">
                      <span className="break-words font-bold">{s(x.name) || s(x.email)}</span>
                      <span className="block break-words text-xs leading-relaxed text-slate-400">
                        {s(x.email)}{x.product_id ? ` · ${s(x.product_id)}` : ''}
                        {Number(x.expected_amount_cents || 0) > 0 ? ` · esperado ${brl(x.expected_amount_cents)}` : ''}
                        {Number(x.amount_cents || 0) > 0 ? ` · informado ${brl(x.amount_cents)}` : ''}
                        {x.created_at ? ` · ${new Date(s(x.created_at)).toLocaleString('pt-BR')}` : ''}
                        {x.reason ? <><br />Motivo na fila: {s(x.reason)}</> : null}
                      </span>
                      <span className="mt-2 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                        <button type="button" disabled={financeBusy === s(x.id)} onClick={() => void decideEnrollment(x, true)}
                          className="min-h-[52px] rounded-2xl bg-[#00FF66] px-4 py-3 text-sm font-black text-black disabled:opacity-60">
                          {financeBusy === s(x.id) ? 'Registrando…' : 'Conferi: liberar acesso'}
                        </button>
                        <button type="button" disabled={financeBusy === s(x.id)} onClick={() => void decideEnrollment(x, false)}
                          className="min-h-[52px] rounded-2xl border border-red-400/60 px-4 py-3 text-sm font-black text-red-200 disabled:opacity-60">
                          Recusar matrícula
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {cardWaiting.length > 0 && (
                <>
                  <p className="mt-5 text-sm font-black">Cartão aguardando confirmação ({cardWaiting.length}) — sem botão</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Pagamento no cartão aberto e ainda não confirmado: pode ter sido abandonado e não foi pago.
                    Não dá para aprovar à mão; libera sozinho se o Asaas confirmar, ou a pessoa paga no Pix.
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {cardWaiting.map((x) => (
                      <div key={s(x.id)} className="min-w-0 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                        <span className="break-words font-bold">{s(x.name) || s(x.email)}</span>
                        <span className="block break-words text-xs text-slate-400">
                          {s(x.email)}{x.product_id ? ` · ${s(x.product_id)}` : ''}
                          {Number(x.expected_amount_cents || 0) > 0 ? ` · ${brl(x.expected_amount_cents)}` : ''}
                          {x.created_at ? ` · ${new Date(s(x.created_at)).toLocaleString('pt-BR')}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {recentEnrollments.length > 0 && (
                <>
                  <p className="mt-5 text-sm font-black">Decididas recentes</p>
                  <div className="mt-2 space-y-1.5">
                    {recentEnrollments.slice(0, 10).map((x) => (
                      <div key={s(x.id)} className="min-w-0 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                        <span className="break-words font-bold">{s(x.name) || s(x.email)}</span>
                        <span className="block break-words text-xs text-slate-400">
                          {s(x.email)} · {s(x.status) === 'approved' ? 'acesso liberado ✓' : s(x.status) === 'rejected' ? 'recusada' : s(x.status) === 'refunded' ? 'estornada' : s(x.status) === 'chargeback' ? 'chargeback' : s(x.status)}
                          {x.decided_by ? ` · por ${s(x.decided_by)}` : ''}
                          {x.created_at ? ` · ${new Date(s(x.created_at)).toLocaleDateString('pt-BR')}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
              <p className="mt-4 text-xs text-slate-400">
                Cadastrados em introduções e cursos ficam em <a href="#inscritos" className="font-black text-[#FACC15]">Inscritos separados → Alunos</a>, sem misturar com esta fila.
              </p>
            </section>

            <section className={cardCls}>
              <h2 id="empresas" className="scroll-mt-4 text-base font-black">Demandas de empresas (Portal da empresa)</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Demanda privada do Banco Integrado de Oportunidades: não é vaga pública, aluno e candidato
                não veem e nenhum contato é compartilhado. Você verifica a empresa aqui; só depois da
                verificação a HENIZA faz a conexão manualmente. Pedir informação ou recusar exige motivo.
              </p>
              {empMsg && <p role="status" className="mt-3 break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{empMsg}</p>}
              {employerDemands.length === 0 && <p className="mt-3 text-sm text-slate-400">Nenhuma empresa cadastrou demanda ainda. O endereço para divulgar é educa.heniza.com/empresa</p>}
              <div className="mt-3 space-y-3">
                {employerDemands.map((d) => {
                  const key = `${s(d.email)}|${s(d.courseId)}`;
                  const status = s(d.moderationStatus);
                  return (
                    <div key={key} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
                      <span className="font-black">{s(d.organizationName)}</span>
                      <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-black ${status === 'verified' ? 'bg-[#00FF66] text-black' : status === 'rejected' ? 'bg-red-500/30 text-red-200' : 'bg-[#FACC15] text-black'}`}>
                        {s(d.moderationStatusLabel)}
                      </span>
                      <span className="mt-1 block break-words text-xs leading-relaxed text-slate-400">
                        {s(d.demandKindLabel)}{d.organizationSegment ? ` · ${s(d.organizationSegment)}` : ''}{d.region ? ` · ${s(d.region)}` : ''}
                        {Number(d.headcount || 0) > 0 ? ` · ${s(d.headcount)} pessoa(s)` : ''}
                        <br />Competências: {s(d.competencyTags)}
                        <br />Contato (só você vê): {s(d.contactName)}{d.contactRole ? ` (${s(d.contactRole)})` : ''} · {s(d.email)}{d.whatsapp ? ` · WhatsApp ${s(d.whatsapp)}` : ''}
                        {d.createdAt ? ` · cadastrada em ${new Date(s(d.createdAt)).toLocaleDateString('pt-BR')}` : ''}
                        {d.moderatedBy ? ` · moderação de ${s(d.moderatedBy)}` : ''}
                        {d.moderationReason ? ` · motivo: ${s(d.moderationReason)}` : ''}
                      </span>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">{s(d.demandDetails)}</p>
                      {status !== 'verified' && status !== 'rejected' && (
                        <>
                          <div className="mt-3">
                            <label htmlFor={`emp-reason-${key}`} className={labelCls}>Motivo (obrigatório para pedir informação ou recusar)</label>
                            <input id={`emp-reason-${key}`} value={empReason[key] || ''}
                              onChange={(e) => setEmpReason((prev) => ({ ...prev, [key]: e.target.value }))}
                              className={`${inputCls} mt-1.5`} placeholder="Ex.: confirmar CNPJ e responsável antes de conectar" />
                          </div>
                          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <button type="button" disabled={empBusy === key} onClick={() => void moderateEmployer(d, 'verified')}
                              className="min-h-[52px] rounded-2xl bg-[#00FF66] px-4 py-3 text-sm font-black text-black disabled:opacity-60">
                              {empBusy === key ? 'Registrando…' : 'Verificar e liberar conexão'}
                            </button>
                            <button type="button" disabled={empBusy === key} onClick={() => void moderateEmployer(d, 'needs_info')}
                              className="min-h-[52px] rounded-2xl border border-[#FACC15]/60 px-4 py-3 text-sm font-black text-[#FACC15] disabled:opacity-60">
                              Pedir mais informação
                            </button>
                            <button type="button" disabled={empBusy === key} onClick={() => void moderateEmployer(d, 'rejected')}
                              className="min-h-[52px] rounded-2xl border border-red-400/60 px-4 py-3 text-sm font-black text-red-200 disabled:opacity-60">
                              Recusar demanda
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className={cardCls}>
              <h2 id="oportunidades" className="scroll-mt-4 text-base font-black">Banco Integrado de Oportunidades</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                O banco de desejo virou radar: cada tema é um sinal, não demanda comprovada e não vira curso sozinho.
                Você faz a triagem humana — etapa, evidência, confiança e competências — e recusar ou aprovar formação
                exige motivo. Nada aqui libera venda: curso só abre com revisor real e sua decisão.
              </p>
              {oppMsg && <p role="status" className="mt-3 break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{oppMsg}</p>}
              {opportunities.length === 0 && <p className="mt-3 text-sm text-slate-400">Nenhum sinal ainda. Quando alguém entrar no banco de desejo, o tema aparece aqui para triagem.</p>}
              <div className="mt-3 space-y-3">
                {opportunities.map((o) => (
                  <div key={s(o.courseId)} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
                    <span className="font-black">{s(o.courseId)}</span>
                    <span className="block text-xs text-slate-400">
                      {s(o.signals)} sinal(is) · {s(o.people)} pessoa(s) · etapa atual: {s(o.stageLabel)}
                      {o.sources ? ` · origem: ${s(o.sources)}` : ''}
                      {o.lastAt ? ` · último sinal em ${new Date(s(o.lastAt)).toLocaleDateString('pt-BR')}` : ''}
                      {o.triagedBy ? ` · triagem de ${s(o.triagedBy)}` : ''}
                    </span>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`opp-stage-${s(o.courseId)}`} className={labelCls}>Etapa</label>
                        <select id={`opp-stage-${s(o.courseId)}`} value={oppField(o, 'stage') || 'signal'}
                          onChange={(e) => setOppField(s(o.courseId), 'stage', e.target.value)}
                          className={`${inputCls} mt-1.5`}>
                          {oppStages.map((st) => <option key={s(st.id)} value={s(st.id)}>{s(st.label)}</option>)}
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`opp-conf-${s(o.courseId)}`} className={labelCls}>Confiança na evidência</label>
                        <select id={`opp-conf-${s(o.courseId)}`} value={oppField(o, 'confidence') || 'baixa'}
                          onChange={(e) => setOppField(s(o.courseId), 'confidence', e.target.value)}
                          className={`${inputCls} mt-1.5`}>
                          <option value="baixa">Baixa — só sinal</option>
                          <option value="media">Média — sinais recorrentes</option>
                          <option value="alta">Alta — evidência forte</option>
                        </select>
                      </div>
                    </div>
                    <div className="mt-2">
                      <label htmlFor={`opp-tags-${s(o.courseId)}`} className={labelCls}>Competências (separadas por vírgula)</label>
                      <input id={`opp-tags-${s(o.courseId)}`} value={oppField(o, 'competencyTags')}
                        onChange={(e) => setOppField(s(o.courseId), 'competencyTags', e.target.value)}
                        className={`${inputCls} mt-1.5`} placeholder="ex.: reparo, atendimento, orçamento" />
                    </div>
                    <div className="mt-2">
                      <label htmlFor={`opp-ev-${s(o.courseId)}`} className={labelCls}>Evidência (fonte, data, limite)</label>
                      <input id={`opp-ev-${s(o.courseId)}`} value={oppField(o, 'evidence')}
                        onChange={(e) => setOppField(s(o.courseId), 'evidence', e.target.value)}
                        className={`${inputCls} mt-1.5`} placeholder="O que sustenta este sinal, além da contagem?" />
                    </div>
                    <div className="mt-2">
                      <label htmlFor={`opp-reason-${s(o.courseId)}`} className={labelCls}>Motivo da decisão</label>
                      <input id={`opp-reason-${s(o.courseId)}`} value={oppField(o, 'triageReason')}
                        onChange={(e) => setOppField(s(o.courseId), 'triageReason', e.target.value)}
                        className={`${inputCls} mt-1.5`} placeholder="Obrigatório para recusar ou aprovar formação/oportunidade" />
                    </div>
                    <button type="button" disabled={oppBusy === s(o.courseId)} onClick={() => void triageOpportunity(o)}
                      className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-60">
                      {oppBusy === s(o.courseId) ? 'Registrando…' : 'Registrar triagem'}
                    </button>
                  </div>
                ))}
              </div>
              {oppAudit.length > 0 && (
                <>
                  <p className="mt-5 text-xs font-black uppercase tracking-wide text-slate-400">Últimas decisões (auditoria)</p>
                  <div className="mt-2 space-y-1.5">
                    {oppAudit.slice(0, 10).map((a, i) => (
                      <div key={`${s(a.courseId)}-${i}`} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-xs text-slate-300">
                        <strong className="text-white">{s(a.courseId)}</strong>: {s(a.fromStage)} → {s(a.toStage)}
                        {a.reason ? ` — ${s(a.reason)}` : ''}
                        {a.createdAt ? ` · ${new Date(s(a.createdAt)).toLocaleDateString('pt-BR')}` : ''}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            <section className={cardCls}>
              <h2 id="radar-lab-conexoes" className="scroll-mt-4 text-base font-black">Radar, Lab, Conexões e internacional</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Mesmo Banco Integrado de Oportunidades: sinal do Radar entra para investigação,
                Lab é o tema em experimento/validação da triagem e Conexões só sugere cruzamento
                de demanda de empresa <strong className="text-slate-200">verificada</strong> com tema do banco de desejo.
                Você decide Aprovar, Ajustar ou Recusar — nenhum contato é enviado sozinho,
                nenhuma vaga é publicada e não há promessa de emprego.
              </p>
              {international.length > 0 && (
                <p className="mt-3 break-words text-xs font-bold text-slate-300">
                  Por país · idioma: {international.map((i) => `${s(i.label)} (${s(i.count)})`).join(' · ')}
                </p>
              )}
              {connMsg && <p role="status" className="mt-3 break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{connMsg}</p>}

              <p className="mt-5 text-sm font-black">Conexões sugeridas (demanda verificada × tema)</p>
              {connectionSuggestions.length === 0 && (
                <p className="mt-1 text-sm text-slate-400">
                  Nenhuma sugestão ainda: ela nasce quando uma empresa verificada procura competência
                  que também aparece num tema do banco de desejo. Endereço público: educa.heniza.com/oportunidades
                </p>
              )}
              <div className="mt-2 space-y-3">
                {connectionSuggestions.map((c) => {
                  const key = `${s(c.employerEmail)}|${s(c.employerCourseId)}|${s(c.themeCourseId)}`;
                  return (
                    <div key={key} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
                      <span className="font-black">{s(c.organizationName)}</span>
                      <span className="block break-words text-xs leading-relaxed text-slate-400">
                        {s(c.demandKindLabel)}{c.region ? ` · ${s(c.region)}` : ''} × tema <strong className="text-slate-200">{s(c.themeCourseId)}</strong>
                        {' '}· {s(c.people)} pessoa(s) no banco · etapa {s(c.stageLabel)}
                        <br />Competências em comum: {s(c.overlapTags)}
                        {c.connectionStatus ? ` · decisão registrada: ${s(c.connectionStatus)}` : ''}
                        {c.connectionReason ? ` — ${s(c.connectionReason)}` : ''}
                      </span>
                      <div className="mt-3">
                        <label htmlFor={`conn-reason-${key}`} className={labelCls}>Motivo (obrigatório para ajustar ou recusar)</label>
                        <input id={`conn-reason-${key}`} value={connReason[key] || ''}
                          onChange={(e) => setConnReason((prev) => ({ ...prev, [key]: e.target.value }))}
                          className={`${inputCls} mt-1.5`} placeholder="Ex.: falar primeiro com a empresa sobre turma fechada" />
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button type="button" disabled={connBusy === key} onClick={() => void decideConnection(c, 'approved')}
                          className="min-h-[52px] rounded-2xl bg-[#00FF66] px-4 py-3 text-sm font-black text-black disabled:opacity-60">
                          {connBusy === key ? 'Registrando…' : 'Aprovar conexão manual'}
                        </button>
                        <button type="button" disabled={connBusy === key} onClick={() => void decideConnection(c, 'adjust')}
                          className="min-h-[52px] rounded-2xl border border-[#FACC15]/60 px-4 py-3 text-sm font-black text-[#FACC15] disabled:opacity-60">
                          Ajustar antes
                        </button>
                        <button type="button" disabled={connBusy === key} onClick={() => void decideConnection(c, 'rejected')}
                          className="min-h-[52px] rounded-2xl border border-red-400/60 px-4 py-3 text-sm font-black text-red-200 disabled:opacity-60">
                          Recusar conexão
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-5 text-sm font-black">Lab · pilotos em andamento</p>
              {labItems.length === 0 && <p className="mt-1 text-sm text-slate-400">Nenhum piloto ainda: mova um tema da triagem para Experimento / piloto quando houver hipótese e revisor real.</p>}
              <div className="mt-2 space-y-1.5">
                {labItems.map((o) => (
                  <div key={s(o.courseId)} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                    <span className="font-bold">{s(o.courseId)}</span>
                    <span className="block break-words text-xs text-slate-400">
                      {s(o.stageLabel)} · {s(o.people)} pessoa(s) · confiança {s(o.confidence)}
                      {o.evidence ? ` · evidência: ${s(o.evidence)}` : ''}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-sm font-black">Radar · sinais recebidos</p>
              {radarSignals.length === 0 && <p className="mt-1 text-sm text-slate-400">Nenhum sinal ainda. Divulgue educa.heniza.com/oportunidades para receber o primeiro.</p>}
              <div className="mt-2 space-y-1.5">
                {radarSignals.slice(0, 50).map((r, i) => (
                  <div key={`${s(r.email)}-${s(r.courseId)}-${i}`} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                    <span className="font-bold">{s(r.title)}</span>
                    <span className="block break-words text-xs leading-relaxed text-slate-400">
                      {s(r.recordTypeLabel)} · {s(r.country)}{r.region ? ` · ${s(r.region)}` : ''} · {s(r.language)}
                      {' '}· etapa {s(r.stageLabel)} · competências: {s(r.competencyTags)}
                      <br />{s(r.description)}
                      {r.evidence ? <><br />Evidência: {s(r.evidence)}</> : null}
                      {r.evidenceUrl ? <><br />Fonte: {s(r.evidenceUrl)}</> : null}
                      <br />Contato (só você vê): {s(r.name)} · {s(r.email)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className={cardCls}>
              <h2 className="flex items-center gap-2 text-base font-black">
                <GraduationCap className="h-5 w-5 text-[#FACC15]" /> Professores
              </h2>
              {teachers.length === 0 && <p className="mt-2 text-sm text-slate-400">Nenhum professor ainda.</p>}
              <div className="mt-3 space-y-1.5">
                {teachers.map((t) => (
                  <div key={s(t.email)} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="font-bold">{s(t.name) || s(t.email)}</span>
                      <span className="block text-xs text-slate-400">{s(t.email)}{t.area ? ` · ${s(t.area)}` : ''}</span>
                    </span>
                    <span className="text-xs font-bold text-slate-300">{t.active === false ? 'desativado' : 'ativo'}</span>
                  </div>
                ))}
              </div>
              <a href="/professor"
                className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-[#FACC15]/60 px-5 py-3 text-sm font-black text-[#FACC15]">
                Abrir o Portal do professor (perfil e convites)
              </a>
            </section>

            <section className={cardCls}>
              <h2 className="text-base font-black">Revisão por profissão</h2>
              <p className="mt-1 break-all text-xs leading-relaxed text-slate-400">
                Link para enviar ao profissional solicitar cadastro: https://educa.heniza.com/professor?cadastro=revisor
                <br/>Ele preenche, você aprova aqui e só então ele acessa a fila da profissão dele. Parecer aprovado não libera venda nem exibe crédito sozinho: o crédito público só aparece quando você tocar em “Publicar crédito” num parecer aprovado com autorização do revisor.
              </p>
              {reviewMsg && <p role="status" className="mt-3 break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{reviewMsg}</p>}
              {reviewAreas.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {reviewAreas.map((a)=>(
                    <span key={s(a.id)} className={`rounded-full border px-2.5 py-1 text-[11px] font-black ${s(a.status)==='aberta' ? 'border-[#00FF66]/60 text-[#00FF66]' : s(a.status)==='convite' ? 'border-[#FACC15]/60 text-[#FACC15]' : 'border-white/20 text-slate-400'}`}>
                      {s(a.label)}: {s(a.status)==='aberta' ? 'aberta' : s(a.status)==='convite' ? 'convite em andamento' : 'fechada'}
                    </span>
                  ))}
                </div>
              )}
              <p id="solicitacoes" className="mt-4 scroll-mt-4 text-sm font-black">Solicitações de professor/revisor</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">Aprovou um profissional, a área dele fecha sozinha e os próximos vão para a lista de espera. Revisor recebe 20% das vendas dos cursos que revisar.</p>
              {reviewRequests.length===0 && <p className="mt-1 text-sm text-slate-400">Nenhuma solicitação ainda.</p>}
              <div className="mt-2 space-y-1.5">
                {reviewRequests.map((r)=>(
                  <div key={s(r.id)} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                    <span className="font-bold">{s(r.name)} · {s(r.status)==='espera' ? 'lista de espera' : s(r.status)}{r.invited ? ' · convidado direto' : ''}</span>
                    <span className="block break-words text-xs text-slate-400">{s(r.professionLabel)}{r.formation?` · ${s(r.formation)}`:''}{r.registry?` · registro ${s(r.registry)}`:''} · crédito público: {r.creditAuthorized ? 'autorizado ✓' : 'não autorizado'}<br/>{s(r.email)}{r.phone?` · ${s(r.phone)}`:''}{r.area?` · ${s(r.area)}`:''}{r.message?` — ${s(r.message)}`:''}</span>
                    {(s(r.status)==='pendente' || s(r.status)==='espera') && (
                      <span className="mt-2 grid grid-cols-2 gap-2">
                        <button type="button" onClick={()=>void decideRequest(s(r.id),true)} className="min-h-[48px] rounded-2xl bg-[#00FF66] px-3 py-2.5 text-sm font-black text-black">Aprovar e gerar código</button>
                        <button type="button" onClick={()=>void decideRequest(s(r.id),false)} className="min-h-[48px] rounded-2xl border border-red-400/60 px-3 py-2.5 text-sm font-black text-red-200">Recusar</button>
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-5 text-sm font-black">Itens aguardando revisão ({reviewItems.length})</p>
              <div className="mt-2 space-y-1.5">
                {reviewItems.map((it)=>(
                  <div key={s(it.id)} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                    <span className="font-bold">{s(it.title)}</span>
                    <span className="block text-xs text-slate-400">{s(it.category)} · {s(it.professionLabel)}</span>
                  </div>
                ))}
              </div>
              <p id="pareceres" className="mt-5 scroll-mt-4 text-sm font-black">Pareceres e créditos de revisor</p>
              {reviews.length===0 && <p className="mt-1 text-sm text-slate-400">Nenhum parecer ainda.</p>}
              <div className="mt-2 space-y-1.5">
                {reviews.map((r,i)=>(
                  <div key={`${s(r.itemId)}-${s(r.reviewerEmail)}-${i}`} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                    <span className="font-bold">{s(reviewItems.find((x)=>s(x.id)===s(r.itemId))?.title || r.itemId)} · {s(r.status)}{r.published ? ' · crédito publicado ✓' : ''}</span>
                    <span className="block break-words text-xs text-slate-400">{s(r.reviewerName)||s(r.reviewerEmail)}{r.formation?` · ${s(r.formation)}`:''}{r.registry?` · registro ${s(r.registry)}`:''}</span>
                    <span className="block break-words text-xs text-slate-400">Parecer: {s(r.opinion) || '(sem texto)'}</span>
                    <span className="block text-xs font-bold text-slate-300">Autorização de crédito público: {r.creditAuthorized ? 'sim ✓' : 'não — sem autorização, nunca exibir'}</span>
                    {s(r.creditPreview) && <span className="block break-words text-xs font-bold text-[#00FF66]">Prévia do crédito: {s(r.creditPreview)}</span>}
                    {s(r.status)==='aprovado' && (
                      r.published ? (
                        <button type="button" onClick={()=>void publishReview(r,false)} className="mt-2 inline-flex min-h-[48px] items-center rounded-2xl border border-red-400/60 px-4 py-2.5 text-sm font-black text-red-200">Retirar crédito do ar</button>
                      ) : (
                        <button type="button" disabled={!r.creditAuthorized} onClick={()=>void publishReview(r,true)} className="mt-2 inline-flex min-h-[48px] items-center rounded-2xl bg-[#00FF66] px-4 py-2.5 text-sm font-black text-black disabled:opacity-40">Publicar crédito</button>
                      )
                    )}
                  </div>
                ))}
              </div>
              <a href="/professor" className="mt-4 inline-flex min-h-[48px] items-center rounded-2xl border border-[#00FF66]/60 px-5 py-3 text-sm font-black text-[#00FF66]">Abrir a fila e convidar revisor</a>
            </section>

            <section className={cardCls}>
              <h2 id="pix-revisor" className="scroll-mt-4 text-base font-black">Pagamentos Pix de revisor — 20% das vendas</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Cada venda confirmada de curso com crédito de revisor publicado gera aqui, sozinha, o devido de 20%
                do valor pago (em combo, 20% da parte do curso revisado; bolsa integral não gera, pois não houve venda).
                O Pix não sai automático: você copia a chave que o revisor cadastrou na área dele, paga no seu banco
                e toca em “Marcar Pix pago” — data e valor ficam registrados aqui e no painel dele.
                Estorno/chargeback cancela o devido não pago e reverte o já pago.
              </p>
              {payoutTotals && (
                <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                  {[
                    ['A pagar', payoutTotals.devidoCents, 'text-[#FACC15]'],
                    ['Já pago no Pix', payoutTotals.pagoCents, 'text-[#00FF66]'],
                    ['Cancelado', payoutTotals.canceladoCents, 'text-slate-300'],
                    ['Revertido', payoutTotals.revertidoCents, 'text-red-300'],
                  ].map(([label, value, cls]) => (
                    <div key={String(label)} className="rounded-2xl border border-white/10 bg-black/30 p-3">
                      <p className={`text-lg font-black ${cls}`}>{brl(value)}</p>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{String(label)}</p>
                    </div>
                  ))}
                </div>
              )}
              {payoutMsg && <p role="status" className="mt-3 break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{payoutMsg}</p>}
              {payouts.length === 0 && <p className="mt-3 text-sm text-slate-400">Nenhum devido ainda. Quando um curso com crédito de revisor publicado vender e o pagamento confirmar, o devido de 20% aparece aqui sozinho.</p>}
              <div className="mt-3 space-y-1.5">
                {payouts.map((x) => (
                  <div key={s(x.id)} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                    <span className="font-bold">{brl(x.amountCents)} para {s(x.reviewerName) || s(x.reviewerEmail)} · {payoutStatusLabel[s(x.status)] || s(x.status)}</span>
                    <span className="block break-words text-xs leading-relaxed text-slate-400">
                      {s(reviewItems.find((i)=>s(i.id)===s(x.itemId))?.title || x.itemId)} · venda de {brl(x.saleAmountCents)}
                      {Number(x.baseCents) !== Number(x.saleAmountCents) ? ` · parte do curso revisado ${brl(x.baseCents)}` : ''} · {s(x.percent)}%
                      {x.createdAt ? ` · venda em ${new Date(s(x.createdAt)).toLocaleDateString('pt-BR')}` : ''}
                      <br/>{x.hasPixKey ? `Chave Pix cadastrada: ${s(x.pixKeyMasked)}` : 'Sem chave Pix cadastrada — peça para o revisor cadastrar na área dele (educa.heniza.com/professor).'}
                      {s(x.status)==='pago' && x.paidAt ? <><br/>Pix de {brl(x.paidAmountCents ?? x.amountCents)} registrado em {new Date(s(x.paidAt)).toLocaleDateString('pt-BR')}</> : null}
                      {(s(x.status)==='cancelado' || s(x.status)==='revertido') && x.cancelReason ? <><br/>{s(x.cancelReason)}</> : null}
                    </span>
                    {s(x.status)==='devido' && (
                      <span className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button type="button" disabled={payoutBusy===s(x.id) || !x.hasPixKey} onClick={()=>void copyPixKey(x)} className="min-h-[48px] rounded-2xl border border-[#00FF66]/60 px-3 py-2.5 text-sm font-black text-[#00FF66] disabled:opacity-40">Copiar chave Pix</button>
                        <button type="button" disabled={payoutBusy===s(x.id)} onClick={()=>void markPayoutPaid(x)} className="min-h-[48px] rounded-2xl bg-[#00FF66] px-3 py-2.5 text-sm font-black text-black disabled:opacity-40">Marcar Pix pago</button>
                        <button type="button" disabled={payoutBusy===s(x.id)} onClick={()=>void cancelPayout(x)} className="min-h-[48px] rounded-2xl border border-red-400/60 px-3 py-2.5 text-sm font-black text-red-200 disabled:opacity-40">Cancelar devido</button>
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className={cardCls}>
              <h2 id="bolsas" className="scroll-mt-4 text-base font-black">Bolsas de estudo</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Arraste a barra: 100% é bolsa integral (entra sem pagar). Só você cria bolsa — nenhum agente concede sozinho.
              </p>
              <p className="mt-3 text-sm font-black">Bolsa de {bolsaPercent}%</p>
              <input type="range" min={0} max={100} step={1} value={bolsaPercent}
                onChange={(e) => setBolsaPercent(Number(e.target.value))}
                aria-label="Porcentagem da bolsa" className="mt-2 w-full accent-[#00FF66]" />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="bolsa-vagas" className={labelCls}>Vagas</label>
                  <input id="bolsa-vagas" type="number" min={1} max={100} value={bolsaSeats}
                    onChange={(e) => setBolsaSeats(e.target.value)} className={`${inputCls} mt-1.5`} />
                </div>
                <div>
                  <label htmlFor="bolsa-dias" className={labelCls}>Validade (dias)</label>
                  <input id="bolsa-dias" type="number" min={1} max={365} value={bolsaDays}
                    onChange={(e) => setBolsaDays(e.target.value)} className={`${inputCls} mt-1.5`} />
                </div>
              </div>
              <div className="mt-3">
                <label htmlFor="bolsa-email" className={labelCls}>E-mail amarrado (opcional)</label>
                <input id="bolsa-email" type="email" value={bolsaEmail}
                  onChange={(e) => setBolsaEmail(e.target.value)} className={`${inputCls} mt-1.5`} placeholder="aluno@email" />
              </div>
              <button type="button" disabled={bolsaBusy || bolsaPercent < 1} onClick={() => void createScholarship()}
                className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#00FF66] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-60">
                {bolsaBusy ? 'Criando…' : 'Criar bolsa'}
              </button>
              {bolsaMsg && <p role="status" className="mt-3 break-all text-sm font-bold text-[#FACC15]">{bolsaMsg}</p>}
              {scholarships.length > 0 && (
                <>
                  <p className="mt-5 text-xs font-black uppercase tracking-wide text-slate-400">Bolsas criadas</p>
                  <div className="mt-2 space-y-1.5">
                    {scholarships.map((x, i) => (
                      <div key={s(x.id) || i} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm">
                        <span className="break-words font-bold">{s(x.percent)}% · {s(x.seats_used ?? x.seatsUsed ?? x.used ?? 0)}/{s(x.seats_total ?? x.seats)} vagas usadas{x.code ? ` · código ${s(x.code)}` : ''}{s(x.status) === 'cancelled' ? ' · cancelada' : ''}</span>
                        <span className="block break-words text-xs text-slate-400">
                          {(x.bound_email || x.boundEmail) ? `${s(x.bound_email || x.boundEmail)} · ` : ''}{(x.valid_until || x.expiresAt) ? `vale até ${new Date(s(x.valid_until || x.expiresAt)).toLocaleDateString('pt-BR')}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}
