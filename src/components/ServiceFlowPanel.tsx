import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Lock,
  ChevronRight,
  ClipboardList,
  AlertTriangle,
  Trash2,
  CloudDownload,
} from 'lucide-react';
import {
  ServiceFlowCase,
  FlowStage,
  STAGE_ORDER,
  STAGE_LABELS,
  getAllSlots,
  validateStagePhotos,
  createCase,
  upsertPhoto,
  setStageNotes,
  tryAdvance,
  saveCase,
  exportCasePayload,
  evidenceManifest,
} from '../services/serviceFlow';
import {
  validateImageFile,
  validateImageDataUrl,
  limitsForSlot,
} from '../services/imageValidation';
import { runEvidenceOcr, ocrMatchesSlot, type EvidenceOcrResult } from '../services/evidenceOcr';
import { importReceptionPayload } from '../services/receptionImport';
import { authHeaders } from '../services/onlineSession';

type Props = {
  plate?: string;
  chassis?: string;
  make?: string;
  model?: string;
  odometerKm?: number;
  diagnosisData?: Record<string, unknown> | null;
  setSuccessToast: (msg: string | null) => void;
  onCaseChange?: (c: ServiceFlowCase | null) => void;
};

function compressImage(file: File, maxW = 1280, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width);
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('canvas'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('image'));
    };
    img.src = url;
  });
}

export default function ServiceFlowPanel({
  plate = '',
  chassis = '',
  make = '',
  model = '',
  odometerKm,
  diagnosisData,
  setSuccessToast,
  onCaseChange,
}: Props) {
  const [open, setOpen] = useState(true);
  const [flow, setFlow] = useState<ServiceFlowCase | null>(null);
  const [remotePhotoUrls, setRemotePhotoUrls] = useState<Record<string, string>>({});
  const [remoteCases, setRemoteCases] = useState<Array<Record<string, any>>>([]);
  const [loadingRemoteCases, setLoadingRemoteCases] = useState(false);
  const [showRemoteCases, setShowRemoteCases] = useState(false);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const receptionImportRef = useRef<HTMLInputElement | null>(null);

  const stage = flow?.currentStage || 'entrada';
  const slots = useMemo(() => (stage === 'finalizado' ? [] : getAllSlots(stage)), [stage]);
  const stageRec = flow?.stages[stage as Exclude<FlowStage, 'finalizado'>];
  const validation =
    flow && stage !== 'finalizado'
      ? validateStagePhotos(stage, stageRec?.photos || [])
      : { ok: true, missing: [], message: '' };

  const update = (next: ServiceFlowCase) => {
    setFlow(next);
    void saveCase(next).catch((err) => {
      console.warn('[HENIZA] Falha ao persistir OS', err);
      setSuccessToast('A OS foi atualizada na tela, mas houve falha na persistência local.');
    });
    onCaseChange?.(next);
  };

  const startCase = () => {
    const c = createCase({ plate, chassis, make, model, odometerKm });
    update(c);
    setSuccessToast(`OS ${c.id} aberta — fotos no padrão com validação e OCR.`);
  };

  const onImportReception = async (file: File | null) => {
    if (!file) return;
    try {
      const payload: unknown = JSON.parse(await file.text());
      const result = await importReceptionPayload(payload);
      if (result.ok === false) {
        setSuccessToast(result.message);
        return;
      }
      setFlow(result.case);
      onCaseChange?.(result.case);
      setSuccessToast(`OS ${result.case.id} importada da recepção OficIA.`);
    } catch {
      setSuccessToast('Arquivo inválido. Selecione um pacote JSON exportado pela recepção OficIA.');
    } finally {
      if (receptionImportRef.current) receptionImportRef.current.value = '';
    }
  };

  const onPickPhoto = async (slotId: string, file: File | null) => {
    if (!flow || !file) return;
    const fileCheck = validateImageFile(file);
    if (!fileCheck.ok) {
      setSuccessToast(fileCheck.errors[0] || 'Arquivo inválido.');
      return;
    }
    try {
      const dataUrl = await compressImage(file);
      const limits = limitsForSlot(slotId);
      const result = await validateImageDataUrl(dataUrl, limits);
      if (result.ok === false) {
        setSuccessToast(
          'Validação reprovada: ' + (result.errors[0] || 'refaça a foto no padrão.')
        );
        return;
      }
      const validationMeta = {
        ok: true as const,
        width: result.metrics?.width,
        height: result.metrics?.height,
        brightness: result.metrics?.brightness,
        sharpness: result.metrics?.sharpness,
        errors: [] as string[],
      };

      let ocrNote = '';
      try {
        const ocr: EvidenceOcrResult = await runEvidenceOcr(dataUrl, slotId);
        const match = ocrMatchesSlot(slotId, ocr);
        ocrNote = match.message;
        if (/placa|odometro|scanner/i.test(slotId) && !match.ok) {
          setSuccessToast('OCR: ' + match.message);
        }
      } catch {
        ocrNote = '';
      }

      const next = upsertPhoto(
        flow,
        stage as FlowStage,
        slotId,
        dataUrl,
        ocrNote || undefined,
        validationMeta
      );
      update(next);
      setSuccessToast(
        `Foto OK · ${result.metrics?.width}×${result.metrics?.height}` +
          (ocrNote ? ` · ${ocrNote}` : '')
      );
    } catch {
      setSuccessToast('Falha ao processar/validar a imagem.');
    }
  };

  const loadServerCases = async () => {
    setLoadingRemoteCases(true);
    try {
      const response = await fetch('/api/sync?pull=1', { headers: authHeaders() });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.ok) {
        setSuccessToast(result?.error || 'Não foi possível consultar as OS sincronizadas.');
        return;
      }
      setRemoteCases(Array.isArray(result.cases) ? result.cases : []);
      setShowRemoteCases(true);
    } catch {
      setSuccessToast('Falha de conexão ao consultar as OS da oficina.');
    } finally {
      setLoadingRemoteCases(false);
    }
  };

  const openServerCase = (row: Record<string, any>) => {
    const snapshot = row.snapshot && typeof row.snapshot === 'object' ? row.snapshot : {};
    const rawStages = snapshot.stages && typeof snapshot.stages === 'object' ? snapshot.stages : {};
    const stages = Object.fromEntries(Object.entries(rawStages).map(([key, value]) => {
      const rec = value && typeof value === 'object' ? value as Record<string, any> : {};
      const photos = Array.isArray(rec.photos) ? rec.photos : (Array.isArray(rec.photoSlots) ? rec.photoSlots : []).map((photo: Record<string, any>) => ({
        slotId: String(photo.slotId || ''),
        photoId: photo.photoId ? String(photo.photoId) : undefined,
        capturedAt: String(photo.capturedAt || row.updatedAt || new Date().toISOString()),
        validation: { ok: photo.validated === true, width: photo.width, height: photo.height },
      }));
      return [key, {
        ...rec,
        stage: rec.stage || key,
        photos,
        notes: String(rec.notes || ''),
      }];
    }));
    const restored = {
      ...snapshot,
      id: String(row.id || snapshot.id || ''),
      plate: String(row.plate || snapshot.plate || ''),
      chassis: String(row.chassis || snapshot.chassis || ''),
      make: String(row.make || snapshot.make || ''),
      model: String(row.model || snapshot.model || ''),
      currentStage: String(row.currentStage || snapshot.currentStage || 'entrada'),
      stages,
      createdAt: String(snapshot.createdAt || row.createdAt || row.updatedAt || new Date().toISOString()),
      updatedAt: String(row.updatedAt || snapshot.updatedAt || new Date().toISOString()),
    } as ServiceFlowCase;
    setFlow(restored);
    setRemotePhotoUrls({});
    onCaseChange?.(restored);
    setShowRemoteCases(false);
    setSuccessToast('OS sincronizada carregada. Evidências privadas podem ser abertas individualmente.');
  };
  const loadRemotePhoto = async (photoId: string) => {
    if (!flow) return;
    try {
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          type: 'PHOTO_DOWNLOAD_URL',
          payload: { caseId: flow.id, photoId },
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.ok || !result?.url) {
        setSuccessToast(result?.error || 'Não foi possível abrir a evidência armazenada.');
        return;
      }
      setRemotePhotoUrls((current) => ({ ...current, [photoId]: result.url }));
    } catch {
      setSuccessToast('Falha de conexão ao buscar a evidência privada.');
    }
  };
  const removePhoto = (slotId: string) => {
    if (!flow) return;
    const rec = flow.stages[stage as FlowStage];
    if (!rec) return;
    const photos = (rec.photos || []).filter((p) => p.slotId !== slotId);
    update({
      ...flow,
      stages: { ...flow.stages, [stage]: { ...rec, photos } },
      updatedAt: new Date().toISOString(),
    });
  };

  const advance = () => {
    if (!flow) return;
    const result = tryAdvance(flow, {
      diagnosisSnapshot: diagnosisData || flow.diagnosisSnapshot || undefined,
    });
    if (result.ok === false) {
      setSuccessToast(result.message);
      return;
    }
    update(result.case);
    setSuccessToast(
      result.case.currentStage === 'finalizado'
        ? 'OS finalizada com evidências validadas.'
        : `Avançou para ${STAGE_LABELS[result.case.currentStage]}.`
    );
  };

  const copyManifest = () => {
    if (!flow) return;
    navigator.clipboard.writeText(JSON.stringify(exportCasePayload(flow), null, 2)).then(() => {
      setSuccessToast('Manifesto da OS copiado (ERP).');
    });
  };

  return (
    <section className="bg-tech-cartao rounded-2xl border border-emerald-500/30 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-emerald-400" />
          <div>
            <p className="text-xs font-black text-white uppercase tracking-wide">
              Fluxo OS · evidências + OCR
            </p>
            <p className="text-[10px] text-slate-400">
              Entrada → Diagnóstico → Serviço → Conclusão → Saída
            </p>
          </div>
        </div>
        <span className="text-[10px] font-bold text-emerald-300">{open ? 'Ocultar' : 'Abrir'}</span>
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-3 border-t border-tech-borda/60 pt-3">
          {!flow ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={startCase}
                className="w-full py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-xs font-black text-emerald-200"
              >
                Abrir OS e iniciar etapa Entrada
              </button>
              <input
                ref={receptionImportRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => onImportReception(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => void loadServerCases()}
                disabled={loadingRemoteCases}
                className="w-full py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs font-bold text-emerald-200 disabled:opacity-50"
              >
                {loadingRemoteCases ? 'Buscando OS...' : 'Buscar OS sincronizadas da oficina'}
              </button>
              {showRemoteCases && (
                <div className="space-y-1.5 rounded-xl border border-tech-borda p-2">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Ordens sincronizadas</p>
                  {remoteCases.length === 0 ? (
                    <p className="text-[11px] text-slate-500">Nenhuma OS sincronizada encontrada.</p>
                  ) : remoteCases.map((row) => (
                    <button
                      key={String(row.id)}
                      type="button"
                      onClick={() => openServerCase(row)}
                      className="w-full rounded-lg border border-tech-borda/70 px-2 py-2 text-left hover:border-emerald-500/50"
                    >
                      <span className="block text-[11px] font-bold text-white">{String(row.id)}</span>
                      <span className="block text-[10px] text-slate-400">
                        {String(row.plate || 'Sem placa')} · {String(row.make || '')} {String(row.model || '')} · {String(row.currentStage || '')}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() => receptionImportRef.current?.click()}
                className="w-full py-2.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-xs font-bold text-cyan-200"
              >
                Importar OS da recepção OficIA (.json)
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                {STAGE_ORDER.filter((s) => s !== 'finalizado').map((s) => {
                  const done = Boolean(flow.stages[s]?.completedAt);
                  const active = flow.currentStage === s;
                  return (
                    <span
                      key={s}
                      className={`text-[9px] px-2 py-1 rounded-full border font-bold ${
                        done
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                          : active
                            ? 'bg-tech-destaque/20 border-tech-destaque/40 text-tech-destaque'
                            : 'bg-tech-fundo border-tech-borda text-slate-500'
                      }`}
                    >
                      {done ? '✓ ' : active ? '● ' : ''}
                      {STAGE_LABELS[s]}
                    </span>
                  );
                })}
              </div>

              <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 text-[10px] leading-relaxed text-amber-100">As fotos são mantidas localmente até o servidor confirmar o envio. Com PostgreSQL e R2 privados configurados, o OficIA armazena os arquivos e libera leitura por link temporário autenticado; sem essa configuração, a fila mantém a evidência pendente.</p>

              <p className="text-[11px] text-slate-400">
                OS <span className="text-white font-bold">{flow.id}</span>
                {flow.plate ? ` · ${flow.plate}` : ''}
                {' · '}
                <span className="text-emerald-300">{STAGE_LABELS[flow.currentStage]}</span>
              </p>

              {flow.currentStage !== 'finalizado' && (
                <>
                  <div className="space-y-2">
                    {slots.map((slot) => {
                      const photo = (stageRec?.photos || []).find((p) => p.slotId === slot.id);
                      return (
                        <div
                          key={slot.id}
                          className={`rounded-xl border p-3 space-y-1.5 ${
                            slot.required && !photo?.validation?.ok
                              ? 'border-amber-500/40 bg-amber-500/5'
                              : photo?.validation?.ok
                                ? 'border-emerald-500/30 bg-emerald-500/5'
                                : 'border-tech-borda'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-white">
                                {slot.label}{' '}
                                {slot.required ? (
                                  <span className="text-amber-400 text-[10px]">OBRIGATÓRIA</span>
                                ) : (
                                  <span className="text-slate-500 text-[10px]">opcional</span>
                                )}
                              </p>
                              <p className="text-[10px] text-slate-400 leading-relaxed">
                                Padrão: {slot.pattern}
                              </p>
                            </div>
                            {photo && (
                              <button
                                type="button"
                                onClick={() => removePhoto(slot.id)}
                                className="text-slate-500 hover:text-red-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          {(photo?.dataUrl || (photo?.photoId && remotePhotoUrls[photo.photoId])) && (
                            <>
                              <img
                                src={photo.dataUrl || (photo.photoId ? remotePhotoUrls[photo.photoId] : undefined)}
                                alt={slot.label}
                                className="w-full max-h-36 object-cover rounded-lg border border-tech-borda"
                                onError={() => {
                                  if (!photo.photoId) return;
                                  setRemotePhotoUrls((current) => {
                                    const next = { ...current };
                                    delete next[photo.photoId!];
                                    return next;
                                  });
                                }}
                              />
                              {photo.validation?.ok && (
                                <p className="text-[10px] text-emerald-400">
                                  Validada · {photo.validation.width}×{photo.validation.height}
                                </p>
                              )}
                              {photo.note && (
                                <p className="text-[10px] text-cyan-300">OCR: {photo.note}</p>
                              )}
                            </>
                          )}
                          {photo?.photoId && !photo.dataUrl && !remotePhotoUrls[photo.photoId] && (
                            <button
                              type="button"
                              onClick={() => void loadRemotePhoto(photo.photoId!)}
                              className="w-full py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-[11px] font-bold text-cyan-200 flex items-center justify-center gap-1.5"
                            >
                              <CloudDownload className="w-3.5 h-3.5" />
                              Carregar evidência privada
                            </button>
                          )}
                          <input
                            ref={(el) => {
                              fileRefs.current[slot.id] = el;
                            }}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={(e) => onPickPhoto(slot.id, e.target.files?.[0] || null)}
                          />
                          <button
                            type="button"
                            onClick={() => fileRefs.current[slot.id]?.click()}
                            className="w-full py-2 rounded-lg border border-tech-borda text-[11px] font-bold text-slate-200 flex items-center justify-center gap-1.5"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            {photo ? 'Substituir foto' : 'Capturar + OCR'}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <label className="block text-xs text-slate-400 space-y-1">
                    <span>Notas da etapa</span>
                    <textarea
                      value={stageRec?.notes || ''}
                      onChange={(e) => {
                        if (!flow) return;
                        update(setStageNotes(flow, stage as FlowStage, e.target.value));
                      }}
                      rows={2}
                      className="w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white"
                    />
                  </label>

                  {!validation.ok && (
                    <div className="flex gap-2 text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
                      <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>{validation.message}</p>
                    </div>
                  )}

                  {flow.currentStage === 'diagnostico' &&
                    !diagnosisData &&
                    !flow.diagnosisSnapshot && (
                      <div className="flex gap-2 text-[11px] text-cyan-200 bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-3">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <p>
                          Rode o <strong>Diagnóstico com IA</strong> para amarrar o laudo antes do
                          Serviço.
                        </p>
                      </div>
                    )}

                  <button
                    type="button"
                    onClick={advance}
                    disabled={!validation.ok}
                    className="w-full py-3 rounded-xl bg-emerald-500 text-tech-fundo text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {validation.ok ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" /> Concluir etapa e avançar{' '}
                        <ChevronRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" /> Bloqueado — fotos validadas obrigatórias
                      </>
                    )}
                  </button>
                </>
              )}

              {flow.currentStage === 'finalizado' && (
                <p className="text-[11px] text-emerald-200 font-bold">
                  OS finalizada com evidências validadas.
                </p>
              )}

              <button
                type="button"
                onClick={copyManifest}
                className="w-full py-2 rounded-xl border border-tech-borda text-[11px] font-bold text-slate-300"
              >
                Copiar manifesto (ERP / locadora)
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
