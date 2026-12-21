import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';

type PublicService = {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number;
};

type PublicProfessional = { id: string; name: string; description: string | null };
type PublicProfile = {
  name: string;
  slug: string;
  timezone: string;
  phone: string | null;
  address: string | null;
  description: string | null;
  deposit: { mode: 'none' | 'fixed' | 'percentage' | 'full'; value: number };
  services: PublicService[];
  professionals: PublicProfessional[];
};

function dateInTimezone(timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function localToday() {
  return dateInTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo');
}

function resolveSlug() {
  const pathMatch = window.location.pathname.match(/^\/agendamento\/([a-z0-9-]+)/i);
  if (pathMatch?.[1]) return pathMatch[1].toLowerCase();

  const querySlug = new URLSearchParams(window.location.search).get('slug');
  if (querySlug) return querySlug.trim().toLowerCase();

  const hostParts = window.location.hostname.split('.');
  if (hostParts.length > 2 && !['www', 'sante'].includes(hostParts[0])) {
    return hostParts[0].toLowerCase();
  }
  return '';
}

function money(cents: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

export default function PublicBooking() {
  const slug = useMemo(resolveSlug, []);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [serviceId, setServiceId] = useState('');
  const [professionalId, setProfessionalId] = useState('');
  const [date, setDate] = useState(localToday);
  const [slots, setSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!slug) {
      setLoadingProfile(false);
      return;
    }

    const controller = new AbortController();
    fetch(`/api/public/establishments/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Não encontramos a página deste estabelecimento.');
        return response.json() as Promise<PublicProfile>;
      })
      .then((data) => {
        setProfile(data);
        setDate(dateInTimezone(data.timezone || 'America/Sao_Paulo'));
        setServiceId(data.services[0]?.id || '');
        setProfessionalId(data.professionals[0]?.id || '');
      })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== 'AbortError') {
          setError(reason.message || 'Não foi possível carregar os dados.');
        }
      })
      .finally(() => setLoadingProfile(false));

    return () => controller.abort();
  }, [slug]);

  useEffect(() => {
    if (!profile || !serviceId || !professionalId || !date) {
      setSlots([]);
      setSelectedSlot('');
      return;
    }

    const controller = new AbortController();
    setLoadingSlots(true);
    setError('');
    setSelectedSlot('');
    const params = new URLSearchParams({ slug, serviceId, professionalId, date });
    fetch(`/api/public/availability?${params.toString()}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Não foi possível consultar os horários.');
        return response.json() as Promise<{ slots: string[] }>;
      })
      .then((data) => setSlots(data.slots || []))
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== 'AbortError') setError(reason.message);
      })
      .finally(() => setLoadingSlots(false));

    return () => controller.abort();
  }, [profile, slug, serviceId, professionalId, date, availabilityRefresh]);

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSlot) {
      setError('Escolha um horário disponível.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/public/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          serviceId,
          professionalId,
          startsAt: selectedSlot,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          website,
        }),
      });
      const result = await response.json() as { appointmentId?: string; status?: string; error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível concluir o agendamento.');

      setSuccess(result.status === 'confirmed'
        ? 'Agendamento confirmado. Você já pode fechar esta página.'
        : 'Solicitação registrada. O pagamento online ainda não está habilitado; aguarde o contato do estabelecimento para confirmar o horário.');
      setSelectedSlot('');
      setName('');
      setPhone('');
      setEmail('');
      setWebsite('');
      setAvailabilityRefresh((value) => value + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível concluir o agendamento.');
    } finally {
      setSubmitting(false);
    }
  }

  const selectedService = profile?.services.find((item) => item.id === serviceId);
  const selectedProfessional = profile?.professionals.find((item) => item.id === professionalId);
  const deposit = profile?.deposit;
  const depositLabel = !deposit || deposit.mode === 'none'
    ? 'Sem adiantamento'
    : deposit.mode === 'fixed'
      ? money(deposit.value)
      : deposit.mode === 'percentage'
        ? `${deposit.value}% do serviço`
        : 'Pagamento integral antecipado';
  const dateLabel = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long',
    timeZone: profile?.timezone || 'America/Sao_Paulo',
  }).format(new Date(`${date}T12:00:00`));

  if (loadingProfile) {
    return <main className="public-shell"><p className="public-state">Carregando agendamento…</p></main>;
  }

  if (!slug) {
    return (
      <main className="public-shell">
        <PublicBrand />
        <section className="public-card">
          <p className="eyebrow">SANTÉ · AGENDAMENTO ONLINE</p>
          <h1>Seu horário, sem complicação.</h1>
          <p>Use o link de agendamento enviado pelo estabelecimento para escolher o serviço e o melhor horário.</p>
        </section>
      </main>
    );
  }

  if (!profile) {
    return <main className="public-shell"><PublicBrand /><p className="public-state">{error || 'Página de agendamento indisponível.'}</p></main>;
  }

  return (
    <main className="public-shell">
      <PublicBrand />
      <section className="public-card">
        <p className="eyebrow">AGENDAMENTO ONLINE</p>
        <h1>{profile.name}</h1>
        {profile.description && <p className="public-description">{profile.description}</p>}
        {profile.address && <p className="public-meta">{profile.address}</p>}
        {profile.phone && <p className="public-meta">{profile.phone}</p>}
      </section>

      <form className="public-card public-form" onSubmit={submitBooking}>
        <h2>Escolha seu atendimento</h2>
        <label>Serviço
          <select value={serviceId} onChange={(event) => setServiceId(event.target.value)} required>
            {profile.services.map((service) => (
              <option key={service.id} value={service.id}>
                {service.name} · {service.durationMinutes} min · {money(service.priceCents)}
              </option>
            ))}
          </select>
        </label>
        <label>Profissional
          <select value={professionalId} onChange={(event) => setProfessionalId(event.target.value)} required>
            {profile.professionals.map((professional) => (
              <option key={professional.id} value={professional.id}>{professional.name}{professional.description ? ` · ${professional.description}` : ''}</option>
            ))}
          </select>
        </label>
        <label>Data
          <input type="date" value={date} min={profile ? dateInTimezone(profile.timezone) : localToday()} onChange={(event) => setDate(event.target.value)} required />
        </label>

        <div className="slot-heading">
          <div><span className="field-label">Horários disponíveis</span><strong>{dateLabel}</strong></div>
          {loadingSlots && <span className="public-meta">Buscando…</span>}
        </div>
        {slots.length > 0 ? (
          <div className="slot-grid">
            {slots.map((slot) => (
              <button
                className={selectedSlot === slot ? 'slot-button selected' : 'slot-button'}
                type="button"
                key={slot}
                onClick={() => setSelectedSlot(slot)}
              >
                {new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: profile.timezone }).format(new Date(slot))}
              </button>
            ))}
          </div>
        ) : (
          <p className="empty-slots">{loadingSlots ? 'Consultando disponibilidade…' : 'Não há horários livres nesta data. Escolha outro dia.'}</p>
        )}

        <div className="public-divider" />
        <h2>Seus dados</h2>
        <label>Nome completo
          <input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" minLength={2} maxLength={120} required placeholder="Como podemos chamar você?" />
        </label>
        <label>WhatsApp / telefone
          <input value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" inputMode="tel" required placeholder="(00) 00000-0000" />
        </label>
        <label>E-mail <span className="optional-label">opcional</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="voce@email.com" />
        </label>
        <label className="honeypot" aria-hidden="true">Site
          <input name="website" value={website} onChange={(event) => setWebsite(event.target.value)} tabIndex={-1} autoComplete="off" />
        </label>

        {selectedService && selectedProfessional && selectedSlot && (
          <div className="booking-summary">
            <strong>Resumo</strong>
            <span>{selectedService.name} com {selectedProfessional.name}</span>
            <span>{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: profile.timezone }).format(new Date(selectedSlot))}</span>
            <b>{money(selectedService.priceCents)}</b>
            <span>Adiantamento: {depositLabel}</span>
          </div>
        )}
        {error && <p className="public-error" role="alert">{error}</p>}
        {success && <p className="public-success" role="status">{success}</p>}
        <button className="primary-button full" type="submit" disabled={submitting || !selectedSlot || !profile.services.length || !profile.professionals.length}>
          {submitting ? 'Enviando…' : 'Solicitar agendamento'}
        </button>
        <p className="public-footnote">Seus dados serão usados apenas para organizar este atendimento.</p>
      </form>
      <footer>Agendamento simples com SANTÉ · HENIZA</footer>
    </main>
  );
}

function PublicBrand() {
  return (
    <header className="public-topbar">
      <span className="brand-mark">S</span>
      <span>SANTÉ<small>TECNOLOGIA EM PROL DA SAÚDE</small></span>
    </header>
  );
}
