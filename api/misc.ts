import type { VercelRequest, VercelResponse } from '@vercel/node';
import { APP_SYSTEM_META, SYSTEM_UPDATE_CAMPAIGNS } from './_lib/systemUpdates.js';
import { ocrHandler } from './_lib/ocrHandler.js';
import { requireAiSession } from './_lib/aiGuard.js';
import { closeLearningCase, learningStats, markReturned } from './_lib/learningStore.js';
import { assignReverseSupplier, listReverseItems, registerReverseItem, reverseStats, settleReverseItem, syncPlannedFromApproval } from './_lib/reverseLogisticsStore.js';
import { deleteSupplier, listSuppliers, upsertSupplier } from './_lib/supplierStore.js';
import { saveVideoMeta, videoStats } from './_lib/videoStore.js';
import { createOs, listOsFlow, listShopUsers, moveOs, normalizeRole, SECTORS, SECTOR_LABELS, upsertShopUser } from './_lib/sectorStore.js';
import { GEMINI_MODELS, getGenAIClient, withTimeout } from './_lib/gemini.js';

/**
 * Função única que atende rotas leves (limite de 12 funções do plano Hobby).
 * vercel.json reescreve /api/<rota> -> /api/misc?r=<rota>.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const r = String(req.query?.r || '');


  if (r === 'ocr') {
    return ocrHandler(req, res);
  }

  if (r === 'vehicle-lookup') {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    const plate = String(req.query?.plate || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    const valid = /^[A-Z]{3}[0-9]{4}$/.test(plate) || /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate);
    if (!valid) return res.status(400).json({ ok: false, error: 'Informe uma placa brasileira válida.' });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const upstream = await fetch(`https://veiculos.genesisinnovation.io/api/v1/veiculos/${encodeURIComponent(plate)}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!upstream.ok) {
        return res.status(upstream.status === 429 ? 429 : 502).json({
          ok: false,
          error: upstream.status === 429
            ? 'Limite temporário da consulta gratuita atingido. Tente novamente mais tarde.'
            : 'A fonte gratuita de consulta veicular está indisponível no momento.',
        });
      }
      const payload = await upstream.json();
      const vehicle = payload?.veiculo || {};
      const found = Boolean(vehicle.marca || vehicle.modelo || vehicle.ano_modelo);
      return res.status(200).json({
        ok: true,
        found,
        data: {
          plate: payload?.placa?.placa || plate,
          plateFormat: payload?.placa?.formato || null,
          make: vehicle.marca || null,
          model: vehicle.modelo || null,
          version: vehicle.versao || null,
          modelYear: vehicle.ano_modelo ?? null,
          manufacturingYear: vehicle.ano_fabricacao ?? null,
          color: vehicle.cor || null,
          fuel: vehicle.combustivel || null,
          lastAuctionOdometerKm: vehicle.km_ultimo_leilao ?? null,
          fipe: payload?.fipe ?? null,
          recalls: Array.isArray(payload?.recalls) ? payload.recalls : [],
          publicAuctionAppearances: payload?.leiloes?.total ?? 0,
          sources: Array.isArray(payload?.fontes) ? payload.fontes : [],
        },
        note: found
          ? 'Dados encontrados em fontes públicas relacionadas ao histórico veicular. Confirme os dados no documento do veículo.'
          : (Array.isArray(payload?.nao_sabemos) ? payload.nao_sabemos.join(' ') : '') ||
            'A placa não foi localizada na base pública consultada. Informe marca, modelo e ano manualmente ou use o chassi quando disponível.',
        privacy: 'A consulta retorna somente dados do veículo; não consulta proprietário, CPF ou endereço.',
        source: 'Genesis Veículos — base pública de leilões, FIPE e recall',
        sourceUrl: 'https://veiculos.genesisinnovation.io/api',
      });
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'AbortError';
      return res.status(502).json({
        ok: false,
        error: timedOut ? 'A consulta demorou além do limite. Tente novamente.' : 'Não foi possível consultar a fonte veicular agora.',
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  if (r === 'health') {
    return res.status(200).json({
      status: 'ok',
      service: 'HENIZA OficIA',
      aiKeyConfigured: Boolean(process.env.GEMINI_API_KEY),
      aiStatus: process.env.GEMINI_API_KEY ? 'configured-unverified' : 'not-configured',
      model: 'gemini-3.5-flash-lite',
    });
  }

  if (r === 'system-status') {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);
    const hasOlp = Boolean(process.env.OPEN_LABOR_API_KEY);
    return res.status(200).json({
      ok: true,
      app: APP_SYSTEM_META,
      health: { geminiKeyConfigured: hasGemini, openLabor: hasOlp, timestamp: new Date().toISOString() },
      capabilities: {
        liveObd: true,
        faultEngine: true,
        preventiveMaintenance: true,
        systemUpdates: true,
        temperatureSensors: true,
        networkSearch: true,
      },
      systemUpdateCatalogSize: SYSTEM_UPDATE_CAMPAIGNS.length,
      updateGuidance: {
        app: 'PWA: feche e reabra a aba ou use “Atualizar app” no módulo para limpar cache.',
        vehicle:
          'Atualização de centrais exige scanner/OEM, tensão estável e campanha oficial — o OficIA só orienta.',
      },
    });
  }

  if (r === 'learning') {
    // Memória da oficina: só com login, sem dado de cliente.
    if (!requireAiSession(req, res, 240)) return;
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, data: await learningStats() });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'return') {
        const ok = await markReturned(String(body.id || ''), Boolean(body.returned));
        return res.status(ok ? 200 : 404).json({ ok, error: ok ? undefined : 'Caso não encontrado.' });
      }
      const saved = await closeLearningCase(body);
      if (!saved) return res.status(400).json({ ok: false, error: 'Informe o que era de verdade (causa real).' });
      return res.status(200).json({ ok: true, data: saved, stats: await learningStats() });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (r === 'reverse-logistics') {
    // Fila de peças usadas: só com login, rastreio pela etiqueta PV.
    if (!requireAiSession(req, res, 240)) return;
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, items: await listReverseItems(), stats: await reverseStats() });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'planned') {
        // Oficina aprovou internamente: gera entrada prevista por peça aprovada.
        const rootKey = String(body.rootKey || body.caseId || '').slice(0, 120);
        const parts = Array.isArray(body.parts) ? body.parts : [];
        if (!rootKey || !parts.length) return res.status(400).json({ ok: false, error: 'Informe a OS/caso e as peças aprovadas.' });
        const items = await syncPlannedFromApproval(rootKey, String(body.approvalId || rootKey), parts as any);
        return res.status(200).json({ ok: true, items, stats: await reverseStats() });
      }
      if (body.action === 'assign') {
        const item = await assignReverseSupplier(body);
        if (!item) return res.status(404).json({ ok: false, error: 'Peça não encontrada na fila.' });
        return res.status(200).json({ ok: true, item, stats: await reverseStats() });
      }
      if (body.action === 'settle') {
        const item = await settleReverseItem(body);
        if (!item) return res.status(404).json({ ok: false, error: 'Peça não encontrada na fila.' });
        return res.status(200).json({ ok: true, item, stats: await reverseStats() });
      }
      const item = await registerReverseItem(body);
      if (!item) return res.status(400).json({ ok: false, error: 'Informe etiqueta e nome da peça velha.' });
      return res.status(200).json({ ok: true, item, stats: await reverseStats() });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (r === 'suppliers') {
    // Cadastro de fornecedores (logística reversa e peças): só com login.
    if (!requireAiSession(req, res, 240)) return;
    if (req.method === 'GET') {
      const kind = String(req.query?.kind || '');
      return res.status(200).json({ ok: true, items: await listSuppliers(kind === 'reverse' || kind === 'parts' ? kind : undefined) });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'delete') {
        const ok = await deleteSupplier(String(body.id || ''));
        return res.status(ok ? 200 : 404).json({ ok, error: ok ? undefined : 'Fornecedor não encontrado.' });
      }
      const item = await upsertSupplier(body);
      if (!item) return res.status(400).json({ ok: false, error: 'Informe o nome do fornecedor.' });
      return res.status(200).json({ ok: true, item, items: await listSuppliers(item.kind) });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (r === 'video') {
    // Modo vídeo: lapida roteiro (Gemini opcional) e guarda só metadados.
    if (!requireAiSession(req, res, 240)) return;
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, stats: await videoStats() });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    const body = (req.body || {}) as Record<string, unknown>;
    if (body.action === 'save') {
      const item = await saveVideoMeta(body);
      if (!item) return res.status(400).json({ ok: false, error: 'Informe título e roteiro.' });
      return res.status(200).json({ ok: true, item, stats: await videoStats() });
    }
    if (body.action === 'script') {
      const baseLines = Array.isArray(body.lines) ? body.lines.map((l) => String(l).slice(0, 300)).slice(0, 10) : [];
      if (!baseLines.length) return res.status(400).json({ ok: false, error: 'Sem roteiro base.' });
      const ai = getGenAIClient();
      if (!ai) return res.status(200).json({ ok: false, lines: baseLines, mode: 'local' });
      const tone = String(body.tone || 'direto');
      const prompt = `Você lapida roteiro de vídeo curto de oficina mecânica brasileira (30-60s), tom ${tone}, frases curtas de bancada, sem cara de texto de IA.
Reescreva as falas abaixo mantendo TODOS os fatos e números exatamente, sem inventar dado, sem placa, sem nome de cliente.
Responda só JSON: {"lines":["fala 1","fala 2"]}
Falas:
${baseLines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;
      for (const model of GEMINI_MODELS) {
        try {
          const response = await withTimeout(ai.models.generateContent({ model, contents: [{ role: 'user', parts: [{ text: prompt }] }] }), 20000);
          const text = (response as any)?.text || (response as any)?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') || '';
          const match = text.match(/\{[\s\S]*\}/);
          const parsed = match ? JSON.parse(match[0]) : null;
          const lines = Array.isArray(parsed?.lines) ? parsed.lines.map((l: unknown) => String(l).slice(0, 300)).filter(Boolean).slice(0, 10) : [];
          // Segurança: se a lapidação citar placa completa, descarta e fica o local.
          if (lines.length && !lines.join(' ').match(/\b[A-Z]{3}[0-9][A-Z0-9][0-9]{2}\b/)) {
            return res.status(200).json({ ok: true, lines, mode: 'gemini' });
          }
        } catch { /* tenta próximo modelo / cai no local */ }
      }
      return res.status(200).json({ ok: false, lines: baseLines, mode: 'local' });
    }
    return res.status(400).json({ ok: false, error: 'Ação desconhecida.' });
  }

  if (r === 'sectors' || r === 'users') {
    // Pátio por setores + equipe: só com login; movimentar é do setor dono ou gestor.
    const session = requireAiSession(req, res, 600);
    if (!session) return;
    const actor = { name: session.name || session.email, sector: normalizeRole(session.sector || session.role, session.isAdmin) };
    if (r === 'users') {
      if (actor.sector !== 'gestor') return res.status(403).json({ ok: false, error: 'Só o gestor cadastra a equipe.' });
      if (req.method === 'GET') return res.status(200).json({ ok: true, items: await listShopUsers() });
      if (req.method === 'POST') {
        const body = (req.body || {}) as Record<string, unknown>;
        const item = await upsertShopUser(body);
        if (!item) return res.status(400).json({ ok: false, error: 'Informe nome, e-mail válido e senha com 6+ caracteres (usuário novo).' });
        return res.status(200).json({ ok: true, item, items: await listShopUsers() });
      }
      res.setHeader('Allow', 'GET, POST');
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, sectors: SECTORS, labels: SECTOR_LABELS, actor, items: await listOsFlow() });
    }
    if (req.method === 'POST') {
      const body = (req.body || {}) as Record<string, unknown>;
      if (body.action === 'create') {
        if (actor.sector !== 'gestor' && actor.sector !== 'recepcao') {
          return res.status(403).json({ ok: false, error: 'Carro novo entra pela Recepção (ou gestor).' });
        }
        const item = await createOs(body, actor);
        if (!item) return res.status(400).json({ ok: false, error: 'Informe a placa do carro.' });
        return res.status(200).json({ ok: true, item, items: await listOsFlow() });
      }
      const result = await moveOs(body, actor);
      if (!result.os) return res.status(result.status).json({ ok: false, error: result.error });
      return res.status(200).json({ ok: true, item: result.os, items: await listOsFlow() });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (r === 'budgets' || r === 'history' || r === 'stock') {
    if (req.method !== 'POST') {
      return res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
    return res.status(200).json({ ok: true });
  }

  return res.status(404).json({ ok: false, error: 'Not found' });
}
