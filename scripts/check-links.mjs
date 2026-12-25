// 檢查 dist 內所有站內連結與錨點。
import fs from 'node:fs'; import path from 'node:path';
const base = (process.env.BASE_PATH || '').replace(/\/$/, ''); const bad = []; let n = 0;
const files = fs.readdirSync('dist', { recursive: true }).filter(f => f.endsWith('.html'));
for (const f of files) { const html = fs.readFileSync(path.join('dist', f), 'utf8');
  const raw = html.replace(/<script[\s\S]*?<\/script>/g, '').match(/.{0,12}\*\*.{0,12}/); if (raw) bad.push(`${f}: 粗體沒有生效 ${raw[0]}`);
  for (const [, h] of html.matchAll(/(?:href|src)="([^"]+)"/g)) { if (/^(https?:|mailto:|data:)/.test(h)) continue; n++;
    if (h.startsWith('#')) { if (h.length > 1 && !html.includes(`id="${h.slice(1)}"`)) bad.push(`${f}: ${h}`); continue; }
    if (base && !h.startsWith(base + '/')) { bad.push(`${f}: ${h} 沒有 base`); continue; }
    let p = path.join('dist', decodeURIComponent(h.slice(base.length).split(/[?#]/)[0])); if (p.endsWith('/')) p += 'index.html'; if (!fs.existsSync(p)) bad.push(`${f}: ${h}`); } }
console.log(`${files.length} 頁、${n} 個站內連結,${bad.length} 個問題`); if (bad.length) { console.error(bad.slice(0, 40).join('\n')); process.exit(1); }
