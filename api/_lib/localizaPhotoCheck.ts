/**
 * Conferência de foto com IA (Localiza) — nitidez/luz/enquadramento e
 * conteúdo/ângulo esperado de cada campo. Usa o mesmo Gemini da OficIA.
 * A foto é analisada em memória e não é guardada aqui; quem guarda é o
 * registro normal, se a pessoa salvar.
 */

export type PhotoCheckResult = {
  checked: boolean;
  status: 'aprovada' | 'refazer' | 'nao-conferida';
  motivo: string;
};

const EXPECTATIONS: Record<string, Record<string, string>> = {
  pt: {
    frenteEsquerda:
      'veículo visto do ângulo dianteiro esquerdo (frente e lateral esquerda visíveis), foto ampla mostrando o veículo e as avarias da frente/lateral esquerda',
    frenteDireita:
      'veículo visto do ângulo dianteiro direito (frente e lateral direita visíveis), foto ampla mostrando o veículo e as avarias da frente/lateral direita',
    traseiraEsquerda:
      'veículo visto do ângulo traseiro esquerdo (traseira e lateral esquerda visíveis), foto ampla mostrando o veículo e as avarias da traseira/lateral esquerda',
    traseiraDireita:
      'veículo visto do ângulo traseiro direito (traseira e lateral direita visíveis), foto ampla mostrando o veículo e as avarias da traseira/lateral direita',
    interior:
      'interior do veículo (painel, volante, bancos), mostrando o estado dos airbags (acionados ou não)',
    estepe:
      'estepe dentro do seu alojamento (porta-malas aberto mostrando o estepe no lugar dele)',
    motor: 'vão do motor com o capô aberto, mostrando o motor e seus componentes',
    chassi:
      'gravação dos números do chassi na carroceria, com a numeração legível na foto (não transcreva o número)',
  },
  peca: {
    recebida:
      'peça automotiva nova/recebida que chegou (a peça errada), de preferência mostrando a peça inteira e etiqueta/código se houver',
    antiga: 'peça automotiva antiga/usada que foi removida do veículo',
    local:
      'local do veículo onde a peça vai ser instalada (o encaixe/compartimento onde a peça entra)',
  },
};

export function photoExpectation(moduleName: string, field: string): string | null {
  return EXPECTATIONS[moduleName]?.[field] || null;
}

function cleanMotivo(raw: unknown, fallback: string): string {
  let s = String(raw || '').replace(/\s+/g, ' ').trim();
  // Nunca devolver placa/chassi transcritos no motivo.
  s = s
    .replace(/\b[A-Za-z]{3}-?\d[A-Za-z0-9]\d{2}\b/g, '[placa]')
    .replace(/\b[A-HJ-NPR-Z0-9]{17}\b/gi, '[chassi]');
  if (!s) s = fallback;
  return s.slice(0, 200);
}

export function parsePhotoCheck(text: string): PhotoCheckResult | null {
  const match = String(text || '').match(/\{[\s\S]*\}/);
  if (!match) return null;
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    return null;
  }
  const status = String(parsed.status || '').toLowerCase();
  if (status === 'aprovada') {
    return {
      checked: true,
      status: 'aprovada',
      motivo: cleanMotivo(parsed.motivo, 'Foto nítida e no ângulo certo.'),
    };
  }
  if (status === 'refazer') {
    return {
      checked: true,
      status: 'refazer',
      motivo: cleanMotivo(parsed.motivo, 'A foto não atende ao padrão deste campo.'),
    };
  }
  return null;
}

export function photoCheckPrompt(moduleName: string, fieldLabel: string, expectation: string): string {
  const contexto =
    moduleName === 'pt'
      ? 'montagem do processo de Perda Total (PT) de um veículo'
      : 'registro de peça errada recebida na oficina';
  return `Você confere fotos de evidência de oficina no Brasil, para ${contexto}.
Campo da foto: "${fieldLabel}".
O esperado neste campo: ${expectation}.

Avalie a foto enviada em três pontos:
1. Nitidez e luz: borrada, tremida, escura demais ou estourada a ponto de não identificar o veículo/peça e as avarias?
2. Enquadramento: o assunto está cortado, longe demais ou ocupando pouco da foto?
3. Conteúdo/ângulo: a foto mostra mesmo o esperado acima? Ângulo claramente trocado (ex.: traseira no campo da frente, lado oposto evidente), outro assunto ou item que falta (ex.: não mostra o estepe, chassi ilegível) é motivo de refazer.

Regras:
- Seja prático, como um conferente de oficina: foto utilizável como evidência é "aprovada", mesmo sem perfeição.
- Só peça "refazer" quando houver problema claro que prejudique a análise: borrada/ilegível, escura, cortada, ângulo/conteúdo errado ou item esperado ausente.
- Se o lado (esquerda/direita) não der para confirmar, mas a foto mostra frente/traseira e lateral conforme o campo, aprove.
- Não transcreva placa nem número de chassi no motivo.
- Motivo curto, específico e em português, dizendo o que corrigir (ex.: "Foto borrada; aproxime e segure firme.", "Mostra a traseira, mas o campo é frente esquerda.", "Numeração do chassi ilegível; chegue mais perto e foque.").

Responda SOMENTE JSON válido, sem texto fora dele:
{"status":"aprovada"|"refazer","motivo":"frase curta em português"}`;
}

type GenAIClient = {
  models: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    generateContent: (args: any) => Promise<{ text?: string }>;
  };
};

export async function checkPhotoWithAi(
  ai: GenAIClient,
  models: string[],
  withTimeout: <T>(p: Promise<T>, ms: number) => Promise<T>,
  moduleName: string,
  field: string,
  fieldLabel: string,
  photoDataUrl: string,
): Promise<PhotoCheckResult> {
  const expectation = photoExpectation(moduleName, field);
  if (!expectation) {
    return { checked: false, status: 'nao-conferida', motivo: 'Campo de foto desconhecido.' };
  }
  const mime = photoDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,/)?.[1];
  const base64 = photoDataUrl.replace(/^data:image\/(?:jpeg|png|webp);base64,/, '');
  if (!mime || !base64) {
    return { checked: false, status: 'nao-conferida', motivo: 'Foto em formato não suportado para conferência.' };
  }
  const prompt = photoCheckPrompt(moduleName, fieldLabel, expectation);
  for (let i = 0; i < models.length; i++) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: models[i],
          contents: [
            {
              role: 'user',
              parts: [{ text: prompt }, { inlineData: { mimeType: mime, data: base64 } }],
            },
          ],
          config: { temperature: 0.1, maxOutputTokens: 220, responseMimeType: 'application/json' },
        }),
        i === 0 ? 18_000 : 12_000,
      );
      const result = parsePhotoCheck(response?.text || '');
      if (result) return result;
    } catch (err) {
      console.error('[localiza] photo check', models[i], err instanceof Error ? err.message : err);
    }
  }
  return {
    checked: false,
    status: 'nao-conferida',
    motivo: 'Não consegui conferir agora. Você pode salvar assim mesmo.',
  };
}
