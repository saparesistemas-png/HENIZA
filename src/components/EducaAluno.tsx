import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Award, BookOpen, GraduationCap, LogOut, Play } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';
import {
  fetchEscola,
  type CourseCertificate,
  type EscolaData,
  type FreeCourse,
} from '../services/platform';

/**
 * HENIZA EDUCA — portal do aluno (pedido do Tael, 2026-12-30).
 * Aluno logado vê os cursos dele, o progresso real de cada um, os
 * certificados já emitidos e continua de onde parou. Nada aqui é
 * inventado: matrícula, progresso e certificado vêm do servidor.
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

export default function EducaAluno() {
  const [token, setToken] = useState<string | null>(() => getToken());
  const [data, setData] = useState<EscolaData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'login' | 'codigo'>('login');
  const [loginBusy, setLoginBusy] = useState(false);

  const load = useCallback(async (tok: string) => {
    setLoading(true);
    setError('');
    const result = await fetchEscola('', tok);
    setLoading(false);
    if (!result.ok) {
      if (/login|sessão|desativado|suspensa|vencido/i.test(result.error)) {
        setToken(null);
        setData(null);
      }
      setError(result.error);
      return;
    }
    setData(result.data);
  }, []);

  useEffect(() => {
    document.title = 'Portal do aluno · HENIZA EDUCA';
    if (token) void load(token);
    // Só na entrada do portal.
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
    await load(json.token);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setError('');
    try {
      if (mode === 'codigo') {
        const res = await fetch('/api/educa-finance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'redeem',
            email: email.trim().toLowerCase(),
            code: code.trim(),
            password,
          }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.ok || !json?.token) {
          setError(json?.error || 'Código inválido. Confira o e-mail e o código recebido.');
          return;
        }
        await saveSession(json);
        return;
      }
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      let json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok || !json?.token) {
        const resAluno = await fetch('/api/educa-finance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'login', email: email.trim().toLowerCase(), password }),
        });
        const jsonAluno = await resAluno.json().catch(() => null);
        if (!resAluno.ok || !jsonAluno?.ok || !jsonAluno?.token) {
          setError(json?.error || 'E-mail ou senha inválidos.');
          return;
        }
        json = jsonAluno;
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
    setData(null);
    setError('');
  };

  const doneByLesson = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const item of data?.progress || []) {
      if (item.completedAt) map.set(item.lessonId, true);
    }
    return map;
  }, [data]);

  const courseView = (course: FreeCourse) => {
    const lessons = course.modules.flatMap((m) => m.lessons);
    const done = lessons.filter((l) => doneByLesson.get(l.id)).length;
    const pct = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
    const next = lessons.find((l) => !doneByLesson.get(l.id));
    const cert = (data?.courseCertificates || []).find((c) => c.courseId === course.id);
    return { lessons, done, pct, next, cert };
  };

  const certificates: CourseCertificate[] = data?.courseCertificates || [];
  const courses = data?.courses || [];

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
            Portal do <span className="text-[#FACC15]">aluno</span>
          </h1>
          {data?.student?.name ? (
            <p className="mt-2 text-sm text-slate-300">
              Olá, <strong className="text-white">{data.student.name}</strong>. Seus cursos, seu progresso e seus certificados.
            </p>
          ) : (
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-300">
              Seus cursos, seu progresso e seus certificados, num lugar só.
            </p>
          )}
        </section>

        {error && (
          <p role="alert" className="mt-6 rounded-2xl border border-red-400/50 bg-red-400/10 px-4 py-3 text-sm font-bold text-red-200">
            {error}
          </p>
        )}

        {!token ? (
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
                onClick={() => setMode('codigo')}
                className={`min-h-[48px] rounded-2xl px-3 py-2.5 text-sm font-black ${mode === 'codigo' ? 'bg-[#FACC15] text-black' : 'border border-tech-borda text-slate-300'}`}
              >
                Tenho código de acesso
              </button>
            </div>
            <div>
              <label htmlFor="aluno-email" className={labelCls}>E-mail</label>
              <input
                id="aluno-email" type="email" required autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)}
                className={`${inputCls} mt-1.5`} placeholder="seu@email.com"
              />
            </div>
            {mode === 'codigo' && (
              <div>
                <label htmlFor="aluno-code" className={labelCls}>Código de acesso</label>
                <input
                  id="aluno-code" type="text" required autoComplete="one-time-code"
                  value={code} onChange={(e) => setCode(e.target.value)}
                  className={`${inputCls} mt-1.5`} placeholder="XXXX-XXXX-XXXX"
                />
              </div>
            )}
            <div>
              <label htmlFor="aluno-password" className={labelCls}>
                {mode === 'codigo' ? 'Crie sua senha (mínimo 8 caracteres)' : 'Senha'}
              </label>
              <input
                id="aluno-password" type="password" required
                autoComplete={mode === 'codigo' ? 'new-password' : 'current-password'}
                value={password} onChange={(e) => setPassword(e.target.value)}
                className={`${inputCls} mt-1.5`} placeholder="••••••••"
              />
            </div>
            <button
              type="submit" disabled={loginBusy}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FACC15] px-6 py-3.5 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90 disabled:opacity-60"
            >
              <GraduationCap className="h-5 w-5" />
              {loginBusy ? 'Entrando…' : mode === 'codigo' ? 'Criar senha e entrar' : 'Entrar'}
            </button>
            <p className="text-center text-xs leading-relaxed text-slate-500">
              Ainda não é aluno? Veja os <a href="/cursos" className="font-bold text-[#FACC15] underline">cursos da EDUCA</a> ou
              comece pelas <a href="/introducoes" className="font-bold text-[#FACC15] underline">introduções gratuitas</a>.
            </p>
          </form>
        ) : loading && !data ? (
          <p className="mt-10 text-center text-slate-300">Carregando seus cursos…</p>
        ) : data ? (
          <>
            <nav aria-label="Portas do aluno" className="mt-6 grid grid-cols-2 gap-2">
              {[['Meus cursos','#meus-cursos'],['Certificados','#certificados'],['Ver cursos','/cursos'],['Introduções grátis','/introducoes']].map(([label,href])=>(
                <a key={label} href={href} className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#FACC15]/40 bg-tech-cartao/70 px-3 py-3 text-center text-sm font-black text-white">{label}</a>
              ))}
            </nav>
            <section id="meus-cursos" aria-label="Meus cursos" className="mt-8 scroll-mt-4">
              <h2 className="flex items-center gap-2 text-lg font-black text-white">
                <BookOpen className="h-5 w-5 text-[#FACC15]" /> Meus cursos
              </h2>
              {courses.length === 0 ? (
                <p className="mt-3 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 text-sm leading-relaxed text-slate-300">
                  Nenhum curso liberado neste login ainda. Se você comprou e não aparece,
                  fale com contato@heniza.com. Para conhecer os cursos, veja{' '}
                  <a href="/cursos" className="font-bold text-[#FACC15] underline">educa.heniza.com/cursos</a>.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {courses.map((course) => {
                    const view = courseView(course);
                    return (
                      <article key={course.id} className="rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5">
                        <h3 className="text-base font-black text-white">{course.title}</h3>
                        {course.subtitle && (
                          <p className="mt-0.5 text-xs font-bold uppercase tracking-widest text-slate-400">{course.subtitle}</p>
                        )}
                        <div className="mt-3 flex items-center justify-between text-xs font-bold text-slate-300">
                          <span>{view.done} de {view.lessons.length} lições concluídas</span>
                          <span className="text-[#00FF66]">{view.pct}%</span>
                        </div>
                        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-black/50" role="progressbar" aria-valuenow={view.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Progresso em ${course.title}`}>
                          <div className="h-full rounded-full bg-[#00FF66]" style={{ width: `${view.pct}%` }} />
                        </div>
                        {view.next ? (
                          <p className="mt-3 text-sm text-slate-300">
                            Próxima lição: <strong className="text-white">{view.next.title}</strong>
                          </p>
                        ) : (
                          <p className="mt-3 text-sm font-bold text-[#00FF66]">
                            Todas as lições concluídas ✓
                          </p>
                        )}
                        <a
                          href={`/?ava=1&curso=${encodeURIComponent(course.id)}`}
                          className="mt-4 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#00FF66] px-5 py-3 text-sm font-black uppercase tracking-wider text-black transition hover:opacity-90"
                        >
                          <Play className="h-4 w-4" />
                          {view.done === 0 ? 'Começar o curso' : view.next ? 'Continuar de onde parei' : 'Revisar o curso'}
                        </a>
                        {view.cert && (
                          <p className="mt-3 text-center text-xs font-bold text-[#FACC15]">
                            Certificado emitido · código {view.cert.code}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            <section id="certificados" aria-label="Meus certificados" className="mt-8 scroll-mt-4">
              <h2 className="flex items-center gap-2 text-lg font-black text-white">
                <Award className="h-5 w-5 text-[#FACC15]" /> Meus certificados
              </h2>
              {certificates.length === 0 ? (
                <p className="mt-3 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 text-sm leading-relaxed text-slate-300">
                  Nenhum certificado ainda. Ele é liberado ao concluir as lições e
                  aprovar na prova final do curso, com nota mínima 60.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {certificates.map((cert) => (
                    <article key={cert.code} className="rounded-3xl border border-[#FACC15]/40 bg-tech-cartao/80 p-5">
                      <h3 className="text-base font-black text-white">{cert.courseTitle}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {cert.name} · emitido em {new Date(cert.issuedAt).toLocaleDateString('pt-BR')} · código {cert.code}
                      </p>
                      <a
                        href={`/?certificado=${encodeURIComponent(cert.code)}`}
                        className="mt-3 inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-[#FACC15]/60 px-5 py-2.5 text-sm font-black text-[#FACC15]"
                      >
                        Ver e imprimir certificado
                      </a>
                    </article>
                  ))}
                </div>
              )}
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Certificado de conclusão de curso livre, verificável por código.
                Não é diploma técnico nem reconhecimento do MEC.
              </p>
            </section>

            <p className="mt-8 text-center">
              <button
                type="button" onClick={logout}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold text-slate-400 underline"
              >
                <LogOut className="h-4 w-4" /> Sair
              </button>
            </p>
          </>
        ) : null}
      </main>
    </div>
  );
}
