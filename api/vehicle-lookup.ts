import type { VercelRequest, VercelResponse } from '@vercel/node';

type GenesisVehicle = {
  marca?: string | null;
  modelo?: string | null;
  versao?: string | null;
  ano_modelo?: string | number | null;
  ano_fabricacao?: string | number | null;
  cor?: string | null;
  combustivel?: string | null;
  km_ultimo_leilao?: number | null;
};

function normalizePlate(value: unknown): string {
  return String(value || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
}

function isValidBrazilianPlate(value: string): boolean {
  return /^[A-Z]{3}[0-9]{4}$/.test(value) || /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(value);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const plate = normalizePlate(req.query?.plate);
  if (!isValidBrazilianPlate(plate)) {
    return res.status(400).json({ ok: false, error: 'Informe uma placa brasileira válida.' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      `https://veiculos.genesisinnovation.io/api/v1/veiculos/${encodeURIComponent(plate)}`,
      { headers: { Accept: 'application/json' }, signal: controller.signal }
    );

    if (!response.ok) {
      return res.status(response.status === 429 ? 429 : 502).json({
        ok: false,
        error: response.status === 429
          ? 'Limite temporário da consulta gratuita atingido. Tente novamente mais tarde.'
          : 'A fonte gratuita de consulta veicular está indisponível no momento.',
      });
    }

    const payload = await response.json() as {
      placa?: { valida?: boolean; placa?: string; formato?: string };
      veiculo?: GenesisVehicle | null;
      fipe?: unknown;
      recalls?: unknown[];
      leiloes?: { total?: number };
      fontes?: unknown[];
      nao_sabemos?: string[];
      privacidade?: string;
    };

    const vehicle = payload.veiculo || {};
    const found = Boolean(vehicle.marca || vehicle.modelo || vehicle.ano_modelo);

    return res.status(200).json({
      ok: true,
      found,
      data: {
        plate: payload.placa?.placa || plate,
        plateFormat: payload.placa?.formato || null,
        make: vehicle.marca || null,
        model: vehicle.modelo || null,
        version: vehicle.versao || null,
        modelYear: vehicle.ano_modelo ?? null,
        manufacturingYear: vehicle.ano_fabricacao ?? null,
        color: vehicle.cor || null,
        fuel: vehicle.combustivel || null,
        lastAuctionOdometerKm: vehicle.km_ultimo_leilao ?? null,
        fipe: payload.fipe ?? null,
        recalls: Array.isArray(payload.recalls) ? payload.recalls : [],
        publicAuctionAppearances: payload.leiloes?.total ?? 0,
        sources: Array.isArray(payload.fontes) ? payload.fontes : [],
      },
      note: found
        ? 'Dados encontrados em fontes públicas relacionadas ao histórico veicular. Confirme os dados no documento do veículo.'
        : (payload.nao_sabemos || []).join(' ') ||
          'A placa não foi localizada na base pública consultada. Informe marca, modelo e ano manualmente ou use o chassi quando disponível.',
      privacy: 'A consulta retorna somente dados do veículo; não consulta proprietário, CPF ou endereço.',
      source: 'Genesis Veículos — base pública de leilões, FIPE e recall',
      sourceUrl: 'https://veiculos.genesisinnovation.io/api',
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'AbortError';
    return res.status(502).json({
      ok: false,
      error: timedOut
        ? 'A consulta demorou além do limite. Tente novamente.'
        : 'Não foi possível consultar a fonte veicular agora.',
    });
  } finally {
    clearTimeout(timeout);
  }
}
