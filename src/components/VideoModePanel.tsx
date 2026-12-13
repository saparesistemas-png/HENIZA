import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Clapperboard, Copy, Download, Maximize, ShieldAlert } from 'lucide-react';
import { authHeaders } from '../services/onlineSession';
import { buildVideoScript, socialLinks, type VideoTone } from '../services/videoMode';
import type { PartProofItem } from '../services/partProof';

type Props = {
  vehicleLabel: string;
  plate?: string;
  problemName?: string;
  symptom?: string;
  customerText?: string;
  partsProof?: PartProofItem[];
  setSuccessToast: (msg: string | null) => void;
};

const inputCls = 'w-full rounded-lg bg-tech-fundo border border-tech-borda px-3 py-2 text-sm text-white';
const btnCls = 'rounded-lg bg-tech-cartao border border-tech-borda px-3 py-2 text-xs font-bold text-slate-200';

export default function VideoModePanel({ vehicleLabel, plate, problemName, symptom, customerText, partsProof, setSuccessToast }: Props) {
  const [consent, setConsent] = useState<'sim' | 'nao' | ''>('');
  const [showPlate, setShowPlate] = useState(false);
  const [tone, setTone] = useState<VideoTone>('direto');
  const [shopName, setShopName] = useState(() => localStorage.getItem('oficia-shop-name') || '');
  const [city, setCity] = useState(() => localStorage.getItem('oficia-shop-city') || '');
  const [aiLines, setAiLines] = useState<string[] | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saved, setSaved] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoName, setVideoName] = useState('');
  const [teleprompter, setTeleprompter] = useState(false);
  const [lineIdx, setLineIdx] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);

  const local = useMemo(
    () => buildVideoScript({ vehicleLabel, plate, problemName, symptom, customerText, partsProof, shopName, city }, tone, consent === 'sim', showPlate),
    [vehicleLabel, plate, problemName, symptom, customerText, partsProof, shopName, city, tone, consent, showPlate]
  );
  const lines = aiLines || local.lines;
  const scriptText = lines.map((l, i) => `${i + 1}. ${l}`).join('\n');

  useEffect(() => { localStorage.setItem('oficia-shop-name', shopName); }, [shopName]);
  useEffect(() => { localStorage.setItem('oficia-shop-city', city); }, [city]);
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);

  const copy = async (text: string, msg: string) => {
    try { await navigator.clipboard.writeText(text); setSuccessToast(msg); }
    catch { setSuccessToast('Não deu para copiar automaticamente — seleciona o texto e copia na mão.'); }
  };

  const generateWithAi = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/video', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ action: 'script', tone, consent: consent === 'sim', vehicleLabel, problemName, symptom, lines: local.lines }),
      });
      const json = await res.json();
      if (json.ok && Array.isArray(json.lines) && json.lines.length) {
        setAiLines(json.lines);
        setSuccessToast('Roteiro lapidado — confere se está com a sua cara antes de gravar.');
      } else {
        setAiLines(null);
        setSuccessToast('Roteiro montado com os dados do caso (sem lapidação agora).');
      }
    } catch {
      setAiLines(null);
      setSuccessToast('Roteiro montado com os dados do caso (sem lapidação agora).');
    } finally { setGenerating(false); }
  };

  const saveMeta = async (networks: string[] = []) => {
    try {
      const res = await fetch('/api/video', {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          action: 'save', vehicleLabel, problemName, tone, consent: consent === 'sim',
          title: local.title, script: scriptText, caption: local.caption, networks,
        }),
      });
      const json = await res.json();
      if (json.ok) { setSaved(true); setSuccessToast('Roteiro e legenda guardados no caso. O vídeo fica no seu aparelho.'); }
      else setSuccessToast(json.error || 'Não deu para guardar agora.');
    } catch { setSuccessToast('Não deu para guardar agora.'); }
  };

  const onVideo = (file?: File | null) => {
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoUrl(URL.createObjectURL(file));
    setVideoName(file.name);
  };

  const openFullscreen = () => {
    setTeleprompter(true);
    setLineIdx(0);
    setTimeout(() => { void promptRef.current?.requestFullscreen?.().catch(() => {}); }, 50);
  };

  return (
    <section className="rounded-xl border border-tech-borda bg-tech-fundo p-4 space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-black text-white">
        <Clapperboard className="h-4 w-4 text-tech-destaque" /> Modo vídeo · gravar o serviço
      </h3>
      <p className="text-xs text-slate-400">Roteiro do caso real, legenda pronta e publicação onde você quiser. O vídeo fica no seu aparelho.</p>

      <div className="rounded-lg border border-tech-borda bg-tech-cartao p-3 space-y-2">
        <p className="text-xs font-bold text-white">O cliente autorizou mostrar o carro?</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setConsent('sim')} className={`${btnCls} ${consent === 'sim' ? 'bg-tech-destaque text-tech-fundo' : ''}`}>Autorizou</button>
          <button type="button" onClick={() => { setConsent('nao'); setShowPlate(false); }} className={`${btnCls} ${consent === 'nao' ? 'bg-tech-destaque text-tech-fundo' : ''}`}>Não autorizou</button>
        </div>
        {consent === 'nao' && (
          <p className="flex gap-1 text-xs text-amber-300"><ShieldAlert className="h-4 w-4 shrink-0" /> Sem autorização: roteiro e legenda sem placa, nome ou rosto. Não filma placa, documento nem o cliente.</p>
        )}
        {consent === 'sim' && (
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input type="checkbox" checked={showPlate} onChange={(e) => setShowPlate(e.target.checked)} />
            Mostrar placa mascarada no roteiro (por padrão fica escondida)
          </label>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input className={inputCls} placeholder="Nome da oficina" value={shopName} onChange={(e) => setShopName(e.target.value)} />
        <input className={inputCls} placeholder="Cidade" value={city} onChange={(e) => setCity(e.target.value)} />
      </div>
      <div className="flex flex-wrap gap-2">
        {([['direto', 'Direto'], ['didatico', 'Didático'], ['bastidor', 'Bastidor']] as Array<[VideoTone, string]>).map(([key, label]) => (
          <button key={key} type="button" onClick={() => { setTone(key); setAiLines(null); }} className={`${btnCls} ${tone === key ? 'bg-tech-destaque text-tech-fundo' : ''}`}>{label}</button>
        ))}
        <button type="button" disabled={!consent || generating} onClick={() => void generateWithAi()} className={`${btnCls} disabled:opacity-50`}>
          {generating ? 'Lapidando…' : 'Lapidar roteiro'}
        </button>
      </div>
      {!consent && <p className="text-xs text-slate-500">Responde sobre a autorização para liberar o roteiro.</p>}

      {consent && (
        <>
          <div className="rounded-lg border border-tech-borda bg-tech-cartao p-3 space-y-2">
            <p className="text-xs font-bold text-white">{local.title}</p>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-200">
              {lines.map((l, i) => <li key={i}>{l}</li>)}
            </ol>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnCls} onClick={() => void copy(scriptText, 'Roteiro copiado.')}><Copy className="mr-1 inline h-3 w-3" />Copiar roteiro</button>
              <button type="button" className={btnCls} onClick={openFullscreen}><Maximize className="mr-1 inline h-3 w-3" />Teleprompter</button>
            </div>
          </div>

          <div className="rounded-lg border border-tech-borda bg-tech-cartao p-3 space-y-2">
            <p className="text-xs font-bold text-white">Legenda pronta</p>
            <p className="whitespace-pre-line text-xs text-slate-300">{local.caption}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnCls} onClick={() => void copy(local.caption, 'Legenda copiada.')}><Copy className="mr-1 inline h-3 w-3" />Copiar legenda</button>
              <button type="button" className={btnCls} onClick={() => void copy(local.description, 'Descrição copiada (YouTube/Facebook).')}>Copiar descrição</button>
              <button type="button" className={btnCls} onClick={() => void saveMeta()}>{saved ? 'Guardado no caso ✓' : 'Guardar no caso'}</button>
            </div>
          </div>

          <div className="rounded-lg border border-tech-borda bg-tech-cartao p-3 space-y-2">
            <p className="text-xs font-bold text-white">Gravar e publicar</p>
            <input ref={fileRef} type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => onVideo(e.target.files?.[0])} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnCls} onClick={() => fileRef.current?.click()}><Camera className="mr-1 inline h-3 w-3" />Gravar / anexar vídeo</button>
              {videoUrl && <a className={btnCls} href={videoUrl} download={videoName || 'oficia-video.mp4'}><Download className="mr-1 inline h-3 w-3" />Baixar vídeo</a>}
            </div>
            {videoUrl && <video src={videoUrl} controls className="max-h-64 w-full rounded-lg" />}
            <div className="flex flex-wrap gap-2">
              {socialLinks(local.caption).map((s) => (
                <a key={s.key} href={s.href} target="_blank" rel="noreferrer" title={s.note} className={btnCls}
                  onClick={() => void saveMeta([s.key])}>{s.label}</a>
              ))}
            </div>
            <p className="text-[11px] text-slate-500">TikTok e Instagram: sobe o arquivo no app e cola a legenda copiada. Nada é publicado sozinho sem a sua conta.</p>
          </div>
        </>
      )}

      {teleprompter && (
        <div ref={promptRef} className="fixed inset-0 z-50 flex flex-col bg-black p-6" onClick={() => setLineIdx((i) => Math.min(i + 1, lines.length - 1))}>
          <p className="text-xs text-slate-500">Toca para avançar · {lineIdx + 1}/{lines.length}</p>
          <div className="flex flex-1 items-center">
            <p className="text-3xl font-black leading-snug text-white">{lines[lineIdx]}</p>
          </div>
          <button type="button" className={btnCls} onClick={(e) => { e.stopPropagation(); setTeleprompter(false); void document.exitFullscreen?.().catch(() => {}); }}>Fechar teleprompter</button>
        </div>
      )}
    </section>
  );
}
