import React from 'react';
import {
  ClipboardList, Wrench, Wallet, Package, BarChart3, BrainCircuit,
  ShieldCheck, Users, BookOpen, Handshake, ArrowRight, Lock
} from 'lucide-react';

export type WorkspaceTab = 'oficia' | 'oricIA' | 'predicia' | 'gestao';

interface Props {
  isLoggedIn: boolean;
  onOpenWorkspace: (tab: WorkspaceTab) => void;
  onNavigate: (view: 'instrucoes' | 'parceiro') => void;
  onOpenInstallModal?: () => void;
}

const activeAreas = [
  { title: 'Recepção', detail: 'Clientes, veículos e abertura da OS', icon: ClipboardList, tab: 'oficia' as const, tag: 'Operacional' },
  { title: 'Mecânico', detail: 'Diagnóstico, evidências e serviços', icon: Wrench, tab: 'oficia' as const, tag: 'Operacional' },
  { title: 'OricIA', detail: 'Conhecimento técnico e documentação', icon: BrainCircuit, tab: 'oricIA' as const, tag: 'Conhecimento' },
  { title: 'PredicIA', detail: 'Histórico, recorrências e tendências', icon: BarChart3, tab: 'predicia' as const, tag: 'Análise' },
  { title: 'Gestão', detail: 'Fornecedores e planos de ação', icon: ShieldCheck, tab: 'gestao' as const, tag: 'Gestão' },
];

const upcomingAreas = [
  { title: 'Financeiro', detail: 'Orçamentos, contas e fluxo financeiro', icon: Wallet },
  { title: 'Estoque e peças', detail: 'Disponibilidade, reservas e compras', icon: Package },
  { title: 'Administração', detail: 'Equipe, permissões e configurações', icon: Users },
];

export default function SectorDashboard({ isLoggedIn, onOpenWorkspace, onNavigate, onOpenInstallModal }: Props) {
  return (
    <div className="max-w-6xl mx-auto py-5 sm:py-8 px-2 sm:px-4 space-y-7 animate-fadeIn">
      <section className="text-center space-y-2">
        <p className="text-[10px] font-mono font-bold tracking-[0.3em] text-tech-destaque uppercase">Central de operações</p>
        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">Ofic<span className="text-tech-destaque">IA</span></h1>
        <p className="max-w-2xl mx-auto text-sm text-slate-400">
          Uma plataforma para toda a oficina. A equipe executa o trabalho; a IA organiza e conecta a operação.
        </p>
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-white">Setores da oficina</h2>
            <p className="text-xs text-slate-500">Acesse com uma única sessão. Os módulos disponíveis abrem diretamente.</p>
          </div>
          <span className="text-[10px] font-mono text-tech-destaque border border-tech-destaque/30 bg-tech-destaque/10 rounded-full px-2 py-1">
            {isLoggedIn ? 'SESSÃO ATIVA' : 'LOGIN PARA ACESSAR'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeAreas.map((area) => {
            const Icon = area.icon;
            return (
              <button key={area.title} type="button" onClick={() => onOpenWorkspace(area.tab)}
                className="group min-h-[142px] text-left rounded-2xl border border-tech-destaque/30 bg-gradient-to-br from-tech-cartao to-[#08100B] p-4 hover:border-tech-destaque hover:-translate-y-0.5 transition shadow-lg">
                <div className="flex items-start justify-between gap-3">
                  <span className="w-10 h-10 rounded-xl flex items-center justify-center bg-tech-destaque/10 border border-tech-destaque/30 text-tech-destaque"><Icon className="w-5 h-5" /></span>
                  <span className="text-[9px] uppercase tracking-wider font-mono text-tech-destaque/80">{area.tag}</span>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-black text-white group-hover:text-tech-destaque transition">{area.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{area.detail}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-tech-destaque shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-700 bg-tech-cartao/70 p-4 sm:p-5 space-y-3">
        <div>
          <h2 className="font-black text-white">Setores em integração</h2>
          <p className="text-xs text-slate-400 mt-1">A estrutura está prevista; estes módulos ainda precisam de implementação funcional antes de serem liberados.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {upcomingAreas.map((area) => {
            const Icon = area.icon;
            return (
              <div key={area.title} className="rounded-xl border border-slate-700/80 bg-tech-fundo/60 p-3 opacity-80">
                <div className="flex items-center justify-between">
                  <Icon className="w-5 h-5 text-slate-400" />
                  <span className="text-[9px] font-mono uppercase text-amber-300">Em integração</span>
                </div>
                <h3 className="font-bold text-slate-200 mt-3 text-sm">{area.title}</h3>
                <p className="text-[11px] text-slate-500 mt-1">{area.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-tech-destaque/25 bg-tech-destaque/5 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-3 items-start">
          <Users className="w-6 h-6 text-tech-destaque shrink-0 mt-0.5" />
          <div>
            <h2 className="font-black text-white">Comunidade Técnica OficIA</h2>
            <p className="text-xs text-slate-400 mt-1">Troca de experiências, casos de diagnóstico e aprendizado entre profissionais.</p>
            <p className="text-[10px] text-amber-300 mt-2">Em desenvolvimento — publicações e perfis ainda não estão ativos.</p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-slate-500 border border-slate-700 rounded-lg px-3 py-2">PRÓXIMA ETAPA</span>
      </section>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => onNavigate('instrucoes')} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:text-white"><BookOpen className="w-4 h-4" /> Manual</button>
        <button type="button" onClick={() => onNavigate('parceiro')} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:text-white"><Handshake className="w-4 h-4" /> Seja parceiro</button>
        {onOpenInstallModal && <button type="button" onClick={onOpenInstallModal} className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:text-white"><Lock className="w-4 h-4" /> Instalar no celular</button>}
      </div>
    </div>
  );
}
