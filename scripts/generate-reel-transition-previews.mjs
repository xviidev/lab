// Optional authoring tool: Playwright in artifacts/browser-qa and ffmpeg on PATH.
// Run against the local Vite dev server; production only serves the generated assets.
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(new URL('../artifacts/browser-qa/package.json', import.meta.url));
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'packages/reel/src/assets/transitions');
const baseUrl = process.argv[2] ?? 'http://127.0.0.1:4100';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL ?? 'msedge', headless: true });
try {
  const page = await browser.newPage(); await page.goto(baseUrl);
  const presets = await page.evaluate(async ({ moduleUrl, sources }) => {
    window.effects = await import(moduleUrl);
    window.frames = await Promise.all(sources.map(async src => {
      const image = new Image(); image.src = src; await image.decode(); return image;
    }));
    await document.fonts.load('700 24px "Figtree Variable"');
    return window.effects.transitionPresets;
  }, { moduleUrl: `/@fs/${path.join(root, 'packages/reel/src/engine/transition-visual.ts').replaceAll('\\', '/')}`,
    sources: ['alpine-lake.png', 'tropical-beach.png'].map(file => `/@fs/${path.join(root, 'packages/reel/src/assets/transition-sources', file).replaceAll('\\', '/')}`) });
  const requested = new Set(process.argv.slice(3));
  for (const preset of presets.filter(item => !requested.size || requested.has(item.id))) {
    const frames = await page.evaluate(preset => {
      const kind = preset.id;
      const canvas = document.createElement('canvas'); canvas.width = 192; canvas.height = 108;
      const ctx = canvas.getContext('2d');
      const draw = index => {
        const image = window.frames[index], scale = Math.max(canvas.width / image.width, canvas.height / image.height);
        const w = image.width * scale, h = image.height * scale;
        ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        ctx.fillStyle = index ? '#4338ca' : '#92400e'; ctx.fillRect(8, 8, 30, 30);
        ctx.font = '700 22px "Figtree Variable"'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(index ? 'B' : 'A', 23, 23);
      };
      const count = preset.duration ? 48 : 30, fps = preset.duration ? 40 : 18;
      return Array.from({ length: count }, (_, i) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height); draw(0); ctx.save();
        const progress = Math.max(0, Math.min(1, preset.duration ? (i / fps - .35) / preset.duration : (i - 5) / 19));
        if (kind === 'none') { if (i >= 15) draw(1); }
        else { ctx.globalAlpha = window.effects.transitionVisual(ctx, kind, progress, canvas.width, canvas.height); draw(1); }
        ctx.restore(); return canvas.toDataURL('image/png').split(',')[1];
      });
    }, preset);
    const temp = path.join(root, 'artifacts/transition-previews', preset.id); await mkdir(temp, { recursive: true });
    await Promise.all(frames.map((data, i) => writeFile(path.join(temp, `${String(i).padStart(3, '0')}.png`), Buffer.from(data, 'base64'))));
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', preset.duration ? '40' : '18', '-i', path.join(temp, '%03d.png'), '-frames:v', String(frames.length), '-filter_complex',
      '[0:v]split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=3',
      '-loop', '0', path.join(output, `${preset.id}.gif`)]);
    const poster = preset.duration ? Math.round((.35 + preset.duration / 2) * 40) : 14;
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(temp, `${String(poster).padStart(3, '0')}.png`), '-frames:v', '1', '-quality', '85', path.join(output, `${preset.id}.webp`)]);
    console.log(preset.id);
  }
} finally { await browser.close(); }
