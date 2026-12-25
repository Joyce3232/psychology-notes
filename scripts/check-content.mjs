// 檢查數量、交叉引用與內容完整性(欄位格式由 Astro 建置時檢查)。
import fs from 'node:fs'; import path from 'node:path'; import YAML from 'yaml'; import { FIGURES } from '../src/figures/index.mjs';
const root = 'src/content', want = { general: [15,4], social: [10,4], developmental: [10,4], educational: [10,4], abnormal: [10,4], criminal: [10,4] };
const only = process.argv[2]; const err = []; const chapters = new Map(), data = {};
const ls = d => fs.existsSync(d) ? fs.readdirSync(d).sort() : [];
for (const s of Object.keys(want)) {
  const y = k => ls(`${root}/${s}/${k}`).map(f => ({ f: `${s}/${k}/${f}`, ...YAML.parse(fs.readFileSync(path.join(root, s, k, f), 'utf8')) }));
  const ch = ls(`${root}/${s}/chapters`).map(f => { const t = fs.readFileSync(path.join(root, s, 'chapters', f), 'utf8'); const m = t.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); if (!m) { err.push(`${s}/${f}: 缺少 frontmatter`); return null; } return { f: `${s}/chapters/${f}`, body: m[2], ...YAML.parse(m[1]) }; }).filter(Boolean);
  data[s] = { ch, st: y('studies'), qz: y('quizzes') }; ch.forEach(c => chapters.set(`${s}/${c.order}`, c));
}
if (!only) { const used = new Map();
  for (const s of Object.keys(want)) for (const c of data[s].ch) for (const [, id] of c.body.matchAll(/^\[\[(.*?)\]\]$/gm)) { if (!FIGURES[id]) err.push(`${c.f}: 沒有圖 ${id}`); if (used.has(id)) err.push(`${c.f}: 圖 ${id} 重複使用`); used.set(id, c.f); }
  for (const [id, f] of Object.entries(FIGURES)) { if (!used.has(id)) err.push(`圖 ${id} 沒有被使用`); if (!f.alt || !f.caption || !f.check) err.push(`圖 ${id} 缺替代文字、圖說或核對依據`); } }
const seen = new Map();
for (const [s, [n, k]] of Object.entries(want)) {
  if (only && s !== only) continue; const { ch, st, qz } = data[s];
  for (let i = 1; i <= n; i++) {
    if (ch.filter(c => c.order === i).length !== 1) err.push(`${s}/${i}: 章節數不是 1`);
    if (qz.filter(c => c.chapter === i).length !== 1) err.push(`${s}/${i}: 測驗數不是 1`);
    const c = st.filter(c => c.chapter === i).length; if (c !== k) err.push(`${s}/${i}: 研究 ${c} 篇,應為 ${k}`);
  }
  for (const c of ch) {
    for (const r of [...c.prerequisites, ...c.related]) if (!chapters.has(r) && !only) err.push(`${c.f}: 引用不存在的 ${r}`);
    if (c.body.replace(/\s/g, '').length < 1800) err.push(`${c.f}: 內文過短`);
    if (!/\n\|.*\|\n\|[-:| ]+\|/.test(c.body)) err.push(`${c.f}: 缺比較表`);
    if (!c.body.includes('常見混淆')) err.push(`${c.f}: 缺「常見混淆」`);
  }
  for (const x of st) {
    if (x.doi) { const d = x.doi.toLowerCase(); if (seen.has(d)) err.push(`${x.f}: DOI 與 ${seen.get(d)} 重複`); seen.set(d, x.f); if (x.url !== `https://doi.org/${x.doi}`) err.push(`${x.f}: url 與 DOI 不一致`); }
    if (x.evidence.status !== '尚未確認' && !x.evidence.sources.length) err.push(`${x.f}: 證據狀態沒有來源`);
  }
  for (const q of qz) { const c = [0,0,0,0]; q.mc.forEach(m => { c[m.answer]++; if (new Set(m.options).size !== 4) err.push(`${q.f}: 選項重複`); }); if (Math.max(...c) > 4) err.push(`${q.f}: 答案集中在同一選項`); }
}
if (err.length) { console.error(err.join('\n')); console.error(`\n${err.length} 個問題`); process.exit(1); }
console.log('內容檢查通過');
