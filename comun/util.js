// Plantillas con escape automático: todo lo que escribe una persona entra como texto, nunca como HTML.
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const val = v => v == null || v === false || v === true ? '' : v instanceof Html ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(v);
export const h = (t, ...v) => new Html(t.reduce((a, s, i) => a + s + (i < v.length ? val(v[i]) : ''), ''));
export const crudo = s => new Html(s);

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const peso = b => b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`;
export const segundos = s => s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`;
export const cuantas = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
export const aSlug = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const lista = o => !!(o.foto && o.animacion);           // tiene todo para poder publicarse
export const visible = o => lista(o) && o.estado === 'publicada';
