// Animaciones sin fondo. El video trae arriba el color y abajo (a la mitad de alto) la transparencia;
// así funciona igual en iPhone y Android. <ra-video src alfa> lo muestra ya recortado.
export const VERTICES = `attribute vec3 p; attribute vec2 t; varying vec2 v; void main() { gl_Position = vec4(p.xy, 0., p.z); v = t; }`;
export const PIEZA_ALFA = `precision mediump float; varying vec2 v; uniform sampler2D a; uniform float o;
void main() { float m = smoothstep(.03, .97, texture2D(a, vec2(v.x, clamp(.6667 + v.y / 3., .668, .999))).r); vec3 c = texture2D(a, vec2(v.x, clamp(v.y * .6667, .001, .6655))).rgb; gl_FragColor = vec4(min(c, vec3(m)), m) * o; }`;
export function programa(gl, vs, fs) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'WebGL');
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u, a: gl.getAttribLocation(p, 'p'), t: gl.getAttribLocation(p, 't') };
}
export function textura(gl) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
export function plano(gl, g, datos) {   // datos: 4 vértices x, y, w, s, t en tira
  g.b ||= gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(datos), gl.STREAM_DRAW);
  gl.enableVertexAttribArray(g.a); gl.vertexAttribPointer(g.a, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(g.t); gl.vertexAttribPointer(g.t, 2, gl.FLOAT, false, 20, 12); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
export const desvanece = v => v.duration ? Math.max(0, Math.min(1, (v.duration - v.currentTime) / .3)) : 1;   // se guarda antes de volver a nacer

class RaVideo extends HTMLElement {
  connectedCallback() {
    const v = this.video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: this.getAttribute('src') });
    v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.className = 'fuente'; const c = document.createElement('canvas'); this.replaceChildren(v, c);
    const gl = c.getContext('webgl', { premultipliedAlpha: true }); if (!gl) return; const g = programa(gl, VERTICES, PIEZA_ALFA), t = textura(gl);
    const pinta = () => { this.r = requestAnimationFrame(pinta); if (v.readyState < 2 || v.paused && this.ya) return; this.ya = true;
      if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = Math.round(v.videoHeight * 2 / 3); gl.viewport(0, 0, c.width, c.height); }
      gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.useProgram(g.p); gl.uniform1f(g.u.o, desvanece(v)); plano(gl, g, [-1, 1, 1, 0, 0, 1, 1, 1, 1, 0, -1, -1, 1, 0, 1, 1, -1, 1, 1, 1]); };
    pinta(); if (this.hasAttribute('autoplay')) this.play().catch(() => {}); this.gl = gl;
  }
  disconnectedCallback() { cancelAnimationFrame(this.r); this.video?.pause(); this.video?.removeAttribute('src'); this.video?.load(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  play() { return this.video.play(); }
  pause() { this.video.pause(); }
}
customElements.define('ra-video', RaVideo);
// dónde va la animación respecto a la foto, en porcentajes
export const lugar = o => { const c = o.animacion.caja; return c ? `left:${c.x * 100}%;top:${c.y * 100}%;width:${c.w * 100}%;height:${c.h * 100}%` : ''; };
