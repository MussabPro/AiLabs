import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const PUBLIC_DIRS = ['handbooks', 'slides', 'labs', 'agents', 'tasks', 'data'];
const FORBIDDEN_PATTERNS = [
  /(^|\/)\.env($|\.)/i,
  /token/i,
  /credential/i,
  /processed_ids\.json$/i,
  /__pycache__/,
  /\.DS_Store$/,
  /(^|\/)teacher(\/|$)/i,
];

function isSafeCourseAsset(relPath: string): boolean {
  const clean = relPath.replace(/^\/+/, '').replace(/\\/g, '/');
  if (clean.includes('..')) return false;
  const top = clean.split('/')[0];
  if (!PUBLIC_DIRS.includes(top)) return false;
  if (clean.endsWith('.env.example')) return true;
  return !FORBIDDEN_PATTERNS.some((re) => re.test(clean));
}

const MIME_MAP: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.json': 'application/json; charset=utf-8',
  '.ipynb': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.py': 'text/plain; charset=utf-8',
  '.sh': 'text/plain; charset=utf-8',
  '.csv': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.html': 'text/plain; charset=utf-8',
  '.example': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

function copySafeTree(srcDir: string, dstDir: string, rootDir: string): void {
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcFull = path.join(srcDir, entry.name);
    const rel = path.relative(rootDir, srcFull).replace(/\\/g, '/');
    if (!isSafeCourseAsset(rel)) continue;
    const dstFull = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      copySafeTree(srcFull, dstFull, rootDir);
    } else if (entry.isFile()) {
      fs.mkdirSync(path.dirname(dstFull), { recursive: true });
      fs.copyFileSync(srcFull, dstFull);
    }
  }
}

function courseAssetsPlugin(): Plugin {
  const rootDir = process.cwd();
  return {
    name: 'ai-lab-course-assets',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url) return next();
        const urlPath = decodeURIComponent(req.url.split('?')[0]);
        const rel = urlPath.replace(/^\/+/, '');
        if (!isSafeCourseAsset(rel)) return next();
        const diskPath = path.join(rootDir, rel);
        if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) return next();
        const ext = rel.endsWith('.env.example') ? '.example' : path.extname(diskPath).toLowerCase();
        res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream');
        fs.createReadStream(diskPath).pipe(res);
      });
    },
    closeBundle() {
      const outRoot = path.join(rootDir, 'dist');
      for (const dir of PUBLIC_DIRS) {
        copySafeTree(path.join(rootDir, dir), path.join(outRoot, dir), rootDir);
      }
      // Copy pdf.js worker into dist/assets/pdf.worker.min.mjs for offline-safe static hosting
      const workerSrc = path.join(rootDir, 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs');
      if (fs.existsSync(workerSrc)) {
        const dst = path.join(outRoot, 'pdf.worker.min.mjs');
        fs.copyFileSync(workerSrc, dst);
      }
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react(), courseAssetsPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
  },
});
