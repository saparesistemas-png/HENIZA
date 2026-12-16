import React, { useState } from 'react';
import { Building2, ChevronDown, GraduationCap, ShieldCheck } from 'lucide-react';
import OficIA from './OficIA';
import OricIAConsole from './OricIAConsole';
import PredicIAInsights from './PredicIAInsights';
import GestaoOficina from './GestaoOficina';
import PlatformPanel from './PlatformPanel';
import type { Workshop } from '../services/platform';
import type { ModuleTab } from '../moduleRoutes';

// A aba ativa é controlada pelo App para sincronizar com a URL
// (/oficia, /oricia, /predicia, /gestao na Porta Tech).
type Props = React.ComponentProps<typeof OficIA> & {
  activeTab: ModuleTab;
  onTabChange: (tab: ModuleTab) => void;
  /** Nome da oficina do usuário logado (topo do OficIA). */
  workshopName?: string | null;
  /** Admin da plataforma HENIZA: vê o painel Plataforma. */
  platformAdmin?: boolean;
  /** Gestor da oficina: vê "Minha oficina". Setor não vê painel nenhum. */
  isWorkshopManager?: boolean;
  onWorkshopUpdated?: (workshop: Workshop) => void;
  mechanicMode?: boolean;
};
type VehicleContext = { plate: string; chassis: string; make: string; model: string };

const tabs: { id: ModuleTab; label: string; detail: string }[] = [
  { id: 'oficia', label: 'OficIA', detail: 'Operação' },
  { id: 'oricIA', label: 'OricIA', detail: 'Conhecimento' },
  { id: 'predicia', label: 'PredicIA', detail: 'Estatística' },
  { id: 'gestao', label: 'Gestão', detail: 'Fornecedores' },
];

export default function OficIAWorkspace({
  activeTab,
  onTabChange,
  workshopName,
  platformAdmin,
  isWorkshopManager,
  onWorkshopUpdated,
  mechanicMode = false,
  ...props
}: Props) {
  const isOficiaHost = typeof window !== 'undefined' &&
    (window.location.hostname.startsWith('oficia.') || new URLSearchParams(window.location.search).get('view') === 'oficia');
  const [vehicle, setVehicle] = useState<VehicleContext>({ plate: '', chassis: '', make: '', model: '' });
  // Link profundo (ex.: vindo do portal.heniza.com): ?painel=plataforma
  // abre direto o painel Plataforma/Minha oficina. A Universidade OficIA
  // (AVA) mora fora, em universidade.heniza.com — aqui só o link.
  const initialPanel = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('painel')
    : null;
  const [panelOpen, setPanelOpen] = useState(initialPanel === 'plataforma');
  // Depois de aberto uma vez, o painel continua montado (escondido) para
  // não perder o código de convite recém-gerado ao fechar e reabrir.
  const [panelMounted, setPanelMounted] = useState(initialPanel === 'plataforma');

  const showPanelAccess = Boolean(platformAdmin || isWorkshopManager);
  const panelLabel = platformAdmin ? 'Plataforma HENIZA' : 'Minha oficina';
  const displayWorkshopName =
    workshopName?.trim() || (platformAdmin ? 'Plataforma HENIZA' : 'Minha oficina');

  const togglePanel = () => {
    setPanelMounted(true);
    setPanelOpen(!panelOpen);
  };

  return (
    <div className="space-y-4">
      {/* Topo do OficIA: oficina do usuário + acesso ao painel (só admin/gestor) */}
      {!mechanicMode && (<div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-tech-borda bg-tech-fundo px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Building2 className="h-4 w-4 shrink-0 text-tech-destaque" />
          <span className="truncate text-sm font-black text-white" title={displayWorkshopName}>
            {displayWorkshopName}
          </span>
          {platformAdmin && workshopName?.trim() && (
            <span className="shrink-0 rounded-full border border-tech-destaque/40 bg-tech-destaque/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-tech-destaque">
              Plataforma
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://universidade.heniza.com"
            target="_blank"
            rel="noopener noreferrer"
            title="Abre a Universidade OficIA (AVA) em nova aba — login próprio do usuário"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-tech-destaque/40 bg-tech-cartao px-3.5 py-2 text-xs font-black text-tech-destaque transition hover:bg-tech-destaque/10"
          >
            <GraduationCap className="h-4 w-4" />
            Universidade OficIA (AVA) ↗
          </a>
        {showPanelAccess && (
          <button
            type="button"
            onClick={togglePanel}
            aria-expanded={panelOpen}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-black transition ${
              panelOpen
                ? 'bg-tech-destaque text-tech-fundo'
                : 'border border-tech-destaque/40 bg-tech-cartao text-tech-destaque hover:bg-tech-destaque/10'
            }`}
          >
            {platformAdmin ? <ShieldCheck className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
            {panelLabel}
            <ChevronDown className={`h-4 w-4 transition ${panelOpen ? 'rotate-180' : ''}`} />
          </button>
        )}
        </div>
      </div>)}

      {!mechanicMode && showPanelAccess && panelMounted && (
        <div className={panelOpen ? '' : 'hidden'}>
          <PlatformPanel
            platformAdmin={platformAdmin}
            onWorkshopUpdated={onWorkshopUpdated}
            setSuccessToast={props.setSuccessToast}
          />
        </div>
      )}

      {!mechanicMode && !isOficiaHost && (<nav aria-label="Módulos do TrindIA" className="flex gap-2 overflow-x-auto rounded-xl border border-tech-borda bg-tech-fundo p-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            className={`min-w-[112px] rounded-lg px-3 py-2 text-left transition ${activeTab === tab.id ? 'bg-tech-destaque text-tech-fundo' : 'bg-tech-cartao text-slate-300 hover:text-white'}`}
          >
            <span className="block text-xs font-black">{tab.label}</span>
            <span className={`block text-[9px] ${activeTab === tab.id ? 'text-tech-fundo/70' : 'text-slate-500'}`}>{tab.detail}</span>
          </button>
        ))}
      </nav>)}

      <div className={mechanicMode || activeTab === 'oficia' ? '' : 'hidden'}>
        <OficIA
          {...props}
          mechanicMode={mechanicMode}
          onVehicleContextChange={setVehicle}
          platformAdmin={platformAdmin}
          onOpenPanel={showPanelAccess ? () => { setPanelMounted(true); setPanelOpen(true); window.scrollTo({ top: 0, behavior: 'smooth' }); } : undefined}
        />
      </div>
      {!mechanicMode && (<div className={activeTab === 'oricIA' ? '' : 'hidden'}>
        <OricIAConsole lang={props.lang} setSuccessToast={props.setSuccessToast} vehicle={vehicle} />
      </div>)}
      {!mechanicMode && (<div className={activeTab === 'predicia' ? '' : 'hidden'}>
        <PredicIAInsights plate={vehicle.plate} chassis={vehicle.chassis} />
      </div>)}
      {!mechanicMode && (<div className={activeTab === 'gestao' ? '' : 'hidden'}>
        <GestaoOficina setSuccessToast={props.setSuccessToast} />
      </div>)}
    </div>
  );
}
