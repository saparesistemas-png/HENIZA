import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, CheckCircle2, Eye, EyeOff, GraduationCap, LogOut, Save, UserPlus } from 'lucide-react';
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
};

type AdminTeacher = OwnTeacher & { invitedBy: string };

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
      if (json.platformAdmin === true) {
        const list = await call(tok, { action: 'admin-list' });
        if (list.json?.ok && Array.isArray(list.json.teachers)) {
          setAdminTeachers(list.json.teachers as AdminTeacher[]);
        }
      }
    } catch {
      setError('Servidor indisponível. Confira a internet e tente de novo.');
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    document.title = 'Área do professor · HENIZA EDUCA';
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
      const { res, json } = await call(token, { action: 'admin-invite', email: inviteEmail.trim() });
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

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <main className="mx-auto max-w-2xl animate-fadeIn px-3 py-6 sm:px-4 sm:py-10">
        <a href="/" className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition">
          <ArrowLeft className="h-3.5 w-3.5" /> HENIZA EDUCA
        </a>

        <section className="mt-4 text-center">
          <div className="flex justify-center"><DaughterLogo id="educa" size={52} /></div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-white font-display sm:text-4xl">
            Área do <span className="text-[#FACC15]">professor</span>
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

        {!token || !teacher ? (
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
            <section className="mt-8 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-black text-white">Meu perfil</h2>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-widest ${teacher.published ? 'bg-[#00FF66]/15 text-[#00FF66]' : 'bg-slate-500/20 text-slate-300'}`}>
                  {teacher.published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {teacher.published ? 'Publicado' : 'Não publicado'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Login: {teacher.email}. Só você edita este perfil.
                {teacher.published && teacher.slug && (
                  <> Sua página: <a className="font-bold text-[#FACC15] underline" href={`/professores/${encodeURIComponent(teacher.slug)}`}>educa.heniza.com/professores/{teacher.slug}</a></>
                )}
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

              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button" disabled={saving}
                  onClick={() => void save(false)}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#FACC15]/60 px-5 py-3 text-sm font-black text-[#FACC15] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" /> Salvar sem publicar
                </button>
                <button
                  type="button" disabled={saving}
                  onClick={() => void save(true)}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#00FF66] px-5 py-3 text-sm font-black text-black transition hover:opacity-90 disabled:opacity-60"
                >
                  <Eye className="h-4 w-4" /> {teacher.published ? 'Salvar e manter publicado' : 'Salvar e publicar'}
                </button>
              </div>
              {teacher.published && (
                <button
                  type="button" disabled={saving}
                  onClick={() => void save(false)}
                  className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold text-slate-400 underline disabled:opacity-60"
                >
                  <EyeOff className="h-4 w-4" /> Tirar do ar (salvar sem publicar)
                </button>
              )}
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
                {adminTeachers.length > 0 && (
                  <ul className="mt-5 space-y-2">
                    {adminTeachers.map((t) => (
                      <li key={t.email} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-tech-borda px-4 py-3">
                        <span className="min-w-0 text-sm">
                          <span className="block truncate font-black text-white">{t.name || '(perfil em branco)'}</span>
                          <span className="block truncate text-xs text-slate-400">
                            {t.email} · {t.published ? 'publicado' : 'não publicado'} · {t.active ? 'ativo' : 'desativado'}
                          </span>
                        </span>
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
