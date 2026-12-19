import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { mountBackendApi } from './backend/src/server.ts';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT =
  process.env['NODE_ENV'] === 'production' && process.env['PORT']
    ? Number(process.env['PORT'])
    : 3000;
const HOST = '0.0.0.0';

async function startServer() {
  const app = express();
  app.set('trust proxy', true);

  mountBackendApi(app);

  if (process.env['NODE_ENV'] === 'production') {
    const distDir = path.resolve(dirname, 'frontend/dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(dirname, 'vite.config.ts'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Campus Canteen server running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
