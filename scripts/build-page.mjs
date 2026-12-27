// Bundles the same app into static files (page/) that run without a server.
import { build } from 'esbuild';
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
rmSync('page', { recursive: true, force: true }); mkdirSync('page');
writeFileSync('page/.entry.tsx', `import { createRoot } from 'react-dom/client';\nimport App from '../src/ui/App';\ncreateRoot(document.getElementById('root')!).render(<App />);\n`);
await build({ entryPoints: ['page/.entry.tsx'], bundle: true, format: 'esm', splitting: true, outdir: 'page', entryNames: 'app', chunkNames: 'c-[hash]', minify: !process.env.DEBUG, target: 'es2022', jsx: 'automatic', alias: { '@': './src' }, define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none' });
rmSync('page/.entry.tsx'); copyFileSync('src/ui/app.css', 'page/app.css');
writeFileSync('page/index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>EngineeringVerse AI</title>
<meta name="claude:search" content="A virtual electronics bench. Place an ESP32, sensors, power supplies and radios in 3D, wire them pin by pin, see dangerous connections flagged, generate Arduino firmware and run it in a simulator. Also has a component library, circuit solver, calculators, a 30-day course in English, Telugu and Hindi, and an AI tutor. Dark graphite and navy workspace, similar in purpose to Wokwi or Tinkercad Circuits.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Sans+Devanagari:wght@400;500;600&family=Noto+Sans+Telugu:wght@400;500;600&display=swap">
<link rel="stylesheet" href="app.css"></head>
<body><div id="root"><div style="padding:24px"><h1>EngineeringVerse AI</h1><p>Loading the virtual bench…</p></div></div><script type="module" src="app.js"></script></body></html>
`);
