import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import PublicBooking from './PublicBooking';
import { authClient } from './auth-client';

type Establishment = { id: string; name: string; slug: string; role: string };
type Service = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
  active: boolean;
};
type Appointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  client: string;
  phone: string | null;
  service: string;
  priceCents: number;
  professional: string;
};
type Dashboard = {
  establishments: Establishment[];
  selectedEstablishment: {
    id: string;
    name: string;
    slug: string;
    timezone: string;
    phone: string | null;
    address: string | null;
    description: string | null;
  } | null;
  appointments: Appointment[];
  services: Service[];
  professionals: { id: string; name: string; active: boolean }[];
};

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function slugify(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64);
}

function money(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function timeLabel(value: string, timezone: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit', minute: '2-digit', timeZone: timezone,
  }).format(new Date(value));
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long',
  }).format(new Date(`${value}T12:00:00`));
}

export default function App() {
  const isPublicBooking = window.location.pathname.startsWith('/agendamento');
  const { data: session, isPending: authPending } = authClient.useSession();
  const [signupEnabled, setSignupEnabled] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [date, setDate] = useState(localToday());
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState<'agenda' | 'servicos'>('agenda');
  const [establishmentName, setEstablishmentName] = useState('');
  const [establishmentSlug, setEstablishmentSlug] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [serviceDuration, setServiceDuration] = useState('30');
  const [servicePrice, setServicePrice] = useState('');

  useEffect(() => {
    if (isPublicBooking) return;
    fetch('/api/public/config')
      .then((response) => response.ok ? response.json() : { signupEnabled: false })
      .then((config: { signupEnabled?: boolean }) => setSignupEnabled(config.signupEnabled === true))
      .catch(() => setSignupEnabled(false));
  }, [isPublicBooking]);

  useEffect(() => {
    if (isPublicBooking) return;
    if (!session?.user) {
      setDashboard(null);
      return;
    }

    const controller = new AbortController();
    setLoadingDashboard(true);
    setError('');
    fetch(`/api/dashboard?date=${encodeURIComponent(date)}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(response.status === 401 ? 'Sua sessão expirou. Entre novamente.' : 'Não foi possível carregar a agenda.');
        return response.json() as Promise<Dashboard>;
      })
      .then(setDashboard)
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== 'AbortError') setError(reason.message);
      })
      .finally(() => setLoadingDashboard(false));

    return () => controller.abort();
  }, [isPublicBooking, session?.user?.id, date]);

  if (isPublicBooking) return <PublicBooking />;

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (isSignup) {
        const result = await authClient.signUp.email({
          name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          callbackURL: window.location.origin,
        });
        if (result.error) throw new Error(result.error.message || 'Não foi possível criar a conta.');
        setNotice('Conta criada. Confira seu e-mail para confirmar o endereço antes de entrar.');
        setIsSignup(false);
      } else {
        const result = await authClient.signIn.email({
          email: email.trim().toLowerCase(),
          password,
        });
        if (result.error) throw new Error(result.error.message || 'E-mail ou senha não conferem.');
      }
      setPassword('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível autenticar.');
    } finally {
      setBusy(false);
    }
  }

  async function createEstablishment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/establishments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: establishmentName.trim(), slug: establishmentSlug.trim() }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível cadastrar o estabelecimento.');
      setNotice('Estabelecimento criado. Agora cadastre os serviços e horários.');
      setEstablishmentName('');
      setEstablishmentSlug('');
      const refreshed = await fetch(`/api/dashboard?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
      if (refreshed.ok) setDashboard(await refreshed.json() as Dashboard);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível cadastrar o estabelecimento.');
    } finally {
      setBusy(false);
    }
  }

  async function createService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dashboard?.selectedEstablishment) return;
    const parsedPrice = Number(servicePrice.replace(',', '.'));
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('Informe um preço válido.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          establishmentId: dashboard.selectedEstablishment.id,
          name: serviceName.trim(),
          description: serviceDescription.trim(),
          durationMinutes: Number(serviceDuration),
          priceCents: Math.round(parsedPrice * 100),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível salvar o serviço.');
      setServiceName('');
      setServiceDescription('');
      setServiceDuration('30');
      setServicePrice('');
      setNotice('Serviço salvo.');
      const refreshed = await fetch(`/api/dashboard?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
      if (refreshed.ok) setDashboard(await refreshed.json() as Dashboard);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o serviço.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await authClient.signOut();
    setDashboard(null);
    setNotice('');
    setError('');
  }

  if (authPending) {
    return <main className="app-shell"><p className="public-state">Verificando acesso…</p></main>;
  }

  if (!session?.user) {
    return (
      <main className="app-shell auth-shell">
        <header className="topbar">
          <a className="brand" href="/" aria-label="SANTÉ início">
            <span className="brand-mark">S</span><span>SANTÉ<small>TECNOLOGIA EM PROL DA SAÚDE</small></span>
          </a>
        </header>
        <section className="auth-card">
          <p className="eyebrow">ÁREA DO PROFISSIONAL</p>
          <h1>{isSignup ? 'Crie seu acesso.' : 'Sua agenda começa aqui.'}</h1>
          <p>Entre para organizar seus atendimentos, serviços e horários em um só lugar.</p>
          <form className="booking-form" onSubmit={submitAuth}>
            {isSignup && <label>Seu nome<input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required minLength={2} maxLength={120} /></label>}
            <label>E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
            <label>Senha<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isSignup ? 'new-password' : 'current-password'} required minLength={12} maxLength={128} /></label>
            <button className="primary-button full" type="submit" disabled={busy}>
              {busy ? 'Aguarde…' : isSignup ? 'Criar conta' : 'Entrar'}
            </button>
          </form>
          {signupEnabled ? (
            <button className="text-button" type="button" onClick={() => { setIsSignup((value) => !value); setError(''); setNotice(''); }}>
              {isSignup ? 'Já tenho uma conta' : 'Criar minha conta'}
            </button>
          ) : (
            <p className="auth-hint">O cadastro de novos estabelecimentos será liberado após a configuração do serviço de e-mail.</p>
          )}
          {error && <p className="public-error" role="alert">{error}</p>}
          {notice && <p className="public-success" role="status">{notice}</p>}
        </section>
        <footer>Simples para você. Fácil para seu cliente.</footer>
      </main>
    );
  }

  if (loadingDashboard && !dashboard) {
    return <main className="app-shell"><p className="public-state">Carregando seu painel…</p></main>;
  }

  if (!dashboard?.selectedEstablishment) {
    return (
      <main className="app-shell auth-shell">
        <header className="topbar">
          <a className="brand" href="/"><span className="brand-mark">S</span><span>SANTÉ<small>TECNOLOGIA EM PROL DA SAÚDE</small></span></a>
          <button className="text-button" type="button" onClick={signOut}>Sair</button>
        </header>
        <section className="auth-card">
          <p className="eyebrow">PRIMEIRO ACESSO</p>
          <h1>Vamos configurar seu espaço.</h1>
          <p>Informe o nome do seu salão ou clínica e escolha o endereço da sua página de agendamento.</p>
          <form className="booking-form" onSubmit={createEstablishment}>
            <label>Nome do estabelecimento
              <input value={establishmentName} onChange={(event) => { setEstablishmentName(event.target.value); setEstablishmentSlug(slugify(event.target.value)); }} required minLength={2} maxLength={120} placeholder="Ex.: Studio Ana" />
            </label>
            <label>Endereço da página
              <div className="slug-input"><span> sante.heniza.com/ </span><input value={establishmentSlug} onChange={(event) => setEstablishmentSlug(slugify(event.target.value))} required maxLength={64} /></div>
            </label>
            <button className="primary-button full" type="submit" disabled={busy || !establishmentSlug}>
              {busy ? 'Salvando…' : 'Criar meu espaço'}
            </button>
          </form>
          {error && <p className="public-error" role="alert">{error}</p>}
          {notice && <p className="public-success" role="status">{notice}</p>}
        </section>
      </main>
    );
  }

  const establishment = dashboard.selectedEstablishment;
  const confirmed = dashboard.appointments.filter((item) => item.status === 'confirmed').length;
  const pending = dashboard.appointments.filter((item) => item.status === 'pending').length;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="SANTÉ início">
          <span className="brand-mark">S</span><span>SANTÉ<small>TECNOLOGIA EM PROL DA SAÚDE</small></span>
        </a>
        <button className="text-button" type="button" onClick={signOut}>Sair</button>
      </header>

      <section className="welcome">
        <p className="eyebrow">PAINEL DO ESTABELECIMENTO</p>
        <h1>{establishment.name}</h1>
        <p><a href={`/agendamento/${establishment.slug}`} target="_blank" rel="noreferrer">Ver página de agendamento ↗</a></p>
      </section>

      <nav className="tabs" aria-label="Navegação principal">
        <button className={tab === 'agenda' ? 'tab active' : 'tab'} onClick={() => setTab('agenda')}>Agenda</button>
        <button className={tab === 'servicos' ? 'tab active' : 'tab'} onClick={() => setTab('servicos')}>Serviços</button>
      </nav>

      <section className="content">
        {error && <p className="public-error" role="alert">{error}</p>}
        {notice && <p className="public-success" role="status">{notice}</p>}
        {tab === 'agenda' ? (
          <>
            <div className="section-heading">
              <div><p className="eyebrow">SEUS ATENDIMENTOS</p><h2>Agenda</h2></div>
              <input className="date-control" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </div>
            <p className="agenda-date">{dateLabel(date)}</p>
            <div className="summary-grid">
              <article className="summary-card"><span>Atendimentos</span><strong>{dashboard.appointments.length}</strong></article>
              <article className="summary-card"><span>Confirmados</span><strong>{confirmed}</strong></article>
              <article className="summary-card"><span>Aguardando</span><strong>{pending}</strong></article>
            </div>
            {loadingDashboard && <p className="demo-note">Atualizando agenda…</p>}
            <div className="appointment-list">
              {dashboard.appointments.map((item) => (
                <article className="appointment" key={item.id}>
                  <time>{timeLabel(item.startsAt, establishment.timezone)}</time>
                  <div className="appointment-main">
                    <strong>{item.client}</strong>
                    <span>{item.service} · {item.professional}</span>
                  </div>
                  <span className={item.status === 'confirmed' ? 'status confirmed' : 'status pending'}>
                    {item.status === 'confirmed' ? 'Confirmado' : item.status === 'pending' ? 'Aguardando' : item.status}
                  </span>
                </article>
              ))}
            </div>
            {dashboard.appointments.length === 0 && <p className="empty-slots">Nenhum atendimento nesta data.</p>}
          </>
        ) : (
          <>
            <div className="section-heading"><div><p className="eyebrow">SEU CATÁLOGO</p><h2>Serviços</h2></div></div>
            <form className="booking-form service-editor" onSubmit={createService}>
              <h3>Adicionar serviço</h3>
              <label>Nome<input value={serviceName} onChange={(event) => setServiceName(event.target.value)} required minLength={2} maxLength={100} placeholder="Ex.: Manicure" /></label>
              <label>Descrição <span className="optional-label">opcional</span><input value={serviceDescription} onChange={(event) => setServiceDescription(event.target.value)} maxLength={500} placeholder="O que está incluído?" /></label>
              <div className="form-two-columns">
                <label>Duração
                  <select value={serviceDuration} onChange={(event) => setServiceDuration(event.target.value)}>
                    {[15, 20, 30, 45, 60, 75, 90, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}
                  </select>
                </label>
                <label>Preço (R$)
                  <input inputMode="decimal" value={servicePrice} onChange={(event) => setServicePrice(event.target.value)} required placeholder="0,00" />
                </label>
              </div>
              <button className="primary-button full" type="submit" disabled={busy}>{busy ? 'Salvando…' : 'Salvar serviço'}</button>
            </form>
            <div className="service-list">
              {dashboard.services.map((item) => (
                <article className="service-card" key={item.id}>
                  <div><strong>{item.name}</strong><span>{item.durationMinutes} min{item.description ? ` · ${item.description}` : ''}</span></div>
                  <b>{money(item.priceCents)}</b>
                </article>
              ))}
            </div>
            {dashboard.services.length === 0 && <p className="empty-slots">Cadastre seu primeiro serviço para começar a receber agendamentos.</p>}
          </>
        )}
      </section>
      <footer>Simples para você. Fácil para seu cliente.</footer>
    </main>
  );
}
