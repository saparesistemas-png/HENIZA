import PublicBooking from './PublicBooking';
import { useMemo, useState } from 'react';

type Appointment = {
  id: number;
  time: string;
  client: string;
  service: string;
  professional: string;
  status: 'Confirmado' | 'Aguardando';
};

const initialAppointments: Appointment[] = [
  { id: 1, time: '09:00', client: 'Mariana Costa', service: 'Manicure', professional: 'Ana', status: 'Confirmado' },
  { id: 2, time: '10:30', client: 'Camila Rocha', service: 'Design de sobrancelhas', professional: 'Ana', status: 'Aguardando' },
  { id: 3, time: '13:00', client: 'Juliana Alves', service: 'Limpeza de pele', professional: 'Renata', status: 'Confirmado' },
];

const services = [
  { name: 'Manicure', duration: '45 min', price: 'R$ 35,00' },
  { name: 'Design de sobrancelhas', duration: '30 min', price: 'R$ 45,00' },
  { name: 'Limpeza de pele', duration: '60 min', price: 'R$ 150,00' },
];

export default function App() {
  if (window.location.pathname.startsWith('/agendamento')) return <PublicBooking />;
  const [tab, setTab] = useState<'agenda' | 'servicos'>('agenda');
  const [appointments, setAppointments] = useState(initialAppointments);
  const [showForm, setShowForm] = useState(false);
  const [client, setClient] = useState('');
  const [service, setService] = useState(services[0].name);
  const [time, setTime] = useState('15:00');
  const [notice, setNotice] = useState('');

  const ordered = useMemo(() => [...appointments].sort((a, b) => a.time.localeCompare(b.time)), [appointments]);

  function addAppointment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client.trim()) return;
    if (appointments.some((item) => item.time === time)) {
      setNotice('Este horário já está ocupado na demonstração.');
      return;
    }
    setAppointments((current) => [...current, {
      id: Date.now(),
      time,
      client: client.trim(),
      service,
      professional: 'Ana',
      status: 'Aguardando',
    }]);
    setClient('');
    setShowForm(false);
    setNotice('Agendamento incluído nesta demonstração.');
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="SANTÉ início">
          <span className="brand-mark">S</span>
          <span>SANTÉ<small>TECNOLOGIA EM PROL DA SAÚDE</small></span>
        </a>
        <button className="avatar" aria-label="Perfil do estabelecimento">A</button>
      </header>

      <section className="welcome">
        <p className="eyebrow">PAINEL DO ESTABELECIMENTO</p>
        <h1>Olá, Ana.</h1>
        <p>Sua agenda, sem complicação.</p>
      </section>

      <nav className="tabs" aria-label="Navegação principal">
        <button className={tab === 'agenda' ? 'tab active' : 'tab'} onClick={() => setTab('agenda')}>Agenda</button>
        <button className={tab === 'servicos' ? 'tab active' : 'tab'} onClick={() => setTab('servicos')}>Serviços</button>
      </nav>

      {tab === 'agenda' ? (
        <section className="content">
          <div className="section-heading">
            <div><p className="eyebrow">SEGUNDA-FEIRA</p><h2>Agenda de hoje</h2></div>
            <button className="primary-button" onClick={() => { setShowForm((v) => !v); setNotice(''); }}>
              {showForm ? 'Fechar' : '+ Agendar'}
            </button>
          </div>

          <div className="summary-grid">
            <article className="summary-card"><span>Agendamentos</span><strong>{appointments.length}</strong></article>
            <article className="summary-card"><span>Confirmados</span><strong>{appointments.filter((a) => a.status === 'Confirmado').length}</strong></article>
          </div>

          {notice && <p className="notice" role="status">{notice}</p>}

          {showForm && (
            <form className="booking-form" onSubmit={addAppointment}>
              <h3>Novo agendamento</h3>
              <label>Nome do cliente<input value={client} onChange={(e) => setClient(e.target.value)} placeholder="Ex.: Paula Silva" required /></label>
              <label>Serviço<select value={service} onChange={(e) => setService(e.target.value)}>{services.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
              <label>Horário<input type="time" value={time} onChange={(e) => setTime(e.target.value)} required /></label>
              <button className="primary-button full" type="submit">Salvar agendamento</button>
            </form>
          )}

          <div className="appointment-list">
            {ordered.map((item) => (
              <article className="appointment" key={item.id}>
                <time>{item.time}</time>
                <div className="appointment-main"><strong>{item.client}</strong><span>{item.service} · {item.professional}</span></div>
                <span className={item.status === 'Confirmado' ? 'status confirmed' : 'status pending'}>{item.status}</span>
              </article>
            ))}
          </div>
          <p className="demo-note">Demonstração com dados fictícios. Os registros ainda não são salvos em banco de dados.</p>
        </section>
      ) : (
        <section className="content">
          <div className="section-heading"><div><p className="eyebrow">SEU CATÁLOGO</p><h2>Serviços</h2></div></div>
          <div className="service-list">
            {services.map((item) => <article className="service-card" key={item.name}><div><strong>{item.name}</strong><span>{item.duration}</span></div><b>{item.price}</b></article>)}
          </div>
          <p className="demo-note">Valores ilustrativos. A edição de serviços será ligada ao banco na próxima etapa.</p>
        </section>
      )}

      <footer>Simples para você. Fácil para seu cliente.</footer>
    </main>
  );
}