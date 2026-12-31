import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, CheckCircle2, GraduationCap, LogOut, Save, UserPlus } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';

/**
 * HENIZA EDUCA — área do professor (pedido do Tael, 2026-12-30).
 * Cada professor edita só o próprio perfil: foto, nome, biografia,
 * formações, área de atuação e cursos que ministra. Publicar é
 * toque dele; sem publicar, nada aparece para o público.
 * A administradora convida novos professores por e-mail + código.
 */

const AVA_TOKEN_KEY = 'universidade_ava_token';
const AVA_TOKEN_EXP_KEY = 'universidade_ava_token_exp';
const AVA_USER_KEY = 'universidade_ava_user';

type OwnTeacher = {
  email: string;
  slug: string;
  name: string;
  photo: string;
  bio: string;
  formations: string;
  area: string;
  courseIds: string[];
  published: boolean;
  active: boolean;
  hasPassword: boolean;
  reviewerProfessions?: string[];
};

type AdminTeacher = OwnTeacher & { invitedBy: string; assignedItemIds?: string[] };
type Profession = { id: string; label: string };
type ReviewItem = { id:string; title:string; profession:string; professionLabel:string; category:string; materialKind:string; materialRef:string; description:string; assigned:boolean; status:string; opinion:string; reviewedAt:string };
type ReviewRequest = { id:string; name:string; professionLabel:string; formation?:string; registry:string; creditAuthorized?:boolean; email:string; phone:string; area:string; message:string; status:string; createdAt:string };
const statusLabel: Record<string,string> = { pendente:'Pendente', aprovado:'Aprovado', ajuste:'Ajuste pedido', recusado:'Recusado' };
type Payout = { id:string; itemId:string; productId:string; saleAmountCents:number; baseCents:number; percent:number; amountCents:number; status:string; createdAt:string; paidAt:string; paidAmountCents:number|null; cancelReason:string };
const payoutStatusLabel: Record<string,string> = { devido:'A receber', pago:'Pix pago ✓', cancelado:'Cancelado (venda estornada)', revertido:'Revertido (venda estornada após o Pix)' };
const brl = (cents:number) => `R$ ${(cents/100).toFixed(2).replace('.', ',')}`;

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

/** Reduz a foto no próprio celular antes de enviar (lado maior 600px). */
function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, 600 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) { reject(new Error('sem canvas')); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('foto inválida')); };
    img.src = url;
  });
}

export default function EducaProfessorArea() {
  const [token, setToken] = useState<string | null>(() => getToken());
  const [teacher, setTeacher] = useState<OwnTeacher | null>(null);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [platformAdmin, setPlatformAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'login' | 'convite'>('login');
  const [loginBusy, setLoginBusy] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteResult, setInviteResult] = useState('');
  const [adminTeachers, setAdminTeachers] = useState<AdminTeacher[]>([]);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [professions, setProfessions] = useState<Profession[]>([]);
  const [allReviewItems, setAllReviewItems] = useState<ReviewItem[]>([]);
  const [opinions, setOpinions] = useState<Record<string,string>>({});
  const [reviewMsg, setReviewMsg] = useState('');
  const [inviteProfessions, setInviteProfessions] = useState<string[]>([]);
  const [inviteItems, setInviteItems] = useState<string[]>([]);
  const [requests, setRequests] = useState<ReviewRequest[]>([]);
  const [requestMsg, setRequestMsg] = useState('');
  const [editingReviewer, setEditingReviewer] = useState('');
  const [editProfessions, setEditProfessions] = useState<string[]>([]);
  const [editItems, setEditItems] = useState<string[]>([]);
  const wantsRequest = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('cadastro') === 'revisor';
  const [reqForm, setReqForm] = useState({ name:'', profession:'eletrificacao', formation:'', registry:'', creditAuthorized:false, invited:false, email:'', phone:'', area:'', message:'' });
  const [reviewAreas, setReviewAreas] = useState<{id:string;label:string;status:string}[]>([]);
  useEffect(() => {
    if (!wantsRequest) return;
    void fetch('/api/educa-people', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ action:'review-areas' }) })
      .then((r)=>r.json()).then((j)=>{ if (j?.ok && Array.isArray(j.areas)) setReviewAreas(j.areas); }).catch(()=>{});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [creditProfile, setCreditProfile] = useState({ name:'', formation:'', registry:'', creditAuthorized:false });
  const [creditMsg, setCreditMsg] = useState('');
  const [myProfessions, setMyProfessions] = useState<string[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [payoutTotals, setPayoutTotals] = useState<{devidoCents:number;pagoCents:number;canceladoCents:number;revertidoCents:number}|null>(null);
  const [pixMasked, setPixMasked] = useState('');
  const [pixForm, setPixForm] = useState({ pixKeyType:'cpf', pixKey:'' });
  const [pixMsg, setPixMsg] = useState('');
  const [pixBusy, setPixBusy] = useState(false);
  const [reqBusy, setReqBusy] = useState(false);
  const [reqDone, setReqDone] = useState('');

  const call = useCallback(async (tok: string, body: Record<string, unknown>) => {
    const res = await fetch('/api/educa-people', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    return { res, json };
  }, []);

  const loadMine = useCallback(async (tok: string) => {
    setLoading(true);
    setError('');
    try {
      const { res, json } = await call(tok, { action: 'mine' });
      if (!res.ok || !json?.ok) {
        setError(json?.error || 'Não consegui carregar seu perfil agora. Tente de novo.');
        if (res.status === 401) setToken(null);
        return;
      }
      setTeacher(json.teacher as OwnTeacher);
      setCourses(Array.isArray(json.courses) ? json.courses : []);
      setPlatformAdmin(json.platformAdmin === true);
      const rev = await call(tok, { action: 'review-mine' });
      if (rev.json?.ok) {
        setReviewItems(Array.isArray(rev.json.items) ? rev.json.items as ReviewItem[] : []);
        setProfessions(Array.isArray(rev.json.professions) ? rev.json.professions as Profession[] : []);
        const ops: Record<string,string> = {};
        for (const it of (rev.json.items || []) as ReviewItem[]) ops[it.id] = it.opinion || '';
        setOpinions(ops);
        if (rev.json.creditProfile) setCreditProfile(rev.json.creditProfile as typeof creditProfile);
        if (Array.isArray(rev.json.myProfessions)) setMyProfessions(rev.json.myProfessions as string[]);
      }
      const pay = await call(tok, { action: 'review-payouts-mine' });
      if (pay.json?.ok) {
        setPayouts(Array.isArray(pay.json.payouts) ? pay.json.payouts as Payout[] : []);
        setPayoutTotals(pay.json.totals || null);
        setPixMasked(String(pay.json.pixKeyMasked || ''));
        if (pay.json.pixKeyType) setPixForm((f)=>({ ...f, pixKeyType:String(pay.json.pixKeyType) }));
      }
      if (json.platformAdmin === true) {
        const list = await call(tok, { action: 'admin-list' });
        if (list.json?.ok && Array.isArray(list.json.teachers)) {
          setAdminTeachers(list.json.teachers as AdminTeacher[]);
        }
        if (list.json?.ok && Array.isArray(list.json.reviewItems)) setAllReviewItems(list.json.reviewItems as ReviewItem[]);
        if (list.json?.ok && Array.isArray(list.json.professions)) setProfessions(list.json.professions as Profession[]);
        const rq = await call(tok, { action: 'admin-review-requests' });
        if (rq.json?.ok && Array.isArray(rq.json.requests)) setRequests(rq.json.requests as ReviewRequest[]);
      }
    } catch {
      setError('Servidor indisponível. Confira a internet e tente de novo.');
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    document.title = 'Portal do professor · HENIZA EDUCA';
    if (token) void loadMine(token);
    // Só na entrada da área.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveSession = async (json: { token: string; expiresAt?: number; user?: Record<string, string> }) => {
    try {
      localStorage.setItem(AVA_TOKEN_KEY, json.token);
      localStorage.setItem(AVA_TOKEN_EXP_KEY, String(json.expiresAt || Date.now() + 12 * 3600 * 1000));
      localStorage.setItem(AVA_USER_KEY, JSON.stringify(json.user || {}));
    } catch { /* */ }
    setPassword('');
    setCode('');
    setToken(json.token);
    await loadMine(json.token);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setError('');
    try {
      // Primeiro o login que já existe na EDUCA (administradora e
      // quem já tem conta); depois o login de professor convidado.
      if (mode === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.ok && json?.token) {
          await saveSession(json);
          return;
        }
      }
      const res = await fetch('/api/educa-people', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode === 'convite' ? 'redeem' : 'login',
          email: email.trim().toLowerCase(),
          code: code.trim(),
          password,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json?.token) {
        setError(json?.error || 'E-mail ou senha inválidos.');
        return;
      }
      await saveSession(json);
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
    setTeacher(null);
    setMessage('');
  };

  const patch = (fields: Partial<OwnTeacher>) =>
    setTeacher((t) => (t ? { ...t, ...fields } : t));

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setMessage('Preparando a foto…');
    try {
      const photo = await compressPhoto(file);
      patch({ photo });
      setMessage('Foto pronta ✓ Toque em Salvar para guardar.');
    } catch {
      setMessage('Não consegui ler essa foto. Escolha outra imagem.');
    }
  };

  const save = async (published: boolean) => {
    if (!token || !teacher || saving) return;
    setSaving(true);
    setMessage(published ? 'Publicando…' : 'Salvando…');
    try {
      const { res, json } = await call(token, {
        action: 'save',
        name: teacher.name,
        photo: teacher.photo,
        bio: teacher.bio,
        formations: teacher.formations,
        area: teacher.area,
        courseIds: teacher.courseIds,
        published,
      });
      if (!res.ok || !json?.ok) {
        setMessage(json?.error || 'Não consegui salvar agora. Nada mudou — tente de novo.');
        return;
      }
      setTeacher(json.teacher as OwnTeacher);
      setMessage(json.message || 'Salvo ✓');
    } catch {
      setMessage('Servidor indisponível. Nada mudou — confira a internet e tente de novo.');
    } finally {
      setSaving(false);
    }
  };

  const invite = async () => {
    if (!token || inviteBusy) return;
    setInviteBusy(true);
    setInviteResult('Criando convite…');
    try {
      const { res, json } = await call(token, { action: 'admin-invite', email: inviteEmail.trim(), professions: inviteProfessions, itemIds: inviteItems });
      if (!res.ok || !json?.ok) {
        setInviteResult(json?.error || 'Não consegui criar o convite agora.');
        return;
      }
      setInviteResult(`${json.message} Código: ${json.code}`);
      setInviteEmail('');
      const list = await call(token, { action: 'admin-list' });
      if (list.json?.ok && Array.isArray(list.json.teachers)) {
        setAdminTeachers(list.json.teachers as AdminTeacher[]);
      }
    } catch {
      setInviteResult('Servidor indisponível. Tente de novo.');
    } finally {
      setInviteBusy(false);
    }
  };

  const setActive = async (target: AdminTeacher) => {
    if (!token) return;
    const { res, json } = await call(token, {
      action: 'admin-set-active',
      email: target.email,
      active: !target.active,
    });
    if (res.ok && json?.ok) {
      setAdminTeachers((list) => list.map((t) =>
        t.email === target.email ? { ...t, active: !t.active } : t));
      setMessage(json.message || 'Pronto ✓');
    } else {
      setMessage(json?.error || 'Não consegui mudar agora. Nada mudou.');
    }
  };

  const submitReview = async (item: ReviewItem, status: string) => {
    if (!token) return;
    setReviewMsg('Registrando parecer…');
    const { res, json } = await call(token, { action:'review-submit', itemId:item.id, status, opinion: opinions[item.id] || '' });
    if (!res.ok || !json?.ok) { setReviewMsg(json?.error || 'Não consegui registrar. Nada mudou.'); return; }
    setReviewItems((list)=>list.map((x)=>x.id===item.id?{...x,status,opinion:opinions[item.id]||''}:x));
    setReviewMsg(json.message || 'Parecer registrado ✓');
  };
  const openMaterial = async (item: ReviewItem) => {
    if (item.materialKind !== 'pdf') { window.open(item.materialRef, '_blank', 'noopener'); return; }
    if (!token) return;
    setReviewMsg('Abrindo o material…');
    const { res, json } = await call(token, { action:'review-material', itemId:item.id });
    if (!res.ok || !json?.ok || !json.pdfBase64) { setReviewMsg(json?.error || 'Não consegui abrir o PDF agora.'); return; }
    const bin = atob(String(json.pdfBase64)); const bytes = new Uint8Array(bin.length);
    for (let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type:'application/pdf' }));
    window.open(url, '_blank', 'noopener'); setReviewMsg('');
  };
  const sendRequest = async (e: React.FormEvent) => {
    e.preventDefault(); if (reqBusy) return; setReqBusy(true); setReqDone('');
    try {
      const res = await fetch('/api/educa-people', { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ action:'review-request-create', ...reqForm }) });
      const json = await res.json().catch(()=>null);
      setReqDone(json?.ok ? json.message : (json?.error || 'Não consegui enviar agora. Tente de novo.'));
    } catch { setReqDone('Servidor indisponível. Confira a internet e tente de novo.'); }
    finally { setReqBusy(false); }
  };
  const saveCreditProfile = async () => {
    if (!token) return; setCreditMsg('Salvando…');
    const { res, json } = await call(token, { action:'review-credit-profile', ...creditProfile });
    setCreditMsg(res.ok && json?.ok ? (json.message || 'Salvo ✓') : (json?.error || 'Não consegui salvar. Nada mudou.'));
  };
  const savePixKey = async () => {
    if (!token || pixBusy) return; setPixBusy(true); setPixMsg('Salvando…');
    try {
      const { res, json } = await call(token, { action:'review-pix-key-save', ...pixForm });
      if (res.ok && json?.ok) {
        setPixMasked(String(json.pixKeyMasked || ''));
        setPixForm((f)=>({ ...f, pixKey:'' }));
        setPixMsg(json.message || 'Chave Pix salva ✓');
      } else setPixMsg(json?.error || 'Não consegui salvar. Nada mudou.');
    } catch { setPixMsg('Servidor indisponível. Tente de novo.'); }
    finally { setPixBusy(false); }
  };
  const decideRequest = async (r: ReviewRequest, approve: boolean) => {
    if (!token) return; setRequestMsg('Registrando…');
    const { res, json } = await call(token, { action:'admin-review-request-decide', id:r.id, approve });
    if (!res.ok || !json?.ok) { setRequestMsg(json?.error || 'Não consegui decidir agora.'); return; }
    setRequests((list)=>list.map((x)=>x.id===r.id?{...x,status:approve?'aprovado':'recusado'}:x));
    setRequestMsg(json.message || 'Pronto ✓');
  };
  const saveReviewer = async (t: AdminTeacher) => {
    if (!token) return;
    const { res, json } = await call(token, { action:'admin-set-reviewer', email:t.email, professions:editProfessions, itemIds:editItems });
    setMessage(res.ok && json?.ok ? (json.message || 'Revisor atualizado ✓') : (json?.error || 'Não consegui atualizar.'));
    if (res.ok && json?.ok) { setEditingReviewer(''); await loadMine(token); }
  };
  const toggle = (list:string[], id:string, set:(v:string[])=>void) => set(list.includes(id)?list.filter((x)=>x!==id):[...list,id]);

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <main className="mx-auto w-full max-w-5xl animate-fadeIn px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <a href="/" className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition">
          <ArrowLeft className="h-3.5 w-3.5" /> HENIZA EDUCA
        </a>

        <section className="mt-4 text-center">
          <div className="flex justify-center"><DaughterLogo id="educa" size={52} /></div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-white font-display sm:text-4xl">
            Portal do <span className="text-[#FACC15]">professor</span>
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-300">
            Seu perfil na EDUCA, escrito por você: foto, biografia, formações e
            os cursos que você ministra.
          </p>
        </section>

        {error && (
          <p role="alert" className="mt-6 rounded-2xl border border-red-400/50 bg-red-400/10 px-4 py-3 text-sm font-bold text-red-200">
            {error}
          </p>
        )}

        {!token && wantsRequest ? (
          <form onSubmit={sendRequest} className="mt-8 space-y-4 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
            <h2 className="text-lg font-black text-white">Solicitar cadastro de revisor</h2>
            <p className="text-sm leading-relaxed text-slate-300">Revisor aprovado recebe <strong className="text-[#00FF66]">20% das vendas</strong> dos cursos que revisar, com nome e formação exibidos no curso. Cada venda confirmada gera o registro dos seus 20% na sua área logada, onde você cadastra sua chave Pix e acompanha o que está a receber e o que já foi pago. A inscrição é por área: quando um profissional é aprovado numa área, ela fecha e os próximos vão para a lista de espera. A HENIZA confere cada solicitação — nada aprova sozinho.</p>
            {reviewAreas.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {reviewAreas.map((a)=>(
                  <span key={a.id} className={`rounded-full border px-2.5 py-1 text-[11px] font-black ${a.status==='aberta' ? 'border-[#00FF66]/60 text-[#00FF66]' : a.status==='convite' ? 'border-[#FACC15]/60 text-[#FACC15]' : 'border-white/20 text-slate-400'}`}>
                    {a.label}: {a.status==='aberta' ? 'aberta' : a.status==='convite' ? 'convite em andamento' : 'fechada · lista de espera'}
                  </span>
                ))}
              </div>
            )}
            <div><label className={labelCls}>Nome completo</label><input required value={reqForm.name} onChange={(e)=>setReqForm({...reqForm,name:e.target.value})} className={`${inputCls} mt-1.5`} /></div>
            <div><label className={labelCls}>Profissão</label>
              <select required value={reqForm.profession} onChange={(e)=>setReqForm({...reqForm,profession:e.target.value})} className={`${inputCls} mt-1.5`}>
                {(reviewAreas.length ? reviewAreas : [{id:'eletrificacao',label:'Eletrificação veicular',status:'aberta'}]).map((a)=>(
                  <option key={a.id} value={a.id} className="bg-black">{a.label}{a.status==='convite' ? ' — convite em andamento' : a.status==='fechada' ? ' — fechada, lista de espera' : ' — aberta'}</option>
                ))}
              </select></div>
            <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border border-tech-borda bg-black/30 px-4 py-3 text-sm leading-relaxed text-slate-200">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#FACC15]" checked={reqForm.invited} onChange={(e)=>setReqForm({...reqForm,invited:e.target.checked})} />
              <span>Fui convidado diretamente pela HENIZA para esta área. (Área com convite em andamento só aceita solicitação de quem foi convidado; os demais vão para a lista de espera.)</span>
            </label>
            <div><label className={labelCls}>Formação</label><input required value={reqForm.formation} onChange={(e)=>setReqForm({...reqForm,formation:e.target.value})} className={`${inputCls} mt-1.5`} placeholder="Ex.: Pedagogia, Ciências Contábeis, Direito" /></div>
            <div><label className={labelCls}>Registro profissional (ex.: CRC, OAB, conselho)</label><input value={reqForm.registry} onChange={(e)=>setReqForm({...reqForm,registry:e.target.value})} className={`${inputCls} mt-1.5`} placeholder="Se tiver" /></div>
            <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border border-tech-borda bg-black/30 px-4 py-3 text-sm leading-relaxed text-slate-200">
              <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#00FF66]" checked={reqForm.creditAuthorized} onChange={(e)=>setReqForm({...reqForm,creditAuthorized:e.target.checked})} />
              <span>Autorizo a HENIZA a exibir publicamente meu nome, formação/profissão e registro profissional no curso/material que eu revisar e aprovar, depois que a HENIZA publicar. Sem marcar, meu nome nunca aparece.</span>
            </label>
            {reqForm.creditAuthorized && reqForm.name.trim() && (
              <p className="text-sm font-bold text-[#00FF66]">Como ficará: Revisado por {reqForm.name.trim()}, {reqForm.formation.trim() || 'sua formação'}{reqForm.registry.trim() ? `, ${reqForm.registry.trim()}` : ''}</p>
            )}
            <div><label className={labelCls}>E-mail (será seu login)</label><input required type="email" value={reqForm.email} onChange={(e)=>setReqForm({...reqForm,email:e.target.value})} className={`${inputCls} mt-1.5`} /></div>
            <div><label className={labelCls}>WhatsApp / telefone</label><input value={reqForm.phone} onChange={(e)=>setReqForm({...reqForm,phone:e.target.value})} className={`${inputCls} mt-1.5`} /></div>
            <div><label className={labelCls}>Área de revisão</label><input value={reqForm.area} onChange={(e)=>setReqForm({...reqForm,area:e.target.value})} className={`${inputCls} mt-1.5`} placeholder="Ex.: educação infantil, 4 a 6 anos" /></div>
            <div><label className={labelCls}>Mensagem (opcional)</label><textarea rows={3} value={reqForm.message} onChange={(e)=>setReqForm({...reqForm,message:e.target.value})} className={`${inputCls} mt-1.5`} /></div>
            {reqDone && <p role="status" className="rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{reqDone}</p>}
            <button type="submit" disabled={reqBusy} className="inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#00FF66] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black disabled:opacity-60">{reqBusy?'Enviando…':'Enviar solicitação'}</button>
          </form>
        ) : !token || !teacher ? (
          <form onSubmit={handleLogin} className="mt-8 space-y-4 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Como entrar">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`min-h-[48px] rounded-2xl px-3 py-2.5 text-sm font-black ${mode === 'login' ? 'bg-[#FACC15] text-black' : 'border border-tech-borda text-slate-300'}`}
              >
                Já tenho senha
              </button>
              <button
                type="button"
                onClick={() => setMode('convite')}
                className={`min-h-[48px] rounded-2xl px-3 py-2.5 text-sm font-black ${mode === 'convite' ? 'bg-[#FACC15] text-black' : 'border border-tech-borda text-slate-300'}`}
              >
                Tenho um convite
              </button>
            </div>
            <div>
              <label htmlFor="prof-email" className={labelCls}>E-mail</label>
              <input
                id="prof-email" type="email" required autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)}
                className={`${inputCls} mt-1.5`} placeholder="seu@email.com"
              />
            </div>
            {mode === 'convite' && (
              <div>
                <label htmlFor="prof-code" className={labelCls}>Código do convite</label>
                <input
                  id="prof-code" type="text" required autoComplete="one-time-code"
                  value={code} onChange={(e) => setCode(e.target.value)}
                  className={`${inputCls} mt-1.5`} placeholder="XXXX-XXXX-XXXX"
                />
              </div>
            )}
            <div>
              <label htmlFor="prof-password" className={labelCls}>
                {mode === 'convite' ? 'Crie sua senha (mínimo 8 caracteres)' : 'Senha'}
              </label>
              <input
                id="prof-password" type="password" required
                autoComplete={mode === 'convite' ? 'new-password' : 'current-password'}
                value={password} onChange={(e) => setPassword(e.target.value)}
                className={`${inputCls} mt-1.5`} placeholder="••••••••"
              />
            </div>
            <button
              type="submit" disabled={loginBusy}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-60"
            >
              <GraduationCap className="h-5 w-5" />
              {loginBusy ? 'Entrando…' : mode === 'convite' ? 'Criar senha e entrar' : 'Entrar'}
            </button>
            <p className="text-center text-xs leading-relaxed text-slate-500">
              Professor entra por convite da HENIZA. Sem convite, fale com contato@heniza.com.
            </p>
          </form>
        ) : (
          <>
            <nav aria-label="Portas do professor" className="mt-6 grid grid-cols-2 gap-2">
              {[['Meu perfil','#meu-perfil'],['Fila de revisão','#fila-revisao'],['Meus 20% / Pix','#meus-pix'],['Solicitar cadastro','/professor?cadastro=revisor']].map(([label,href])=>(
                <a key={label} href={href} className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#FACC15]/40 bg-tech-cartao/70 px-3 py-3 text-center text-sm font-black text-white">{label}</a>
              ))}
            </nav>
            <section id="meu-perfil" className="mt-8 scroll-mt-4 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-black text-white">Meu perfil</h2>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Login: {teacher.email}. Só você edita este perfil.
              </p>

              <div className="mt-5 flex items-center gap-4">
                {teacher.photo ? (
                  <img src={teacher.photo} alt="Sua foto" className="h-24 w-24 rounded-full border-2 border-[#FACC15]/60 object-cover" />
                ) : (
                  <span className="inline-flex h-24 w-24 items-center justify-center rounded-full border-2 border-dashed border-slate-600 text-slate-500">
                    <Camera className="h-8 w-8" />
                  </span>
                )}
                <div>
                  <input
                    ref={photoInputRef}
                    type="file" accept="image/*" className="hidden"
                    onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ''; }}
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-[#FACC15]/60 px-4 py-2.5 text-sm font-black text-[#FACC15]"
                  >
                    <Camera className="h-4 w-4" /> {teacher.photo ? 'Trocar foto' : 'Escolher foto'}
                  </button>
                  {teacher.photo && (
                    <button
                      type="button"
                      onClick={() => patch({ photo: '' })}
                      className="ml-2 inline-flex min-h-[48px] items-center px-2 py-2.5 text-sm font-bold text-slate-400 underline"
                    >
                      Remover
                    </button>
                  )}
                  <p className="mt-1 text-xs text-slate-500">A foto é reduzida aqui no aparelho antes de enviar.</p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="prof-name" className={labelCls}>Seu nome</label>
                  <input
                    id="prof-name" type="text" value={teacher.name}
                    onChange={(e) => patch({ name: e.target.value })}
                    className={`${inputCls} mt-1.5`} placeholder="Como você quer aparecer"
                  />
                </div>
                <div>
                  <label htmlFor="prof-area" className={labelCls}>Área de atuação</label>
                  <input
                    id="prof-area" type="text" value={teacher.area}
                    onChange={(e) => patch({ area: e.target.value })}
                    className={`${inputCls} mt-1.5`} placeholder="Ex.: Mecânica e elétrica automotiva"
                  />
                </div>
                <div>
                  <label htmlFor="prof-bio" className={labelCls}>Biografia</label>
                  <textarea
                    id="prof-bio" rows={6} value={teacher.bio}
                    onChange={(e) => patch({ bio: e.target.value })}
                    className={`${inputCls} mt-1.5 leading-relaxed`}
                    placeholder="Conte sua história com suas palavras: de onde veio, o que faz, o que ensina."
                  />
                </div>
                <div>
                  <label htmlFor="prof-formations" className={labelCls}>Formações (uma por linha)</label>
                  <textarea
                    id="prof-formations" rows={4} value={teacher.formations}
                    onChange={(e) => patch({ formations: e.target.value })}
                    className={`${inputCls} mt-1.5 leading-relaxed`}
                    placeholder={'Ex.:\nGestão de pessoas\nLogística\nEngenharia da computação'}
                  />
                </div>
                <fieldset>
                  <legend className={labelCls}>Cursos que você ministra</legend>
                  <div className="mt-2 space-y-1.5">
                    {courses.map((course) => {
                      const checked = teacher.courseIds.includes(course.id);
                      return (
                        <label
                          key={course.id}
                          className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm font-bold ${checked ? 'border-[#00FF66]/60 bg-[#00FF66]/10 text-white' : 'border-tech-borda text-slate-300'}`}
                        >
                          <input
                            type="checkbox" checked={checked} className="h-5 w-5 shrink-0 accent-[#00FF66]"
                            onChange={() => patch({
                              courseIds: checked
                                ? teacher.courseIds.filter((id) => id !== course.id)
                                : [...teacher.courseIds, course.id],
                            })}
                          />
                          <span>{course.title}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {message && (
                <p role="status" className="mt-5 flex items-start gap-2 rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> {message}
                </p>
              )}

              <button
                type="button" disabled={saving}
                onClick={() => void save(false)}
                className="mt-5 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#00FF66] px-5 py-3 text-sm font-black text-black transition hover:opacity-90 disabled:opacity-60"
              >
                <Save className="h-4 w-4" /> Salvar perfil
              </button>
            </section>

            <section id="fila-revisao" className="mt-4 scroll-mt-4 rounded-3xl border border-[#00FF66]/40 bg-tech-cartao/70 p-5 sm:p-6">
              <h2 className="text-base font-black text-white">Fila de revisão{platformAdmin ? ' (todas as profissões)' : ' da sua profissão'}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">Cada item separado. Abra o material, escreva o parecer e toque Aprovar, Ajustar ou Recusar. Parecer aprovado não libera venda sozinho: quem decide publicar é a HENIZA.</p>
              <div className="mt-4 rounded-2xl border border-tech-borda bg-black/30 p-4">
                <h3 className="text-sm font-black text-white">Seu crédito de revisor</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">Confira nome, formação e registro. O crédito só aparece publicamente se você autorizar, aprovar o item e a HENIZA publicar.</p>
                <div className="mt-3 space-y-3">
                  <div><label className={labelCls}>Nome completo</label><input value={creditProfile.name} onChange={(e)=>setCreditProfile({...creditProfile,name:e.target.value})} className={`${inputCls} mt-1.5`} /></div>
                  <div><label className={labelCls}>Formação</label><input value={creditProfile.formation} onChange={(e)=>setCreditProfile({...creditProfile,formation:e.target.value})} className={`${inputCls} mt-1.5`} placeholder="Ex.: Pedagogia, Ciências Contábeis, Direito" /></div>
                  <div><label className={labelCls}>Registro profissional (ex.: CRC, OAB, conselho)</label><input value={creditProfile.registry} onChange={(e)=>setCreditProfile({...creditProfile,registry:e.target.value})} className={`${inputCls} mt-1.5`} placeholder="Se tiver" /></div>
                  <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-2xl border border-tech-borda px-4 py-3 text-sm leading-relaxed text-slate-200">
                    <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#00FF66]" checked={creditProfile.creditAuthorized} onChange={(e)=>setCreditProfile({...creditProfile,creditAuthorized:e.target.checked})} />
                    <span>Autorizo a HENIZA a exibir publicamente meu nome, formação/profissão e registro profissional no curso/material que eu revisar e aprovar, depois que a HENIZA publicar. Sem marcar, meu nome nunca aparece.</span>
                  </label>
                  {creditProfile.creditAuthorized && creditProfile.name.trim() && (
                    <p className="text-sm font-bold text-[#00FF66]">Como ficará: Revisado por {creditProfile.name.trim()}, {creditProfile.formation.trim() || 'sua formação'}{creditProfile.registry.trim() ? `, ${creditProfile.registry.trim()}` : ''}</p>
                  )}
                  {creditMsg && <p role="status" className="rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{creditMsg}</p>}
                  <button type="button" onClick={()=>void saveCreditProfile()} className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#00FF66] px-5 py-3 text-sm font-black text-black">Salvar crédito e autorização</button>
                </div>
              </div>
              {(myProfessions.length > 0 || payouts.length > 0) && (
              <div id="meus-pix" className="mt-4 scroll-mt-4 rounded-2xl border border-[#00FF66]/40 bg-black/30 p-4">
                <h3 className="text-sm font-black text-white">Seu Pix de revisor — 20% das vendas</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Cada venda confirmada de um curso com seu crédito publicado gera aqui, automaticamente,
                  o registro de 20% do valor pago (em combo, 20% da parte do curso que você revisou).
                  A HENIZA faz o Pix para a sua chave e marca pago aqui, com data e valor — o Pix não é
                  automático pelo banco, mas o devido nunca some: você acompanha tudo nesta tela.
                  Se a venda for estornada, o devido é cancelado (ou revertido, se o Pix já tiver saído).
                </p>
                {pixMasked
                  ? <p className="mt-3 text-sm font-bold text-[#00FF66]">Chave cadastrada: {pixMasked} <span className="font-normal text-slate-400">(mostrada mascarada; para trocar, preencha abaixo)</span></p>
                  : <p className="mt-3 text-sm font-bold text-[#FACC15]">Você ainda não cadastrou sua chave Pix. Sem ela, a HENIZA não consegue te pagar os 20%.</p>}
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr]">
                  <div>
                    <label className={labelCls} htmlFor="pix-type">Tipo da chave</label>
                    <select id="pix-type" value={pixForm.pixKeyType} onChange={(e)=>setPixForm({ ...pixForm, pixKeyType:e.target.value })} className={`${inputCls} mt-1.5`}>
                      <option value="cpf">CPF</option>
                      <option value="cnpj">CNPJ</option>
                      <option value="email">E-mail</option>
                      <option value="telefone">Telefone (com DDD)</option>
                      <option value="aleatoria">Chave aleatória</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="pix-key">Sua chave Pix</label>
                    <input id="pix-key" value={pixForm.pixKey} onChange={(e)=>setPixForm({ ...pixForm, pixKey:e.target.value })} className={`${inputCls} mt-1.5`} placeholder="Cole a chave do seu banco" autoComplete="off" />
                  </div>
                </div>
                {pixMsg && <p role="status" className="mt-3 rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{pixMsg}</p>}
                <button type="button" disabled={pixBusy || !pixForm.pixKey.trim()} onClick={()=>void savePixKey()} className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#00FF66] px-5 py-3 text-sm font-black text-black disabled:opacity-50">
                  {pixBusy ? 'Salvando…' : pixMasked ? 'Trocar minha chave Pix' : 'Salvar minha chave Pix'}
                </button>
                {payoutTotals && (
                  <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-2xl border border-tech-borda bg-black/40 p-3">
                      <p className="text-lg font-black text-[#FACC15]">{brl(payoutTotals.devidoCents)}</p>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">A receber</p>
                    </div>
                    <div className="rounded-2xl border border-tech-borda bg-black/40 p-3">
                      <p className="text-lg font-black text-[#00FF66]">{brl(payoutTotals.pagoCents)}</p>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Já recebido no Pix</p>
                    </div>
                  </div>
                )}
                <p className="mt-4 text-sm font-black text-white">Suas vendas com 20%</p>
                {payouts.length === 0 && <p className="mt-1 text-sm text-slate-400">Nenhuma venda ainda. Quando um curso com seu crédito publicado vender, o devido aparece aqui sozinho.</p>}
                <div className="mt-2 space-y-2">
                  {payouts.map((x)=>(
                    <div key={x.id} className="rounded-xl border border-tech-borda px-4 py-3 text-sm">
                      <span className="font-black text-white">{brl(x.amountCents)} · {payoutStatusLabel[x.status] || x.status}</span>
                      <span className="block text-xs leading-relaxed text-slate-400">
                        {reviewItems.find((i)=>i.id===x.itemId)?.title || x.itemId} · venda de {brl(x.saleAmountCents)}
                        {x.baseCents !== x.saleAmountCents ? ` · parte do seu curso ${brl(x.baseCents)}` : ''} · {x.percent}%
                        {x.createdAt ? ` · ${new Date(x.createdAt).toLocaleDateString('pt-BR')}` : ''}
                        {x.status==='pago' && x.paidAt ? ` · Pix de ${brl(x.paidAmountCents ?? x.amountCents)} em ${new Date(x.paidAt).toLocaleDateString('pt-BR')}` : ''}
                        {(x.status==='cancelado' || x.status==='revertido') && x.cancelReason ? ` · ${x.cancelReason}` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              )}
              {reviewMsg && <p role="status" className="mt-3 rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{reviewMsg}</p>}
              {reviewItems.length === 0 && <p className="mt-3 text-sm text-slate-400">Nenhum item para a sua profissão ainda. A HENIZA atribui a profissão no seu cadastro.</p>}
              <div className="mt-4 space-y-3">
                {reviewItems.map((item)=>(
                  <article key={item.id} className="rounded-2xl border border-tech-borda bg-black/30 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="min-w-0 flex-1 text-sm font-black text-white">{item.title}</h3>
                      <span className="rounded-full border border-[#FACC15]/50 px-2.5 py-1 text-[11px] font-black text-[#FACC15]">{statusLabel[item.status] || item.status}</span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-slate-400">{item.category} · {item.professionLabel}{item.assigned ? ' · atribuído a você' : ''}</p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.description}</p>
                    <button type="button" onClick={()=>void openMaterial(item)} className="mt-3 inline-flex min-h-[48px] items-center rounded-2xl border border-[#00FF66]/60 px-4 py-2.5 text-sm font-black text-[#00FF66]">Abrir material</button>
                    <label className={`${labelCls} mt-4`}>Seu parecer</label>
                    <textarea rows={4} value={opinions[item.id] || ''} onChange={(e)=>setOpinions({...opinions,[item.id]:e.target.value})} className={`${inputCls} mt-1.5 leading-relaxed`} placeholder="O que está certo, o que precisa ajustar, com página/trecho quando der." />
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <button type="button" onClick={()=>void submitReview(item,'aprovado')} className="min-h-[48px] rounded-2xl bg-[#00FF66] px-2 py-2.5 text-sm font-black text-black">Aprovar</button>
                      <button type="button" onClick={()=>void submitReview(item,'ajuste')} className="min-h-[48px] rounded-2xl bg-[#FACC15] px-2 py-2.5 text-sm font-black text-black">Ajustar</button>
                      <button type="button" onClick={()=>void submitReview(item,'recusado')} className="min-h-[48px] rounded-2xl border border-red-400/60 px-2 py-2.5 text-sm font-black text-red-200">Recusar</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {platformAdmin && (
              <section className="mt-4 rounded-3xl border border-[#FACC15]/40 bg-tech-cartao/70 p-5 sm:p-6">
                <h2 className="flex items-center gap-2 text-base font-black text-white">
                  <UserPlus className="h-5 w-5 text-[#FACC15]" /> Convidar professor
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Só você, administradora, vê esta parte. O professor recebe o código,
                  cria a própria senha e preenche o perfil dele.
                </p>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input
                    type="email" value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className={inputCls} placeholder="email@do.professor"
                    aria-label="E-mail do professor convidado"
                  />
                  <button
                    type="button" disabled={inviteBusy || !inviteEmail.trim()}
                    onClick={() => void invite()}
                    className="inline-flex min-h-[52px] shrink-0 items-center justify-center rounded-2xl bg-[#FACC15] px-5 py-3 text-sm font-black text-black disabled:opacity-60"
                  >
                    {inviteBusy ? 'Criando…' : 'Criar convite'}
                  </button>
                </div>
                {inviteResult && (
                  <p role="status" className="mt-3 break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">
                    {inviteResult}
                  </p>
                )}
                <p className={`${labelCls} mt-5`}>Profissão do revisor (ele vê só essa fila)</p>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {professions.map((pr)=>(
                    <label key={pr.id} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-tech-borda px-3 py-2 text-sm font-bold text-slate-200">
                      <input type="checkbox" className="h-5 w-5 accent-[#00FF66]" checked={inviteProfessions.includes(pr.id)} onChange={()=>toggle(inviteProfessions,pr.id,setInviteProfessions)} /> {pr.label}
                    </label>
                  ))}
                </div>
                <p className={`${labelCls} mt-4`}>Itens extras atribuídos (opcional)</p>
                <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {allReviewItems.map((it)=>(
                    <label key={it.id} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-tech-borda px-3 py-2 text-sm font-bold text-slate-200">
                      <input type="checkbox" className="h-5 w-5 shrink-0 accent-[#00FF66]" checked={inviteItems.includes(it.id)} onChange={()=>toggle(inviteItems,it.id,setInviteItems)} /> <span>{it.title}</span>
                    </label>
                  ))}
                </div>
                <div className="mt-6 rounded-2xl border border-[#00FF66]/40 bg-black/30 p-4">
                  <h3 className="text-sm font-black text-white">Solicitações de cadastro de revisor</h3>
                  <p className="mt-1 break-all text-xs leading-relaxed text-slate-400">Link para enviar ao profissional: https://educa.heniza.com/professor?cadastro=revisor</p>
                  {requestMsg && <p role="status" className="mt-3 break-words rounded-2xl border border-[#FACC15]/40 bg-[#FACC15]/10 px-4 py-3 text-sm font-bold text-[#FACC15]">{requestMsg}</p>}
                  {requests.length===0 && <p className="mt-2 text-sm text-slate-400">Nenhuma solicitação ainda.</p>}
                  <div className="mt-3 space-y-2">
                    {requests.map((r)=>(
                      <div key={r.id} className="rounded-xl border border-tech-borda px-4 py-3 text-sm">
                        <p className="font-black text-white">{r.name} · {statusLabel[r.status] || r.status}</p>
                        <p className="mt-0.5 break-words text-xs leading-relaxed text-slate-400">{r.professionLabel}{r.formation?` · ${r.formation}`:''}{r.registry?` · registro ${r.registry}`:''} · crédito público: {r.creditAuthorized ? 'autorizado ✓' : 'não autorizado'}<br/>{r.email}{r.phone?` · ${r.phone}`:''}{r.area?` · ${r.area}`:''}{r.message?` — ${r.message}`:''}</p>
                        {r.status==='pendente' && (
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            <button type="button" onClick={()=>void decideRequest(r,true)} className="min-h-[48px] rounded-2xl bg-[#00FF66] px-3 py-2.5 text-sm font-black text-black">Aprovar e gerar código</button>
                            <button type="button" onClick={()=>void decideRequest(r,false)} className="min-h-[48px] rounded-2xl border border-red-400/60 px-3 py-2.5 text-sm font-black text-red-200">Recusar</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                {adminTeachers.length > 0 && (
                  <ul className="mt-5 space-y-2">
                    {adminTeachers.map((t) => (
                      <li key={t.email} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-tech-borda px-4 py-3">
                        <span className="min-w-0 text-sm">
                          <span className="block truncate font-black text-white">{t.name || '(perfil em branco)'}</span>
                          <span className="block truncate text-xs text-slate-400">
                            {t.email} · {t.active ? 'ativo' : 'desativado'}
                          </span>
                        </span>
                        <button type="button" onClick={()=>{setEditingReviewer(editingReviewer===t.email?'':t.email);setEditProfessions(t.reviewerProfessions||[]);setEditItems(t.assignedItemIds||[]);}}
                          className="inline-flex min-h-[44px] items-center rounded-xl border border-[#00FF66]/50 px-3 py-2 text-xs font-black text-[#00FF66]">Revisão</button>
                        <button
                          type="button"
                          onClick={() => void setActive(t)}
                          className="inline-flex min-h-[44px] items-center rounded-xl border border-tech-borda px-3 py-2 text-xs font-black text-slate-200"
                        >
                          {t.active ? 'Desativar' : 'Reativar'}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {editingReviewer && (
                  <div className="mt-4 rounded-2xl border border-[#00FF66]/40 bg-black/30 p-4">
                    <h3 className="text-sm font-black text-white">Revisão de {editingReviewer}</h3>
                    <p className={`${labelCls} mt-3`}>Profissões</p>
                    <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {professions.map((pr)=>(
                        <label key={pr.id} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-tech-borda px-3 py-2 text-sm font-bold text-slate-200">
                          <input type="checkbox" className="h-5 w-5 accent-[#00FF66]" checked={editProfessions.includes(pr.id)} onChange={()=>toggle(editProfessions,pr.id,setEditProfessions)} /> {pr.label}
                        </label>
                      ))}
                    </div>
                    <p className={`${labelCls} mt-4`}>Itens atribuídos</p>
                    <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto pr-1">
                      {allReviewItems.map((it)=>(
                        <label key={it.id} className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-tech-borda px-3 py-2 text-sm font-bold text-slate-200">
                          <input type="checkbox" className="h-5 w-5 shrink-0 accent-[#00FF66]" checked={editItems.includes(it.id)} onChange={()=>toggle(editItems,it.id,setEditItems)} /> <span>{it.title}</span>
                        </label>
                      ))}
                    </div>
                    <button type="button" onClick={()=>{const t=adminTeachers.find((x)=>x.email===editingReviewer); if(t) void saveReviewer(t);}}
                      className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#00FF66] px-5 py-3 text-sm font-black text-black">Salvar profissão e itens</button>
                  </div>
                )}
              </section>
            )}

            <p className="mt-6 text-center">
              <button
                type="button" onClick={logout}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-400 underline"
              >
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </p>
          </>
        )}

        {loading && <p className="mt-6 text-center text-slate-300">Carregando seu perfil…</p>}
      </main>
    </div>
  );
}
