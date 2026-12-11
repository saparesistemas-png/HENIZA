import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { asExpress } from './api/_lib/nodeHandler';
import diagnose from './api/diagnose';
import chat from './api/chat';
import misc from './api/misc';
import knowledge from './api/knowledge';
import feed from './api/feed';
import auth from './api/auth';
import photoDeletion from './api/photo-deletion';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

async function start() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  const useAuth = (action: string) => (req: any, res: any) => {
    req.query = { ...req.query, action };
    return asExpress(auth)(req, res);
  };
  app.all('/api/auth/login', useAuth('login'));
  app.all('/api/auth/session', useAuth('session'));
  app.all('/api/auth/register', useAuth('register'));
  app.all('/api/auth/users', useAuth('users'));

  const useMisc = (route: string) => (req: any, res: any) => {
    req.query = { ...req.query, r: route };
    return asExpress(misc)(req, res);
  };

  app.get('/api/health', useMisc('health'));
  app.get('/api/vehicle-lookup', useMisc('vehicle-lookup'));
  app.post('/api/diagnose', asExpress(diagnose));
  app.post('/api/gemini/diagnosis', asExpress(diagnose));
  app.post('/api/chat', asExpress(chat));
  app.post('/api/budgets', useMisc('budgets'));
  app.post('/api/stock', useMisc('stock'));
  app.post('/api/history', useMisc('history'));
  app.all('/api/feed', asExpress(feed));
  app.all('/api/photo-deletion', asExpress(photoDeletion));
  app.get('/api/knowledge', asExpress(knowledge));
  app.post('/api/knowledge', asExpress(knowledge));
  app.patch('/api/knowledge', asExpress(knowledge));
  app.put('/api/knowledge', asExpress(knowledge));

  if (process.env.NODE_ENV === 'production') {
    const dist = path.join(process.cwd(), 'dist');
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[HENIZA] http://localhost:${PORT}`);
    console.log(`[HENIZA] Gemini: ${process.env.GEMINI_API_KEY ? 'on' : 'fallback'}`);
  });
}

start().catch((err) => {
  console.error(err);
  process.exit(1);
});
