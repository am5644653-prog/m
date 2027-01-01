import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createSecurityReportForUid,
  getOrCreateUser,
  getSecurityReportsForUid,
} from './src/db/users.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env['PORT'] || 3000);
const isProd = process.env['NODE_ENV'] === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/sql/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName = typeof req.user!['name'] === 'string' ? req.user!['name'] : '';
      const user = await getOrCreateUser(uid, email, displayName);
      res.json({ user });
    } catch (error: unknown) {
      console.error('Failed to sync user:', error);
      const message = error instanceof Error ? error.message : 'Database request failed';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/sql/reports', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const reports = await getSecurityReportsForUid(uid);
      res.json({ reports });
    } catch (error: unknown) {
      console.error('Failed to fetch reports:', error);
      const message = error instanceof Error ? error.message : 'Database request failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/sql/reports', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const gate = typeof body['gate'] === 'string' ? body['gate'].trim().slice(0, 100) : '';
      const category = typeof body['category'] === 'string' ? body['category'].trim().slice(0, 80) : '';
      const title = typeof body['title'] === 'string' ? body['title'].trim().slice(0, 160) : '';
      const content = typeof body['content'] === 'string' ? body['content'].trim().slice(0, 2000) : '';
      const recordDate =
        typeof body['recordDate'] === 'string' ? body['recordDate'].trim().slice(0, 10) : '';

      if (!gate || !category || !title || !content || !/^\d{4}-\d{2}-\d{2}$/.test(recordDate)) {
        res.status(400).json({ error: 'Invalid report payload' });
        return;
      }

      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName = typeof req.user!['name'] === 'string' ? req.user!['name'] : '';

      const report = await createSecurityReportForUid(uid, email, displayName, {
        gate,
        category,
        title,
        content,
        recordDate,
      });
      res.status(201).json({ report });
    } catch (error: unknown) {
      console.error('Failed to create report:', error);
      const message = error instanceof Error ? error.message : 'Database request failed';
      res.status(500).json({ error: message });
    }
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-vite-client-ws-connect',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('/vite/dist/client/client.mjs')) {
              return code
                .replace(
                  'transport.connect(createHMRHandler(handleMessage));',
                  '/* WebSocket HMR disabled in middleware mode */'
                )
                .replace(
                  'else throw new SendBeforeConnectError("send was called before connect");',
                  'else return;'
                );
            }
            return null;
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
