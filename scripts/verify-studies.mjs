// 對照 Crossref(書目、更正、撤稿)、OpenAlex 與 PubMed(摘要),結果寫入 src/data/verified/科目.json。
// 用法:npm run verify -- 科目。摘要只存 .cache/(不進版控、不公開)。
import fs from 'node:fs';
const plan = fs.readFileSync('src/data/plan.txt', 'utf8').split('\n'); const only = process.argv[2];
if (!only) { console.error('請指定科目'); process.exit(1); }
const OUT = `src/data/verified/${only}.json`; const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const FIX = 'src/data/doi-overrides.json'; const fix = fs.existsSync(FIX) ? JSON.parse(fs.readFileSync(FIX, 'utf8')) : {};
let subject = '', chapter = 0; const items = [];
for (const l of plan) { if (l[0] === '@') subject = l.slice(1); else if (l[0] === '#') chapter = +l.slice(1).split('|')[0]; else if (l.trim()) { const [slug, author, year, title] = l.split('|'); if (!only || only === subject) items.push({ id: `${subject}/${slug}`, chapter, author, year: +year, title }); } }
fs.mkdirSync('.cache/abstracts', { recursive: true });
const norm = s => (s || '').normalize('NFKD').replace(/<[^>]+>|\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const sim = (a, b) => { const A = new Set(norm(a).split(' ')), B = new Set(norm(b).split(' ')); const n = [...A].filter(x => B.has(x)).length; return n / Math.min(A.size, B.size) * Math.min(1, Math.max(A.size, B.size) ? .6 + .4 * Math.min(A.size, B.size) / Math.max(A.size, B.size) : 1); };
async function get(u, type = 'json') { for (let i = 0; i < 6; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.ok) return await r[type](); if (r.status === 404) return null; } catch {} await new Promise(r => setTimeout(r, 1000 * 2 ** i)); } return undefined; }
async function one(it) {
  let cand; const q = encodeURIComponent;
  if (fix[it.id]) { const r = await get(`https://api.crossref.org/works/${q(fix[it.id])}`); cand = r ? [r.message] : []; }
  else { const r = await get(`https://api.crossref.org/works?rows=8&query.bibliographic=${q(`${it.title} ${it.year}`)}&query.author=${q(it.author)}`); if (r === undefined) { it.error = '連線失敗'; } cand = r?.message.items ?? []; }
  const scored = cand.map(m => { const years = [m['published-print'], m.issued, m['published-online']].map(x => x?.['date-parts']?.[0]?.[0]).filter(Boolean); const t = [m.title?.[0], m.subtitle?.[0]].filter(Boolean).join(': '); const names = (m.author || []).map(a => a.family || a.name || '');
    return { m, t, years, names, ts: Math.max(sim(it.title, t), sim(it.title, m.title?.[0])), y: years.some(y => Math.abs(y - it.year) <= 1), a: !names.length ? null : names.some(n => norm(n).includes(norm(it.author)) || norm(it.author).includes(norm(n))) }; }).sort((x, z) => (z.ts + (z.y ? .3 : 0) + (z.a ? .3 : 0)) - (x.ts + (x.y ? .3 : 0) + (x.a ? .3 : 0)));
  const b = scored[0]; const rec = { chapter: it.chapter, want: `${it.author} ${it.year} ${it.title}` };
  if (!b) { out[it.id] = { ...rec, ok: false, why: it.error || '查無資料' }; return; }
  const m = b.m; const updates = (m['updated-by'] || []).map(u => ({ type: u.type, doi: u.DOI }));
  Object.assign(rec, { ok: b.ts >= .75 && b.y && b.a !== false, needsAuthor: b.a === null, doi: m.DOI, title: b.t, authors: (m.author || []).map(a => a.name || `${a.family}, ${a.given || ''}`.trim()), years: b.years, venue: m['container-title']?.[0] || m.publisher, volume: m.volume, issue: m.issue, page: m.page, type: m.type, updates });
  const oa = await get(`https://api.openalex.org/works/doi:${m.DOI}`); let abs = '';
  if (oa) { rec.retracted = oa.is_retracted; rec.citedBy = oa.cited_by_count; rec.oaUrl = oa.open_access?.oa_url || null; if (!rec.authors.length) rec.authors = oa.authorships.map(a => a.author.display_name); if (oa.abstract_inverted_index) { const w = []; for (const [k, v] of Object.entries(oa.abstract_inverted_index)) v.forEach(i => w[i] = k); abs = w.join(' '); } }
  if (!abs && m.abstract) abs = m.abstract.replace(/<[^>]+>/g, ' ');
  rec.absSource = abs ? 'openalex/crossref' : null; rec._pm = !abs; if (abs) fs.writeFileSync(`.cache/abstracts/${it.id.replace('/', '__')}.txt`, abs); out[it.id] = rec;
}
const queue = items.filter(i => !out[i.id]?.ok); const ran = [...queue];
for (const k of Object.keys(out)) if (!items.some(i => i.id === k)) delete out[k];
await Promise.all(Array.from({ length: 2 }, async () => { let x; while ((x = queue.shift())) await one(x); }));
for (const it of ran) { const r = out[it.id]; if (!r._pm) { delete r._pm; continue; } delete r._pm; // PubMed 每秒上限 3 次,逐篇補摘要
  const s = await get(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&term=${encodeURIComponent(`"${r.doi}"[doi]`)}`); const pm = s?.esearchresult?.idlist?.[0]; await new Promise(r => setTimeout(r, 1500));
  if (!pm || s.esearchresult.idlist.length > 1) continue; r.pmid = pm; const x = await get(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&retmode=xml&id=${pm}`, 'text'); await new Promise(r => setTimeout(r, 1500));
  const abs = [...(x || '').matchAll(/<AbstractText[^>]*>([\s\S]*?)<\/AbstractText>/g)].map(a => a[1].replace(/<[^>]+>/g, '')).join(' '); if (abs) { r.absSource = 'pubmed'; fs.writeFileSync(`.cache/abstracts/${it.id.replace('/', '__')}.txt`, abs); } }
fs.writeFileSync(OUT, JSON.stringify(Object.fromEntries(Object.entries(out).sort()), null, 1));
const R = items.map(i => [i.id, out[i.id]]); console.log(`共 ${R.length}、通過 ${R.filter(r => r[1].ok).length}、有摘要 ${R.filter(r => r[1].absSource).length}`);
for (const [id, r] of R) if (!r.ok || r.needsAuthor || r.retracted || r.updates?.length) console.log(id, r.ok ? '注意' : '未通過', r.why || `${r.doi} | ${r.title} | ${r.years} | ${r.authors[0]} | 撤稿:${r.retracted} | 更新:${JSON.stringify(r.updates)}`, '| 想找:', r.want);
