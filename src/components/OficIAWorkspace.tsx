import React, { useEffect, useState } from 'react';
import OficIA from './OficIA';
import OricIAConsole from './OricIAConsole';
import PredicIAInsights from './PredicIAInsights';
import GestaoOficina from './GestaoOficina';

type Props = React.ComponentProps<typeof OficIA> & { initialTab?: (typeof tabs)[number]['id'] };
type VehicleContext = { plate: string; chassis: string; make: string; model: string };

const tabs = [
  { id: 'oficia', label: 'OficIA', detail: 'Operação' },
  { id: 'oricIA', label: 'OricIA', detail: 'Conhecimento' },
  { id: 'predicia', label: 'PredicIA', detail: 'Estatística' },
  { id: 'gestao', label: 'Gestão', detail: 'Fornecedores' },
] as const;

export default function OficIAWorkspace(props: Props) {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]['id']>(props.initialTab || 'oficia');
  useEffect(() => {
    if (props.initialTab) setActiveTab(props.initialTab);
  }, [props.initialTab]);
  const [vehicle, setVehicle] = useState<VehicleContext>({ plate: '', chassis: '', make: '', model: '' });

  return (
    <div className="space-y-4">
      <nav aria-label="Módulos do TrindIA" className="flex gap-2 overflow-x-auto rounded-xl border border-tech-borda bg-tech-fundo p-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            className={`min-w-[112px] rounded-lg px-3 py-2 text-left transition ${activeTab === tab.id ? 'bg-tech-destaque text-tech-fundo' : 'bg-tech-cartao text-slate-300 hover:text-white'}`}
          >
            <span className="block text-xs font-black">{tab.label}</span>
            <span className={`block text-[9px] ${activeTab === tab.id ? 'text-tech-fundo/70' : 'text-slate-500'}`}>{tab.detail}</span>
          </button>
        ))}
      </nav>

      <div className={activeTab === 'oficia' ? '' : 'hidden'}>
        <OficIA {...props} onVehicleContextChange={setVehicle} />
      </div>
      <div className={activeTab === 'oricIA' ? '' : 'hidden'}>
        <OricIAConsole lang={props.lang} setSuccessToast={props.setSuccessToast} vehicle={vehicle} />
      </div>
      <div className={activeTab === 'predicia' ? '' : 'hidden'}>
        <PredicIAInsights plate={vehicle.plate} chassis={vehicle.chassis} />
      </div>
      <div className={activeTab === 'gestao' ? '' : 'hidden'}>
        <GestaoOficina setSuccessToast={props.setSuccessToast} />
      </div>
    </div>
  );
}
