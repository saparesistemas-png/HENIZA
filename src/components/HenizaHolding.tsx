import React from 'react';
import { ArrowRight, ArrowLeft, Lock, Mail } from 'lucide-react';
import { HenizaEmblem, HENIZA_DAUGHTERS, DaughterLogo, HenizaDaughterId } from './HenizaBrand';

/**
 * HENIZA Holding — página principal (heniza.com).
 * Apresenta as filhas Tech, Cult, Art, SANTÉ e EDUCA, cada uma no seu subdomínio,
 * e o portal operacional (portal.heniza.com, bloqueado por login).
 */
export function HoldingHome() {
  return (
    <div className="max-w-5xl mx-auto overflow-x-clip py-3 sm:py-6 md:py-8 px-2 sm:px-4 animate-fadeIn space-y-6 sm:space-y-8">
      <section className="text-center relative flex flex-col items-center justify-center pt-3 sm:pt-6 pb-2">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 sm:w-96 h-72 sm:h-96 bg-tech-destaque/12 rounded-full blur-3xl pointer-events-none -z-10" />
        <HenizaEmblem size={72} />
        <p className="mt-4 text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.3em] text-tech-destaque">
          HENIZA Holding
        </p>
        <h1 className="mt-2 text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white font-display">
          Conectar para <span className="text-tech-destaque drop-shadow-[0_0_30px_rgba(0,255,102,0.65)]">Transformar</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm sm:text-base text-slate-300">
          A HENIZA Holding é a empresa parceira da tecnologia, da cultura e da arte.
          Dentro dela vivem as filhas Tech, Cult, Art, SANTÉ e EDUCA — cada uma com a sua
          porta, o seu logo e a sua cor.
        </p>
      </section>

      <section aria-label="Filhas da HENIZA Holding" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-5">
        {HENIZA_DAUGHTERS.map((d) => (
          <a
            key={d.id}
            href={d.url}
            className="group relative rounded-2xl border-2 bg-tech-cartao/80 p-5 text-left transition-all duration-300 hover:-translate-y-1"
            style={{ borderColor: `${d.color}66` }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = d.color;
              e.currentTarget.style.boxShadow = `0 0 30px ${d.color}55`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = `${d.color}66`;
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <DaughterLogo id={d.id} size={46} />
            <h2 className="mt-4 text-lg font-black text-white font-display">{d.headline}</h2>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">{d.description}</p>
            <span
              className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-mono font-bold tracking-wider group-hover:translate-x-1 transition"
              style={{ color: d.color }}
            >
              {d.id === 'art' ? 'Art' : d.id}.heniza.com <ArrowRight className="w-3.5 h-3.5" />
            </span>
            <span className="mt-1 block text-[11px] font-mono text-slate-400">{d.email}</span>
          </a>
        ))}
      </section>

      <a
        href="https://portal.heniza.com"
        className="flex items-center justify-center gap-3 rounded-2xl border border-tech-borda bg-tech-cartao/60 px-4 py-3.5 hover:border-tech-destaque/60 transition group"
      >
        <Lock className="w-4 h-4 text-tech-destaque shrink-0" />
        <span className="text-left">
          <span className="block text-sm font-black text-white font-display">Portal HENIZA</span>
          <span className="block text-[10px] font-mono uppercase tracking-widest text-slate-400">
            Base operacional • acesso restrito por login • portal.heniza.com
          </span>
        </span>
        <ArrowRight className="w-4 h-4 text-tech-destaque group-hover:translate-x-1 transition shrink-0" />
      </a>
    </div>
  );
}

const DAUGHTER_PAGES: Record<'cult' | 'art' | 'sante', { lead: string; sections: { title: string; body: React.ReactNode }[]; cta: string }> = {
  cult: {
    lead: 'Produtora · Gravadora · Distribuidora. Música e livros que ficam.',
    sections: [
      {
        title: 'O que fazemos',
        body: 'Criamos, registramos e distribuímos arte sonora e literária. Do estúdio ao ouvinte. Da página ao leitor.',
      },
    ],
    cta: 'Falar com a Cult',
  },
  art: {
    lead: 'Em desenvolvimento. Artesanatos e correlatos. Peças com história, técnica e presença.',
    sections: [
      {
        title: 'O que oferecemos',
        body: 'Selecionamos e desenvolvemos objetos artesanais e correlatos com rigor de qualidade. Cada peça carrega intenção, matéria e tempo.',
      },
      { title: 'Em desenvolvimento', body: 'A HENIZA Art está em desenvolvimento. Catálogo e coleções serão anunciados quando estiverem prontos.' },
    ],
    cta: 'Falar com a Art',
  },
  sante: {
    lead: 'Tecnologia em prol da saúde. Precisão, rastreabilidade e decisão baseada em dados.',
    sections: [
      {
        title: 'Tecnologia em prol da saúde',
        body: 'A SANTÉ nasce para colocar tecnologia a favor de quem cuida e de quem é cuidado: clareza de informação, rastreabilidade e suporte à decisão, sem prometer o que ainda não foi entregue.',
      },
      {
        title: 'Em desenvolvimento',
        body: 'A HENIZA SANTÉ está em desenvolvimento. Produtos e pilotos serão anunciados quando estiverem prontos para uso real.',
      },
    ],
    cta: 'Falar com a SANTÉ',
  },
};

/** Página de uma filha (Cult, Art ou SANTÉ) no seu subdomínio. */
export function DaughterPage({ id }: { id: 'cult' | 'art' | 'sante' }) {
  const daughter = HENIZA_DAUGHTERS.find((d) => d.id === id)!;
  const page = DAUGHTER_PAGES[id];
  return (
    <div className="max-w-3xl mx-auto overflow-x-clip py-6 sm:py-10 px-2 sm:px-4 animate-fadeIn space-y-8">
      <a href="https://www.heniza.com" className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-400 hover:text-white transition">
        <ArrowLeft className="w-3.5 h-3.5" /> HENIZA Holding
      </a>

      <section className="relative">
        <div
          className="absolute -top-10 left-0 w-72 h-72 rounded-full blur-3xl pointer-events-none -z-10"
          style={{ backgroundColor: `${daughter.color}22` }}
        />
        <DaughterLogo id={id} size={56} />
        <h1 className="mt-5 text-4xl sm:text-5xl font-black tracking-tight text-white font-display">{daughter.headline}</h1>
        <p className="mt-3 text-base sm:text-lg text-slate-300 max-w-xl">{page.lead}</p>
        <p className="mt-2 text-[10px] font-mono uppercase tracking-widest" style={{ color: daughter.color }}>
          {daughter.name} • filha da HENIZA Holding • <span className="normal-case">{id === 'art' ? 'Art' : id}.heniza.com</span>
        </p>
      </section>

      {page.sections.map((s) => (
        <section key={s.title} className="border-t border-tech-borda pt-6">
          <h2 className="text-xl font-black text-white font-display">{s.title}</h2>
          <p className="mt-2 text-sm sm:text-base text-slate-300 leading-relaxed">{s.body}</p>
        </section>
      ))}

      {id === 'cult' && <CultCatalog color={daughter.color} />}
      {id === 'art' && <ArtCourses color={daughter.color} />}
      {id === 'sante' && <SanteCourse color={daughter.color} />}

      <a
        href={`mailto:${daughter.email}`}
        className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-black text-black transition hover:opacity-90"
        style={{ backgroundColor: daughter.color, boxShadow: `0 0 24px ${daughter.color}66` }}
      >
        <Mail className="w-4 h-4" /> {page.cta} — {daughter.email}
      </a>
    </div>
  );
}


/**
 * Cursos da HENIZA Art na EDUCA: pintura e fotografia, cursos
 * livres completos com prova final e certificado de conclusão.
 * Catálogo de peças continua em desenvolvimento, sem peça inventada.
 */
function ArtCourses({ color }: { color: string }) {
  const courses = [
    {
      title: 'Curso de pintura',
      name: 'Pintura Art — do olhar à obra',
      text: 'Curso livre completo na HENIZA EDUCA: olhar e desenho, materiais baratos e segurança, cor, luz e valor, composição, pincelada, aquarela, acrílica, óleo, paisagem, natureza-morta, retrato, fotografia da obra, precificação, venda, exposição e direitos.',
    },
    {
      title: 'Curso de fotografia',
      name: 'Fotografia Art — do olhar ao portfólio',
      text: 'Curso livre completo na HENIZA EDUCA: olhar e composição, luz, celular e câmera, exposição e foco, retrato, rua e documental, foto de produto para oficina e artesanato, edição honesta, cor, narrativa, portfólio, direitos de imagem, precificação e venda.',
    },
    {
      title: 'Curso de bordado',
      name: 'Bordado Art — do risco à peça',
      text: 'Curso livre completo na HENIZA EDUCA: materiais, risco e desenho, pontos essenciais, bordado livre, ponto cruz, cor e linha, acabamento, peças vendáveis, fotografia da peça, precificação, encomenda e direitos.',
    },
    {
      title: 'Curso de crochê',
      name: 'Crochê Art — do fio à peça',
      text: 'Curso livre completo na HENIZA EDUCA: materiais, fios e agulhas, correntinha e pontos base, leitura de receita e gráfico, aumentos e diminuições, peças planas e circulares, amigurumi, acabamento, precificação, encomenda e fotografia da peça.',
    },
  ];
  return (
    <section className="border-t border-tech-borda pt-6">
      <h2 className="text-xl font-black text-white font-display">Cursos da Art na EDUCA</h2>
      {courses.map((c) => (
        <div
          key={c.name}
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            {c.title} <span style={{ color }}>Art</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            {c.name}: {c.text} Prova final e certificado de conclusão — curso livre, sem diploma.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Art • no ar
          </p>
          <a
            href="https://educa.heniza.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Começar o curso — educa.heniza.com
          </a>
        </div>
      ))}
    </section>
  );
}

/**
 * Curso da HENIZA SANTÉ na EDUCA: gestão de clínica de estética,
 * curso livre completo com prova final e certificado de conclusão.
 * Produto SANTÉ segue em desenvolvimento, sem invenção.
 */
function SanteCourse({ color }: { color: string }) {
  return (
    <section className="border-t border-tech-borda pt-6">
      <h2 className="text-xl font-black text-white font-display">Curso da SANTÉ na EDUCA</h2>
      <div
        className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
        style={{ borderColor: `${color}66` }}
      >
        <p className="text-base font-black text-white font-display">
          Curso de gestão para clínicas de estética <span style={{ color }}>SANTÉ</span>
        </p>
        <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
          Gestão para Clínicas de Estética SANTÉ — do portão ao lixo: curso livre completo
          na HENIZA EDUCA, com chegada e acessibilidade, agenda, triagem e anamnese,
          consentimento, prontuário e LGPD, avaliação sem promessa, salas e fluxo
          limpo-sujo, biossegurança, esterilização, estoque e rastreabilidade, equipamentos,
          equipe e escopos, precificação e contratos, marketing ético, intercorrências,
          pós-atendimento, resíduos de saúde e PGRSS, licenças e indicadores. Prova final e
          certificado de conclusão — curso livre, sem diploma, sem habilitar procedimento e
          sem substituir responsável técnico, conselho profissional ou licença.
        </p>
        <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
          HENIZA EDUCA • trilha SANTÉ • no ar
        </p>
        <a
          href="https://educa.heniza.com"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
          style={{ backgroundColor: color }}
        >
          Começar o curso — educa.heniza.com
        </a>
      </div>
    </section>
  );
}

/**
 * Catálogo da HENIZA Cult: Sonora (produto), músicas e livros de Natanael Souza.
 * Links de álbuns conferidos no Spotify; livros na Amazon.
 */
const CULT_ALBUMS = [
  { title: 'A vida como ela é', year: '2026', url: 'https://open.spotify.com/album/0HX68ukxU5Fa173Y65ioWH', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e027cdcd8047915a594e842827a' },
  { title: 'Expectativas', year: '2026', url: 'https://open.spotify.com/album/0vEdjEDLaH6E8Q3EPagZnn', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02bee724edf66ff1d9c34f8f23' },
  { title: 'Fases', year: '2026', url: 'https://open.spotify.com/album/5OUhHqrZ1LJlpGHBrMcHG7', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e025a3999c1f9daccc5a1647160' },
  { title: 'Estórias', year: '2026', url: 'https://open.spotify.com/album/63HHhXiZUQMzVFZks0bcRj', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02dd4e36b7eea9db4bb68d6e5d' },
  { title: 'Lider & Liderado', year: '2026', url: 'https://open.spotify.com/album/45srlQ6o6aU1H6URXnwxdX', cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e024bfdb445b80ed8da97544042' },
];

const CULT_BOOKS = [
  {
    title: 'Vai: Não fique parado ...vai!',
    note: 'Livro de Natanael Souza na Amazon',
    url: 'https://a.co/d/0gU5NvPn',
    cover: '/covers/vai.svg',
  },
  {
    title: 'Líder & Liderado',
    note: 'Livro de Natanael Souza na Amazon',
    url: 'https://a.co/d/0hrMr9NT',
    cover: 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e024bfdb445b80ed8da97544042',
  },
];

function CultCatalog({ color }: { color: string }) {
  return (
    <>
      <section className="border-t border-tech-borda pt-6">
        <h2 className="text-xl font-black text-white font-display">Sonora</h2>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Sonora <span style={{ color }}>AI Studio</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            O estúdio de música da HENIZA Cult: composição com IA, arranjo em 6 pistas,
            clonagem vocal e distribuição musical. É aqui dentro da Cult que a Sonora vive.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            Produto HENIZA Cult • no ar
          </p>
          <a
            href="https://sonora.heniza.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Abrir o Sonora — sonora.heniza.com
          </a>
        </div>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Curso de música <span style={{ color }}>Cult</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Música Cult — da ideia ao lançamento: curso livre completo na HENIZA EDUCA,
            com ouvido, harmonia, letra, arranjo humanizado, produção no Sonora, voz,
            mix/master, direitos e carreira. Prova final e certificado de conclusão.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Cult • no ar
          </p>
          <a
            href="https://educa.heniza.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Começar o curso — educa.heniza.com
          </a>
        </div>
        <div
          className="mt-3 rounded-2xl border-2 bg-tech-cartao/80 p-5"
          style={{ borderColor: `${color}66` }}
        >
          <p className="text-base font-black text-white font-display">
            Curso de teoria musical <span style={{ color }}>Cult</span>
          </p>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
            Teoria Musical Cult — do som ao arranjo: curso livre completo e separado
            do Música Cult prático, na HENIZA EDUCA, com som e notas, ritmo, intervalos,
            escalas, acordes, cadências, melodia, leitura essencial, ouvido e harmonia
            brasileira aplicada ao Sonora. Prova final e certificado de conclusão.
          </p>
          <p className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
            HENIZA EDUCA • trilha Cult • no ar
          </p>
          <a
            href="https://educa.heniza.com"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block rounded-full px-5 py-2.5 text-sm font-black text-black"
            style={{ backgroundColor: color }}
          >
            Começar o curso — educa.heniza.com
          </a>
        </div>
      </section>

      <section className="border-t border-tech-borda pt-6">
        <h2 className="text-xl font-black text-white font-display">Músicas de Natanael Souza</h2>
        <p className="mt-2 text-sm text-slate-300">
          Álbuns no Spotify.{' '}
          <a
            href="https://open.spotify.com/artist/4Zvqhe107N6aRjzn7apvYt"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold hover:underline"
            style={{ color }}
          >
            Perfil do artista
          </a>
        </p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CULT_ALBUMS.map((album) => (
            <a
              key={album.url}
              href={album.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border bg-tech-cartao/80 p-4 transition hover:-translate-y-0.5"
              style={{ borderColor: `${color}55` }}
            >
              <img
                src={album.cover}
                alt={`Capa do álbum ${album.title}`}
                loading="lazy"
                className="mb-3 aspect-square w-full rounded-xl object-cover"
              />
              <span className="block text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
                Álbum • {album.year} • Spotify
              </span>
              <span className="mt-1 block text-base font-black text-white font-display">{album.title}</span>
              <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-mono font-bold group-hover:translate-x-1 transition" style={{ color }}>
                Ouvir <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="border-t border-tech-borda pt-6">
        <h2 className="text-xl font-black text-white font-display">Livros de Natanael Souza</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CULT_BOOKS.map((book) => (
            <a
              key={book.title}
              href={book.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-2xl border bg-tech-cartao/80 p-4 transition hover:-translate-y-0.5"
              style={{ borderColor: `${color}55` }}
            >
              {book.cover && (
                <img
                  src={book.cover}
                  alt={`Capa do livro ${book.title}`}
                  loading="lazy"
                  className="mb-3 aspect-[2/3] w-full rounded-xl object-cover"
                />
              )}
              <span className="block text-[10px] font-mono uppercase tracking-widest" style={{ color }}>
                Livro • Amazon
              </span>
              <span className="mt-1 block text-base font-black text-white font-display">{book.title}</span>
              <span className="mt-1 block text-xs text-slate-400">{book.note}</span>
              <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-mono font-bold group-hover:translate-x-1 transition" style={{ color }}>
                Ver na Amazon <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
