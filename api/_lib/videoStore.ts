/**
 * Modo vídeo — só metadados (roteiro/legenda/consentimento/redes).
 * O vídeo pesado fica no aparelho do mecânico, nunca no servidor.
 */
import { isPostgresEnabled, query } from './pg.js';
import { DEFAULT_WORKSHOP_ID, ensurePlatformSchema, requireWorkshopId } from './platformStore.js';

export type VideoMeta = {
  id: string;
  workshopId: string;
  vehicleLabel?: string;
  problemName?: string;
  tone: string;
  consent: boolean;
  title: string;
  script: string;
  caption: string;
  networks: string[];
  createdAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __henizaVideos: VideoMeta[] | undefined;
  // eslint-disable-next-line no-var
  var __henizaVideoSchema: boolean | undefined;
}

function mem(): VideoMeta[] {
  if (!global.__henizaVideos) global.__henizaVideos = [];
  return global.__henizaVideos;
}

async function ensureSchema(): Promise<boolean> {
  if (!isPostgresEnabled()) {
    await ensurePlatformSchema();
    return false;
  }
  if (global.__henizaVideoSchema) return ensurePlatformSchema();
  await query(`
    CREATE TABLE IF NOT EXISTS heniza_video_scripts (
      id TEXT NOT NULL,
      vehicle_label TEXT, problem_name TEXT, tone TEXT NOT NULL DEFAULT 'direto',
      consent BOOLEAN NOT NULL DEFAULT FALSE,
      title TEXT NOT NULL, script TEXT NOT NULL, caption TEXT NOT NULL,
      networks TEXT[] NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      workshop_id TEXT NOT NULL DEFAULT '${DEFAULT_WORKSHOP_ID}',
      PRIMARY KEY (workshop_id, id)
    );
    CREATE INDEX IF NOT EXISTS idx_video_created ON heniza_video_scripts (created_at DESC);
  `);
  global.__henizaVideoSchema = true;
  return ensurePlatformSchema();
}

const s = (v: unknown, max = 400) => String(v ?? '').trim().slice(0, max);

export async function saveVideoMeta(
  workshopId: string,
  body: Record<string, unknown>
): Promise<VideoMeta | null> {
  const wid = requireWorkshopId(workshopId);
  const title = s(body.title, 160);
  const script = s(body.script, 4000);
  const caption = s(body.caption, 2000);
  if (!title || !script) return null;
  const item: VideoMeta = {
    id: `vid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    workshopId: wid,
    vehicleLabel: s(body.vehicleLabel, 120) || undefined,
    problemName: s(body.problemName, 200) || undefined,
    tone: ['direto', 'didatico', 'bastidor'].includes(s(body.tone)) ? s(body.tone) : 'direto',
    consent: Boolean(body.consent),
    title, script, caption,
    networks: Array.isArray(body.networks) ? body.networks.map((n) => s(n, 30)).filter(Boolean).slice(0, 8) : [],
    createdAt: new Date().toISOString(),
  };
  if (await ensureSchema()) {
    const r = await query(
      `INSERT INTO heniza_video_scripts (id, vehicle_label, problem_name, tone, consent, title, script, caption, networks, workshop_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [item.id, item.vehicleLabel || null, item.problemName || null, item.tone, item.consent, item.title, item.script, item.caption, item.networks, item.workshopId]
    );
    if (r) return item;
  }
  mem().unshift(item);
  return item;
}

export async function videoStats(workshopId: string) {
  const wid = requireWorkshopId(workshopId);
  if (await ensureSchema()) {
    const result = await query<{ total: string; month: string }>(
      `SELECT COUNT(*)::text AS total,
              COUNT(*) FILTER (WHERE created_at >= date_trunc('month', NOW()))::text AS month
       FROM heniza_video_scripts WHERE workshop_id = $1`,
      [wid]
    );
    if (result) {
      return {
        total: Number(result.rows[0]?.total || 0),
        month: Number(result.rows[0]?.month || 0),
        postgres: true,
      };
    }
  }
  const now = new Date();
  const mine = mem().filter((v) => (v.workshopId || DEFAULT_WORKSHOP_ID) === wid);
  return {
    total: mine.length,
    month: mine.filter((v) => { const d = new Date(v.createdAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length,
    postgres: false,
  };
}
