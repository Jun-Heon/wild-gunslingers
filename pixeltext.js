// 화면에 나오는 이모지를 작은 도트 그림으로 바꿈 (글자와 숫자는 fonts.css 의 도트 글꼴)
(function (root) {
'use strict';
// 글꼴에 도트로 들어 있는 기호(화살표, 별, 성별)는 그대로 둠
const RE = /(?![▶◀▲▼♂♀★☆©®♠♥♦♣♡❤])\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\u200D[♂♀]|[\u{1F3FB}-\u{1F3FF}])*/gu;
const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, IMG: 1, CANVAS: 1 }, N = 16, cache = {};
function art(e) {
  if (cache[e] !== undefined) return cache[e];
  const B = 64, a = document.createElement('canvas'); a.width = a.height = B;
  const x = a.getContext('2d', { willReadFrequently: true }); x.font = '46px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
  x.fillText(/\uFE0F|\u200D/.test(e) ? e : e + '\uFE0F', 2, 48);
  const s = x.getImageData(0, 0, B, B).data; let x0 = B, x1 = -1, y0 = B, y1 = -1;
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) if (s[(j * B + i) * 4 + 3] > 40) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  if (x1 < 0) return (cache[e] = null);
  const q = Math.max(x1 - x0 + 1, y1 - y0 + 1) / N, ox = (x0 + x1 + 1 - q * N) / 2, oy = (y0 + y1 + 1 - q * N) / 2;
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), o = g.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {   // 칸마다 평균색을 내고 색 수를 줄임
    let r = 0, gg = 0, b = 0, al = 0, n = 0;
    for (let v = Math.floor(oy + j * q); v < oy + (j + 1) * q; v++) for (let u = Math.floor(ox + i * q); u < ox + (i + 1) * q; u++) { n++; if (u < 0 || v < 0 || u >= B || v >= B) continue; const k = (v * B + u) * 4, w = s[k + 3]; r += s[k] * w; gg += s[k + 1] * w; b += s[k + 2] * w; al += w; }
    const k = (j * N + i) * 4; if (al / n < 110) continue;
    const f = (z) => Math.min(255, Math.round(z / al / 24) * 24); o.data[k] = f(r); o.data[k + 1] = f(gg); o.data[k + 2] = f(b); o.data[k + 3] = 255;
  }
  g.putImageData(o, 0, 0); return (cache[e] = c.toDataURL());
}
function text(n) {
  const s = n.nodeValue; RE.lastIndex = 0; if (!RE.test(s)) return;
  RE.lastIndex = 0; if (!n.parentNode || SKIP[n.parentNode.nodeName]) return;
  const f = document.createDocumentFragment(); let i = 0;
  for (const m of s.matchAll(RE)) {
    const u = art(m[0]); if (!u) continue;
    if (m.index > i) f.append(s.slice(i, m.index)); i = m.index + m[0].length;
    const im = new Image(); im.className = 'pe'; im.alt = m[0]; im.draggable = false; im.src = u; f.append(im);
  }
  if (i) { if (i < s.length) f.append(s.slice(i)); n.replaceWith(f); }
}
function walk(n) {
  if (n.nodeType === 3) { text(n); return; }
  if (n.nodeType !== 1 || SKIP[n.nodeName]) return;
  const w = document.createTreeWalker(n, 4), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(text);
}
walk(document.body);
new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach(walk))).observe(document.body, { childList: true, subtree: true });
root.PIXELTEXT = { art };
})(window);
