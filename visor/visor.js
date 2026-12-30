import { datos, urlDe } from '../comun/datos.js';
import { h, crudo, $, $$, cuantas, visible } from '../comun/util.js';
import { icono } from '../comun/iconos.js';
import { lugar } from '../comun/alfa.js';
import { crearMotor } from './motor.js';

const app = $('#app'), ic = n => crudo(icono(n));
const RAIZ = new URL('../', import.meta.url).pathname;
const slug = location.pathname.slice(RAIZ.length).replace(/\/$|index\.html$/g, '');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const [todas, expos] = await Promise.all([datos.obras(), datos.exposiciones()]);
const expo = expos.find(x => x.slug === slug);
const obras = (expo ? expo.obras.map(id => todas.find(o => o.id === id)).filter(Boolean) : slug ? [] : todas).filter(visible);
const r = o => (o.foto.w / o.foto.h).toFixed(4);
const datosObra = o => [o.tecnica, o.medidas, o.anio].filter(Boolean).join(', ');
// la animación encima de su foto; si no tiene fondo, primero se quita el personaje dibujado
const pieza = o => o.animacion.alfa ? h`${o.limpia && h`<img class="limpia" src="${urlDe(o.limpia)}" alt="">`}<ra-video src="${urlDe(o.animacion)}" style="${lugar(o)}"></ra-video>` : h`<video src="${urlDe(o.animacion)}" muted loop playsinline preload="auto"></video>`;
const mira = h`<div class="mira"><i></i><i></i><i></i><i></i></div>`;
let salir = () => {};
const pantalla = html => { salir(); salir = () => {}; app.innerHTML = html; scrollTo(0, 0); };

function inicio() {
  pantalla(h`<div class="inicio"><img class="logo" src="${RAIZ}comun/logo-ilan.svg" alt="Ilan Dana"><div class="demo"></div>
    <div class="txt"><h1>${expo ? expo.nombre : 'Los cuadros se mueven'}</h1><p>Apunta la cámara a una obra completa y espera un momento.</p>
    <div class="acciones"><button class="boton" data-ir="camara">${ic('camara')}Abrir cámara</button><button class="texto" data-ir="sala">Ver ${cuantas(obras.length, 'obra', 'obras')} sin cámara</button></div></div></div>`);
  // el cuadro de muestra: se encuadra, se reconoce y cobra vida; luego pasa al siguiente
  let i = 0, reloj; const caja = $('.demo'), espera = (ms, f) => { reloj = setTimeout(f, ms); };
  const pasa = () => {
    const o = obras[i++ % obras.length];
    caja.innerHTML = h`<div class="cuadro ${quieto ? 'fija' : ''}" style="--r:${r(o)}"><img src="${urlDe(o.foto)}" alt="${o.titulo}">${!quieto && pieza(o)}${mira}</div>`;
    if (quieto) return;
    const c = caja.firstElementChild, v = $('ra-video, video', c);
    espera(1100, () => { c.classList.add('fija'); espera(700, () => { v.play().then(() => c.classList.add('viva')).catch(() => {}); if (obras.length > 1) espera(5200, pasa); }); });
  };
  pasa(); salir = () => clearTimeout(reloj);
}

async function camara() {
  let flujo;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'SinCamara' });
    flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
  } catch (e) {
    const no = e.name === 'NotAllowedError';
    return pantalla(h`<div class="aviso"><h1>${no ? 'Falta el permiso de la cámara' : 'No encontramos una cámara'}</h1><p>${no ? 'Actívalo en los ajustes de tu navegador para este sitio y vuelve a intentar.' : 'Abre esta liga en un celular, o mira las obras aquí mismo.'}</p><button class="boton" data-ir="camara">Intentar de nuevo</button><button class="texto" data-ir="sala">Ver las obras sin cámara</button></div>`);
  }
  pantalla(h`<div class="camara"><video id="cam" class="fuente" autoplay muted playsinline></video><canvas id="vista" aria-label="Cámara"></canvas>
    <div class="arriba"><button class="redondo" data-ir="inicio" aria-label="Salir">${ic('x')}</button><div class="guia" role="status">Preparando…</div><span style="width:46px"></span></div>
    <div class="centro"><div class="cuadro" style="--r:${obras.length === 1 ? r(obras[0]) : .72}">${mira}</div></div><div class="abajo"><div id="ficha"></div></div></div>`);
  const cam = $('#cam'), marco = $('.camara .centro'), guia = $('.guia'); let sonido = false, motor;
  salir = () => { motor?.detener(); flujo.getTracks().forEach(t => t.stop()); };
  try {
    cam.srcObject = flujo; cam.play().catch(() => {});
    motor = crearMotor({
      lienzo: $('#vista'),
      alEncontrar(o) {
        marco.hidden = true; guia.hidden = true;
        $('#ficha').innerHTML = h`<div class="ficha"><div><h2>${o.titulo}</h2><p>${datosObra(o)}</p></div>${o.animacion.sonido && h`<button class="redondo" id="son" aria-label="Sonido" aria-pressed="${String(sonido)}">${ic(sonido ? 'volume' : 'volumeOff')}</button>`}</div>`;
        const b = $('#son'); if (b) b.onclick = () => { sonido = !sonido; motor.sonido(sonido); b.innerHTML = icono(sonido ? 'volume' : 'volumeOff'); b.setAttribute('aria-pressed', sonido); };
      },
      alPerder() { marco.hidden = false; guia.hidden = false; guia.textContent = 'Apunta al dibujo'; $('#ficha').innerHTML = ''; },
    });
    if (location.hash === '#medir') medir(motor);
    await motor.iniciar(cam, obras); guia.textContent = 'Apunta al dibujo';
  } catch (e) { console.error(e); pantalla(h`<div class="aviso"><h1>No se pudo iniciar la cámara</h1><p>Cierra otras aplicaciones que la estén usando y vuelve a intentar.</p><button class="boton" data-ir="camara">Intentar de nuevo</button><button class="texto" data-ir="sala">Ver las obras sin cámara</button></div>`); }
}
// abriendo la liga con #medir se ven los tiempos, para probar en distintos celulares
function medir(m) {
  const p = Object.assign(document.createElement('p'), { className: 'medir' }); $('.camara').append(p); let a = 0;
  const t = setInterval(() => { if (!p.isConnected) return clearInterval(t); const e = m.estado(); p.textContent = `${m.prueba.cuadros - a} cuadros/s · buscar ${m.prueba.buscar.toFixed(0)} ms · seguir ${m.prueba.seguir.toFixed(0)} ms · ${e ? `referencia ${e.ref}` : 'buscando'}`; a = m.prueba.cuadros; }, 1000);
}

function sala() {
  pantalla(h`<div class="sala"><header><button class="redondo" data-ir="inicio" aria-label="Volver">${ic('chevL')}</button><h1>${expo ? expo.nombre : 'Todas las obras'}</h1></header>
    ${obras.map(o => h`<article><div class="cuadro" style="--r:${r(o)}"><img src="${urlDe(o.foto)}" alt="${o.titulo}" loading="lazy">${o.animacion.alfa ? pieza(o) : h`<video data-src="${urlDe(o.animacion)}" muted loop playsinline ${crudo(quieto ? 'controls' : '')}></video>`}</div><h2>${o.titulo}</h2><p>${datosObra(o)}</p></article>`)}</div>`);
  // solo se carga y reproduce la obra que está a la vista: cuida los datos del celular
  const ojo = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: si }) => {
    if (si) { if (v.dataset.src && !v.src) v.src = v.dataset.src; if (quieto) v.parentElement.classList.add('viva'); else v.play().then(() => v.parentElement.classList.add('viva')).catch(() => {}); } else v.pause();
  }), { threshold: .55 });
  $$('.sala .cuadro > :is(ra-video, video)').forEach(v => ojo.observe(v)); salir = () => ojo.disconnect();
}

const ir = { inicio, camara, sala };
app.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) ir[b.dataset.ir](); });
if (expo) document.title = `${expo.nombre} · Ilan Dana`;
if (slug && !expo) pantalla(h`<div class="aviso"><h1>Esta liga no existe</h1><p>Revisa que esté bien escrita o escanea otra vez el código.</p></div>`);
else if (!obras.length) pantalla(h`<div class="aviso"><h1>Muy pronto</h1><p>Aquí se van a poder ver las animaciones de esta exposición.</p></div>`);
else inicio();
