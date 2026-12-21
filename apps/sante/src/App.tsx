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
type BusinessHour = { id: string; weekday: number; opensAt: string; closesAt: string };
type DayDraft = { enabled: boolean; opensAt: string; closesAt: string };
type BlockedPeriod = {
  id: string;
  professionalId: string | null;
  professionalName?: string | null;
  startsAt: string;
  endsAt: string;
  reason: string | null;
};
type ProfileDraft = {
  name: string;
  slug: string;
  phone: string;
  address: string;
  description: string;
  timezone: string;
  professionalName: string;
  professionalDescription: string;
};
type ProfileResponse = {
  establishment: { id: string; name: string; slug: string; phone: string | null; address: string | null; description: string | null; timezone: string };
  professionals: { id: string; name: string; description: string | null; active: boolean }[];
};
type ManagedProfessional = { id: string; name: string; description: string | null; active: boolean; serviceIds: string[] };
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

function emptyProfile(): ProfileDraft {
  return { name: '', slug: '', phone: '', address: '', description: '', timezone: 'America/Sao_Paulo', professionalName: '', professionalDescription: '' };
}

const WEEKDAYS = [
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
];

function emptyHours(): Record<number, DayDraft> {
  return Object.fromEntries(WEEKDAYS.map((day) => [
    day.value, { enabled: false, opensAt: '09:00', closesAt: '18:00' },
  ])) as Record<number, DayDraft>;
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function slugify(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64);
}

function localDateTimeToUtc(value: string, timeZone: string) {
  const [datePart, timePart] = value.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  let candidate = target;
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(candidate)).map((part) => [part.type, Number(part.value)]));
    const represented = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    candidate += target - represented;
  }
  return new Date(candidate).toISOString();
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
  if (window.location.pathname.startsWith('/agendamento')) return <PublicBooking />;
  return <DashboardApp />;
}

function DashboardApp() {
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
  const [tab, setTab] = useState<'agenda' | 'servicos' | 'equipe' | 'horarios' | 'perfil' | 'bloqueios'>('agenda');

  const [establishmentName, setEstablishmentName] = useState('');
  const [establishmentSlug, setEstablishmentSlug] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [serviceDescription, setServiceDescription] = useState('');
  const [serviceDuration, setServiceDuration] = useState('30');
  const [servicePrice, setServicePrice] = useState('');
  const [editingServiceId, setEditingServiceId] = useState('');
  const [profileDraft, setProfileDraft] = useState<ProfileDraft>(emptyProfile);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [team, setTeam] = useState<ManagedProfessional[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [savingProfessional, setSavingProfessional] = useState(false);
  const [showProfessionalForm, setShowProfessionalForm] = useState(false);
  const [editingProfessionalId, setEditingProfessionalId] = useState('');
  const [professionalNameDraft, setProfessionalNameDraft] = useState('');
  const [professionalDescriptionDraft, setProfessionalDescriptionDraft] = useState('');
  const [professionalActiveDraft, setProfessionalActiveDraft] = useState(true);
  const [professionalServiceIdsDraft, setProfessionalServiceIdsDraft] = useState<string[]>([]);
  const [blockedPeriods, setBlockedPeriods] = useState<BlockedPeriod[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [savingBlock, setSavingBlock] = useState(false);
  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');
  const [blockProfessionalId, setBlockProfessionalId] = useState('all');
  const [blockReason, setBlockReason] = useState('');

  const [hoursDraft, setHoursDraft] = useState<Record<number, DayDraft>>(emptyHours);
  const [loadingHours, setLoadingHours] = useState(false);
  const [savingHours, setSavingHours] = useState(false);

  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [newClient, setNewClient] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newServiceId, setNewServiceId] = useState('');
  const [newProfessionalId, setNewProfessionalId] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [rescheduleDrafts, setRescheduleDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/public/config')
      .then((response) => response.ok ? response.json() : { signupEnabled: false })
      .then((config: { signupEnabled?: boolean }) => setSignupEnabled(config.signupEnabled === true))
      .catch(() => setSignupEnabled(false));
  }, []);

  useEffect(() => {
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
  }, [session?.user?.id, date]);

  useEffect(() => {
    const establishmentId = dashboard?.selectedEstablishment?.id;
    if (!establishmentId) {
      setHoursDraft(emptyHours());
      return;
    }

    const controller = new AbortController();
    setLoadingHours(true);
    fetch(`/api/admin/business-hours?establishmentId=${encodeURIComponent(establishmentId)}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Não foi possível carregar o expediente.');
        return response.json() as Promise<BusinessHour[]>;
      })
      .then((rows) => {
        const next = emptyHours();
        rows.forEach((row) => {
          next[row.weekday] = { enabled: true, opensAt: row.opensAt, closesAt: row.closesAt };
        });
        setHoursDraft(next);
      })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== 'AbortError') setError(reason.message);
      })
      .finally(() => setLoadingHours(false));

    return () => controller.abort();
  }, [dashboard?.selectedEstablishment?.id]);

  useEffect(() => {
    const establishmentId = dashboard?.selectedEstablishment?.id;
    if (!establishmentId) {
      setProfileDraft(emptyProfile());
      return;
    }

    const controller = new AbortController();
    setLoadingProfile(true);
    fetch(`/api/admin/profile?establishmentId=${encodeURIComponent(establishmentId)}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Não foi possível carregar o perfil.');
        return response.json() as Promise<ProfileResponse>;
      })
      .then((result) => {
        const establishment = result.establishment;
        const professional = result.professionals?.[0];
        setProfileDraft({
          name: establishment.name,
          slug: establishment.slug,
          phone: establishment.phone || '',
          address: establishment.address || '',
          description: establishment.description || '',
          timezone: establishment.timezone || 'America/Sao_Paulo',
          professionalName: professional?.name || '',
          professionalDescription: professional?.description || '',
        });
      })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== 'AbortError') setError(reason.message);
      })
      .finally(() => setLoadingProfile(false));

    return () => controller.abort();
  }, [dashboard?.selectedEstablishment?.id]);

  useEffect(() => {
    const establishmentId = dashboard?.selectedEstablishment?.id;
    if (!establishmentId || tab !== 'equipe') return;
    const controller = new AbortController();
    setLoadingTeam(true);
    fetch(`/api/admin/professionals?establishmentId=${encodeURIComponent(establishmentId)}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Não foi possível carregar a equipe.');
        return response.json() as Promise<ManagedProfessional[]>;
      })
      .then(setTeam)
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== 'AbortError') setError(reason.message);
      })
      .finally(() => setLoadingTeam(false));
    return () => controller.abort();
  }, [dashboard?.selectedEstablishment?.id, tab]);

  useEffect(() => {
    const establishment = dashboard?.selectedEstablishment;
    if (!establishment || tab !== 'bloqueios') return;
    const controller = new AbortController();
    setLoadingBlocks(true);
    const from = new Date().toISOString();
    const to = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const params = new URLSearchParams({
      establishmentId: establishment.id,
      from,
      to,
    });
    fetch(`/api/admin/blocked-periods?${params.toString()}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Não foi possível carregar os bloqueios.');
        return response.json() as Promise<BlockedPeriod[]>;
      })
      .then(setBlockedPeriods)
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== 'AbortError') setError(reason.message);
      })
      .finally(() => setLoadingBlocks(false));
    return () => controller.abort();
  }, [dashboard?.selectedEstablishment?.id, tab]);

  useEffect(() => {
    if (!dashboard) return;
    if (!newServiceId && dashboard.services[0]) setNewServiceId(dashboard.services[0].id);
    if (!newProfessionalId && dashboard.professionals[0]) setNewProfessionalId(dashboard.professionals[0].id);
  }, [dashboard, newServiceId, newProfessionalId]);

  useEffect(() => {
    const establishment = dashboard?.selectedEstablishment;
    if (!showAppointmentForm || !establishment || !newServiceId || !newProfessionalId) {
      setAvailableSlots([]);
      setSelectedSlot('');
      return;
    }

    const controller = new AbortController();
    setLoadingSlots(true);
    setSelectedSlot('');
    const params = new URLSearchParams({
      slug: establishment.slug,
      serviceId: newServiceId,
      professionalId: newProfessionalId,
      date,
    });
    fetch(`/api/public/availability?${params.toString()}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Não foi possível consultar os horários livres.');
        return response.json() as Promise<{ slots: string[] }>;
      })
      .then((result) => setAvailableSlots(result.slots || []))
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== 'AbortError') setError(reason.message);
      })
      .finally(() => setLoadingSlots(false));

    return () => controller.abort();
  }, [showAppointmentForm, dashboard?.selectedEstablishment?.slug, newServiceId, newProfessionalId, date]);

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
        method: editingServiceId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          establishmentId: dashboard.selectedEstablishment.id,
          serviceId: editingServiceId || undefined,
          name: serviceName.trim(),
          description: serviceDescription.trim(),
          durationMinutes: Number(serviceDuration),
          priceCents: Math.round(parsedPrice * 100),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível salvar o serviço.');
      setEditingServiceId('');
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

  async function saveBusinessHours(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dashboard?.selectedEstablishment) return;
    const hours = WEEKDAYS
      .filter((day) => hoursDraft[day.value]?.enabled)
      .map((day) => ({
        weekday: day.value,
        opensAt: hoursDraft[day.value].opensAt,
        closesAt: hoursDraft[day.value].closesAt,
      }));

    setSavingHours(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/business-hours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ establishmentId: dashboard.selectedEstablishment.id, hours }),
      });
      const result = await response.json() as BusinessHour[] | { error?: string };
      if (!response.ok) throw new Error((result as { error?: string }).error || 'Não foi possível salvar o expediente.');
      setNotice('Expediente atualizado.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o expediente.');
    } finally {
      setSavingHours(false);
    }
  }

  async function createAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dashboard?.selectedEstablishment || !selectedSlot) return;

    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          establishmentId: dashboard.selectedEstablishment.id,
          professionalId: newProfessionalId,
          serviceId: newServiceId,
          startsAt: selectedSlot,
          name: newClient.trim(),
          phone: newPhone.trim(),
          email: newEmail.trim() || null,
        }),
      });
      const result = await response.json() as { error?: string; status?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível criar o atendimento.');
      setNotice(result.status === 'pending'
        ? 'Atendimento criado e aguardando o adiantamento.'
        : 'Atendimento confirmado na agenda.');
      setShowAppointmentForm(false);
      setNewClient('');
      setNewPhone('');
      setNewEmail('');
      setSelectedSlot('');
      const refreshed = await fetch(`/api/dashboard?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
      if (refreshed.ok) setDashboard(await refreshed.json() as Dashboard);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar o atendimento.');
    } finally {
      setBusy(false);
    }
  }

  async function manageAppointment(appointmentId: string, action: 'cancel' | 'reschedule') {
    if (!dashboard?.selectedEstablishment) return;
    const localStart = rescheduleDrafts[appointmentId] || '';
    if (action === 'reschedule' && !localStart) {
      setError('Escolha a nova data e o horário.');
      return;
    }
    if (action === 'cancel' && !window.confirm('Cancelar este atendimento?')) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/appointments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          establishmentId: dashboard.selectedEstablishment.id,
          appointmentId,
          action,
          startsAt: action === 'reschedule' ? localDateTimeToUtc(localStart, dashboard.selectedEstablishment.timezone) : undefined,
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível alterar o atendimento.');
      setNotice(action === 'cancel' ? 'Atendimento cancelado.' : 'Atendimento remarcado.');
      setRescheduleDrafts((current) => ({ ...current, [appointmentId]: '' }));
      const refreshed = await fetch(`/api/dashboard?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
      if (refreshed.ok) setDashboard(await refreshed.json() as Dashboard);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível alterar o atendimento.');
    } finally {
      setBusy(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dashboard?.selectedEstablishment) return;
    setSavingProfile(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          establishmentId: dashboard.selectedEstablishment.id,
          ...profileDraft,
        }),
      });
      const result = await response.json() as ProfileResponse | { error?: string };
      if (!response.ok) throw new Error((result as { error?: string }).error || 'Não foi possível salvar o perfil.');
      const saved = result as ProfileResponse;
      setProfileDraft({
        name: saved.establishment.name,
        slug: saved.establishment.slug,
        phone: saved.establishment.phone || '',
        address: saved.establishment.address || '',
        description: saved.establishment.description || '',
        timezone: saved.establishment.timezone,
        professionalName: saved.professionals?.[0]?.name || '',
        professionalDescription: saved.professionals?.[0]?.description || '',
      });
      setNotice('Perfil atualizado.');
      const refreshed = await fetch(`/api/dashboard?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
      if (refreshed.ok) setDashboard(await refreshed.json() as Dashboard);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o perfil.');
    } finally {
      setSavingProfile(false);
    }
  }

  function startProfessionalCreate() {
    setEditingProfessionalId('');
    setProfessionalNameDraft('');
    setProfessionalDescriptionDraft('');
    setProfessionalActiveDraft(true);
    setProfessionalServiceIdsDraft(dashboard?.services.filter((item) => item.active).map((item) => item.id) || []);
    setShowProfessionalForm(true);
    setError('');
    setNotice('');
  }

  function editProfessional(item: ManagedProfessional) {
    setEditingProfessionalId(item.id);
    setProfessionalNameDraft(item.name);
    setProfessionalDescriptionDraft(item.description || '');
    setProfessionalActiveDraft(item.active);
    setProfessionalServiceIdsDraft(item.serviceIds?.length ? item.serviceIds : dashboard?.services.filter((service) => service.active).map((service) => service.id) || []);
    setShowProfessionalForm(true);
    setError('');
    setNotice('');
  }

  async function saveProfessional(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const establishment = dashboard?.selectedEstablishment;
    if (!establishment) return;
    setSavingProfessional(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/professionals', {
        method: editingProfessionalId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          establishmentId: establishment.id,
          professionalId: editingProfessionalId || undefined,
          name: professionalNameDraft.trim(),
          description: professionalDescriptionDraft.trim(),
          active: professionalActiveDraft,
          serviceIds: professionalServiceIdsDraft,
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível salvar o profissional.');
      const refreshedTeam = await fetch(`/api/admin/professionals?establishmentId=${encodeURIComponent(establishment.id)}`, { cache: 'no-store' });
      if (refreshedTeam.ok) setTeam(await refreshedTeam.json() as ManagedProfessional[]);
      const refreshedDashboard = await fetch(`/api/dashboard?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
      if (refreshedDashboard.ok) setDashboard(await refreshedDashboard.json() as Dashboard);
      setShowProfessionalForm(false);
      setEditingProfessionalId('');
      setNotice(editingProfessionalId ? 'Profissional atualizado.' : 'Profissional cadastrado.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o profissional.');
    } finally {
      setSavingProfessional(false);
    }
  }

  async function createBlockedPeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const establishment = dashboard?.selectedEstablishment;
    if (!establishment || !blockStart || !blockEnd) return;
    const startsAt = localDateTimeToUtc(blockStart, establishment.timezone);
    const endsAt = localDateTimeToUtc(blockEnd, establishment.timezone);
    if (new Date(endsAt) <= new Date(startsAt)) {
      setError('O horário final precisa ser posterior ao inicial.');
      return;
    }
    setSavingBlock(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/blocked-periods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          establishmentId: establishment.id,
          professionalId: blockProfessionalId === 'all' ? null : blockProfessionalId,
          startsAt,
          endsAt,
          reason: blockReason.trim(),
        }),
      });
      const result = await response.json() as BlockedPeriod | { error?: string };
      if (!response.ok) throw new Error((result as { error?: string }).error || 'Não foi possível criar o bloqueio.');
      setBlockReason('');
      setNotice('Período bloqueado. Os clientes não verão esses horários.');
      const from = new Date().toISOString();
      const to = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const params = new URLSearchParams({ establishmentId: establishment.id, from, to });
      const refreshed = await fetch(`/api/admin/blocked-periods?${params.toString()}`, { cache: 'no-store' });
      if (refreshed.ok) setBlockedPeriods(await refreshed.json() as BlockedPeriod[]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar o bloqueio.');
    } finally {
      setSavingBlock(false);
    }
  }

  async function deleteBlockedPeriod(blockedPeriodId: string) {
    const establishment = dashboard?.selectedEstablishment;
    if (!establishment) return;
    setSavingBlock(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/blocked-periods', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ establishmentId: establishment.id, blockedPeriodId }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível remover o bloqueio.');
      setBlockedPeriods((current) => current.filter((item) => item.id !== blockedPeriodId));
      setNotice('Bloqueio removido.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível remover o bloqueio.');
    } finally {
      setSavingBlock(false);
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
              <div className="slug-input"><span> sante.heniza.com/agendamento/ </span><input value={establishmentSlug} onChange={(event) => setEstablishmentSlug(slugify(event.target.value))} required maxLength={64} /></div>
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
        <button className={tab === 'equipe' ? 'tab active' : 'tab'} onClick={() => setTab('equipe')}>Equipe</button>
        <button className={tab === 'horarios' ? 'tab active' : 'tab'} onClick={() => setTab('horarios')}>Horários</button>
        <button className={tab === 'perfil' ? 'tab active' : 'tab'} onClick={() => setTab('perfil')}>Perfil</button>
        <button className={tab === 'bloqueios' ? 'tab active' : 'tab'} onClick={() => setTab('bloqueios')}>Bloqueios</button>
      </nav>

      <section className="content">
        {error && <p className="public-error" role="alert">{error}</p>}
        {notice && <p className="public-success" role="status">{notice}</p>}

        {tab === 'agenda' ? (
          <>
            <div className="section-heading">
              <div><p className="eyebrow">SEUS ATENDIMENTOS</p><h2>Agenda</h2></div>
              <div className="agenda-actions">
                <input className="date-control" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                <button className="primary-button" type="button" onClick={() => { setShowAppointmentForm((value) => !value); setError(''); setNotice(''); }}>
                  {showAppointmentForm ? 'Fechar' : '+ Atendimento'}
                </button>
              </div>
            </div>
            <p className="agenda-date">{dateLabel(date)}</p>
            <div className="summary-grid">
              <article className="summary-card"><span>Atendimentos</span><strong>{dashboard.appointments.length}</strong></article>
              <article className="summary-card"><span>Confirmados</span><strong>{confirmed}</strong></article>
              <article className="summary-card"><span>Aguardando</span><strong>{pending}</strong></article>
            </div>

            {showAppointmentForm && (
              <form className="booking-form staff-booking-form" onSubmit={createAppointment}>
                <h3>Adicionar atendimento</h3>
                <label>Serviço
                  <select value={newServiceId} onChange={(event) => setNewServiceId(event.target.value)} required>
                    {dashboard.services.filter((item) => item.active).map((item) => (
                      <option key={item.id} value={item.id}>{item.name} · {item.durationMinutes} min · {money(item.priceCents)}</option>
                    ))}
                  </select>
                </label>
                <label>Profissional
                  <select value={newProfessionalId} onChange={(event) => setNewProfessionalId(event.target.value)} required>
                    {dashboard.professionals.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <div className="slot-heading">
                  <div><span className="field-label">Horários livres</span><strong>{dateLabel(date)}</strong></div>
                  {loadingSlots && <span className="public-meta">Buscando…</span>}
                </div>
                {availableSlots.length ? (
                  <div className="slot-grid">
                    {availableSlots.map((slot) => (
                      <button key={slot} type="button" className={selectedSlot === slot ? 'slot-button selected' : 'slot-button'} onClick={() => setSelectedSlot(slot)}>
                        {timeLabel(slot, establishment.timezone)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="empty-slots">{loadingSlots ? 'Consultando disponibilidade…' : 'Sem horários livres. Confira o expediente e os serviços cadastrados.'}</p>
                )}
                <label>Nome do cliente<input value={newClient} onChange={(event) => setNewClient(event.target.value)} required minLength={2} maxLength={120} placeholder="Nome completo" /></label>
                <label>Telefone / WhatsApp<input value={newPhone} onChange={(event) => setNewPhone(event.target.value)} inputMode="tel" required placeholder="(00) 00000-0000" /></label>
                <label>E-mail <span className="optional-label">opcional</span><input type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} /></label>
                <button className="primary-button full" type="submit" disabled={busy || !selectedSlot || !dashboard.services.length || !dashboard.professionals.length}>
                  {busy ? 'Salvando…' : 'Confirmar atendimento'}
                </button>
              </form>
            )}

            {loadingDashboard && <p className="demo-note">Atualizando agenda…</p>}
            <div className="appointment-list">
              {dashboard.appointments.map((item) => (
                <article className="appointment" key={item.id}>
                  <time>{timeLabel(item.startsAt, establishment.timezone)}</time>
                  <div className="appointment-main">
                    <strong>{item.client}</strong>
                    <span>{item.service} · {item.professional}</span>
                    {['pending', 'confirmed'].includes(item.status) && (
                      <div className="appointment-management">
                        <input
                          aria-label={`Nova data e horário para ${item.client}`}
                          type="datetime-local"
                          value={rescheduleDrafts[item.id] || ''}
                          onChange={(event) => setRescheduleDrafts((current) => ({ ...current, [item.id]: event.target.value }))}
                        />
                        <button className="text-button" type="button" disabled={busy || !rescheduleDrafts[item.id]} onClick={() => manageAppointment(item.id, 'reschedule')}>Remarcar</button>
                        <button className="text-button" type="button" disabled={busy} onClick={() => manageAppointment(item.id, 'cancel')}>Cancelar</button>
                      </div>
                    )}
                  </div>
                  <span className={item.status === 'confirmed' ? 'status confirmed' : item.status === 'pending' ? 'status pending' : 'status'}>{item.status === 'confirmed' ? 'Confirmado' : item.status === 'pending' ? 'Aguardando' : item.status === 'cancelled' ? 'Cancelado' : item.status}</span>
                </article>
              ))}
            </div>
            {dashboard.appointments.length === 0 && <p className="empty-slots">Nenhum atendimento nesta data.</p>}
          </>
        ) : tab === 'servicos' ? (
          <>
            <div className="section-heading"><div><p className="eyebrow">SEU CATÁLOGO</p><h2>Serviços</h2></div></div>
            <form className="booking-form service-editor" onSubmit={createService}>
              <h3>{editingServiceId ? 'Editar serviço' : 'Adicionar serviço'}</h3>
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
              <button className="primary-button full" type="submit" disabled={busy}>{busy ? 'Salvando…' : editingServiceId ? 'Salvar alterações' : 'Salvar serviço'}</button>
              {editingServiceId && <button className="text-button" type="button" onClick={() => { setEditingServiceId(''); setServiceName(''); setServiceDescription(''); setServiceDuration('30'); setServicePrice(''); }}>Cancelar edição</button>}
            </form>
            <div className="service-list">
              {dashboard.services.map((item) => (
                <article className="service-card" key={item.id}>
                  <div><strong>{item.name}</strong><span>{item.durationMinutes} min{item.description ? ` · ${item.description}` : ''}</span></div>
                  <div className="service-card-actions"><b>{money(item.priceCents)}</b><button className="text-button" type="button" onClick={() => { setEditingServiceId(item.id); setServiceName(item.name); setServiceDescription(item.description || ''); setServiceDuration(String(item.durationMinutes)); setServicePrice((item.priceCents / 100).toFixed(2).replace('.', ',')); }}>Editar</button></div>
                </article>
              ))}
            </div>
            {dashboard.services.length === 0 && <p className="empty-slots">Cadastre seu primeiro serviço para começar a receber agendamentos.</p>}
          </>
        ) : tab === 'equipe' ? (
          <>
            <div className="section-heading">
              <div><p className="eyebrow">GESTÃO DA EQUIPE</p><h2>Profissionais</h2></div>
              <button className="primary-button" type="button" onClick={() => showProfessionalForm ? setShowProfessionalForm(false) : startProfessionalCreate()}>
                {showProfessionalForm ? 'Fechar' : '+ Profissional'}
              </button>
            </div>
            <p className="schedule-intro">Cadastre quem atende no estabelecimento e escolha os serviços de cada profissional. Desativar mantém o histórico e impede novos agendamentos.</p>
            {showProfessionalForm && (
              <form className="booking-form team-editor" onSubmit={saveProfessional}>
                <h3>{editingProfessionalId ? 'Editar profissional' : 'Novo profissional'}</h3>
                <label>Nome
                  <input value={professionalNameDraft} onChange={(event) => setProfessionalNameDraft(event.target.value)} required minLength={2} maxLength={120} placeholder="Nome que aparecerá ao cliente" />
                </label>
                <label>Apresentação <span className="optional-label">opcional</span>
                  <textarea value={professionalDescriptionDraft} onChange={(event) => setProfessionalDescriptionDraft(event.target.value)} maxLength={500} rows={3} placeholder="Especialidades e informações úteis." />
                </label>
                <div className="team-service-options">
                  <span className="field-label">Serviços realizados</span>
                  {dashboard.services.filter((item) => item.active).map((item) => (
                    <label className="team-service-option" key={item.id}>
                      <input
                        type="checkbox"
                        checked={professionalServiceIdsDraft.includes(item.id)}
                        onChange={(event) => setProfessionalServiceIdsDraft((current) => event.target.checked
                          ? [...current, item.id]
                          : current.filter((id) => id !== item.id))}
                      />
                      <span>{item.name}</span>
                    </label>
                  ))}
                  {dashboard.services.filter((item) => item.active).length === 0 && <p className="empty-slots">Cadastre os serviços primeiro. Depois você poderá associá-los à equipe.</p>}
                </div>
                <label className="team-active-toggle">
                  <input type="checkbox" checked={professionalActiveDraft} onChange={(event) => setProfessionalActiveDraft(event.target.checked)} />
                  <span>Ativo para novos agendamentos</span>
                </label>
                <button className="primary-button full" type="submit" disabled={savingProfessional || !professionalNameDraft.trim() || (dashboard.services.some((item) => item.active) && professionalServiceIdsDraft.length === 0)}>
                  {savingProfessional ? 'Salvando…' : 'Salvar profissional'}
                </button>
                {editingProfessionalId && <button className="text-button" type="button" onClick={() => { setShowProfessionalForm(false); setEditingProfessionalId(''); }}>Cancelar edição</button>}
              </form>
            )}
            {loadingTeam ? <p className="demo-note">Carregando equipe…</p> : (
              <div className="team-list">
                {team.map((item) => (
                  <article className="team-card" key={item.id}>
                    <div className="team-card-main">
                      <div className="team-card-heading">
                        <strong>{item.name}</strong>
                        <span className={item.active ? 'status confirmed' : 'status'}>{item.active ? 'Ativo' : 'Inativo'}</span>
                      </div>
                      {item.description && <p>{item.description}</p>}
                      <small>{item.serviceIds.length ? `${item.serviceIds.length} serviço(s) associado(s)` : 'Todos os serviços disponíveis'}</small>
                    </div>
                    <button className="text-button" type="button" onClick={() => editProfessional(item)}>Editar</button>
                  </article>
                ))}
                {team.length === 0 && <p className="empty-slots">Nenhum profissional cadastrado.</p>}
              </div>
            )}
          </>
        ) : tab === 'horarios' ? (
          <>
            <div className="section-heading"><div><p className="eyebrow">DISPONIBILIDADE</p><h2>Horários de atendimento</h2></div></div>
            <p className="schedule-intro">Defina quando seu estabelecimento atende. Esses horários serão usados para mostrar opções livres aos clientes.</p>
            {loadingHours ? <p className="demo-note">Carregando expediente…</p> : (
              <form className="hours-editor" onSubmit={saveBusinessHours}>
                {WEEKDAYS.map((day) => (
                  <div className={hoursDraft[day.value]?.enabled ? 'hours-row enabled' : 'hours-row'} key={day.value}>
                    <label className="hours-day">
                      <input type="checkbox" checked={hoursDraft[day.value]?.enabled || false} onChange={(event) => setHoursDraft((current) => ({
                        ...current,
                        [day.value]: { ...current[day.value], enabled: event.target.checked },
                      }))} />
                      <span>{day.label}</span>
                    </label>
                    <div className="hours-times">
                      <input aria-label={`Abertura ${day.label}`} type="time" value={hoursDraft[day.value]?.opensAt || '09:00'} disabled={!hoursDraft[day.value]?.enabled} onChange={(event) => setHoursDraft((current) => ({
                        ...current, [day.value]: { ...current[day.value], opensAt: event.target.value },
                      }))} />
                      <span>até</span>
                      <input aria-label={`Fechamento ${day.label}`} type="time" value={hoursDraft[day.value]?.closesAt || '18:00'} disabled={!hoursDraft[day.value]?.enabled} onChange={(event) => setHoursDraft((current) => ({
                        ...current, [day.value]: { ...current[day.value], closesAt: event.target.value },
                      }))} />
                    </div>
                  </div>
                ))}
                <button className="primary-button full" type="submit" disabled={savingHours}>
                  {savingHours ? 'Salvando…' : 'Salvar expediente'}
                </button>
              </form>
            )}
          </>
        ) : tab === 'perfil' ? (
          <>
            <div className="section-heading"><div><p className="eyebrow">DADOS DO NEGÓCIO</p><h2>Perfil e apresentação</h2></div></div>
            {loadingProfile ? <p className="demo-note">Carregando perfil…</p> : (
              <form className="booking-form profile-editor" onSubmit={saveProfile}>
                <h3>Estabelecimento</h3>
                <label>Nome do estabelecimento
                  <input value={profileDraft.name} onChange={(event) => setProfileDraft((current) => ({ ...current, name: event.target.value }))} required minLength={2} maxLength={120} />
                </label>
                <label>Endereço da página de agendamento
                  <div className="slug-input"><span>sante.heniza.com/agendamento/</span><input value={profileDraft.slug} onChange={(event) => setProfileDraft((current) => ({ ...current, slug: slugify(event.target.value) }))} required maxLength={64} /></div>
                </label>
                <label>Telefone / WhatsApp
                  <input value={profileDraft.phone} onChange={(event) => setProfileDraft((current) => ({ ...current, phone: event.target.value }))} inputMode="tel" maxLength={40} />
                </label>
                <label>Endereço
                  <input value={profileDraft.address} onChange={(event) => setProfileDraft((current) => ({ ...current, address: event.target.value }))} maxLength={240} placeholder="Rua, número, bairro e cidade" />
                </label>
                <label>Descrição do estabelecimento
                  <textarea value={profileDraft.description} onChange={(event) => setProfileDraft((current) => ({ ...current, description: event.target.value }))} maxLength={1000} rows={3} placeholder="Conte um pouco sobre o espaço e os atendimentos." />
                </label>
                <label>Fuso horário
                  <select value={profileDraft.timezone} onChange={(event) => setProfileDraft((current) => ({ ...current, timezone: event.target.value }))}>
                    <option value="America/Sao_Paulo">Brasília / São Paulo</option>
                    <option value="America/Manaus">Manaus</option>
                    <option value="America/Rio_Branco">Rio Branco</option>
                    <option value="America/Noronha">Fernando de Noronha</option>
                  </select>
                </label>
                <div className="public-divider" />
                <h3>Apresentação do profissional principal</h3>
                <label>Nome do profissional
                  <input value={profileDraft.professionalName} onChange={(event) => setProfileDraft((current) => ({ ...current, professionalName: event.target.value }))} maxLength={120} />
                </label>
                <label>Descrição do profissional
                  <textarea value={profileDraft.professionalDescription} onChange={(event) => setProfileDraft((current) => ({ ...current, professionalDescription: event.target.value }))} maxLength={500} rows={3} placeholder="Especialidades, experiência e informações úteis ao cliente." />
                </label>
                <button className="primary-button full" type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Salvando…' : 'Salvar perfil'}
                </button>
              </form>
            )}
          </>
        ) : (
          <>
            <div className="section-heading"><div><p className="eyebrow">DISPONIBILIDADE</p><h2>Bloqueios de agenda</h2></div></div>
            <p className="schedule-intro">Bloqueie férias, pausas, compromissos ou períodos em que não deseja receber agendamentos. Um bloqueio geral vale para toda a equipe.</p>
            <form className="booking-form block-editor" onSubmit={createBlockedPeriod}>
              <label>Aplicar a
                <select value={blockProfessionalId} onChange={(event) => setBlockProfessionalId(event.target.value)}>
                  <option value="all">Todos os profissionais</option>
                  {dashboard.professionals.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <div className="form-two-columns">
                <label>Início
                  <input type="datetime-local" value={blockStart} onChange={(event) => setBlockStart(event.target.value)} required />
                </label>
                <label>Fim
                  <input type="datetime-local" value={blockEnd} onChange={(event) => setBlockEnd(event.target.value)} required />
                </label>
              </div>
              <label>Motivo <span className="optional-label">opcional</span>
                <input value={blockReason} onChange={(event) => setBlockReason(event.target.value)} maxLength={160} placeholder="Ex.: férias, intervalo, compromisso" />
              </label>
              <button className="primary-button full" type="submit" disabled={savingBlock || !blockStart || !blockEnd}>
                {savingBlock ? 'Salvando…' : 'Bloquear período'}
              </button>
            </form>
            {loadingBlocks ? <p className="demo-note">Carregando bloqueios…</p> : (
              <div className="block-list">
                {blockedPeriods.map((item) => (
                  <article className="block-card" key={item.id}>
                    <div>
                      <strong>{item.professionalName || 'Toda a equipe'}</strong>
                      <span>{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: establishment.timezone }).format(new Date(item.startsAt))} — {new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: establishment.timezone }).format(new Date(item.endsAt))}</span>
                      {item.reason && <small>{item.reason}</small>}
                    </div>
                    <button className="text-button" type="button" disabled={savingBlock} onClick={() => deleteBlockedPeriod(item.id)}>Remover</button>
                  </article>
                ))}
                {blockedPeriods.length === 0 && <p className="empty-slots">Nenhum bloqueio nos próximos 30 dias.</p>}
              </div>
            )}
          </>
        )}
      </section>
      <footer>Simples para você. Fácil para seu cliente.</footer>
    </main>
  );
}
