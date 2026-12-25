// 圖示的共用零件。顏色都用 CSS 變數，深淺色模式會一起切換。
export const T = (x, y, s, { z = 15, a = 'middle', c = 'ink', b = 0 } = {}) => { const L = String(s).split('|');
  return `<text class="t-${c}" font-size="${z}" text-anchor="${a}"${b ? ' font-weight="700"' : ''}>${L.map((l, i) => `<tspan x="${x}" y="${+(y + z * .36 + (i - (L.length - 1) / 2) * z * 1.35).toFixed(1)}">${l}</tspan>`).join('')}</text>`; };
export const B = (x, y, w, h, s = '', { k = '', z = 15, b = 0, r = 8 } = {}) => `<rect class="box ${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>${s ? T(x + w / 2, y + h / 2, s, { z, b }) : ''}`;
const head = (x, y, ang) => { const p = (d, o) => `${(x - d * Math.cos(ang) + o * Math.sin(ang)).toFixed(1)},${(y - d * Math.sin(ang) - o * Math.cos(ang)).toFixed(1)}`; return `<polygon class="ah" points="${x},${y} ${p(10, 5)} ${p(10, -5)}"/>`; };
export const A = (x1, y1, x2, y2, { d = '' } = {}) => { const g = Math.atan2(y2 - y1, x2 - x1); return `<path class="ar${d ? ' dash' : ''}" d="M${x1} ${y1}L${(x2 - 8 * Math.cos(g)).toFixed(1)} ${(y2 - 8 * Math.sin(g)).toFixed(1)}"/>${head(x2, y2, g)}`; };
// 曲線箭頭：最後一段的方向由控制點決定
export const Q = (x1, y1, cx, cy, x2, y2) => { const g = Math.atan2(y2 - cy, x2 - cx); return `<path class="ar" d="M${x1} ${y1}Q${cx} ${cy} ${(x2 - 8 * Math.cos(g)).toFixed(1)} ${(y2 - 8 * Math.sin(g)).toFixed(1)}"/>${head(x2, y2, g)}`; };
export const L = (x1, y1, x2, y2, c = 'ln') => `<path class="${c}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
export const P = (d, c) => `<path class="${c}" d="${d}"/>`;
export const curve = (f, a, b, n, X, Y, c) => P(Array.from({ length: n + 1 }, (_, i) => { const v = a + (b - a) * i / n; return `${i ? 'L' : 'M'}${X(v).toFixed(1)} ${Y(f(v)).toFixed(1)}`; }).join(''), c);
// 引線＋文字：點在構造上，文字在外側
export const lead = (x, y, tx, ty, s, a = 'middle', o = {}) => `<path class="ld" d="M${x} ${y}L${tx} ${ty}"/><circle class="dt" cx="${x}" cy="${y}" r="3"/>${T(tx + (a === 'start' ? 5 : a === 'end' ? -5 : 0), ty + (a === 'middle' ? (ty < y ? -11 : 11) : 0), s, { a, ...o })}`;
export const axes = (x, y, w, h, xl, yl) => `${L(x, y, x + w, y, 'ax')}${L(x, y - h, x, y, 'ax')}${T(x + w / 2, y + 40, xl, { c: 'soft', z: 14 })}${T(x, y - h - 14, yl, { c: 'soft', z: 14, a: 'start' })}`;
export const svg = (w, h, body, alt, cls = '') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt.replace(/"/g, '＂')}">${body}</svg>`;
