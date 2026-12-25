// 核對所有研究與後續證據的 DOI:是否存在、作者與年份是否和頁面文字相符、書目是否與 verified 一致、是否撤稿。
import fs from 'node:fs'; import YAML from 'yaml';
const only = process.argv[2]; const use = []; const err = [], note = [];
const n = s => (s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, '');
for (const s of fs.readdirSync('src/content')) { if (only && s !== only) continue; const V = JSON.parse(fs.readFileSync(`src/data/verified/${s}.json`, 'utf8'));
  for (const f of fs.readdirSync(`src/content/${s}/studies`)) { const x = YAML.parse(fs.readFileSync(`src/content/${s}/studies/${f}`, 'utf8')); const id = `${s}/${f.replace('.yaml', '')}`, v = V[id];
    if (!v) { err.push(`${id}: 不在查證清單`); continue; }
    if ((x.doi || '').toLowerCase() !== (v.doi || '').toLowerCase()) err.push(`${id}: DOI 不一致 ${x.doi} / ${v.doi}`);
    if (x.chapter !== v.chapter) err.push(`${id}: 章號不一致`); if (!v.years.some(y => Math.abs(y - x.year) <= 1)) err.push(`${id}: 年份 ${x.year} / ${v.years}`);
    if (v.authors[0] && !v.authors[0].split(/[ ,]+/).some(p => n(p).length > 2 && n(x.authors).includes(n(p)))) err.push(`${id}: 作者 ${x.authors} / ${v.authors[0]}`);
    if (v.retracted) err.push(`${id}: 已撤稿`); if (x.readScope === '摘要' && !v.absSource) note.push(`${id}: 標示摘要,但查證時沒有摘要`);
    for (const e of x.evidence.sources) { const d = e.url.match(/^https:\/\/doi\.org\/(.+)$/); if (d) use.push({ id, doi: decodeURIComponent(d[1]).toLowerCase(), label: e.label }); else note.push(`${id}: 非 DOI 來源 ${e.url}`); } } }
async function get(u) { for (let i = 0; i < 6; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch {} await new Promise(r => setTimeout(r, 1500 * (i + 1))); } throw new Error('連線失敗 ' + u); }
const all = [...new Set(use.map(u => u.doi))], cr = new Map(), oa = new Map();
for (let i = 0; i < all.length; i += 40) { const b = all.slice(i, i + 40);
  const [r, o] = await Promise.all([get(`https://api.crossref.org/works?rows=60&select=DOI,title,author,issued,published-print,published-online,updated-by&filter=${b.map(d => 'doi:' + encodeURIComponent(d)).join(',')}`), get(`https://api.openalex.org/works?per-page=60&select=doi,is_retracted&filter=doi:${b.filter(d => !/[,|]/.test(d)).map(encodeURIComponent).join('|')}`).catch(() => null)]);
  r.message.items.forEach(m => cr.set(m.DOI.toLowerCase(), m)); o?.results.forEach(m => oa.set(m.doi.slice(16).toLowerCase(), m.is_retracted)); }
for (const u of use) { let m = cr.get(u.doi); if (!m) m = (await get(`https://api.crossref.org/works/${encodeURIComponent(u.doi)}`))?.message; if (!m) { err.push(`${u.id}: 查無來源 DOI ${u.doi}(${u.label})`); continue; }
  const y = [m.issued, m['published-print'], m['published-online']].map(x => x?.['date-parts']?.[0]?.[0]).filter(Boolean); const ly = u.label.match(/(18|19|20)\d\d/)?.[0]; const a = (m.author || []).map(a => n(a.family || a.name));
  if (ly && !y.some(v => Math.abs(v - ly) <= 1)) err.push(`${u.id}: 來源年份 ${u.label} / ${y} ${m.title?.[0]}`); if (!ly) note.push(`${u.id}: label 無年份 ${u.label}`);
  if (a.length && !a.some(x => x && n(u.label).includes(x))) note.push(`${u.id}: 作者待看 ${u.label} / ${m.author[0].family || m.author[0].name} ${m.title?.[0]}`); if (oa.get(u.doi)) err.push(`${u.id}: 來源已撤稿 ${u.label}`); }
console.log(`核對 ${use.length} 筆後續證據(${all.length} 個 DOI)`); if (note.length) console.log('提醒:\n' + note.join('\n')); if (err.length) { console.error('錯誤:\n' + err.join('\n')); process.exit(1); }
