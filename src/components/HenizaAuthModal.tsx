import React, { useEffect, useState } from 'react';
import {
  X,
  Lock,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  Building2,
  Ticket,
} from 'lucide-react';
import { authenticateUser } from '../authService';
import {
  emptyManagerForm,
  emptyWorkshopForm,
  registerTrial,
  registerWorkshop,
  validateManagerForm,
  validateWorkshopForm,
  type ManagerFormData,
  type WorkshopFormData,
} from '../services/platform';
import { ManagerFields, WorkshopFields } from './WorkshopFormFields';

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  /** Legado: nome da oficina. Prefira workshopName. */
  workshop?: string;
  role: string;
  sector?: string;
  loginTime: string;
  isAdmin?: boolean;
  workshopId?: string | null;
  workshopName?: string | null;
  platformAdmin?: boolean;
}

interface HenizaAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
  targetViewName?: string;
  initialTab?: 'login' | 'register';
}

const inputCls =
  'w-full rounded-xl bg-tech-fundo border border-tech-borda pl-11 pr-3.5 py-3.5 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none placeholder:text-slate-600';

export default function HenizaAuthModal({
  isOpen,
  onClose,
  onSuccess,
  targetViewName = 'Diagnóstico Automotivo',
  initialTab = 'login',
}: HenizaAuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register' | 'invite'>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Convite por setor: gestor convida, pessoa cria o próprio login
  const [sectorInvite, setSectorInvite] = useState({ code: '', name: '', email: '', password: '' });

  // Cadastro de oficina: teste grátis de 7 dias (convite opcional)
  const [inviteCode, setInviteCode] = useState('');
  const [workshopForm, setWorkshopForm] = useState<WorkshopFormData>(emptyWorkshopForm);
  const [managerForm, setManagerForm] = useState<ManagerFormData>(emptyManagerForm);

  // Ao abrir: aba pedida (Entrar × Cadastrar oficina) e senhas limpas.
  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setPassword('');
    setManagerForm((f) => ({ ...f, password: '', passwordConfirm: '' }));
    setErrorMessage('');
    setSuccessNotice(null);
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const switchTab = (next: 'login' | 'register' | 'invite') => {
    setTab(next);
    setErrorMessage('');
    setSuccessNotice(null);
  };

  const finishLogin = (user: {
    id: string;
    name: string;
    email: string;
    role: string;
    workshop?: string;
    sector?: string;
    isAdmin?: boolean;
    workshopId?: string | null;
    workshopName?: string | null;
    platformAdmin?: boolean;
  }) => {
    onSuccess({
      id: user.id,
      name: user.name,
      email: user.email,
      workshop: user.workshopName || user.workshop,
      role: user.role,
      sector: user.sector,
      loginTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isAdmin: user.isAdmin,
      workshopId: user.workshopId ?? null,
      workshopName: user.workshopName || user.workshop || null,
      platformAdmin: Boolean(user.platformAdmin),
    });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessNotice(null);

    if (!email.trim() || !password) {
      setErrorMessage('Informe o e-mail e a senha para entrar.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await authenticateUser(email.trim(), password);
      if (!result.success || !result.user) {
        // Inclui oficina suspensa: a mensagem vem do servidor.
        setErrorMessage(result.message);
        return;
      }
      finishLogin(result.user);
    } catch (error) {
      console.error('[OficIA] Falha no login:', error);
      setErrorMessage('Não foi possível concluir o login. Tente de novo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSectorInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessNotice(null);
    if (!sectorInvite.code.trim() || !sectorInvite.name.trim() || !sectorInvite.email.trim()) {
      setErrorMessage('Informe o código do convite, seu nome e seu e-mail.');
      return;
    }
    if (sectorInvite.password.length < 8) {
      setErrorMessage('Senha com no mínimo 8 caracteres.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/sectors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'redeem-invite', ...sectorInvite }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setErrorMessage(json?.error || 'Não deu para usar esse convite agora.');
        return;
      }
      const login = await authenticateUser(sectorInvite.email.trim(), sectorInvite.password);
      if (login.success && login.user) {
        finishLogin(login.user);
        return;
      }
      setEmail(sectorInvite.email.trim().toLowerCase());
      setTab('login');
      setSuccessNotice('Login criado! Entre com seu e-mail e a senha que você acabou de definir.');
    } catch {
      setErrorMessage('Não foi possível concluir agora. Tente de novo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessNotice(null);


    const invalid = validateWorkshopForm(workshopForm) || validateManagerForm(managerForm);
    if (invalid) {
      setErrorMessage(invalid);
      return;
    }

    setIsLoading(true);
    try {
      const result = inviteCode.trim()
        ? await registerWorkshop(inviteCode, workshopForm, managerForm)
        : await registerTrial(workshopForm, managerForm);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      // Oficina criada: entra direto com o login do gestor.
      const login = await authenticateUser(managerForm.email.trim(), managerForm.password);
      if (login.success && login.user) {
        finishLogin(login.user);
        return;
      }

      // Cadastro deu certo, mas o login automático não: volta ao login
      // com o e-mail do gestor já preenchido.
      setEmail(managerForm.email.trim().toLowerCase());
      setPassword('');
      setManagerForm((f) => ({ ...f, password: '', passwordConfirm: '' }));
      setTab('login');
      setSuccessNotice(
        `Oficina "${workshopForm.name.trim()}" cadastrada — teste grátis de 7 dias valendo! Entre com o e-mail e a senha do gestor para começar.`,
      );
      if (login.message) setErrorMessage(login.message);
    } catch (error) {
      console.error('[OficIA] Falha no cadastro da oficina:', error);
      setErrorMessage('Não foi possível cadastrar a oficina. Tente de novo.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      <div
        className={`bg-tech-cartao border-2 border-tech-destaque/40 rounded-2xl w-full shadow-2xl overflow-hidden relative animate-scaleUp max-h-[94vh] flex flex-col ${
          tab === 'register' ? 'max-w-2xl' : 'max-w-md'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-tech-destaque via-cyan-400 to-tech-destaque" />

        {/* Header */}
        <div className="p-4 sm:p-5 pb-3 flex items-start justify-between border-b border-tech-borda">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-tech-destaque/15 border border-tech-destaque/40 flex items-center justify-center text-tech-destaque shadow-[0_0_12px_rgba(0,255,102,0.3)] shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-white font-display">
                OficIA — plataforma para oficinas
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Recepção, diagnóstico, orçamento e entrega da sua oficina, cada setor com seu
                login. Para acessar <strong className="text-tech-destaque">{targetViewName}</strong>,
                entre com o usuário da sua oficina.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800/80 transition cursor-pointer shrink-0"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas */}
        <div className="flex border-b border-tech-borda bg-tech-fundo/80 shrink-0" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => switchTab('login')}
            className={`flex-1 min-h-[48px] py-3 text-xs sm:text-sm font-black tracking-wide uppercase transition cursor-pointer ${
              tab === 'login'
                ? 'text-tech-destaque border-b-2 border-tech-destaque bg-tech-destaque/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => switchTab('register')}
            className={`flex-1 min-h-[48px] py-3 text-xs sm:text-sm font-black tracking-wide uppercase transition cursor-pointer ${
              tab === 'register'
                ? 'text-tech-destaque border-b-2 border-tech-destaque bg-tech-destaque/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Teste grátis 7 dias
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'invite'}
            onClick={() => switchTab('invite')}
            className={`flex-1 min-h-[48px] py-3 text-xs sm:text-sm font-black tracking-wide uppercase transition cursor-pointer ${
              tab === 'invite'
                ? 'text-tech-destaque border-b-2 border-tech-destaque bg-tech-destaque/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tenho convite
          </button>
        </div>

        {/* Corpo */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {errorMessage && (
            <div
              role="alert"
              className="p-3.5 bg-red-950/70 border border-red-500/50 rounded-xl text-sm text-red-200 flex items-start gap-2.5"
            >
              <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {successNotice && (
            <div className="p-3.5 bg-tech-sucesso/15 border border-tech-sucesso/50 rounded-xl text-sm text-tech-sucesso flex items-start gap-2.5 animate-fadeIn">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{successNotice}</div>
            </div>
          )}

          {tab === 'invite' ? (
            <form onSubmit={handleSectorInviteSubmit} className="space-y-4">
              <div className="p-3.5 bg-tech-destaque/10 border border-tech-destaque/30 rounded-xl text-sm text-slate-200 flex items-start gap-2.5">
                <Ticket className="w-5 h-5 shrink-0 mt-0.5 text-tech-destaque" />
                <span className="leading-relaxed">
                  O gestor da sua oficina te convidou para um setor. Usa o código aqui, cria seu
                  login e você cai direto na sua tela.
                </span>
              </div>
              {(
                [
                  ['code', 'Código do convite *', 'HENIZA-XXXX', 'text'],
                  ['name', 'Seu nome *', 'Como te chamam na oficina', 'text'],
                  ['email', 'Seu e-mail (vai ser seu login) *', 'seuemail@exemplo.com', 'email'],
                  ['password', 'Crie sua senha (mínimo 8 caracteres) *', '••••••••', 'password'],
                ] as const
              ).map(([field, label, placeholder, type]) => (
                <div key={field}>
                  <label htmlFor={`oficia-sector-${field}`} className="block text-xs font-bold text-slate-300 mb-1.5">
                    {label}
                  </label>
                  <input
                    id={`oficia-sector-${field}`}
                    type={type}
                    autoComplete={field === 'password' ? 'new-password' : field === 'email' ? 'email' : 'off'}
                    required
                    value={sectorInvite[field]}
                    onChange={(e) => setSectorInvite({ ...sectorInvite, [field]: e.target.value })}
                    placeholder={placeholder}
                    className="w-full rounded-xl bg-tech-fundo border border-tech-borda px-3.5 py-3.5 text-base sm:text-sm text-white focus:border-tech-destaque focus:outline-none placeholder:text-slate-600"
                  />
                </div>
              ))}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[52px] py-3.5 bg-tech-destaque hover:bg-tech-destaque/90 text-tech-fundo font-black text-sm uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? 'Criando seu login…' : 'Criar meu login e entrar'}
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          ) : tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label htmlFor="oficia-login-email" className="block text-xs font-bold text-slate-300 mb-1.5">
                  E-mail de acesso
                </label>
                <div className="relative">
                  <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="oficia-login-email"
                    type="text"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@oficina.com.br"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="oficia-login-password" className="block text-xs font-bold text-slate-300 mb-1.5">
                  Senha
                </label>
                <div className="relative">
                  <KeyRound className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="oficia-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${inputCls} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer p-2"
                    aria-label={showPassword ? 'Esconder senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[52px] py-3.5 bg-tech-destaque hover:bg-tech-destaque/90 text-tech-fundo font-black text-sm uppercase tracking-wider rounded-xl transition shadow-[0_0_20px_rgba(0,255,102,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-tech-fundo border-t-transparent rounded-full animate-spin" />
                    <span>Entrando…</span>
                  </>
                ) : (
                  <>
                    <span>Entrar na minha oficina</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>

              <div className="border-t border-tech-borda pt-4 text-center space-y-2.5">
                <p className="text-sm text-slate-400">Sua oficina ainda não está no OficIA?</p>
                <button
                  type="button"
                  onClick={() => switchTab('register')}
                  className="w-full min-h-[52px] py-3.5 rounded-xl border-2 border-tech-destaque/50 text-tech-destaque font-black text-sm uppercase tracking-wider hover:bg-tech-destaque/10 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Building2 className="w-5 h-5" />
                  Começar teste grátis de 7 dias
                </button>
                <p className="text-xs text-slate-500">
                  Sem cartão e sem cobrança automática. Depois do teste, sem mensalidade:
                  2% só da OS aprovada, paga e entregue.
                </p>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-5">
              <div className="p-3.5 bg-tech-destaque/10 border border-tech-destaque/30 rounded-xl text-sm text-slate-200 flex items-start gap-2.5">
                <Ticket className="w-5 h-5 shrink-0 mt-0.5 text-tech-destaque" />
                <span className="leading-relaxed">
                  <strong>Teste grátis por 7 dias</strong>, sem cartão e sem cobrança
                  automática: cadastre a oficina e o gestor e entre agora. Durante o teste
                  os 2% não são cobrados; depois continua sem mensalidade, 2% só da OS
                  aprovada, paga e entregue, com teto mensal por porte. Seus dados ficam.
                </span>
              </div>

              <div>
                <label htmlFor="oficia-invite-code" className="block text-xs font-bold text-slate-300 mb-1.5">
                  Código de convite da HENIZA (opcional)
                </label>
                <div className="relative">
                  <Ticket className="w-5 h-5 text-tech-destaque absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="oficia-invite-code"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Só se a HENIZA te enviou um código"
                    autoCapitalize="characters"
                    autoComplete="off"
                    className={`${inputCls} font-mono tracking-widest`}
                  />
                </div>
              </div>

              <div>
                <h4 className="mb-3 text-xs font-black uppercase tracking-wide text-tech-destaque">
                  Dados da oficina
                </h4>
                <WorkshopFields
                  value={workshopForm}
                  onChange={(patch) => setWorkshopForm((f) => ({ ...f, ...patch }))}
                  idPrefix="register-workshop"
                  showConsent
                />
              </div>

              <div>
                <h4 className="mb-3 text-xs font-black uppercase tracking-wide text-tech-destaque">
                  Gestor da oficina (quem entra primeiro)
                </h4>
                <ManagerFields
                  value={managerForm}
                  onChange={(patch) => setManagerForm((f) => ({ ...f, ...patch }))}
                  idPrefix="register-manager"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[52px] py-3.5 bg-tech-destaque hover:bg-tech-destaque/90 text-tech-fundo font-black text-sm uppercase tracking-wider rounded-xl transition shadow-[0_0_20px_rgba(0,255,102,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-tech-fundo border-t-transparent rounded-full animate-spin" />
                    <span>Cadastrando oficina…</span>
                  </>
                ) : (
                  <>
                    <Building2 className="w-5 h-5" />
                    <span>Começar teste grátis e entrar</span>
                  </>
                )}
              </button>

              <p className="text-center text-sm text-slate-400">
                Já tem login?{' '}
                <button
                  type="button"
                  onClick={() => switchTab('login')}
                  className="font-bold text-tech-destaque underline cursor-pointer"
                >
                  Entrar
                </button>
              </p>
            </form>
          )}
        </div>

        {/* Rodapé */}
        <div className="p-3 bg-tech-fundo/90 border-t border-tech-borda flex items-center justify-between gap-2 text-[11px] text-slate-400 shrink-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-tech-destaque" />
            <span>Cada oficina vê só a própria operação.</span>
          </div>
          <span className="text-slate-500">OficIA • HENIZA TECH</span>
        </div>
      </div>
    </div>
  );
}
