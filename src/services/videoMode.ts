/**
 * Modo vídeo — roteiro e legenda a partir do caso real, sem inventar dado.
 * Privacidade: sem autorização do cliente, nada de placa/nome/rosto.
 * Com autorização, a placa continua mascarada por padrão.
 */
import { partStatus, type PartProofItem } from './partProof';
import { maskPlateShort } from './suppliers';

export type VideoTone = 'direto' | 'didatico' | 'bastidor';

export type VideoCase = {
  vehicleLabel: string;
  plate?: string;
  problemName?: string;
  symptom?: string;
  customerText?: string;
  partsProof?: PartProofItem[];
  shopName?: string;
  city?: string;
};

export type VideoScript = {
  title: string;
  lines: string[];
  caption: string;
  hashtags: string[];
  description: string;
};

const clean = (s?: string) => String(s || '').replace(/\s+/g, ' ').trim();

function proofLine(parts: PartProofItem[]): string {
  for (const p of parts) {
    const m = p.proofs.find((x) => x.kind === 'medicao');
    if (m) return `Medi no carro: ${m.measured}. O certo é ${m.expected}. Aí não tem palpite.`;
    const t = p.proofs.find((x) => x.kind === 'teste');
    if (t?.note) return `Testei antes de trocar: ${clean(t.note)}`;
    if (p.proofs.some((x) => x.kind === 'foto')) return `Olha a foto da peça: o desgaste está aqui, não é achismo.`;
  }
  return '';
}

export function buildVideoScript(c: VideoCase, tone: VideoTone, consent: boolean, showPlate: boolean): VideoScript {
  const vehicle = clean(c.vehicleLabel) || 'esse carro';
  const problem = clean(c.problemName);
  const symptom = clean(c.symptom);
  const parts = c.partsProof || [];
  const condemned = parts.filter((p) => partStatus(p) === 'condenada');
  const suspected = parts.filter((p) => partStatus(p) === 'suspeita');
  const old = parts.find((p) => p.oldPart?.label);
  const shop = clean(c.shopName);
  const city = clean(c.city);
  const plateText = consent && showPlate && c.plate ? ` Placa ${maskPlateShort(c.plate)}.` : '';

  const hook =
    tone === 'didatico'
      ? `Você sabe por que ${vehicle} ${problem ? `apresenta ${problem.toLowerCase()}` : 'veio parar aqui'}?`
      : tone === 'bastidor'
        ? `Bastidor da oficina: chegou ${vehicle} aqui no elevador.${plateText}`
        : `${vehicle} chegou aqui${symptom ? ` com ${symptom.toLowerCase()}` : ''}. Olha o que era.`;

  const lines = [hook];
  if (symptom && tone !== 'direto') lines.push(`A reclamação era: ${symptom}.`);
  if (problem) lines.push(tone === 'didatico' ? `O defeito é ${problem}.` : `Diagnóstico fechado: ${problem}.`);
  const proof = proofLine(parts);
  if (proof) lines.push(proof);
  if (condemned.length) {
    lines.push(`Peça condenada com prova: ${condemned.map((p) => p.name).join(', ')}. Só troca depois de medir.`);
  } else if (suspected.length) {
    lines.push(`Ainda é suspeita: ${suspected.map((p) => p.name).join(', ')}. Sem prova, não troca.`);
  }
  if (old?.oldPart) {
    const dest =
      old.oldPart.destination === 'devolvida' ? 'devolvida ao cliente'
      : old.oldPart.destination === 'casco_fornecedor' ? 'vai para o fornecedor como casco, com crédito registrado'
      : old.oldPart.destination === 'coletor' ? 'vai para coleta e destinação correta'
      : 'registrada e etiquetada aqui na oficina';
    lines.push(`A peça velha está aqui, etiquetada ${old.oldPart.label}, e ${dest}.`);
  }
  lines.push(
    tone === 'didatico'
      ? 'Moral: código no scanner não condena peça. Quem condena é a medição.'
      : 'Aqui peça só troca com prova. E a velha volta para você ver.'
  );
  const cta = [shop, city].filter(Boolean).join(' · ');
  lines.push(cta ? `É assim que a gente trabalha: ${cta}. Segue para ver o próximo.` : 'Segue a oficina para ver o próximo caso.');

  const title = problem ? `${vehicle}: ${problem}`.slice(0, 80) : `${vehicle} na oficina — diagnóstico com prova`;
  const tags = ['oficina', 'mecanica', 'diagnostico', 'pecacomprova'];
  const modelTag = vehicle.split(' ').filter(Boolean).slice(-1)[0]?.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (modelTag) tags.push(modelTag);
  if (city) tags.push(city.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''));
  const hashtags = [...new Set(tags.filter(Boolean))].map((t) => `#${t}`);
  const caption = `${title} 🔧\n${proof || 'Diagnóstico fechado com prova, sem trocar peça no palpite.'}\n${hashtags.join(' ')}`;
  const description = `${title}\n\n${lines.join('\n')}\n\n${hashtags.join(' ')}`;
  return { title, lines, caption, hashtags, description };
}

export function socialLinks(text: string, url = 'https://tech.heniza.com') {
  const t = encodeURIComponent(text);
  const u = encodeURIComponent(url);
  return [
    { key: 'tiktok', label: 'TikTok', href: 'https://www.tiktok.com/upload', note: 'sobe o arquivo no app e cola a legenda' },
    { key: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/', note: 'sobe o arquivo no app e cola a legenda' },
    { key: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${t}`, note: 'abre com o texto' },
    { key: 'x', label: 'X', href: `https://twitter.com/intent/tweet?text=${t}`, note: 'abre com o texto' },
    { key: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, note: 'cola a legenda no post' },
    { key: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${t}`, note: 'abre com o texto' },
  ];
}
