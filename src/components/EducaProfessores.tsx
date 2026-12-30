import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, BookOpen, GraduationCap, User } from 'lucide-react';
import { DaughterLogo } from './HenizaBrand';

/**
 * HENIZA EDUCA — professores (pedido do Tael, 2026-12-30).
 * Lista pública e página de cada professor. Só aparece quem
 * preencheu o próprio perfil e aprovou publicar; biografia e
 * formações são as palavras do próprio professor.
 */

export type PublicTeacher = {
  slug: string;
  name: string;
  photo: string;
  bio: string;
  formations: string;
  area: string;
  courses: { id: string; title: string }[];
};

function TeacherPhoto({ teacher, size }: { teacher: PublicTeacher; size: number }) {
  if (teacher.photo) {
    return (
      <img
        src={teacher.photo}
        alt={`Foto de ${teacher.name}`}
        className="rounded-full object-cover border-2 border-[#FACC15]/60"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center rounded-full border-2 border-[#FACC15]/40 bg-tech-cartao text-[#FACC15]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <User style={{ width: size / 2, height: size / 2 }} />
    </span>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-tech-fundo font-sans text-tech-texto">
      <div className="h-1 bg-gradient-to-r from-[#FACC15] via-slate-300 to-[#FACC15] shadow-[0_0_12px_#FACC15]" />
      <main className="mx-auto max-w-4xl animate-fadeIn px-3 py-6 sm:px-4 sm:py-10">
        <a
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> HENIZA EDUCA
        </a>
        {children}
        <p className="mt-10 text-center text-[11px] font-bold uppercase tracking-[0.25em] text-slate-600">
          HENIZA EDUCA · educa.heniza.com
        </p>
      </main>
    </div>
  );
}

export default function EducaProfessores({ slug }: { slug?: string }) {
  const [teachers, setTeachers] = useState<PublicTeacher[] | null>(null);
  const [teacher, setTeacher] = useState<PublicTeacher | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = slug
      ? 'Professor · HENIZA EDUCA'
      : 'Professores · HENIZA EDUCA';
    const url = slug
      ? `/api/educa-people?slug=${encodeURIComponent(slug)}`
      : '/api/educa-people';
    fetch(url)
      .then((r) => r.json())
      .then((j) => {
        if (!j?.ok) {
          setError(j?.error || 'Não consegui carregar agora. Tente de novo.');
          return;
        }
        if (slug) {
          setTeacher(j.teacher as PublicTeacher);
          document.title = `${j.teacher.name} · Professor HENIZA EDUCA`;
        } else {
          setTeachers(j.teachers as PublicTeacher[]);
        }
      })
      .catch(() => setError('Servidor indisponível. Confira a internet e tente de novo.'));
  }, [slug]);

  if (error) {
    return (
      <Shell>
        <p role="alert" className="mt-10 text-center text-base font-bold text-slate-200">{error}</p>
        <p className="mt-4 text-center">
          <a href="/professores" className="inline-flex min-h-[48px] items-center rounded-2xl border border-[#FACC15]/60 px-5 py-3 text-sm font-black text-[#FACC15]">
            Ver todos os professores
          </a>
        </p>
      </Shell>
    );
  }

  if (slug) {
    if (!teacher) {
      return <Shell><p className="mt-10 text-center text-slate-300">Carregando…</p></Shell>;
    }
    return (
      <Shell>
        <section className="mt-4 text-center">
          <div className="flex justify-center"><TeacherPhoto teacher={teacher} size={132} /></div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-white font-display sm:text-4xl">{teacher.name}</h1>
          {teacher.area && (
            <p className="mt-2 text-sm font-black uppercase tracking-widest text-[#FACC15]">{teacher.area}</p>
          )}
          <p className="mt-1 text-xs font-bold uppercase tracking-widest text-slate-500">Professor HENIZA EDUCA</p>
        </section>

        {teacher.bio && (
          <section className="mt-8 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-black text-white">
              <BookOpen className="h-5 w-5 text-[#FACC15]" /> Biografia
            </h2>
            {teacher.bio.split(/\n+/).map((paragraph, i) => (
              <p key={i} className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">{paragraph}</p>
            ))}
          </section>
        )}

        {teacher.formations && (
          <section className="mt-4 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-black text-white">
              <Award className="h-5 w-5 text-[#FACC15]" /> Formações
            </h2>
            <ul className="mt-3 space-y-2">
              {teacher.formations.split(/\n+/).filter(Boolean).map((line, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed text-slate-200 sm:text-base">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FACC15]" aria-hidden="true" />
                  <span>{line.replace(/^[-•]\s*/, '')}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {teacher.courses.length > 0 && (
          <section className="mt-4 rounded-3xl border border-tech-borda bg-tech-cartao/70 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-black text-white">
              <GraduationCap className="h-5 w-5 text-[#FACC15]" /> Cursos que ministra
            </h2>
            <ul className="mt-3 space-y-2">
              {teacher.courses.map((course) => (
                <li key={course.id}>
                  <a href="/cursos" className="inline-flex min-h-[44px] items-center text-sm font-bold text-[#00FF66] hover:underline sm:text-base">
                    {course.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-8 text-center">
          <a href="/professores" className="inline-flex min-h-[48px] items-center rounded-2xl border border-[#FACC15]/60 px-5 py-3 text-sm font-black text-[#FACC15]">
            Ver todos os professores
          </a>
        </p>
      </Shell>
    );
  }

  return (
    <Shell>
      <section className="mt-4 text-center">
        <div className="flex justify-center"><DaughterLogo id="educa" size={56} /></div>
        <h1 className="mt-5 text-4xl font-black tracking-tight text-white font-display sm:text-5xl">
          Nossos <span className="text-[#FACC15]">professores</span>
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Quem ensina na HENIZA EDUCA, com a biografia e as formações que cada
          professor escreveu sobre si.
        </p>
      </section>

      {!teachers ? (
        <p className="mt-10 text-center text-slate-300">Carregando…</p>
      ) : teachers.length === 0 ? (
        <p className="mx-auto mt-10 max-w-md text-center text-sm leading-relaxed text-slate-300">
          Os perfis dos professores estão sendo preenchidos. Volte em breve para
          conhecer quem ensina aqui.
        </p>
      ) : (
        <section aria-label="Professores da HENIZA EDUCA" className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {teachers.map((t) => (
            <a
              key={t.slug}
              href={`/professores/${encodeURIComponent(t.slug)}`}
              className="flex items-center gap-4 rounded-3xl border border-tech-borda bg-tech-cartao/80 p-5 transition hover:border-[#FACC15]/60"
            >
              <TeacherPhoto teacher={t} size={72} />
              <span className="min-w-0">
                <span className="block truncate text-base font-black text-white">{t.name}</span>
                {t.area && (
                  <span className="mt-0.5 block text-xs font-black uppercase tracking-widest text-[#FACC15]">{t.area}</span>
                )}
                {t.courses.length > 0 && (
                  <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                    {t.courses.map((c) => c.title).join(' · ')}
                  </span>
                )}
              </span>
            </a>
          ))}
        </section>
      )}
    </Shell>
  );
}
