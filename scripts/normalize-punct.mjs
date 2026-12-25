// 把中文旁的半形標點換成全形;避開 YAML 與 Markdown 語法。用法:node scripts/normalize-punct.mjs 檔案或資料夾…
import fs from 'node:fs'; import path from 'node:path';
const C = '[\\u3400-\\u9fff\\u3000-\\u303f\\uff00-\\uffef」』》]', M = { ',': '\uff0c', ':': '\uff1a', ';': '\uff1b', '?': '\uff1f', '!': '\uff01' };
const fix = (t, eol) => {
  t = t.replace(new RegExp(`(?<=${C}\\*{0,2})([,:;])(?=${eol ? '[^ \\t]|$' : '\\S'})`, 'gmu'), m => M[m]).replace(new RegExp(`(?<=${C}\\*{0,2})[?!]`, 'gu'), m => M[m]);
  t = t.replace(new RegExp(`(?<=[)%A-Za-z0-9])([,:;])(?=${C})`, 'gu'), m => M[m]);
  return t.replace(/(?<!\])\(([^()\n]*)\)/g, (m, s, i) => new RegExp(C, 'u').test((t[i - 1] || '') + s + (t[i + m.length] || '')) ? `\uff08${s}\uff09` : m);
};
const walk = p => fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap(f => walk(path.join(p, f))) : [p];
// Markdown 不認得「**名詞（term）**後接中文」的粗體:括號移到粗體外,其他情況改用 <strong>。
const bold = t => t.replace(/\*\*([^*\n]+?)\*\*/g, (m, x, i) => { const a = t[i - 1] || ' ', z = t[i + m.length] || ' '; const P = /[\p{P}\p{S}]/u, W = /[\s\p{P}\p{S}]/u;
  if (!(P.test(x.at(-1)) && !W.test(z)) && !(P.test(x[0]) && !W.test(a))) return m; const q = x.match(/^([^（）]+)(（[^（）]*）)$/u); return q ? `**${q[1]}**${q[2]}` : `<strong>${x}</strong>`; });
let n = 0;
for (const f of process.argv.slice(2).flatMap(walk)) { if (!/\.(md|yaml)$/.test(f)) continue; const o = fs.readFileSync(f, 'utf8'); const m = f.endsWith('.md') && o.match(/^(---\n[\s\S]*?\n---\n)([\s\S]*)$/);
  const go = (t, e) => fix(fix(t, e), e); const r = m ? go(m[1]) + bold(go(m[2], true)) : go(o, f.endsWith(".md")); if (r !== o) { fs.writeFileSync(f, r); n++; } }
console.log(`調整 ${n} 個檔案`);
