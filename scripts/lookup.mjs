// 查找後續研究:node scripts/lookup.mjs "作者 標題 年份" 或 node scripts/lookup.mjs 10.xxxx/yyyy
const arg = process.argv.slice(2).join(' ');
async function get(u) { for (let i = 0; i < 6; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch {} await new Promise(r => setTimeout(r, 1500 * (i + 1))); } console.log('連線失敗,稍後再試'); process.exit(1); }
const isDoi = /^10\.\d+\//.test(arg);
const r = await get(isDoi ? `https://api.crossref.org/works/${encodeURIComponent(arg)}` : `https://api.crossref.org/works?rows=4&query.bibliographic=${encodeURIComponent(arg)}`);
if (!r) { console.log('查無此 DOI'); process.exit(1); }
for (const m of isDoi ? [r.message] : r.message.items) console.log(`${m.DOI}\n  ${(m.author || []).slice(0, 4).map(a => a.family || a.name).join(', ')} (${m.issued?.['date-parts']?.[0]?.[0]}) ${m.title?.[0]}. ${m['container-title']?.[0] || m.publisher}`);
if (isDoi) { const o = await get(`https://api.openalex.org/works/doi:${arg}`); if (o) { const w = []; for (const [k, v] of Object.entries(o.abstract_inverted_index || {})) v.forEach(i => w[i] = k); console.log(`  撤稿:${o.is_retracted}\n  摘要:${w.join(' ') || '(無)'}`); } }
