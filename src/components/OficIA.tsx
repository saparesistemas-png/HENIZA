import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Wrench, Search, Car
} from 'lucide-react';
import { SelectedLang } from '../data';
import { BRAZIL_AUTOMAKERS } from '../automakersData';
import { ALL_VEHICLE_BRANDS } from '../vehicleBrands';
import MultimodalMediaCapture from './MultimodalMediaCapture';
import DiagnosisResultFlow from './DiagnosisResultFlow';
import ObdLivePanel from './ObdLivePanel';
import SystemUpdateModule from './SystemUpdateModule';
import ServiceFlowPanel from './ServiceFlowPanel';
import OutboxStatusBadge from './OutboxStatusBadge';
import VehicleMemoryPanel from './VehicleMemoryPanel';
import RentalApprovalPanel from './RentalApprovalPanel';
import ClientTrustPanel from './ClientTrustPanel';
import ReceptionPanel from './ReceptionPanel';
import ShopLearningPanel from './ShopLearningPanel';
import PartProofPanel from './PartProofPanel';
import ReverseLogisticsPanel from './ReverseLogisticsPanel';
import SuppliersPanel from './SuppliersPanel';
import VideoModePanel from './VideoModePanel';
import SectorBoard, { normalizeSector, SECTOR_LABELS } from './SectorBoard';
import OficIAAssistant from './OficIAAssistant';
import OficSimpleDiagnosis from './OficSimpleDiagnosis';
import { freshCheapChecks, partsFromBudget, type CheapCheck, type PartProofItem } from '../services/partProof';
import {
  recordDiagnosisEvent,
  buildMemoryHint,
  updatePidBaselines,
  touchVehicleProfile,
} from '../services/vehicleMemory';
import { getObdLiveSession, PID_DEFS } from '../services/obdLive';
import { authHeaders } from '../services/onlineSession';

interface OficIAProps {
  lang: SelectedLang;
  isOffline: boolean;
  setSuccessToast: (msg: string | null) => void;
  inventory: any[];
  setInventory: React.Dispatch<React.SetStateAction<any[]>>;
  maintenanceHistory: any[];
  setMaintenanceHistory: React.Dispatch<React.SetStateAction<any[]>>;
  mobileBudgets: any[];
  setMobileBudgets: React.Dispatch<React.SetStateAction<any[]>>;
  agendaEvents: any[];
  setAgendaEvents: React.Dispatch<React.SetStateAction<any[]>>;
  saveToStorage: (inv: any, hist: any, budgets?: any, events?: any, stocks?: any) => void;
  onVehicleContextChange?: (context: { plate: string; chassis: string; make: string; model: string }) => void;
  authSector?: string;
  authIsAdmin?: boolean;
  platformAdmin?: boolean;
  onOpenPanel?: () => void;
  mechanicMode?: boolean;
}

export default function OficIA({
  isOffline,
  setSuccessToast,
  inventory,
  maintenanceHistory,
  mobileBudgets,
  setMobileBudgets,
  saveToStorage,
  onVehicleContextChange,
  authSector,
  authIsAdmin,
  platformAdmin,
  onOpenPanel,
  mechanicMode = false,
}: OficIAProps) {
  const mySector = normalizeSector(authSector, authIsAdmin);
  const [viewSector, setViewSector] = useState<string>(mySector);
  const [showTools, setShowTools] = useState(false);
  const show = (...sectors: string[]) => viewSector === 'gestor' || sectors.includes(viewSector);
  const [plate, setPlate] = useState('');
  const [chassis, setChassis] = useState('');
  const [odometerKm, setOdometerKm] = useState('');
  const [selectedMakerId, setSelectedMakerId] = useState('');
  const [selectedModelName, setSelectedModelName] = useState('');
  const [customMake, setCustomMake] = useState('');
  const [isEvAlternativeMode, setIsEvAlternativeMode] = useState(false);
  const [symptomQuery, setSymptomQuery] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedVideo, setAttachedVideo] = useState<string | null>(null);
  const [attachedAudio, setAttachedAudio] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<any>(null);
  const [partsProof, setPartsProof] = useState<PartProofItem[]>([]);
  const [cheapChecks, setCheapChecks] = useState<CheapCheck[]>(freshCheapChecks());
  const [whatsappShareUrl, setWhatsappShareUrl] = useState('');
  const [vehicleLookup, setVehicleLookup] = useState<{
    status: 'idle' | 'loading' | 'found' | 'partial' | 'error';
    message: string;
    data?: {
      make?: string | null;
      model?: string | null;
      version?: string | null;
      manufacturingYear?: number | string | null;
      modelYear?: number | string | null;
      color?: string | null;
      fuel?: string | null;
      city?: string | null;
      uf?: string | null;
      situation?: string | null;
      fipe?: { modelo?: string | null; valor?: number | null; valorTexto?: string | null; referencia?: string | null } | null;
      fipeVersions?: { modelo?: string | null; valor?: number | null; valorTexto?: string | null }[];
    };
    source?: string;
    cached?: boolean;
  }>({ status: 'idle', message: '' });
  const lastPlateLookupRef = useRef('');
  const [fipeChoice, setFipeChoice] = useState(0);
  const [plateConfigured, setPlateConfigured] = useState(false);
  useEffect(() => {
    fetch('/api/vehicle-lookup?status=1', { headers: authHeaders() })
      .then((r) => r.json())
      .then((j) => setPlateConfigured(Boolean(j?.configured)))
      .catch(() => setPlateConfigured(false));
  }, []);

  const currentMaker = useMemo(
    () => BRAZIL_AUTOMAKERS.find((m) => m.id === selectedMakerId) || null,
    [selectedMakerId]
  );
  const makeName = currentMaker?.name || customMake || vehicleLookup.data?.make || '';
  const modelName = selectedModelName || (!currentMaker ? vehicleLookup.data?.model : '') || '';

  // Consulta por placa só no botão (confirma a placa antes de gastar cota);
  // placa já conhecida volta do cadastro da oficina sem gastar.
  const lookupPlate = async (refresh = false) => {
    const normalized = plate.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const valid = /^[A-Z]{3}[0-9]{4}$/.test(normalized) || /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(normalized);
    if (!valid) {
      setVehicleLookup({ status: 'error', message: 'Placa completa primeiro (7 caracteres).' });
      return;
    }
    lastPlateLookupRef.current = normalized;
    setVehicleLookup({ status: 'loading', message: refresh ? 'Atualizando dados da placa...' : 'Buscando dados da placa...' });
    try {
      const response = await fetch('/api/vehicle-lookup', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ plate: normalized, refresh }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) throw new Error(payload?.error || 'Consulta por placa indisponível. Preenche na mão.');
      const data = payload.data || {};
      setFipeChoice(0);
      setVehicleLookup({
        status: 'found',
        message: payload.note || 'Dados encontrados. Confira antes de confirmar.',
        data,
        source: payload.cached ? 'cadastro da oficina' : payload.testMode ? 'consulta por placa (modo teste)' : 'consulta por placa',
        cached: Boolean(payload.cached),
      });
      const apiMake = String(data.make || '').toLowerCase();
      const maker = BRAZIL_AUTOMAKERS.find((item) => {
        const name = item.name.toLowerCase();
        return name.includes(apiMake) || apiMake.includes(name.split(' ')[0]) ||
          (apiMake === 'vw' && name.includes('volkswagen')) ||
          (apiMake === 'gm' && name.includes('chevrolet'));
      });
      if (maker) setSelectedMakerId(maker.id);
      if (data.model) setSelectedModelName(String(data.model));
    } catch (error) {
      setVehicleLookup({
        status: 'error',
        message: error instanceof Error ? error.message : 'Falha na consulta por placa. Preenche na mão.',
      });
    }
  };

  useEffect(() => {
    onVehicleContextChange?.({ plate, chassis, make: makeName, model: modelName });
  }, [plate, chassis, makeName, modelName, onVehicleContextChange]);

  const handleMakerChange = (value: string) => {
    const maker = BRAZIL_AUTOMAKERS.find(
      (m) => m.name.toLowerCase() === value.trim().toLowerCase()
    );
    setSelectedMakerId(maker ? maker.id : '');
    setCustomMake(maker ? '' : value);
    setSelectedModelName('');
    setIsEvAlternativeMode(false);
  };

  const handleModelChange = (modelName: string) => {
    setSelectedModelName(modelName);
    const model = currentMaker?.models.find((m) => m.name === modelName);
    if (model) {
      setIsEvAlternativeMode(model.category === 'EV' || model.category === 'HYBRID');
    }
  };

  const handleNewDiagnosis = () => {
    setAiResponse(null);
    setSymptomQuery('');
    setAttachedImage(null);
    setAttachedVideo(null);
    setAttachedAudio(null);
    setSuccessToast('Tela limpa para novo diagnóstico.');
  };

  const handleRunDiagnosis = async () => {
    const fullQuery = symptomQuery.trim();
    const hasLiveObd = Object.keys(getObdLiveSession().snapshot().samples || {}).length > 0;
    if (!fullQuery && !attachedImage && !attachedVideo && !attachedAudio && !chassis && !hasLiveObd) {
      setSuccessToast('Informe relato, código, chassi, OBD ao vivo, áudio ou imagem.');
      return;
    }

    setAiLoading(true);
    setAiResponse(null);

    try {
      let rawData: any = null;

      if (!isOffline) {
        const obdSnap = getObdLiveSession().snapshot();
        const liveObd = Object.values(obdSnap.samples || {})
          .filter(Boolean)
          .map((s: any) => ({
            id: s.id,
            name: s.name || PID_DEFS.find((p) => p.id === s.id)?.name,
            value: s.value,
            unit: s.unit,
            ok: s.ok,
          }));

        const liveHint = liveObd.length > 0 ? getObdLiveSession().buildSymptomHint() : '';
        const kmPart = odometerKm ? ` Odômetro ${odometerKm} km.` : '';
        const descriptionBase =
          (fullQuery ||
            `Diagnóstico de rotina para ${makeName} ${modelName}`) + kmPart;
        const memoryHint = await buildMemoryHint(plate, chassis);
        if (liveObd.length) {
          void updatePidBaselines(
            plate,
            chassis,
            liveObd.map((s: any) => ({
              id: s.id,
              name: s.name,
              value: Number(s.value),
              unit: s.unit,
            }))
          );
        }
        void touchVehicleProfile({
          plate,
          chassis,
          make: makeName,
          model: selectedModelName,
          odometerKm: odometerKm ? Number(odometerKm) : undefined,
        });

        const descriptionMerged = [descriptionBase, liveHint, memoryHint]
          .filter(Boolean)
          .join('\n');

        const payload = {
          description: descriptionMerged,
          mode: attachedVideo
            ? 'video'
            : attachedImage
              ? 'photo'
              : attachedAudio
                ? 'audio'
                : 'description',
          image: attachedImage,
          video: attachedVideo,
          audio: attachedAudio,
          plate,
          chassis,
          make: makeName,
          model: selectedModelName,
          isEvAlternative: isEvAlternativeMode,
          liveObd: liveObd.length ? liveObd : undefined,
          odometerKm: odometerKm ? Number(odometerKm) : undefined,
        };

        const res = await fetch('/api/diagnose', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (json?.ok && json?.data) {
          rawData = json.data;
        }
      }

      if (!rawData) {
        rawData = {
          problemName: fullQuery.slice(0, 80) || 'Diagnóstico offline',
          severity: 'Média',
          diagnosticNotes:
            'Modo offline ou API indisponível. Confirme códigos no scanner e valide no veículo.',
          correctiveChecklist: [
            'Ler códigos OBD2',
            'Verificar bateria e massas',
            'Inspecionar chicotes',
          ],
          preventiveChecklist: ['Óleo e filtros no prazo', 'Revisões conforme manual'],
          budgetItems: [
            { item: 'Diagnóstico eletrônico', category: 'Mão de Obra', estimatedCost: 180 },
          ],
          source: 'OficIA (base local — conferir no carro)',
        };
      }

      setAiResponse(rawData);
      setPartsProof(partsFromBudget(rawData?.budgetItems));
      setCheapChecks(freshCheapChecks());

      void recordDiagnosisEvent({
        plate,
        chassis,
        make: makeName,
        model: selectedModelName,
        odometerKm: odometerKm ? Number(odometerKm) : undefined,
        problemName: rawData.problemName,
        severity: rawData.severity,
        diagnosticNotes: rawData.diagnosticNotes,
        symptomQuery: fullQuery,
        source: rawData.source || 'OficIA',
      });

      const shareText: string = rawData.customerMessage
        ? String(rawData.customerMessage)
        : [
        `Oficina — ${makeName} ${selectedModelName}`,
        `Placa: ${plate}`,
        odometerKm ? `Km: ${odometerKm}` : '',
        `Diagnóstico: ${rawData.problemName || ''}`,
        rawData.diagnosticNotes || '',
      ]
        .filter(Boolean)
        .join('\n');
      setWhatsappShareUrl(`https://wa.me/?text=${encodeURIComponent(shareText)}`);
      setSuccessToast('Diagnóstico fechado. Histórico do carro atualizado neste aparelho.');
    } catch (err) {
      console.error(err);
      setSuccessToast('Erro ao gerar diagnóstico. Tente novamente.');
    } finally {
      setAiLoading(false);
    }
  };

  if (mechanicMode || !showTools) {
    return (
      <OficSimpleDiagnosis
        isOffline={isOffline}
        setSuccessToast={setSuccessToast}
        onOpenTools={() => setShowTools(true)}
        mechanicMode={mechanicMode}
        onVehicleContextChange={onVehicleContextChange}
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 animate-fadeIn max-w-5xl mx-auto px-1 sm:px-0">
      <button
        type="button"
        onClick={() => setShowTools(false)}
        className="rounded-xl border border-tech-destaque/40 bg-tech-cartao px-4 py-3 text-sm font-black text-tech-destaque"
      >
        ← Voltar para o OFI
      </button>
      <div className="bg-tech-cartao border border-tech-borda rounded-xl p-4 sm:p-5 shadow-lg">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-tech-fundo border border-tech-destaque/40 flex items-center justify-center text-tech-destaque">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">
                Ofic<span className="text-tech-destaque">IA</span>
              </h2>
              <p className="text-xs text-slate-400">
                Recepção → Triagem → Diagnóstico → Orçamento → Execução → Entrega
              </p>
            </div>
          </div>
          <OutboxStatusBadge />
        </div>
      </div>

      <SectorBoard
        mySector={mySector}
        setSuccessToast={setSuccessToast}
        onSelectCar={(os) => {
          setPlate(os.plate);
          if (os.symptom) setSymptomQuery((prev) => prev || os.symptom);
          setViewSector(os.sector);
        }}
      />

      <div className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Tela do setor">
        {(mySector === 'gestor' ? ['gestor'] : []).concat(['recepcao','triagem','diagnostico','orcamento','execucao','entrega']).map((s) => (
          <button key={s} type="button" onClick={() => setViewSector(s)}
            className={`shrink-0 rounded-lg px-3 py-2 text-xs font-black ${viewSector === s ? 'bg-tech-destaque text-tech-fundo' : 'bg-tech-cartao text-slate-300 border border-tech-borda'}`}>
            {s === 'gestor' ? 'Tudo (gestor)' : SECTOR_LABELS[s]}{s === mySector ? ' · você' : ''}
          </button>
        ))}
      </div>

      {show('recepcao') && (
      <ReceptionPanel
        plate={plate}
        vehicleLabel={`${makeName} ${selectedModelName}`}
        odometerKm={odometerKm ? Number(odometerKm) : undefined}
        onApply={({ plate: nextPlate, odometerKm: nextKm, complaint }) => {
          if (nextPlate) setPlate(nextPlate);
          if (nextKm) setOdometerKm(String(nextKm));
          if (complaint) setSymptomQuery((prev) => prev || complaint);
        }}
        setSuccessToast={setSuccessToast}
      />
      )}

      {show('triagem', 'diagnostico') && (
      <section id="tela-descricao" className="bg-tech-cartao border border-tech-borda rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 text-tech-destaque">
          <Car className="w-4 h-4" />
          <h3 className="text-xs font-black uppercase tracking-wide">Dados do veículo</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs text-slate-400 space-y-1">
            <span>Placa</span>
            <input
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7))}
              placeholder="ABC1D23"
              maxLength={7}
              autoCapitalize="characters"
              className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white"
            />
            {plateConfigured && (
              <button type="button" disabled={vehicleLookup.status === 'loading' || plate.length !== 7}
                onClick={() => void lookupPlate(false)}
                className="mt-1 w-full py-2.5 rounded-lg bg-tech-destaque text-tech-fundo text-sm font-black disabled:opacity-50">
                {vehicleLookup.status === 'loading' ? 'Buscando…' : 'Buscar dados da placa'}
              </button>
            )}
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span>Chassi / VIN</span>
            <input
              value={chassis}
              onChange={(e) => setChassis(e.target.value.toUpperCase())}
              className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span>Odômetro (km)</span>
            <input
              value={odometerKm}
              onChange={(e) => setOdometerKm(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Ex.: 85000"
              inputMode="numeric"
              className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="text-xs text-slate-400 space-y-1">
            <span>Marca — todas as marcas, digite para buscar</span>
            <input
              value={currentMaker?.name || customMake}
              onChange={(e) => handleMakerChange(e.target.value)}
              list="oficia-marcas"
              placeholder="Ex.: Fiat, Toyota, BYD… ou qualquer outra"
              className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white"
            />
            <datalist id="oficia-marcas">
              {ALL_VEHICLE_BRANDS.map((b) => (<option key={b} value={b} />))}
              {BRAZIL_AUTOMAKERS.map((m) => (<option key={m.id} value={m.name} />))}
            </datalist>
          </label>
          <label className="text-xs text-slate-400 space-y-1 sm:col-span-2">
            <span>Modelo — qualquer modelo, digite livre</span>
            <input
              value={selectedModelName}
              onChange={(e) => handleModelChange(e.target.value)}
              list="oficia-modelos"
              placeholder="Ex.: Onix Plus 1.0 Turbo 2022"
              className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white"
            />
            <datalist id="oficia-modelos">
              {(currentMaker?.models || []).map((m) => (<option key={m.name} value={m.name} />))}
            </datalist>
          </label>
        </div>

        {vehicleLookup.status !== 'idle' && (
          <div className={`rounded-lg border p-3 text-xs ${vehicleLookup.status === 'found' ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-200' : vehicleLookup.status === 'error' ? 'border-rose-500/30 bg-rose-500/5 text-rose-200' : 'border-amber-500/30 bg-amber-500/5 text-amber-100'}`}>
            <div className="flex items-center justify-between gap-2">
              <span>{vehicleLookup.status === 'loading' ? 'Consultando placa...' : vehicleLookup.message}</span>
              {vehicleLookup.status !== 'loading' && plate.length === 7 && (
                <button type="button" onClick={() => void lookupPlate(true)} className="shrink-0 underline">Atualizar consulta</button>
              )}
            </div>
            {vehicleLookup.status === 'found' && vehicleLookup.data && (
              <p className="mt-2 text-[11px] text-slate-300">
                {[vehicleLookup.data.version, vehicleLookup.data.manufacturingYear, vehicleLookup.data.modelYear, vehicleLookup.data.color, vehicleLookup.data.fuel, [vehicleLookup.data.city, vehicleLookup.data.uf].filter(Boolean).join('/'), vehicleLookup.data.situation].filter(Boolean).join(' · ')}
                {' '}· Fonte: {vehicleLookup.source || 'consulta por placa'} · editável acima
              </p>
            )}
            {vehicleLookup.status === 'found' && vehicleLookup.data?.fipeVersions && vehicleLookup.data.fipeVersions.length > 1 ? (
              <label className="block mt-2 text-[11px] text-slate-300 space-y-1">
                <span>Versão FIPE (escolhe a certa)</span>
                <select value={fipeChoice} onChange={(e) => setFipeChoice(Number(e.target.value))}
                  className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white">
                  {vehicleLookup.data.fipeVersions.map((v, i) => (
                    <option key={i} value={i}>
                      {[v.modelo, v.valorTexto || (v.valor ? `R$ ${Number(v.valor).toLocaleString('pt-BR')}` : '')].filter(Boolean).join(' · ')}
                    </option>
                  ))}
                </select>
              </label>
            ) : vehicleLookup.status === 'found' && vehicleLookup.data?.fipe ? (
              <p className="mt-1 text-[11px] text-slate-300">
                FIPE: {vehicleLookup.data.fipe.modelo || ''} {vehicleLookup.data.fipe.valorTexto || (vehicleLookup.data.fipe.valor ? `R$ ${Number(vehicleLookup.data.fipe.valor).toLocaleString('pt-BR')}` : '')}
                {vehicleLookup.data.fipe.referencia ? ` · ${vehicleLookup.data.fipe.referencia}` : ''}
              </p>
            ) : null}
          </div>
        )}

        <VehicleMemoryPanel plate={plate} chassis={chassis} />

        <ServiceFlowPanel
          plate={plate}
          chassis={chassis}
          make={makeName}
          model={selectedModelName}
          odometerKm={odometerKm ? Number(odometerKm) : undefined}
          diagnosisData={aiResponse}
          setSuccessToast={setSuccessToast}
        />

        <label className="block text-xs text-slate-400 space-y-1">
          <span>O que o carro apresenta / código do scanner</span>
          <textarea
            value={symptomQuery}
            onChange={(e) => setSymptomQuery(e.target.value)}
            rows={3}
            placeholder="Ex.: P0300, motor falhando, luz da injeção acesa…"
            className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white"
          />
        </label>

        <SystemUpdateModule
          setSuccessToast={setSuccessToast}
          onInjectSymptom={(text) =>
            setSymptomQuery((prev) => (prev ? prev + '\n' + text : text))
          }
        />

        <ObdLivePanel
          setSuccessToast={setSuccessToast}
          onInjectSymptom={(text) =>
            setSymptomQuery((prev) => (prev ? prev + '\n' + text : text))
          }
          onRequestDiagnosis={() => {
            void handleRunDiagnosis();
          }}
        />

        <MultimodalMediaCapture
          onAddTranscript={(t: string) =>
            setSymptomQuery((prev) => (prev ? prev + ' ' + t : t).trim())
          }
          onAttachImage={(b64: string) => setAttachedImage(b64)}
          onAttachVideo={(b64: string) => setAttachedVideo(b64)}
          onAttachAudio={(b64: string) => setAttachedAudio(b64)}
          onClearMedia={(type: 'image' | 'video' | 'audio') => {
            if (type === 'image') setAttachedImage(null);
            if (type === 'video') setAttachedVideo(null);
            if (type === 'audio') setAttachedAudio(null);
          }}
          attachedImage={attachedImage}
          attachedVideo={attachedVideo}
          attachedAudio={attachedAudio}
        />

        <button
          type="button"
          disabled={aiLoading}
          onClick={handleRunDiagnosis}
          className="w-full py-3 rounded-xl bg-tech-destaque text-tech-fundo text-sm font-black flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {aiLoading ? (
            'Conferindo sintoma, código e histórico...'
          ) : (
            <>
              <Search className="w-4 h-4" />
              Fechar diagnóstico
            </>
          )}
        </button>
      </section>
      )}

      {aiResponse && (
        <>
          {show('diagnostico','orcamento') && (
          <DiagnosisResultFlow
            data={aiResponse}
            vehicleLabel={`${makeName} ${selectedModelName}`}
            plate={plate}
            chassis={chassis}
            whatsappShareUrl={whatsappShareUrl}
            setSuccessToast={setSuccessToast}
            onNewDiagnosis={handleNewDiagnosis}
            onConfirmBudget={(items, total) => {
              const newBudgetObj = {
                id: `OS-${Date.now()}`,
                cliente: `Proprietário (${plate})`,
                veiculo: `${makeName} ${selectedModelName} - Placa: ${plate}`,
                valor: `R$ ${total.toFixed(2)}`,
                status: 'Aprovado',
                data: new Date().toLocaleDateString('pt-BR'),
                items,
              };
              const updatedBudgets = [newBudgetObj, ...mobileBudgets];
              setMobileBudgets(updatedBudgets);
              saveToStorage(inventory, maintenanceHistory, updatedBudgets);
              // Oficina aprovou: cada peça entra prevista na logística reversa.
              void fetch('/api/reverse-logistics', {
                method: 'POST', headers: authHeaders(),
                body: JSON.stringify({
                  action: 'planned',
                  rootKey: `interno-${plate || 'sem-placa'}-${String(aiResponse?.problemName || 'servico').slice(0, 60)}`,
                  parts: partsProof.length
                    ? partsProof.map((p) => ({ name: p.name, category: p.oldPart?.category, label: p.oldPart?.label }))
                    : items.filter((i: any) => !/m[aã]o de obra|servi[çc]o/i.test(`${i.category || ''} ${i.item}`)).map((i: any) => ({ name: i.item })),
                }),
              }).then(() => setSuccessToast('Orçamento aprovado — peças entraram previstas na logística reversa.')).catch(() => {});
            }}
            onOverrideSubmit={(mechanicNotes) => {
              setAiResponse((prev: any) => ({
                ...prev,
                mechanicOverride: mechanicNotes,
                diagnosticNotes: `${prev?.diagnosticNotes || ''}\n\n[Profissional] ${mechanicNotes}`,
              }));
            }}
          />
          )}

          {show('diagnostico','execucao') && (
          <PartProofPanel
            vehicleLabel={`${makeName} ${selectedModelName}`}
            plate={plate}
            parts={partsProof}
            setParts={setPartsProof}
            cheapChecks={cheapChecks}
            setCheapChecks={setCheapChecks}
            setSuccessToast={setSuccessToast}
          />
          )}

          {show('entrega') && (
          <ShopLearningPanel
            diagnosis={aiResponse}
            partsProof={partsProof}
            make={makeName}
            model={selectedModelName}
            year={vehicleLookup.data?.modelYear ? String(vehicleLookup.data.modelYear) : undefined}
            symptom={symptomQuery}
            setSuccessToast={setSuccessToast}
          />
          )}

          {show('execucao','entrega') && (
          <ReverseLogisticsPanel setSuccessToast={setSuccessToast} />
          )}

          {show('orcamento','execucao') && (
          <SuppliersPanel setSuccessToast={setSuccessToast} />
          )}

          {show('entrega') && (
          <VideoModePanel
            vehicleLabel={`${makeName} ${selectedModelName}`}
            plate={plate}
            problemName={aiResponse.problemName}
            symptom={symptomQuery}
            customerText={aiResponse.customerText}
            partsProof={partsProof}
            setSuccessToast={setSuccessToast}
          />
          )}

          {show('orcamento','entrega') && (
          <ClientTrustPanel
            plate={plate}
            chassis={chassis}
            vehicleLabel={`${makeName} ${selectedModelName}`}
            problemName={aiResponse.problemName}
            diagnosticNotes={aiResponse.customerText || aiResponse.diagnosticNotes}
            budgetItems={aiResponse.budgetItems}
            budgetTotal={(aiResponse.budgetItems || []).reduce(
              (s: number, i: any) => s + (Number(i.estimatedCost) || 0),
              0
            )}
            evidenceImage={attachedImage}
            partsProof={partsProof}
            cheapChecks={cheapChecks}
            setSuccessToast={setSuccessToast}
          />
          )}

          {show('orcamento') && (
          <RentalApprovalPanel
            plate={plate}
            chassis={chassis}
            vehicleLabel={`${makeName} ${selectedModelName}`}
            problemName={aiResponse.problemName}
            diagnosticNotes={aiResponse.diagnosticNotes}
            budgetItems={aiResponse.budgetItems}
            budgetTotal={(aiResponse.budgetItems || []).reduce(
              (s: number, i: any) => s + (Number(i.estimatedCost) || 0),
              0
            )}
            setSuccessToast={setSuccessToast}
          />
          )}
        </>
      )}

      {!aiResponse && (
        <>
          <ShopLearningPanel setSuccessToast={setSuccessToast} />
          <ReverseLogisticsPanel setSuccessToast={setSuccessToast} />
          <SuppliersPanel setSuccessToast={setSuccessToast} />
        </>
      )}

      <OficIAAssistant
        sector={mySector}
        viewSector={viewSector}
        platformAdmin={platformAdmin}
        onGoSector={(s) => {
          setViewSector(s);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenPanel={onOpenPanel}
      />
    </div>
  );
}
