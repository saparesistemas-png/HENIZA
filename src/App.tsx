import React, { useState, useEffect, useRef, Suspense } from 'react';
import { 
  Wrench, 
  Database, 
  CheckCircle2, 
  Languages, 
  Wifi, 
  WifiOff, 
  Sparkles,
  Layers,
  HelpCircle,
  ArrowLeft,
  Home,
  BookOpen,
  Lock,
  LogIn,
  LogOut,
  User,
  ShieldCheck,
  Bell,
  Smartphone
} from 'lucide-react';


// Pedaço preguiçoso que falha uma vez (sinal oscilando no celular)
// tenta de novo antes de cair na tela de erro.
function lazyRetry<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>,
) {
  return React.lazy(async () => {
    try {
      return await loader();
    } catch {
      await new Promise((r) => setTimeout(r, 800));
      return loader();
    }
  });
}

const OficIAWorkspace = React.lazy(() => import('./components/OficIAWorkspace'));
import OficIAAssistant from './components/OficIAAssistant';
import { EquipeScreen, FinanceiroScreen, GestaoScreen, ReceptionScreen } from './components/SectorScreens';
import OficIAHome, { type OficiaScreen } from './components/OficIAHome';
import HenizaBrand, { HenizaEmblem, HenizaWordmark, HENIZA_DAUGHTERS } from './components/HenizaBrand';
import TechHome from './components/TechHome';
import { HoldingHome, DaughterPage } from './components/HenizaHolding';
import HenizaInstrucoes from './components/HenizaInstrucoes';
import HenizaAuthModal, { AuthUser } from './components/HenizaAuthModal';
import AdminAccessModal from './components/AdminAccessModal';
import InstallMobileModal from './components/InstallMobileModal';
const EscolaAVA = lazyRetry(() => import('./components/EscolaAVA'));
const EducaHome = lazyRetry(() => import('./components/EducaHome'));
const EducaFreeIntros = lazyRetry(() => import('./components/EducaFreeIntros'));
const EducaTurmaFundadora = lazyRetry(() => import('./components/EducaTurmaFundadora'));
const EducaBolsa = lazyRetry(() => import('./components/EducaBolsa'));
const EducaCursoMecanico = lazyRetry(() => import('./components/EducaCursoMecanico'));
const EducaCursos = lazyRetry(() => import('./components/EducaCursos'));
const EducaInfantil = lazyRetry(() => import('./components/EducaInfantil'));
const EducaFinanceira = lazyRetry(() => import('./components/EducaFinanceira'));
const EducaProfessorArea = lazyRetry(() => import('./components/EducaProfessorArea'));
const EducaAluno = lazyRetry(() => import('./components/EducaAluno'));
const EducaAdministrador = lazyRetry(() => import('./components/EducaAdministrador'));
const EducaEmpresa = lazyRetry(() => import('./components/EducaEmpresa'));
const EducaOportunidades = lazyRetry(() => import('./components/EducaOportunidades'));
const OficiaVisitacao = React.lazy(() => import('./components/OficiaVisitacao'));
const UtilidadePublicaReforma = React.lazy(() => import('./components/UtilidadePublicaReforma'));
import HenizaConnectedBackground from './components/HenizaConnectedBackground';
import { AppErrorBoundary, LoadingFallback } from './components/LoadBoundary';
import { getPendingCount, logout as clearAuthSessions } from './authService';
import { getOnlineUser, refreshOnlineSession } from './services/onlineSession';
import { ModuleTab, MODULE_LABELS, MODULE_TITLES, modulePath, moduleTabFromPath } from './moduleRoutes';
import { applyLanguage, loadLang, saveLang, translateString } from './i18n';

import {
  t,
  INITIAL_INVENTORY,
  INITIAL_HISTORIES,
  INITIAL_MOBILE_BUDGETS,
  INITIAL_AGENDA_EVENTS,
  MOBILE_PIECE_STOCKS,
  SelectedLang
} from './data';

/**
 * HENIZA EDUCA — filha da Holding que forma pessoas, em
 * educa.heniza.com. A apresentação abre a porta; o AVA (curso
 * livre herdado da antiga Universidade OficIA) entra pelo botão,
 * com login próprio do usuário. universidade./escola. são os
 * endereços antigos e redirecionam para cá, preservando a query
 * (link de conferência de certificado continua valendo).
 */
export default function App() {
  // Idioma lembrado (cookie .heniza.com) vale também na EDUCA,
  // que não passa pelo cabeçalho com os botões PT·EN·ES.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const host = window.location.hostname;
    const preview = new URLSearchParams(window.location.search).get('view');
    if (host.startsWith('educa.') || preview === 'educa' || preview === 'universidade') {
      return applyLanguage(loadLang());
    }
  }, []);
  // Visita do Painel EDUCA: contagem agregada por dia e página,
  // uma vez por sessão do navegador, sem cookie nem rastrear pessoa.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const host = window.location.hostname;
    const path = window.location.pathname.toLowerCase();
    const bucket = path.startsWith('/infantil') || path.startsWith('/financeira') ? ''
      : path.startsWith('/utilidade-publica') ? 'utilidade-publica'
      : host.startsWith('educa.') && path.startsWith('/introducoes') ? 'introducoes'
      : host.startsWith('educa.') && path.startsWith('/turma-fundadora') ? 'turma-fundadora'
      : host.startsWith('educa.') && path.startsWith('/cursos') ? 'cursos'
      : host.startsWith('educa.') ? 'educa-home'
      : host === 'www.heniza.com' || host === 'heniza.com' ? 'holding'
      : '';
    if (!bucket) return;
    try {
      const key = `heniza-visita-${bucket}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch { /* sem storage, conta mesmo assim */ }
    fetch('/api/course-intros?action=visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bucket }),
      keepalive: true,
    }).catch(() => { /* visita é apoio; falha não trava a página */ });
  }, []);
  const [inAva, setInAva] = useState(
    () =>
      typeof window !== 'undefined' &&
      (new URLSearchParams(window.location.search).has('certificado')
        || new URLSearchParams(window.location.search).has('ava')),
  );
  // AVA tem endereço próprio (?ava=1): refresh, voltar e favorito não
  // perdem o caminho do aluno logado.
  useEffect(() => {
    const onPop = () => setInAva(
      new URLSearchParams(window.location.search).has('certificado')
      || new URLSearchParams(window.location.search).has('ava'));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const enterAva = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('ava', '1');
    window.history.pushState(null, '', url);
    setInAva(true);
  };
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const preview = new URLSearchParams(window.location.search).get('view');
    if (/^\/utilidade-publica(?:\/reforma-tributaria)?\/?$/.test(window.location.pathname.toLowerCase())) {
      return (
        <Suspense fallback={<LoadingFallback />}>
          <UtilidadePublicaReforma />
        </Suspense>
      );
    }
    if (/^\/visitacao-oficia\/?$/.test(window.location.pathname.toLowerCase())) {
      return (
        <Suspense fallback={<LoadingFallback />}>
          <OficiaVisitacao />
        </Suspense>
      );
    }
    if (host.startsWith('escola.') || host.startsWith('universidade.')) {
      // Preserva caminho e query: universidade.heniza.com/cursos e o
      // link de certificado chegam no mesmo lugar da EDUCA.
      window.location.replace(
        `https://educa.heniza.com${window.location.pathname}${window.location.search}`);
      return null;
    }
    if (host.startsWith('educa.') || preview === 'educa' || preview === 'universidade') {
      // AVA infantil: piloto escondido, sem link na fachada, atrás do
      // login de adulto da EDUCA (ver EducaInfantil).
      if (/^\/infantil\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <AppErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <EducaInfantil />
            </Suspense>
          </AppErrorBoundary>
        );
      }
      // AVA Gestão Financeira: piloto atrás do login da EDUCA,
      // aguardando revisão do contador, sem venda.
      if (/^\/financeira\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <AppErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <EducaFinanceira />
            </Suspense>
          </AppErrorBoundary>
        );
      }
      if (/^\/professor\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <AppErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <EducaProfessorArea />
            </Suspense>
          </AppErrorBoundary>
        );
      }
      if (/^\/administrador\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <AppErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <EducaAdministrador />
            </Suspense>
          </AppErrorBoundary>
        );
      }
      if (/^\/empresa\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <AppErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <EducaEmpresa />
            </Suspense>
          </AppErrorBoundary>
        );
      }
      if (/^\/oportunidades\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <AppErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <EducaOportunidades />
            </Suspense>
          </AppErrorBoundary>
        );
      }
      if (/^\/aluno\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <AppErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <EducaAluno />
            </Suspense>
          </AppErrorBoundary>
        );
      }
      if (/^\/cursos\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <Suspense fallback={<LoadingFallback />}>
            <EducaCursos />
          </Suspense>
        );
      }
      if (/^\/curso-de-mecanico\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <Suspense fallback={<LoadingFallback />}>
            <EducaCursoMecanico />
          </Suspense>
        );
      }
      if (/^\/bolsa\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <Suspense fallback={<LoadingFallback />}>
            <EducaBolsa />
          </Suspense>
        );
      }
      if (/^\/turma-fundadora\/?$/.test(window.location.pathname.toLowerCase())) {
        return (
          <Suspense fallback={<LoadingFallback />}>
            <EducaTurmaFundadora />
          </Suspense>
        );
      }
      const introMatch = window.location.pathname.toLowerCase().match(/^\/introducoes(?:\/([^/]+))?\/?$/);
      if (introMatch) {
        return (
          <Suspense fallback={<LoadingFallback />}>
            <EducaFreeIntros slug={introMatch[1] ? decodeURIComponent(introMatch[1]) : undefined} />
          </Suspense>
        );
      }
      return (
        <AppErrorBoundary>
          <Suspense fallback={<LoadingFallback />}>
            {inAva ? <EscolaAVA /> : <EducaHome onEnter={enterAva} />}
          </Suspense>
        </AppErrorBoundary>
      );
    }
  }
  return <AppMain />;
}

function AppMain() {
  // Idioma: nasce da escolha lembrada e é aplicado à tela inteira
  // (Holding, Tech e filhas), não só ao workspace da OficIA.
  const [lang, setLang] = useState<SelectedLang>(() => loadLang());
  useEffect(() => {
    saveLang(lang);
    return applyLanguage(lang);
  }, [lang]);

  // Estrutura HENIZA: Holding é a página principal (heniza.com);
  // Tech, Cult, Art e SANTÉ são filhas, cada uma no seu subdomínio.
  // portal.heniza.com é a base operacional (projeto separado, com login).
  // ?view=holding|tech|cult|art|sante permite pré-visualizar em qualquer domínio.
  const hostView: 'holding' | 'tech' | 'cult' | 'art' | 'sante' | 'oficia' = (() => {
    if (typeof window === 'undefined') return 'holding';
    const preview = new URLSearchParams(window.location.search).get('view');
    if (preview === 'holding' || preview === 'tech' || preview === 'cult' || preview === 'art' || preview === 'sante' || preview === 'oficia') return preview;
    const host = window.location.hostname;
    if (host.startsWith('tech.')) return 'tech';
    if (host.startsWith('cult.')) return 'cult';
    if (host.startsWith('art.')) return 'art';
    if (host.startsWith('sante.')) return 'sante';
    if (host.startsWith('oficia.')) return 'oficia';
    return 'holding';
  })();

  // Rotas por módulo da Porta Tech: /oficia, /oricia, /predicia e /gestao
  // só funcionam nos hosts tech./oficia. (hostView 'tech'/'oficia'; o
  // ?view=tech de pré-visualização também habilita, para QA em preview).
  // Em outros hosts, uma rota de módulo é normalizada para a home do host.
  const routesEnabled = hostView === 'tech' || hostView === 'oficia';
  const [initialModuleTab] = useState<ModuleTab | null>(() =>
    typeof window === 'undefined' ? null : moduleTabFromPath(window.location.pathname)
  );
  const startsInModule = routesEnabled && (initialModuleTab !== null || hostView === 'oficia');

  // Authentication State
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('oficia_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Navigation: 'home' | 'diagnostico' | 'instrucoes'
  // 'Seja um parceiro' saiu da tela (regra 2026-12-22): o formulário
  // só gravava no aparelho e fingia envio. Cadastro real é o teste grátis.
  // Acesso direto a uma rota de módulo já nasce no workspace (atrás do login, se deslogado).
  const [activeView, setActiveView] = useState<'home' | 'diagnostico' | 'instrucoes'>(
    startsInModule ? 'diagnostico' : 'home'
  );
  const [activeModule, setActiveModule] = useState<ModuleTab>(initialModuleTab ?? 'oficia');
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(startsInModule && !authUser);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const openAuthModal = (tab: 'login' | 'register' = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState<boolean>(false);
  // Vista do mecânico é o padrão dentro da OficIA: só o OFI e sair.
  // Interface completa volta com toque longo (1,2s) no logo HENIZA.
  const [fullInterface, setFullInterface] = useState<boolean>(false);
  // Tela principal da OficIA (setores em botões): gestor cai nela;
  // quem é de um setor cai direto na tela dele (sectorScreen abaixo).
  const [oficiaScreen, setOficiaScreen] = useState<OficiaScreen>('home');
  const logoLongPressTimer = useRef<number | null>(null);
  const logoLongPressFired = useRef<boolean>(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState<number>(() => getPendingCount());
  // Intenção pós-login completa: tela + módulo (ex.: abrir /predicia deslogado
  // cai direto na aba PredicIA depois de entrar).
  const [pendingIntent, setPendingIntent] = useState<
    { view: 'diagnostico' | 'instrucoes'; module?: ModuleTab } | null
  >(startsInModule && !authUser ? { view: 'diagnostico', module: initialModuleTab ?? undefined } : null);

  useEffect(() => {
    const titles = {
      holding: 'HENIZA Holding — Tech, Cult, Art, SANTÉ e EDUCA',
      tech: 'HENIZA TECH — plataforma de tecnologia da HENIZA',
      cult: 'HENIZA Cult — Conteúdo que conecta',
      art: 'HENIZA Art — Expressão que transforma, em desenvolvimento',
      sante: 'HENIZA Santé — Sistema para clínicas e consultórios',
      oficia: 'OficIA — Oficina por setores',
    } as const;
    document.title = translateString(
      routesEnabled && activeView === 'diagnostico' ? MODULE_TITLES[activeModule] : titles[hostView],
      lang,
    );
    // Meta/OG acompanham a filha do subdomínio (compartilhar cult. não vira "Holding").
    const descriptions = {
      holding: 'HENIZA Holding, empresa parceira da tecnologia, da cultura e da arte. Filhas: Tech, Cult, Art, SANTÉ e EDUCA.',
      tech: 'HENIZA TECH, plataforma filha da HENIZA: ferramentas próprias com IA especialista. Produtos: OficIA, OricIA e PredicIA. tech@heniza.com',
      cult: 'HENIZA Cult — músicas e livros de Tael Strong. Sonora em desenvolvimento. cult@heniza.com',
      art: 'HENIZA Art — em desenvolvimento. Artesanatos e correlatos. art@heniza.com',
      sante: 'HENIZA Santé — sistema para clínicas e consultórios à venda: ficha, agenda, contrato, página própria e catálogo. R$ 49/mês nos 3 primeiros meses, depois R$ 99/mês. contato@heniza.com',
      oficia: 'OficIA — recepção, triagem, diagnóstico, orçamento, execução e entrega, cada setor com seu login.',
    } as const;
    const setMeta = (selector: string, value: string) =>
      document.querySelector(selector)?.setAttribute('content', value);
    setMeta('meta[name="description"]', descriptions[hostView]);
    setMeta('meta[property="og:title"]', titles[hostView]);
    setMeta('meta[property="og:description"]', descriptions[hostView]);
    setMeta('meta[property="og:url"]', window.location.origin + '/');
    setMeta('meta[name="twitter:title"]', titles[hostView]);
    setMeta('meta[name="twitter:description"]', descriptions[hostView]);
  }, [hostView, routesEnabled, activeView, activeModule, lang]);

  // Monitor pending registration requests for administrator
  useEffect(() => {
    const updateCount = () => {
      setPendingRequestsCount(getPendingCount());
    };
    updateCount();
    const interval = setInterval(updateCount, 3000);
    return () => clearInterval(interval);
  }, []);

  // Sessão guardada pode estar velha (sem workshopId/platformAdmin, token
  // vencido ou oficina suspensa): revalida no servidor ao abrir. Sem rede,
  // mantém a sessão local; recusada pelo servidor, volta para o login.
  useEffect(() => {
    if (!authUser) return;
    let cancelled = false;
    void (async () => {
      const status = await refreshOnlineSession();
      if (cancelled) return;
      if (status === 'ok') {
        const online = getOnlineUser();
        if (!online) return;
        const merged: AuthUser = {
          ...authUser,
          id: online.id,
          name: online.name,
          email: online.email,
          role: online.role,
          sector: online.sector,
          isAdmin: online.isAdmin,
          workshopId: online.workshopId ?? null,
          workshopName: online.workshopName || online.workshop || null,
          workshop: online.workshopName || online.workshop,
          platformAdmin: Boolean(online.platformAdmin),
        };
        setAuthUser(merged);
        try {
          localStorage.setItem('oficia_auth_user', JSON.stringify(merged));
        } catch {
          /* */
        }
      } else if (status === 'invalid') {
        setAuthUser(null);
        try {
          localStorage.removeItem('oficia_auth_user');
        } catch {
          /* */
        }
        if (routesEnabled) {
          setPendingIntent({ view: 'diagnostico', module: activeModule });
          openAuthModal();
          setSuccessToast('Sua sessão expirou ou foi encerrada. Entre de novo.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // Só na montagem, com a sessão restaurada do localStorage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Sincronização URL <-> tela/aba (History API pura, sem router) ---
  // pushPath só age nos hosts com rotas e nunca duplica a entrada atual;
  // replacePath canonicaliza/normaliza sem criar entrada no histórico.
  // Ambos preservam ?view= e hash. popstate nunca chama pushState (sem loops).
  const pushPath = (path: string) => {
    if (!routesEnabled || typeof window === 'undefined') return;
    if (window.location.pathname === path) return;
    window.history.pushState(null, '', `${path}${window.location.search}${window.location.hash}`);
  };

  const replacePath = (path: string) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname === path) return;
    window.history.replaceState(null, '', `${path}${window.location.search}${window.location.hash}`);
  };

  // Canonicalização na entrada: /ORICIA/ vira /oricia; rota de módulo em host
  // sem rotas e rota desconhecida em tech./oficia. normalizam para '/'.
  // Raiz e /api/* ficam intactas.
  useEffect(() => {
    const { pathname } = window.location;
    if (pathname.startsWith('/api/')) return;
    const tab = moduleTabFromPath(pathname);
    if (tab) {
      if (!routesEnabled) replacePath('/');
      else if (pathname !== modulePath(tab)) replacePath(modulePath(tab));
    } else if (routesEnabled && pathname !== '/') {
      replacePath('/');
    }
    // Só na montagem: routesEnabled é fixo por host/?view=.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Voltar/avançar do navegador: a URL manda na tela/aba.
  useEffect(() => {
    const onPopState = () => {
      const { pathname } = window.location;
      if (pathname.startsWith('/api/')) return;
      const tab = moduleTabFromPath(pathname);
      if (tab && routesEnabled) {
        setActiveModule(tab);
        setActiveView('diagnostico');
        if (!authUser) {
          setPendingIntent({ view: 'diagnostico', module: tab });
          openAuthModal();
        }
        return;
      }
      // Raiz, rota desconhecida ou módulo em host sem rotas: home do host.
      if (pathname !== '/') replacePath('/');
      setActiveView('home');
      setPendingIntent(null);
      setIsAuthModalOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
    // replacePath é estável o bastante (só usa window); routesEnabled/authUser
    // são as dependências reais do handler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routesEnabled, authUser]);

  const goHome = () => {
    setActiveView('home');
    pushPath('/');
  };

  const handleModuleChange = (tab: ModuleTab) => {
    setActiveModule(tab);
    pushPath(modulePath(tab));
  };

  const handleNavigate = (view: 'home' | 'diagnostico' | 'instrucoes') => {
    if (view === 'diagnostico' || view === 'instrucoes') {
      if (!authUser) {
        setPendingIntent({
          view,
          module: view === 'diagnostico' ? activeModule : undefined,
        });
        openAuthModal();
        return;
      }
    }
    setActiveView(view);
    // Dentro do workspace a URL é a rota do módulo; fora dele, a raiz —
    // nunca sobra rota de módulo ativa fora do workspace.
    pushPath(view === 'diagnostico' ? modulePath(activeModule) : '/');
  };

  // Entrar num produto a partir da página da Tech: a Tech é a plataforma,
  // OficIA/OricIA/PredicIA são produtos dentro dela. Deslogado, o login
  // guarda a intenção e cai direto no produto escolhido.
  const enterProduct = (tab: ModuleTab) => {
    setActiveModule(tab);
    if (tab === 'oficia') setOficiaScreen('home');
    if (!authUser) {
      setPendingIntent({ view: 'diagnostico', module: tab });
      openAuthModal();
      return;
    }
    setActiveView('diagnostico');
    pushPath(modulePath(tab));
    window.scrollTo({ top: 0 });
  };

  const handleLoginSuccess = (user: AuthUser) => {
    setAuthUser(user);
    try {
      localStorage.setItem('oficia_auth_user', JSON.stringify(user));
    } catch (err) {
      console.error(err);
    }
    setIsAuthModalOpen(false);
    setPendingRequestsCount(getPendingCount());
    const target = pendingIntent?.view || 'diagnostico';
    if (target === 'diagnostico') {
      const targetModule = pendingIntent?.module ?? activeModule;
      setActiveModule(targetModule);
      pushPath(modulePath(targetModule));
    }
    setActiveView(target);
    setPendingIntent(null);
    setSuccessToast(`Bem-vindo, ${user.name}! Acesso liberado.`);
  };

  const handleLogout = () => {
    setAuthUser(null);
    // Limpa também o token online: sem isso a próxima oficina a entrar
    // neste aparelho herdaria a sessão anterior.
    clearAuthSessions();
    try {
      localStorage.removeItem('oficia_auth_user');
    } catch (err) {
      console.error(err);
    }
    setPendingIntent(null);
    if (
      activeView === 'diagnostico' ||
      activeView === 'instrucoes' ||
      moduleTabFromPath(window.location.pathname)
    ) {
      goHome();
    }
    setSuccessToast('Sessão encerrada com sucesso.');
  };

  // Gestor salvou "Minha oficina": topo e sessão acompanham o nome novo.
  const handleWorkshopUpdated = (workshop: { id: string; name: string }) => {
    setAuthUser((prev) => {
      if (!prev) return prev;
      const next: AuthUser = {
        ...prev,
        workshopId: workshop.id,
        workshopName: workshop.name,
        workshop: workshop.name,
      };
      try {
        localStorage.setItem('oficia_auth_user', JSON.stringify(next));
      } catch {
        /* */
      }
      return next;
    });
  };

  // Network State
  // Conexão real do aparelho (navigator.onLine + eventos), sem simulação:
  // o selo Online/Offline do topo mostra o estado de verdade.
  const [isOffline, setIsOffline] = useState<boolean>(
    () => typeof navigator !== 'undefined' && !navigator.onLine,
  );
  const [offlineQueue, setOfflineQueue] = useState<any[]>([]);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Core App Stores
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);
  const [maintenanceHistory, setMaintenanceHistory] = useState(INITIAL_HISTORIES);
  const [mobileBudgets, setMobileBudgets] = useState(INITIAL_MOBILE_BUDGETS);
  const [agendaEvents, setAgendaEvents] = useState(INITIAL_AGENDA_EVENTS);
  const [pieceStocks, setPieceStocks] = useState(MOBILE_PIECE_STOCKS);

  // Persistence hooks
  useEffect(() => {
    const savedInv = localStorage.getItem('auto_inventory_sys');
    const savedHist = localStorage.getItem('auto_hist_sys');
    const savedQueue = localStorage.getItem('auto_sync_queue');
    const savedBudgets = localStorage.getItem('auto_mobile_budgets');
    const savedEvents = localStorage.getItem('auto_agenda_events');
    const savedStocks = localStorage.getItem('auto_piece_stocks');

    if (savedInv) setInventory(JSON.parse(savedInv));
    if (savedHist) setMaintenanceHistory(JSON.parse(savedHist));
    if (savedQueue) setOfflineQueue(JSON.parse(savedQueue));
    if (savedBudgets) setMobileBudgets(JSON.parse(savedBudgets));
    if (savedEvents) setAgendaEvents(JSON.parse(savedEvents));
    if (savedStocks) setPieceStocks(JSON.parse(savedStocks));
  }, []);

  const saveToStorage = (updatedInv: any, updatedHist: any, updatedBudgets?: any, updatedEvents?: any, updatedStocks?: any) => {
    localStorage.setItem('auto_inventory_sys', JSON.stringify(updatedInv));
    localStorage.setItem('auto_hist_sys', JSON.stringify(updatedHist));
    if (updatedBudgets) localStorage.setItem('auto_mobile_budgets', JSON.stringify(updatedBudgets));
    if (updatedEvents) localStorage.setItem('auto_agenda_events', JSON.stringify(updatedEvents));
    if (updatedStocks) localStorage.setItem('auto_piece_stocks', JSON.stringify(updatedStocks));
  };

  useEffect(() => {
    if (successToast) {
      const timer = setTimeout(() => setSuccessToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successToast]);

  // Network offline triggers
  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setSuccessToast("Conexão voltou.");
    };
    const handleOffline = () => {
      setIsOffline(true);
      setSuccessToast("Sem conexão agora. O que der para guardar fica neste aparelho.");
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Tech/OficIA são as superfícies da oficina; Holding, Cult, Art e
  // SANTÉ são vitrines públicas — nelas, Entrar/Instalar dizem OficIA
  // e apontam para oficia.heniza.com, sem cair no workspace daqui.
  const isOficiaSurface = hostView === 'tech' || hostView === 'oficia';
  const inOficiaContext =
    activeView === 'diagnostico' || (hostView === 'oficia' && activeView === 'home');
  // Fase 1 — telas por setor: quem não é gestor cai direto na tela do
  // setor dele e não vê botão dos outros. Gestor/dono mantém o OFI
  // limpo com toque longo no logo para a interface completa.
  const sectorScreen =
    !authUser || authUser.platformAdmin || authUser.isAdmin || authUser.sector === 'gestor'
      ? null
      : authUser.sector === 'recepcao' || authUser.sector === 'entrega'
        ? 'recepcao'
        : authUser.sector === 'orcamento'
          ? 'financeiro'
          : 'oficina';
  const isManager = !sectorScreen && Boolean(authUser);
  const currentScreen: OficiaScreen = sectorScreen ?? oficiaScreen;
  const mechanicMode = inOficiaContext && activeModule === 'oficia' && !fullInterface && currentScreen === 'oficina';
  const cleanMode = inOficiaContext && !fullInterface && Boolean(authUser);

  const cancelLogoLongPress = () => {
    if (logoLongPressTimer.current !== null) {
      window.clearTimeout(logoLongPressTimer.current);
      logoLongPressTimer.current = null;
    }
  };
  const startLogoLongPress = () => {
    if (!inOficiaContext || sectorScreen) return;
    cancelLogoLongPress();
    logoLongPressFired.current = false;
    logoLongPressTimer.current = window.setTimeout(() => {
      logoLongPressFired.current = true;
      setFullInterface((prev) => {
        const next = !prev;
        if (!next) {
          setActiveModule('oficia');
          setActiveView('diagnostico');
          setOficiaScreen('home');
        }
        return next;
      });
      setSuccessToast(fullInterface ? 'Vista do mecânico.' : 'Interface completa liberada.');
    }, 1200);
  };
  const handleLogoClick = () => {
    if (logoLongPressFired.current) {
      logoLongPressFired.current = false;
      return;
    }
    if (cleanMode) return;
    goHome();
  };

  return (
    <div id="main-app-container" className="relative isolate min-h-screen bg-tech-fundo text-tech-texto font-sans print:bg-white print:text-black">
      {/* H conectado a 95% de transparência no fundo da plataforma
          (OficIA e área logada); vitrine pública fica limpa. */}
      {(hostView === 'oficia' || activeView === 'diagnostico') && <HenizaConnectedBackground />}

      {/* GLOBAL TOAST NOTIFICATION */}
      {successToast && (
        <div id="success-toast" className="fixed bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 max-w-md animate-slideUp bg-tech-cartao border border-tech-destaque/40 text-tech-texto rounded-xl shadow-2xl p-4 flex items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-tech-destaque shrink-0 animate-pulse" />
            <p className="text-xs font-semibold">{successToast}</p>
          </div>
          <button onClick={() => setSuccessToast(null)} className="ml-4 text-xs text-tech-destaque hover:underline cursor-pointer font-bold">
            OK
          </button>
        </div>
      )}

      {/* =========================================================================
          CLEAN SLIM HEADER (WITHOUT CLUTTER OR REDUNDANT BARS) — TOTALMENTE RESPONSIVO
          ========================================================================= */}
      <header className="bg-tech-cartao text-tech-texto border-b border-tech-borda print:hidden sticky top-0 z-30 shadow-xl">
        {/* Cyber Green & Titanium Accent Line */}
        <div className="h-1 bg-gradient-to-r from-tech-destaque via-slate-300 to-tech-destaque w-full shadow-[0_0_12px_#00FF66]" />
        
        <div className="w-full max-w-6xl mx-auto px-2.5 sm:px-4 md:px-6 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 sm:gap-4">
          
          {/* Official HENIZA TECH Brand & Product Indicator */}
          <div
            onClick={handleLogoClick}
            onPointerDown={startLogoLongPress}
            onPointerUp={cancelLogoLongPress}
            onPointerLeave={cancelLogoLongPress}
            onPointerCancel={cancelLogoLongPress}
            onContextMenu={(event) => { if (inOficiaContext) event.preventDefault(); }}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer hover:opacity-95 transition min-w-0 select-none [-webkit-touch-callout:none]"
            title={cleanMode ? undefined : 'Clique para ir à Tela Inicial'}
          >
            <div className="relative shrink-0">
              <div className="block sm:hidden">
                <HenizaEmblem size={28} />
              </div>
              <div className="hidden sm:block">
                <HenizaEmblem size={36} />
              </div>
              <div className="absolute inset-0 bg-tech-destaque/25 blur-lg rounded-full -z-10" />
            </div>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div>
                  <HenizaWordmark size="sm" />
                </div>
                <span className="text-[9px] sm:text-[10px] font-black tracking-widest text-tech-destaque uppercase bg-tech-destaque/15 px-1.5 py-0.5 rounded border border-tech-destaque/30 shadow-[0_0_8px_rgba(0,255,102,0.2)]">
                  {hostView === 'holding' ? 'HOLDING' : hostView === 'oficia' ? 'OFICIA' : hostView === 'sante' ? 'SANTÉ' : hostView.toUpperCase()}
                </span>
                {hostView !== 'holding' && (
                  <span className="text-[9px] text-tech-secundario font-semibold font-mono hidden lg:inline">
                    HENIZA HOLDING
                  </span>
                )}
              </div>
              <p className="text-[8px] tracking-[0.12em] text-slate-400 uppercase font-mono font-medium hidden xl:inline mt-0.5">
                TECNOLOGIA QUE CONECTA. SOLUÇÕES QUE TRANSFORMAM.
              </p>
            </div>
          </div>

          {/* Quick Settings: Início return button, User Auth Chip, Online/Offline toggle & Language */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-2 justify-end ml-auto min-w-0 max-w-full">
            {!cleanMode && activeView !== 'home' && (
              <button
                onClick={() => goHome()}
                className="text-xs font-mono font-bold text-slate-300 hover:text-tech-destaque bg-tech-fundo px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg border border-tech-borda hover:border-tech-destaque/40 transition flex items-center gap-1 cursor-pointer shadow-sm shrink-0"
                title="Voltar ao Início"
              >
                <Home className="w-3.5 h-3.5 text-tech-destaque" />
                <span className="hidden sm:inline">Início</span>
              </button>
            )}

            {/* User Authentication Status, Admin Panel, or Login Trigger */}
            {authUser ? (
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                {/* Admin Management Button (Visible when logged in as Admin) */}
                {/* Pedidos legados: só plataforma HENIZA (ou admin pré-multi-oficina, sem workshopId) */}
                {!cleanMode && (authUser.platformAdmin || (authUser.isAdmin && !authUser.workshopId)) && (
                  <button
                    onClick={() => setIsAdminModalOpen(true)}
                    className="relative text-[10px] font-mono font-bold text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer shadow-[0_0_10px_rgba(245,158,11,0.2)] shrink-0"
                    title="Abrir Painel de Autorizações e Pedidos de Acesso"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="hidden md:inline">Painel Admin</span>
                    {pendingRequestsCount > 0 ? (
                      <span className="bg-amber-400 text-black px-1.5 py-0.2 rounded-full text-[9px] font-black animate-pulse shadow-[0_0_8px_#F59E0B]">
                        {pendingRequestsCount}<span className="hidden lg:inline"> pendente{pendingRequestsCount > 1 ? 's' : ''}</span>
                      </span>
                    ) : (
                      <span className="text-slate-400 text-[9px] hidden sm:inline">0</span>
                    )}
                  </button>
                )}

                <div className="flex items-center gap-1 bg-tech-fundo px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg border border-tech-borda shadow-sm shrink-0">
                  {!cleanMode && (<>
                  <span className={`w-2 h-2 rounded-full inline-block ${authUser.isAdmin ? 'bg-amber-400 shadow-[0_0_6px_#F59E0B]' : 'bg-tech-destaque shadow-[0_0_6px_#00FF66]'} animate-pulse shrink-0`} />
                  <span className="text-[10px] font-mono text-slate-200 font-bold max-w-[56px] sm:max-w-[110px] md:max-w-[130px] truncate" title={`${authUser.name} (${authUser.role})${authUser.workshopName ? ` · ${authUser.workshopName}` : ''}`}>
                    {authUser.name}
                  </span>
                  </>)}
                  <button
                    onClick={handleLogout}
                    className="text-slate-400 hover:text-red-400 ml-0.5 p-0.5 rounded cursor-pointer transition shrink-0"
                    title="Sair / Encerrar sessão"
                  >
                    <span className="flex items-center gap-1 text-[10px] font-mono font-bold">
                      <LogOut className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      {cleanMode && <span>Sair</span>}
                    </span>
                  </button>
                </div>
              </div>
            ) : isOficiaSurface ? (
              <button
                onClick={() => {
                  setPendingIntent({ view: 'diagnostico', module: activeModule });
                  openAuthModal();
                }}
                className="text-[10px] font-mono font-bold text-tech-destaque bg-tech-destaque/15 hover:bg-tech-destaque hover:text-tech-fundo px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg border border-tech-destaque/40 transition flex items-center gap-1 cursor-pointer shadow-[0_0_10px_rgba(0,255,102,0.15)] shrink-0"
                title="Entrar na OficIA com o login da sua oficina"
              >
                <LogIn className="w-3 h-3" />
                <span>Entrar<span className="hidden md:inline"> na OficIA</span></span>
              </button>
            ) : (
              <a
                href="https://oficia.heniza.com"
                className="text-[10px] font-mono font-bold text-tech-destaque bg-tech-destaque/15 hover:bg-tech-destaque hover:text-tech-fundo px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg border border-tech-destaque/40 transition flex items-center gap-1 cursor-pointer shadow-[0_0_10px_rgba(0,255,102,0.15)] shrink-0"
                title="O login da oficina fica na OficIA (oficia.heniza.com)"
              >
                <LogIn className="w-3 h-3" />
                <span>Entrar<span className="hidden md:inline"> na OficIA</span></span>
              </a>
            )}

            {/* Atalho da OficIA no celular: só na Tech/OficIA, não nas vitrines */}
            {!cleanMode && isOficiaSurface && (<button
              onClick={() => setIsInstallModalOpen(true)}
              className="hidden min-[480px]:flex text-[10px] font-mono font-bold text-slate-300 hover:text-tech-destaque bg-tech-fundo hover:bg-tech-cartao px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg border border-tech-borda hover:border-tech-destaque/40 transition items-center gap-1 cursor-pointer shadow-sm shrink-0"
              title="Criar atalho da OficIA na tela inicial do celular (QR Code e guia)"
            >
              <Smartphone className="w-3.5 h-3.5 text-tech-destaque shrink-0" />
              <span className="hidden sm:inline">Instalar OficIA</span>
              <span className="hidden xl:inline">no celular</span>
            </button>)}

            {/* Estado real da conexão (selo, não botão: nada de simular) */}
            {!cleanMode && (<span
              role="status"
              className={`hidden min-[480px]:flex text-[10px] font-black px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg border items-center gap-1 shrink-0 ${
                isOffline
                  ? 'bg-tech-alerta/15 text-tech-alerta border-tech-alerta/35'
                  : 'bg-tech-sucesso/15 text-tech-sucesso border-tech-sucesso/35 shadow-[0_0_10px_rgba(0,255,102,0.15)]'
              }`}
              title={isOffline ? 'Este aparelho está sem conexão agora' : 'Este aparelho está conectado'}
            >
              {isOffline ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
              <span className="hidden sm:inline">{isOffline ? 'Sem conexão' : 'Online'}</span>
            </span>)}

            {/* Idiomas */}
            {!cleanMode && (<div className="flex items-center gap-0.5 sm:gap-1 text-[9px] sm:text-[10px] text-tech-secundario font-bold bg-tech-fundo p-0.5 sm:p-1 rounded-lg border border-tech-borda shrink-0">
              <Languages className="w-3 h-3 text-tech-destaque mr-0.5 hidden md:inline" />
              {(['pt', 'en', 'es'] as const).map(l => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={lang === l}
                  aria-label={l === 'pt' ? 'Português' : l === 'en' ? 'English' : 'Español'}
                  onClick={() => setLang(l)}
                  className={`px-1 sm:px-1.5 py-0.5 rounded cursor-pointer uppercase ${
                    lang === l ? 'bg-tech-destaque text-tech-fundo font-black shadow-[0_0_6px_#00FF66]' : 'hover:text-tech-texto'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>)}
          </div>

        </div>

        {/* Barra de Navegação Rápida entre Módulos quando fora da Home */}
        {!cleanMode && activeView !== 'home' && (
          <div className="bg-tech-fundo/90 border-t border-tech-borda/70 px-3 sm:px-4 md:px-6 py-1.5">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-full no-scrollbar shrink-0">
                <button
                  onClick={() => goHome()}
                  className="font-mono text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Home className="w-3 h-3 text-tech-destaque" /> Início
                </button>
                <span className="text-slate-600">/</span>
                <span className="font-bold text-tech-destaque font-mono text-[11px] uppercase truncate">
                  {activeView === 'diagnostico' && 'Diagnóstico Automotivo'}
                  {activeView === 'instrucoes' && 'Instruções de Uso'}
                </span>
              </div>

              {/* Botões de navegação rápida entre as páginas */}
              <div className="flex items-center gap-1 sm:gap-1.5 self-stretch sm:self-auto overflow-x-auto pb-0.5 sm:pb-0 max-w-full no-scrollbar">
                <button
                  onClick={() => handleNavigate('diagnostico')}
                  className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold cursor-pointer transition whitespace-nowrap ${
                    activeView === 'diagnostico' 
                      ? 'bg-tech-destaque text-tech-fundo shadow-[0_0_8px_rgba(0,255,102,0.25)]' 
                      : 'text-slate-400 hover:text-white bg-tech-cartao border border-tech-borda'
                  }`}
                >
                  Diagnóstico
                </button>
                <button
                  onClick={() => handleNavigate('instrucoes')}
                  className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold cursor-pointer transition whitespace-nowrap ${
                    activeView === 'instrucoes' 
                      ? 'bg-cyan-400 text-tech-fundo shadow-[0_0_8px_rgba(6,182,212,0.25)]' 
                      : 'text-slate-400 hover:text-white bg-tech-cartao border border-tech-borda'
                  }`}
                >
                  Instruções
                </button>
                {/* Ser Parceiro escondido (regra 2026-12-22): formulário não enviava nada. Cadastro real é o teste grátis. */}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* =========================================================================
          MAIN APPLICATION VIEW — RENDERIZA CONFORME activeView
          ========================================================================= */}
      <main className="w-full max-w-6xl mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 print:p-0">
        {activeView === 'home' && hostView === 'holding' && <HoldingHome />}
        {activeView === 'home' && (hostView === 'cult' || hostView === 'art' || hostView === 'sante') && (
          <DaughterPage id={hostView} />
        )}
        {activeView === 'home' && hostView === 'tech' && (
          <TechHome
            onEnterProduct={enterProduct}
            onNavigate={handleNavigate}
            isLoggedIn={!!authUser}
            onOpenInstallModal={() => setIsInstallModalOpen(true)}
          />
        )}

        {(activeView === 'diagnostico' || (hostView === 'oficia' && activeView === 'home')) && (
          !authUser ? (
            <div className="bg-tech-cartao border-2 border-tech-destaque/40 rounded-2xl p-8 text-center max-w-lg mx-auto shadow-2xl space-y-4 animate-fadeIn my-12">
              <div className="w-14 h-14 rounded-2xl bg-tech-destaque/15 border border-tech-destaque/40 flex items-center justify-center text-tech-destaque mx-auto shadow-[0_0_20px_rgba(0,255,102,0.25)]">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-black text-white font-display">
                {MODULE_LABELS[activeModule]} — produto HENIZA TECH
              </h3>
              <p className="text-sm text-slate-300 font-medium leading-relaxed">
                Recepção, Oficina e Financeiro da sua oficina, cada setor com seu login e seu
                agente especialista. Entre com o usuário da sua oficina ou comece o teste
                grátis de 7 dias, sem cartão.
              </p>
              <div className="flex flex-col gap-3 justify-center pt-2">
                <button
                  onClick={() => {
                    setPendingIntent({ view: 'diagnostico', module: activeModule });
                    openAuthModal('login');
                  }}
                  className="min-h-[52px] px-5 py-3.5 bg-tech-destaque hover:bg-tech-destaque/90 text-tech-fundo font-black text-sm uppercase tracking-wider rounded-xl transition shadow-[0_0_15px_rgba(0,255,102,0.3)] cursor-pointer"
                >
                  Entrar na minha oficina
                </button>
                <button
                  onClick={() => {
                    setPendingIntent({ view: 'diagnostico', module: activeModule });
                    openAuthModal('register');
                  }}
                  className="min-h-[52px] px-5 py-3.5 border-2 border-tech-destaque/50 text-tech-destaque hover:bg-tech-destaque/10 font-black text-sm uppercase tracking-wider rounded-xl transition cursor-pointer"
                >
                  Cadastrar minha oficina
                </button>
                {hostView !== 'oficia' && (
                  <button
                    onClick={() => goHome()}
                    className="px-4 py-2.5 bg-tech-fundo text-slate-300 hover:text-white text-xs rounded-xl border border-tech-borda cursor-pointer"
                  >
                    Voltar à Tela Inicial
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {!cleanMode && (<div className="flex items-center justify-between pb-3 border-b border-tech-borda">
                <button
                  onClick={() => goHome()}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-mono font-bold text-slate-300 hover:text-tech-destaque transition cursor-pointer bg-tech-cartao px-3 py-1.5 rounded-lg border border-tech-borda hover:border-tech-destaque/40"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Voltar à Tela Inicial</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleNavigate('instrucoes')}
                    className="text-xs font-mono text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Dúvidas?</span> Ver Instruções
                  </button>
                </div>
              </div>)}

              {isManager && !fullInterface && activeModule === 'oficia' && currentScreen !== 'home' && (
                <button
                  type="button"
                  onClick={() => setOficiaScreen('home')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-tech-borda bg-tech-cartao px-4 py-2 text-sm font-black text-slate-200 hover:border-tech-destaque/50"
                >
                  <ArrowLeft className="h-4 w-4 text-tech-destaque" /> Setores
                </button>
              )}
              {isManager && !fullInterface && activeModule === 'oficia' && (
                <div className={currentScreen === 'home' ? '' : 'hidden'}>
                  <OficIAHome
                    workshopName={authUser.workshopName || authUser.workshop}
                    userName={authUser.name}
                    onOpen={(screen) => { setOficiaScreen(screen); window.scrollTo({ top: 0 }); }}
                    onBackToTech={hostView === 'tech' ? goHome : undefined}
                  />
                </div>
              )}
              {(sectorScreen === 'recepcao' || (isManager && !fullInterface && activeModule === 'oficia')) && (
                <div className={currentScreen === 'recepcao' ? '' : 'hidden'}>
                  <ReceptionScreen setSuccessToast={setSuccessToast} />
                </div>
              )}
              {(sectorScreen === 'financeiro' || (isManager && !fullInterface && activeModule === 'oficia')) && (
                <div className={currentScreen === 'financeiro' ? '' : 'hidden'}>
                  <FinanceiroScreen setSuccessToast={setSuccessToast} />
                </div>
              )}
              {isManager && !fullInterface && activeModule === 'oficia' && currentScreen === 'equipe' && (
                <EquipeScreen setSuccessToast={setSuccessToast} />
              )}
              {isManager && !fullInterface && activeModule === 'oficia' && (
                <div className={currentScreen === 'gestao' ? '' : 'hidden'}>
                  <GestaoScreen
                    setSuccessToast={setSuccessToast}
                    workshopName={authUser.workshopName || authUser.workshop}
                  />
                </div>
              )}
              {!fullInterface && activeModule === 'oficia' && currentScreen !== 'home' && (
                <OficIAAssistant
                  sector={authUser.sector || 'gestor'}
                  viewSector={currentScreen}
                  platformAdmin={authUser.platformAdmin}
                  onGoSector={(sector) => setOficiaScreen(sector as OficiaScreen)}
                />
              )}
              {(fullInterface || currentScreen === 'oficina' || activeModule !== 'oficia') && (
              <Suspense fallback={<LoadingFallback />}><OficIAWorkspace
                activeTab={activeModule}
                onTabChange={handleModuleChange}
                lang={lang}
                isOffline={isOffline}
                setSuccessToast={setSuccessToast}
                inventory={inventory}
                setInventory={setInventory}
                maintenanceHistory={maintenanceHistory}
                setMaintenanceHistory={setMaintenanceHistory}
                mobileBudgets={mobileBudgets}
                setMobileBudgets={setMobileBudgets}
                agendaEvents={agendaEvents}
                setAgendaEvents={setAgendaEvents}
                saveToStorage={saveToStorage}
                authSector={authUser.sector}
                authIsAdmin={authUser.isAdmin}
                workshopName={authUser.workshopName || authUser.workshop}
                platformAdmin={authUser.platformAdmin}
                isWorkshopManager={
                  !authUser.platformAdmin &&
                  (authUser.sector === 'gestor' || Boolean(authUser.isAdmin))
                }
                onWorkshopUpdated={handleWorkshopUpdated}
                mechanicMode={mechanicMode}
              /></Suspense>
              )}
            </div>
          )
        )}

        {activeView === 'instrucoes' && (
          !authUser ? (
            <div className="bg-tech-cartao border-2 border-cyan-500/40 rounded-2xl p-8 text-center max-w-lg mx-auto shadow-2xl space-y-4 animate-fadeIn my-12">
              <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-400 mx-auto shadow-[0_0_20px_rgba(6,182,212,0.25)]">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-black text-white font-display">Acesso Restrito às Instruções</h3>
              <p className="text-xs text-slate-300 font-medium leading-relaxed">
                O manual operacional e as orientações técnicas são exclusivos para operadores e oficinas credenciadas. Faça login para continuar.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <button
                  onClick={() => {
                    setPendingIntent({ view: 'instrucoes' });
                    openAuthModal();
                  }}
                  className="px-5 py-2.5 bg-cyan-400 hover:bg-cyan-300 text-tech-fundo font-black font-mono text-xs uppercase tracking-wider rounded-xl transition shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer"
                >
                  Fazer Login Agora
                </button>
                <button
                  onClick={() => goHome()}
                  className="px-4 py-2.5 bg-tech-fundo text-slate-300 hover:text-white font-mono text-xs rounded-xl border border-tech-borda cursor-pointer"
                >
                  Voltar à Tela Inicial
                </button>
              </div>
            </div>
          ) : (
            <HenizaInstrucoes 
              onBack={() => goHome()} 
              onGoToDiagnostico={() => handleNavigate('diagnostico')} 
            />
          )
        )}

      </main>

      {/* MODAL DE AUTENTICAÇÃO DO OFICIA */}
      <HenizaAuthModal
        initialTab={authModalTab}
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingIntent(null);
        }}
        onSuccess={handleLoginSuccess}
        targetViewName={
          pendingIntent?.view === 'instrucoes'
            ? 'Instruções de Uso'
            : pendingIntent?.module
              ? MODULE_LABELS[pendingIntent.module]
              : 'Diagnóstico Automotivo'
        }
      />

      {/* MODAL DE GESTÃO E AUTORIZAÇÕES DO ADMINISTRADOR */}
      <AdminAccessModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onStatusChange={() => setPendingRequestsCount(getPendingCount())}
      />

      {/* MODAL DE INSTRUÇÕES DE INSTALAÇÃO NO SMARTPHONE (PWA / QR CODE) */}
      <InstallMobileModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* PRINT-ONLY TECHNICAL REPORT VIEW WITH HENIZA TIMBRE */}
      <section className="hidden print:block p-8 bg-white text-black font-sans max-w-4xl mx-auto">
        <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-start">
          <div>
            <div className="text-xl font-black tracking-widest uppercase">
              HENIZA TECH <span className="text-xs font-normal font-mono">(Holding HENIZA)</span>
            </div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-gray-600">
              TECNOLOGIA QUE CONECTA. SOLUÇÕES QUE TRANSFORMAM.
            </div>
            <h1 className="text-lg font-black uppercase tracking-tight mt-2 text-black">
              OficIA™ — Laudo Técnico Automotivo
            </h1>
            <p className="text-xs text-gray-700">Diagnóstico Assistido por IA & Manuais Mundiais de Serviço</p>
          </div>
          <div className="text-right text-xs">
            <span className="font-bold">Data de Emissão:</span> {new Date().toLocaleDateString('pt-BR')}
            <div className="text-[10px] text-gray-600 mt-1 font-mono">Autenticação: OFICIA-{Date.now().toString().slice(-6)}</div>
          </div>
        </div>
        <p className="text-xs text-gray-600">Laudo técnico gerado pela oficina, com prova registrada (medição, foto ou teste).</p>
      </section>

      {/* OFFICIAL HENIZA FOOTER */}
      {!cleanMode && (<footer className="bg-tech-cartao text-tech-secundario text-[11px] py-6 border-t border-tech-borda print:hidden mt-12">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HenizaEmblem size={28} />
            <div>
              <div className="flex items-center gap-1.5">
                <HenizaWordmark size="sm" />
                <span className="text-[9px] font-bold text-tech-destaque bg-tech-destaque/10 px-1.5 py-0.5 rounded border border-tech-destaque/30">
                  {hostView === 'holding' ? 'HOLDING' : hostView === 'oficia' ? 'OFICIA' : hostView === 'sante' ? 'SANTÉ' : hostView.toUpperCase()}
                </span>
                {hostView !== 'holding' && (
                  <span className="text-[9px] text-slate-400 font-mono">
                    • HENIZA Holding
                  </span>
                )}
              </div>
              <p className="text-[9px] text-slate-400 font-mono tracking-wider uppercase mt-0.5">
                TECNOLOGIA QUE CONECTA. SOLUÇÕES QUE TRANSFORMAM.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 text-center md:text-right">
            <span className="font-mono text-xs inline-flex items-center gap-2 flex-wrap justify-center">
              <span>HENIZA Holding</span>
              {HENIZA_DAUGHTERS.map((daughter) => (
                <a key={daughter.id} href={daughter.url} className="font-bold hover:underline" style={{ color: daughter.color }}>
                  {daughter.label}
                </a>
              ))}
            </span>
            <a
              href={`mailto:${hostView === 'holding' || hostView === 'sante' ? 'contato@heniza.com' : hostView === 'tech' || hostView === 'oficia' ? 'tech@heniza.com' : `${hostView}@heniza.com`}`}
              className="text-tech-destaque font-mono font-bold hover:underline transition flex items-center gap-1"
            >
              {hostView === 'holding' || hostView === 'sante' ? 'contato@heniza.com' : hostView === 'tech' || hostView === 'oficia' ? 'tech@heniza.com' : `${hostView}@heniza.com`}
            </a>
            <span className="inline-flex items-center gap-3 font-mono text-xs">
              <a href="https://x.com/henizaholding" target="_blank" rel="noopener noreferrer" className="font-bold hover:underline">X @henizaholding</a>
              <a href="https://www.instagram.com/heniza_holding/" target="_blank" rel="noopener noreferrer" className="font-bold hover:underline">Instagram @heniza_holding</a>
              <a href="https://facebook.com/61594076441522" target="_blank" rel="noopener noreferrer" className="font-bold hover:underline">Facebook Heniza Holding</a>
              <a href="https://www.tiktok.com/@user4720623505784" target="_blank" rel="noopener noreferrer" className="font-bold hover:underline">TikTok HENIZA</a>
              <a href="https://www.heniza.com/privacidade.html" className="hover:underline">Privacidade</a>
              <a href="https://www.heniza.com/termos.html" className="hover:underline">Termos</a>
            </span>
          </div>
        </div>
      </footer>)}

    </div>
  );
}
