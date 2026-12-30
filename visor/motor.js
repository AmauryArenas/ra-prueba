// Une la cámara, el rastreo y el dibujo en pantalla. La cámara se pinta en el mismo lienzo que la animación,
// así las dos salen del mismo cuadro y la animación no se atrasa cuando se mueve el celular.
import { urlDe } from '../comun/datos.js';
import { VERTICES, PIEZA_ALFA, programa, textura, plano, desvanece } from '../comun/alfa.js';
import { crearReferencia, seguir, achicar, por, lleva, homografia } from './rastreo.js';

const FOTO = `precision mediump float; varying vec2 v; uniform sampler2D a; uniform float o; void main() { gl_FragColor = vec4(texture2D(a, v).rgb, 1.) * o; }`;
const TAPA = `precision mediump float; varying vec2 v; uniform sampler2D a, m, l; uniform float o, f; void main() { float k = mix(1., texture2D(l, v).r * 1.275, f); gl_FragColor = vec4(min(vec3(1.), texture2D(a, v).rgb * k), 1.) * texture2D(m, v).r * o; }`;
const N = 22, LADO = 640, AGUANTA = 12;   // malla del relleno, lado largo para analizar, cuadros de paciencia antes de soltar

const imagen = async s => { const i = new Image(); i.src = s; await i.decode(); return i; };
function grises(px, n) { const g = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (px[j] * 77 + px[j + 1] * 150 + px[j + 2] * 29) >> 8; return g; }
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };

async function prepararObra(o) {
  const refs = [];
  for (const r of o.referencias || [{ src: urlDe(o.foto) }]) {
    const i = await imagen(r.src ? urlDe(r) : r), k = 480 / Math.max(i.naturalWidth, i.naturalHeight), w = Math.round(i.naturalWidth * k), h = Math.round(i.naturalHeight * k), c = lienzo(w, h); c.drawImage(i, 0, 0, w, h);
    // m lleva de la foto (0 a 1) a esta referencia (0 a 1): la misma animación cae en su lugar en la postal y en el fanzine
    const m = r.m || [1, 0, 0, 0, 1, 0]; const g = grises(c.getImageData(0, 0, w, h).data, w * h); refs.push({ o, g, fondo: !!r.fondo, ref: crearReferencia(g, w, h), M: [m[0] * w, m[1] * w, m[2] * w, m[3] * h, m[4] * h, m[5] * h, 0, 0, 1] });
  }
  let mascara = null; if (o.silueta) { const i = await imagen(urlDe(o.silueta)), c = lienzo(128, 128); c.drawImage(i, 0, 0, 128, 128); const z = o.silueta.zona, l = lienzo(128, 128); l.fillStyle = '#fff'; l.fillRect(0, 0, 128, 128); mascara = { i, px: c.getImageData(0, 0, 128, 128).data, z };
    // luz del fondo sin el personaje: le devuelve las nubes y el horizonte al parche
    if (o.limpia) { const f = await imagen(urlDe(o.limpia)); l.drawImage(f, -z.x / z.w * 128, -z.y / z.h * 128, 128 / z.w, 128 / z.h); const g = grises(l.getImageData(0, 0, 128, 128).data, 16384); mascara.luz = g; } }
  return { refs, mascara };
}

export function crearMotor({ lienzo: cv, alEncontrar, alPerder }) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('Este navegador no puede mostrar la animación.');
  const gFoto = programa(gl, VERTICES, FOTO), gAlfa = programa(gl, VERTICES, PIEZA_ALFA), gTapa = programa(gl, VERTICES, TAPA), tCam = textura(gl), tAni = textura(gl), tRel = textura(gl), tMas = textura(gl), tLuz = textura(gl);
  const videos = new Map(), mascaras = new Map(); let refs = [], cam, vivo = true, est = null, turno = 0, vez = 0, ocupado = false, listo = false, hallado = null, chico, W, H, relleno = null, filtro = null, sonido = false, prueba = { buscar: 0, seguir: 0, cuadros: 0 };

  const obrero = new Worker(new URL('./buscador.js', import.meta.url), { type: 'module' });
  obrero.onmessage = ({ data: d }) => { if (d.listo) { listo = true; return; } ocupado = false; prueba.buscar = d.ms; if (d.vez === vez) hallado = d.m; };
  const videoDe = o => { let v = videos.get(o.id); if (!v) { v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: urlDe(o.animacion) }); v.setAttribute('playsinline', ''); v.className = 'fuente'; document.body.append(v); videos.set(o.id, v); } return v; };

  // filtro de un euro: quieto cuando el celular está quieto, rápido cuando se mueve
  function alisar(P, t) {
    if (!filtro) { filtro = { P, V: P.map(() => 0), t }; return P; }
    const d = Math.max(.008, Math.min(.1, (t - filtro.t) / 1000)), k = f => 1 / (1 + 1 / (2 * Math.PI * f * d)), kv = k(1.5);
    filtro.V = P.map((p, i) => filtro.V[i] + kv * ((p - filtro.P[i]) / d - filtro.V[i])); const v = Math.max(...filtro.V.map(Math.abs)), a = k(1.6 + .06 * v);
    filtro.P = P.map((p, i) => filtro.P[i] + a * (p - filtro.P[i])); filtro.t = t; return filtro.P;
  }
  // color del papel alrededor del dibujo, extendido hacia adentro: tapa el dibujo impreso mientras el personaje anda fuera
  function rellenar(px, G, mas, fondo) {
    const luz = fondo && mas.luz, cual = fondo ? .5 : .85;
    const z = mas.z, n = N * N, C = new Float32Array(n * 3), fijo = new Uint8Array(n);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + .5) / N, v = (y + .5) / N, i = y * N + x; let toca = 0;
      for (let b = -1.3; b <= 1.3; b += .65) for (let a = -1.3; a <= 1.3; a += .65) toca = Math.max(toca, mas.px[(Math.max(0, Math.min(127, (v + b / N) * 128 | 0)) * 128 + Math.max(0, Math.min(127, (u + a / N) * 128 | 0))) * 4]);
      if (toca > 25) continue; const s = [];
      for (const [a, b] of [[0, 0], [.35, .35], [-.35, .35], [.35, -.35], [-.35, -.35]]) { const [X, Y] = lleva(G, z.x + (u + a / N) * z.w, z.y + (v + b / N) * z.h), q = (Math.round(Y) * W + Math.round(X)) * 4; if (X >= 0 && Y >= 0 && X < W - 1 && Y < H - 1) s.push([px[q], px[q + 1], px[q + 2]]); }
      if (s.length < 3) continue; s.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); const c = s[s.length * cual | 0], q = luz ? Math.max(30, media(luz, u, v)) / 200 : 1; fijo[i] = 1; C.set([c[0] / q, c[1] / q, c[2] / q], i * 3);
    }
    if (!fondo) { const l = []; for (let i = 0; i < n; i++) if (fijo[i]) l.push(C[i * 3 + 1]); l.sort((a, b) => a - b); const m = l[l.length * .6 | 0] * .8; for (let i = 0; i < n; i++) if (fijo[i] && C[i * 3 + 1] < m) fijo[i] = 0; }   // en papel blanco no cuentan las letras vecinas
    const f = []; for (let i = 0; i < n; i++) if (fijo[i]) f.push(i); if (f.length < 12) return;
    const med = [0, 1, 2].map(k => f.reduce((a, i) => a + C[i * 3 + k], 0) / f.length), previo = relleno;
    for (let i = 0; i < n; i++) if (!fijo[i]) for (let k = 0; k < 3; k++) C[i * 3 + k] = previo ? previo[i * 3 + k] : med[k];
    for (let r = 0; r < (previo ? 14 : 160); r++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; if (fijo[i]) continue; const a = y ? i - N : i, b = y < N - 1 ? i + N : i, c = x ? i - 1 : i, d = x < N - 1 ? i + 1 : i; for (let k = 0; k < 3; k++) C[i * 3 + k] = (C[a * 3 + k] + C[b * 3 + k] + C[c * 3 + k] + C[d * 3 + k]) / 4; }
    if (previo) for (let i = 0; i < n * 3; i++) C[i] = previo[i] + .3 * (C[i] - previo[i]); relleno = C;
    const t = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { t[i * 4] = C[i * 3]; t[i * 4 + 1] = C[i * 3 + 1]; t[i * 4 + 2] = C[i * 3 + 2]; t[i * 4 + 3] = 255; }
    gl.bindTexture(gl.TEXTURE_2D, tRel); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, t);
  }

  function pedir(g) { if (ocupado || !listo) return; ocupado = true; const l = est ? [refs.indexOf(est.r)] : refs.length < 5 ? refs.map((_, i) => i) : [0, 1, 2, 3].map(() => turno++ % refs.length); obrero.postMessage({ g, W, H, lista: l, vez }); }
  const media = (l, u, v) => { let s = 0; const x = u * 128 | 0, y = v * 128 | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) s += l[Math.max(0, Math.min(127, y + b)) * 128 + Math.max(0, Math.min(127, x + a))]; return s / 25; };
  function analizar(t) {
    chico.drawImage(cam, 0, 0, W, H); const px = chico.getImageData(0, 0, W, H).data, g = grises(px, W * H), t0 = performance.now(); let ok = false, s = null;
    const c = hallado && (!est || est.falla) ? { ...(est || { desde: t, falla: 0, nuevo: true }), r: refs[hallado.i], H: hallado.H } : est; hallado = null;
    if (c) { s = seguir({ g, w: W, h: H }, achicar(g, W, H, .5), c.r.ref, c.H); prueba.seguir = performance.now() - t0; }
    if (s) { ok = true; if (c.r !== est?.r) filtro = null; est = { ...c, H: s.H, falla: 0, nuevo: false }; if (c.nuevo) encontrado(est.r.o); }
    else if (est && ++est.falla > AGUANTA) soltar();
    if (!ok) pedir(g);
    if (est && ok) {   // esquinas de la foto en la cámara, alisadas
      const G = por(est.H, est.r.M), q = [[0, 0], [1, 0], [1, 1], [0, 1]], p = alisar(q.flatMap(([x, y]) => lleva(G, x, y)), t); est.G = homografia(q.map(([x, y], i) => [x, y, p[i * 2], p[i * 2 + 1]])) || G;
      const mas = mascaras.get(est.r.o.id); if (mas) rellenar(px, est.G, mas, est.r.fondo);
    }
  }
  function encontrado(o) { const v = videoDe(o); v.currentTime = 0; v.muted = !(sonido && o.animacion.sonido); v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); relleno = null; filtro = null; const m = mascaras.get(o.id); if (m) { gl.bindTexture(gl.TEXTURE_2D, tMas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m.i); if (m.luz) { gl.bindTexture(gl.TEXTURE_2D, tLuz); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 128, 128, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, m.luz); } } alEncontrar(o); }
  function soltar() { videoDe(est.r.o).pause(); est = null; filtro = null; relleno = null; alPerder(); }

  function pintar(G, t) {
    const k = Math.min(2, devicePixelRatio || 1), aw = Math.round(cv.clientWidth * k), ah = Math.round(cv.clientHeight * k); if (cv.width !== aw || cv.height !== ah) { cv.width = aw; cv.height = ah; }
    gl.viewport(0, 0, aw, ah); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tCam); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cam);
    const e = Math.max(aw / W, ah / H), sx = W * e / aw, sy = H * e / ah; gl.useProgram(gFoto.p); gl.uniform1f(gFoto.u.o, 1); plano(gl, gFoto, [-sx, sy, 1, 0, 0, sx, sy, 1, 1, 0, -sx, -sy, 1, 0, 1, sx, -sy, 1, 1, 1]);
    if (!G || !est) return; const o = est.r.o, ani = videoDe(o), edad = (t - est.desde) / 1000; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const caja = z => { const d = []; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = z.x + a * z.w, y = z.y + b * z.h, X = G[0] * x + G[1] * y + G[2], Y = G[3] * x + G[4] * y + G[5], w = G[6] * x + G[7] * y + G[8]; d.push((X / W * 2 - w) * sx, (w - Y / H * 2) * sy, w, a, b); } return d; };
    const mas = mascaras.get(o.id); if (mas && relleno) { gl.useProgram(gTapa.p); gl.uniform1i(gTapa.u.m, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tMas); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tRel); gl.uniform1i(gTapa.u.l, 2); gl.uniform1f(gTapa.u.f, est.r.fondo && mas.luz ? 1 : 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tLuz); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(gTapa.u.o, Math.min(1, edad / .3)); plano(gl, gTapa, caja(mas.z)); }
    if (ani.readyState >= 2) { const p = o.animacion.alfa ? gAlfa : gFoto; gl.bindTexture(gl.TEXTURE_2D, tAni); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ani); gl.useProgram(p.p); gl.uniform1f(p.u.o, Math.min(1, edad / .3) * (o.animacion.alfa ? desvanece(ani) : 1)); plano(gl, p, caja(o.animacion.caja || { x: 0, y: 0, w: 1, h: 1 })); }
  }
  let ultimo = -1;
  function cuadro(t) {
    if (!vivo) return; requestAnimationFrame(cuadro); if (cam.readyState < 2) return;
    if (W / H !== cam.videoWidth / cam.videoHeight && Math.abs(W / H - cam.videoWidth / cam.videoHeight) > .01) medir();
    if (cam.currentTime !== ultimo) { ultimo = cam.currentTime; prueba.cuadros++; analizar(t); }
    pintar(est?.G, t);
  }
  function medir() { const k = LADO / Math.max(cam.videoWidth, cam.videoHeight); W = Math.round(cam.videoWidth * k); H = Math.round(cam.videoHeight * k); chico = lienzo(W, H); vez++; hallado = null; if (est) soltar(); }

  return {
    prueba, estado: () => est && { obra: est.r.o.id, ref: refs.indexOf(est.r), G: est.G, W, H },
    async iniciar(video, obras) {
      cam = video; for (const o of obras) { const p = await prepararObra(o); refs.push(...p.refs); if (p.mascara) mascaras.set(o.id, p.mascara); }
      obrero.postMessage({ refs: refs.map(r => ({ g: r.g, w: r.ref.w, h: r.ref.h })) });
      if (obras.length <= 3) obras.forEach(videoDe); await new Promise(r => cam.readyState >= 1 && cam.videoWidth ? r() : cam.addEventListener('loadedmetadata', r, { once: true })); if (!vivo) return; medir(); requestAnimationFrame(cuadro);
    },
    sonido(si) { sonido = si; if (est) videoDe(est.r.o).muted = !si; },
    detener() { vivo = false; obrero.terminate(); for (const v of videos.values()) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
