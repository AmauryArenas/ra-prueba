// Reconocimiento y seguimiento de un dibujo plano. Solo matemáticas: recibe imágenes en grises y devuelve
// una homografía H (3x3) que lleva puntos de la referencia a puntos de la cámara. No depende de nada más.
//   buscar: esquinas FAST + descriptor binario orientado + RANSAC. Encuentra el dibujo desde cero.
//   seguir: compara parches de la referencia contra el cuadro actual, así la animación no se va corriendo.

/* ---------- imagen ---------- */
export function achicar(g, w, h, k) {
  const W = Math.round(w * k), H = Math.round(h * k), r = new Uint8Array(W * H), fx = w / W, fy = h / H;
  for (let y = 0; y < H; y++) {
    const sy = Math.max(0, Math.min(h - 1.001, (y + .5) * fy - .5)), y0 = sy | 0, b = sy - y0;
    for (let x = 0; x < W; x++) {
      const sx = Math.max(0, Math.min(w - 1.001, (x + .5) * fx - .5)), x0 = sx | 0, a = sx - x0, i = y0 * w + x0;
      r[y * W + x] = (g[i] * (1 - a) + g[i + 1] * a) * (1 - b) + (g[i + w] * (1 - a) + g[i + w + 1] * a) * b;
    }
  }
  return { g: r, w: W, h: H };
}
function suave(g, w, h) {   // promedio 5x5 en dos pasadas
  const t = new Uint16Array(w * h), r = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) t[i] = g[i - 2] + g[i - 1] + g[i] + g[i + 1] + g[i + 2];
  for (let y = 2; y < h - 2; y++) for (let x = 2, i = y * w + 2; x < w - 2; x++, i++) r[i] = (t[i - 2 * w] + t[i - w] + t[i] + t[i + w] + t[i + 2 * w]) / 25;
  return r;
}

/* ---------- puntos y descriptores ---------- */
const CIR = [[0, -3], [1, -3], [2, -2], [3, -1], [3, 0], [3, 1], [2, 2], [1, 3], [0, 3], [-1, 3], [-2, 2], [-3, 1], [-3, 0], [-3, -1], [-2, -2], [-1, -3]];
const ORILLA = 17, GIROS = 36, RADIO = 13;
const PARES = (() => {   // 256 comparaciones fijas, giradas en 36 ángulos
  let s = 20261230; const al = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32, ga = () => { const r = Math.sqrt(-2 * Math.log(al() + 1e-9)) * 5.4, a = al() * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a)]; };
  const en = () => { let p; do p = ga(); while (Math.hypot(...p) > RADIO); return p; }, b = Array.from({ length: 256 }, () => [...en(), ...en()]);
  return Array.from({ length: GIROS }, (_, k) => { const c = Math.cos(k * 2 * Math.PI / GIROS), n = Math.sin(k * 2 * Math.PI / GIROS); return Int8Array.from(b.flatMap(([x, y, u, v]) => [x * c - y * n, x * n + y * c, u * c - v * n, u * n + v * c].map(Math.round))); });
})();

function esquinas(g, w, h, max, umbral) {
  const o = CIR.map(([x, y]) => y * w + x), P = new Float32Array(w * h), d = new Int16Array(16);
  for (let y = ORILLA; y < h - ORILLA; y++) for (let x = ORILLA, i = y * w + ORILLA; x < w - ORILLA; x++, i++) {
    const c = g[i], a = c + umbral, b = c - umbral;
    const n = g[i + o[0]], s = g[i + o[8]], e = g[i + o[4]], u = g[i + o[12]];
    if (!((n > a || s > a) && (e > a || u > a)) && !((n < b || s < b) && (e < b || u < b))) continue;
    let mas = 0, menos = 0, r = 0, q = 0, ok = false;
    for (let k = 0; k < 16; k++) d[k] = g[i + o[k]] - c;
    for (let k = 0; k < 25; k++) { const v = d[k & 15]; mas = v > umbral ? mas + 1 : 0; menos = v < -umbral ? menos + 1 : 0; if (mas >= 9 || menos >= 9) { ok = true; break; } }
    if (!ok) continue;
    for (let k = 0; k < 16; k++) { const v = Math.abs(d[k]); if (v > umbral) r += v - umbral; q += v; }
    P[i] = r + q * .001;
  }
  // el más fuerte de cada zona, para que queden repartidos por todo el dibujo
  const Z = Math.max(12, Math.sqrt(w * h / max) * 1.5) | 0, zonas = new Map();
  for (let y = ORILLA; y < h - ORILLA; y++) for (let x = ORILLA, i = y * w + ORILLA; x < w - ORILLA; x++, i++) {
    const v = P[i]; if (!v || P[i - 1] > v || P[i + 1] >= v || P[i - w] > v || P[i + w] >= v || P[i - w - 1] > v || P[i - w + 1] > v || P[i + w - 1] >= v || P[i + w + 1] >= v) continue;
    const k = (y / Z | 0) * 1000 + (x / Z | 0), l = zonas.get(k); if (l) l.push([v, x, y]); else zonas.set(k, [[v, x, y]]);
  }
  const por = Math.max(1, Math.ceil(max / Math.max(1, zonas.size))), r = [];
  for (const l of zonas.values()) r.push(...l.sort((a, b) => b[0] - a[0]).slice(0, por));
  return r.sort((a, b) => b[0] - a[0]).slice(0, max);
}
function describir(niveles, max, umbral) {   // niveles: [{g,w,h,k}] ; devuelve posiciones en la escala original
  const X = [], Y = [], D = [], tot = niveles.reduce((a, n) => a + n.w * n.h, 0);
  for (const { g, w, h, k } of niveles) {
    if (w < 60 || h < 60) continue;
    const cu = Math.max(60, Math.round(max * w * h / tot)), s = suave(g, w, h);
    let e = esquinas(g, w, h, cu, umbral); if (e.length < cu * .4) e = esquinas(g, w, h, cu, umbral * .5);
    for (const [, x, y] of e) {
      let mx = 0, my = 0; const i = y * w + x;
      for (let v = -13; v <= 13; v += 2) { const an = Math.sqrt(169 - v * v) | 0; for (let u = -an; u <= an; u += 2) { const c = s[i + v * w + u]; mx += u * c; my += v * c; } }
      const p = PARES[Math.round((Math.atan2(my, mx) / (2 * Math.PI) + 1) * GIROS) % GIROS];
      for (let q = 0; q < 8; q++) { let b = 0; for (let j = 0; j < 32; j++) { const t = (q * 32 + j) * 4; if (s[i + p[t + 1] * w + p[t]] < s[i + p[t + 3] * w + p[t + 2]]) b |= 1 << j; } D.push(b); }
      X.push((x + .5) / k - .5); Y.push((y + .5) / k - .5);
    }
  }
  return { n: X.length, x: Float32Array.from(X), y: Float32Array.from(Y), d: Int32Array.from(D) };
}
const bits = v => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return Math.imul((v + (v >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24; };
function parejas(a, r) {   // a: cámara, r: referencia. La segunda mejor debe ser OTRO lugar del dibujo
  const l = [];
  for (let i = 0; i < a.n; i++) {
    let m = 257, s = 257, j = -1; const o = i * 8;
    for (let k = 0; k < r.n; k++) {
      const q = k * 8; let d = bits(a.d[o] ^ r.d[q]) + bits(a.d[o + 1] ^ r.d[q + 1]) + bits(a.d[o + 2] ^ r.d[q + 2]); if (d >= s) continue;
      d += bits(a.d[o + 3] ^ r.d[q + 3]) + bits(a.d[o + 4] ^ r.d[q + 4]) + bits(a.d[o + 5] ^ r.d[q + 5]) + bits(a.d[o + 6] ^ r.d[q + 6]) + bits(a.d[o + 7] ^ r.d[q + 7]); if (d >= s) continue;
      const otro = j < 0 || Math.abs(r.x[k] - r.x[j]) + Math.abs(r.y[k] - r.y[j]) > 9;
      if (d < m) { if (otro) s = m; m = d; j = k; } else if (otro) s = d;
    }
    if (m < 72 && m < s * .84) l.push([r.x[j], r.y[j], a.x[i], a.y[i], m]);
  }
  return l.sort((p, q) => p[4] - q[4]);
}

/* ---------- homografía ---------- */
export const por = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
export const inversa = m => { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / D); };
export const lleva = (H, x, y) => { const w = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; };
function resolver(A, n) {   // Gauss con pivote; A es n x (n+1)
  for (let c = 0; c < n; c++) {
    let p = c; for (let f = c + 1; f < n; f++) if (Math.abs(A[f][c]) > Math.abs(A[p][c])) p = f;
    if (Math.abs(A[p][c]) < 1e-10) return null; [A[c], A[p]] = [A[p], A[c]];
    for (let f = c + 1; f < n; f++) { const k = A[f][c] / A[c][c]; if (k) for (let j = c; j <= n; j++) A[f][j] -= k * A[c][j]; }
  }
  const x = new Array(n); for (let c = n - 1; c >= 0; c--) { let s = A[c][n]; for (let j = c + 1; j < n; j++) s -= A[c][j] * x[j]; x[c] = s / A[c][c]; } return x;
}
export function homografia(P) {   // mínimos cuadrados con puntos centrados; P: [x, y, u, v, peso?]
  let a = 0, b = 0, c = 0, d = 0, s = 0, t = 0; const n = P.length;
  for (const p of P) { a += p[0]; b += p[1]; c += p[2]; d += p[3]; } a /= n; b /= n; c /= n; d /= n;
  for (const p of P) { s += Math.hypot(p[0] - a, p[1] - b); t += Math.hypot(p[2] - c, p[3] - d); } s = n * 1.4 / (s || 1); t = n * 1.4 / (t || 1);
  const M = Array.from({ length: 8 }, () => new Array(9).fill(0));
  const mete = (f, z, q) => { for (let i = 0; i < 8; i++) if (f[i]) { for (let j = 0; j < 8; j++) M[i][j] += q * f[i] * f[j]; M[i][8] += q * f[i] * z; } };
  for (const p of P) { const x = (p[0] - a) * s, y = (p[1] - b) * s, u = (p[2] - c) * t, v = (p[3] - d) * t, q = p[5] ?? 1; mete([x, y, 1, 0, 0, 0, -u * x, -u * y], u, q); mete([0, 0, 0, x, y, 1, -v * x, -v * y], v, q); }
  const h = resolver(M, 8); if (!h) return null;
  const H = por(por([1 / t, 0, c, 0, 1 / t, d, 0, 0, 1], [...h, 1]), [s, 0, -a * s, 0, s, -b * s, 0, 0, 1]); return H.map(v => v / H[8]);
}
const error = (H, p) => { const [u, v] = lleva(H, p[0], p[1]); return Math.hypot(u - p[2], v - p[3]); };
function ransac(P, tol, vueltas, orden) {
  let mejor = null, n = 0; const N = P.length; if (N < 6) return null;
  for (let k = 0; k < vueltas; k++) {
    const tope = orden ? Math.min(N, 12 + (k * N / vueltas * 1.5 | 0)) : N, s = new Set(); while (s.size < 4) s.add(Math.random() * tope | 0);
    const H = homografia([...s].map(i => [P[i][0], P[i][1], P[i][2], P[i][3]])); if (!H || H[0] * H[4] - H[1] * H[3] <= 0) continue;
    let c = 0; for (const p of P) if (error(H, p) < tol) c++;
    if (c > n) { n = c; mejor = H; if (c > N * .8 && k > 20) break; }
  }
  if (!mejor || n < 6) return null;
  for (let k = 0; k < 3; k++) { const D = P.filter(p => error(mejor, p) < tol), H = D.length >= 6 && homografia(D); if (!H) break; mejor = H; }
  return { H: mejor, n: P.filter(p => error(mejor, p) < tol).length };
}
export function sensata(H, w, h, W, A) {   // un cuadro real no sale volteado, doblado ni microscópico
  const q = [[0, 0], [w, 0], [w, h], [0, h]], z = q.map(([x, y]) => H[6] * x + H[7] * y + H[8]); if (z.some(v => v < .25 || v > 4)) return false;
  const p = q.map(([x, y]) => lleva(H, x, y)); let area = 0;
  for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], c = p[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) return false; area += a[0] * b[1] - b[0] * a[1]; }
  const l = p.map((a, i) => Math.hypot(a[0] - p[(i + 1) % 4][0], a[1] - p[(i + 1) % 4][1]) / (i % 2 ? h : w));
  return area / 2 > W * A * .012 && area / 2 < W * A * 12 && Math.max(...l) / Math.min(...l) < 5;
}

/* ---------- referencia ---------- */
export function crearReferencia(g, w, h) {
  const niveles = [{ g, w, h, k: 1 }]; for (const k of [.76, .58, .44, .33, .25]) niveles.push({ ...achicar(suave3(g, w, h), w, h, k), k });
  const finos = niveles.map(n => esquinas(n.g, n.w, n.h, 90, 14).map(([, x, y]) => [(x + .5) / n.k - .5, (y + .5) / n.k - .5]));
  return { w, h, niveles, finos, puntos: describir(niveles.slice(0, 5), 1300, 16) };
}
function suave3(g, w, h) { const r = g.slice(); for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) r[i] = (g[i] * 4 + (g[i - 1] + g[i + 1] + g[i - w] + g[i + w]) * 2 + g[i - w - 1] + g[i - w + 1] + g[i + w - 1] + g[i + w + 1]) >> 4; return r; }

/* ---------- buscar ---------- */
export const verPuntos = (g, w, h) => describir([{ g, w, h, k: 1 }, { ...achicar(g, w, h, .7), k: .7 }, { ...achicar(g, w, h, .5), k: .5 }], 800, 14);
export function buscar(vistos, ref, W, A) {
  const l = parejas(vistos, ref.puntos), r = l.length >= 14 && ransac(l, 3.5, 350, true);
  return r && r.n >= 14 && r.n / l.length > .22 && sensata(r.H, ref.w, ref.h, W, A) ? r : null;
}

/* ---------- seguir ---------- */
const T = new Float32Array(169);
function parche(ref, nivel, H, X, Y, R) {   // cómo debería verse ese pedacito del dibujo en la cámara, normalizado
  const D = H[6] * X + H[7] * Y + H[8], [u, v] = lleva(H, X, Y);
  const a = (H[0] - H[6] * u) / D, b = (H[1] - H[7] * u) / D, c = (H[3] - H[6] * v) / D, d = (H[4] - H[7] * v) / D, q = a * d - b * c; if (Math.abs(q) < 1e-4) return null;
  const { g, w, h, k } = nivel, L = 2 * R + 1; let s = 0, ss = 0;
  for (let y = -R, i = 0; y <= R; y++) for (let x = -R; x <= R; x++, i++) {
    const fx = (X + (d * x - b * y) / q + .5) * k - .5, fy = (Y + (a * y - c * x) / q + .5) * k - .5, x0 = Math.floor(fx), y0 = Math.floor(fy); if (x0 < 0 || y0 < 0 || x0 >= w - 1 || y0 >= h - 1) return null;
    const p = fx - x0, r = fy - y0, j = y0 * w + x0, t = (g[j] * (1 - p) + g[j + 1] * p) * (1 - r) + (g[j + w] * (1 - p) + g[j + w + 1] * p) * r; T[i] = t; s += t; ss += t * t;
  }
  const n = L * L, m = s / n, e = Math.sqrt(ss - n * m * m); if (e < 5 * L) return null; for (let i = 0; i < n; i++) T[i] = (T[i] - m) / e; return [u, v];
}
function encajar(g, w, h, u, v, R, B) {   // correlación normalizada en una ventana de ±B, con ajuste fino por parábola
  const x0 = Math.round(u), y0 = Math.round(v), L = 2 * R + 1, n = L * L, A = 2 * B + 1, C = new Float32Array(A * A); if (x0 - B - R < 0 || y0 - B - R < 0 || x0 + B + R >= w || y0 + B + R >= h) return null;
  let m = -1, bx = 0, by = 0;
  for (let dy = -B; dy <= B; dy++) for (let dx = -B; dx <= B; dx++) {
    let s = 0, ss = 0, c = 0, i = 0;
    for (let y = -R; y <= R; y++) { let j = (y0 + dy + y) * w + x0 + dx - R; for (let x = 0; x < L; x++, j++, i++) { const t = g[j]; s += t; ss += t * t; c += t * T[i]; } }
    const e = ss - s * s / n, z = e > 60 ? c / Math.sqrt(e) : 0; C[(dy + B) * A + dx + B] = z; if (z > m) { m = z; bx = dx; by = dy; }
  }
  if (Math.abs(bx) === B || Math.abs(by) === B) return null;
  const i = (by + B) * A + bx + B, px = C[i - 1] + C[i + 1] - 2 * m, py = C[i - A] + C[i + A] - 2 * m;
  return [x0 + bx + (px < 0 ? (C[i - 1] - C[i + 1]) / (2 * px) : 0), y0 + by + (py < 0 ? (C[i - A] - C[i + A]) / (2 * py) : 0), m];
}
const escala = (H, ref) => { const a = lleva(H, 0, 0), b = lleva(H, ref.w, ref.h); return Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.hypot(ref.w, ref.h); };
function pasada(im, ref, H, R, B, max, min) {
  const s = escala(H, ref); let v = 0; for (let i = 1; i < ref.niveles.length; i++) if (Math.abs(Math.log(ref.niveles[i].k / s)) < Math.abs(Math.log(ref.niveles[v].k / s))) v = i;
  const l = []; let vistos = 0;
  for (const [X, Y] of ref.finos[v]) {
    if (vistos >= max) break; const p = parche(ref, ref.niveles[v], H, X, Y, R); if (!p) continue;
    const e = encajar(im.g, im.w, im.h, p[0], p[1], R, B); if (p[0] > R + B && p[1] > R + B && p[0] < im.w - R - B && p[1] < im.h - R - B) vistos++;
    if (e && e[2] > min) l.push([X, Y, e[0], e[1], 0, e[2] * e[2]]);
  }
  return { l, vistos };
}
export function seguir(im, chica, ref, H) {   // chica: el mismo cuadro a la mitad, para movimientos rápidos
  const m = [.5, 0, -.25, 0, .5, -.25, 0, 0, 1], a = pasada(chica, ref, por(m, H), 4, 9, 30, .62); let G = H;
  if (a.l.length >= 8) { const r = ransac(a.l, 2, 80); if (r && r.n >= 8 && r.n > a.l.length * .5) G = por(inversa(m), r.H); }
  const b = pasada(im, ref, G, 5, 4, 60, .6); if (b.l.length < 10 || b.l.length < b.vistos * .3) return null;
  const r = ransac(b.l, 1.8, 80); if (!r || r.n < 10 || r.n < b.l.length * .55) return null;
  const q = r.H.map(v => v / r.H[8]); return sensata(q, ref.w, ref.h, im.w, im.h) ? { H: q, n: r.n } : null;
}
