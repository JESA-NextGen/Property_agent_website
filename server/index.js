// Local / self-hosted server: the API plus (after `npm run build`) the built website. On Vercel, api/index.js is used instead.
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import app, { errorHandler } from './app.js';
import { ROOT, DB_KIND } from './db.js';

const dist = path.join(ROOT, 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h' }));
  app.get(/^(?!\/api|\/uploads).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.use(errorHandler);

const PORT = process.env.PORT || 4100;
app.listen(PORT, () => console.log(`JESA Estates portal API on http://localhost:${PORT} (database: ${DB_KIND})`));
