// Busca los dibujos en otro hilo, para que la cámara no se trabe mientras tanto.
import { crearReferencia, verPuntos, buscar } from './rastreo.js';
let refs = [];
onmessage = ({ data: d }) => {
  if (d.refs) { refs = d.refs.map(r => crearReferencia(r.g, r.w, r.h)); postMessage({ listo: true }); return; }
  const t = performance.now(), v = verPuntos(d.g, d.W, d.H); let m = null;
  for (const i of d.lista) { const b = buscar(v, refs[i], d.W, d.H); if (b && (!m || b.n > m.n)) m = { i, H: b.H, n: b.n }; }
  postMessage({ m, vez: d.vez, ms: performance.now() - t });
};
