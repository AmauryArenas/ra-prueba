// Íconos de la familia Studio (retícula 24, trazo 2.25, una pieza de acento).
const I = {
 "play": "<path d=\"M8 5.5v13l10.5-6.5z\" fill=\"currentColor\"/>",
 "pause": "<rect x=\"7\" y=\"5.5\" width=\"3.2\" height=\"13\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/><rect x=\"13.8\" y=\"5.5\" width=\"3.2\" height=\"13\" rx=\"1\" fill=\"currentColor\" stroke=\"none\"/>",
 "volume": "<path d=\"M4 9.5h3.5L12 6v12l-4.5-3.5H4z\"/><path d=\"M16 9a4 4 0 0 1 0 6\" class=\"al\"/><path d=\"M18.5 6.5a7.5 7.5 0 0 1 0 11\"/>",
 "volumeOff": "<path d=\"M4 9.5h3.5L12 6v12l-4.5-3.5H4z\"/><path d=\"M16 10l4 4M20 10l-4 4\" class=\"al\"/>",
 "eye": "<path d=\"M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z\"/><circle cx=\"12\" cy=\"12\" r=\"2.8\" class=\"a\"/>",
 "search": "<circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M20 20l-4.2-4.2\" class=\"al\"/>",
 "plus": "<path d=\"M12 5v14M5 12h14\"/>",
 "x": "<path d=\"M6.5 6.5l11 11M17.5 6.5l-11 11\"/>",
 "check": "<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>",
 "trash": "<path d=\"M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13\"/><path d=\"M10.5 11v5M13.5 11v5\" class=\"al\"/>",
 "download": "<path d=\"M12 4v11\"/><path d=\"M7 10l5 5 5-5\"/><path d=\"M5 20h14\" class=\"al\"/>",
 "link": "<path d=\"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1\"/><path d=\"M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1\"/>",
 "alert": "<path d=\"M12 4l9 16H3z\"/><path d=\"M12 10v4\"/><circle cx=\"12\" cy=\"17\" r=\"1.2\" class=\"a\"/>",
 "info": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6\"/><circle cx=\"12\" cy=\"7.6\" r=\"1.2\" class=\"a\"/>",
 "image": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M21 15l-4.5-4.5L7 20\"/><circle cx=\"8.5\" cy=\"9.5\" r=\"2\" class=\"a\"/>",
 "video": "<rect x=\"3\" y=\"6\" width=\"12.5\" height=\"12\" rx=\"2\"/><path d=\"M15.5 10l5-3v10l-5-3z\" class=\"a\"/>",
 "sun": "<circle cx=\"12\" cy=\"12\" r=\"4\" class=\"a\"/><path d=\"M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4\"/>",
 "moon": "<path d=\"M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z\"/><circle cx=\"16.5\" cy=\"6.5\" r=\"1.3\" class=\"a\"/>",
 "grid": "<rect x=\"3.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.2\"/><rect x=\"13.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.2\"/><rect x=\"3.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.2\"/><rect x=\"13.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.2\" class=\"a\"/>",
 "layers": "<path d=\"M12 3.5l8.5 4.7L12 13 3.5 8.2z\"/><path d=\"M3.5 12.4L12 17.2l8.5-4.8\"/><path d=\"M3.5 16.4L12 21.2l8.5-4.8\" class=\"al\"/>",
 "copia": "<rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3\"/>",
 "detach": "<rect x=\"3.5\" y=\"7.5\" width=\"11.5\" height=\"11.5\" rx=\"2\"/><path d=\"M13.5 3.5h7v7M20.5 3.5l-8 8\" class=\"al\"/>",
 "chevR": "<path d=\"M9.5 6l6 6-6 6\"/>",
 "chevL": "<path d=\"M14.5 6l-6 6 6 6\"/>",
 "folder": "<path d=\"M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"/><path d=\"M3 10h18\" class=\"al\"/>",
 "mas": "<circle cx=\"6\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/><circle cx=\"18\" cy=\"12\" r=\"1.3\" class=\"a\"/>",
 "subir": "<path d=\"M12 15V4\"/><path d=\"M7 9l5-5 5 5\"/><path d=\"M5 20h14\" class=\"al\"/>",
 "camara": "<path d=\"M4 8h3.500l1.500-2.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z\"/><circle cx=\"12\" cy=\"13\" r=\"3\" class=\"a\"/>",
 "puntos": "<path d=\"M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4\"/><circle cx=\"9\" cy=\"10\" r=\"1.500\" class=\"a\"/><circle cx=\"15\" cy=\"9\" r=\"1.500\" class=\"a\"/><circle cx=\"13\" cy=\"15\" r=\"1.500\" class=\"a\"/>"
};
const LOGO = "<rect x=\"2\" y=\"2\" width=\"20\" height=\"20\" rx=\"6\" fill=\"var(--loseta)\" stroke=\"none\"/><path d=\"M6.500 9.500v-3h3M14.500 6.500h3v3M17.500 14.500v3h-3M9.500 17.500h-3v-3\" stroke=\"#fff\" stroke-opacity=\".6\" stroke-width=\"1.800\"/><path d=\"M10 9l5 3-5 3z\" fill=\"#fff\" stroke=\"#fff\" stroke-width=\"1\"/>";

export const icono = n => `<svg class="svg-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${n === 'logo' ? LOGO : I[n]}</svg>`;
export const ponerIconos = raiz => raiz.querySelectorAll('[data-icon]').forEach(e => { e.outerHTML = icono(e.dataset.icon); });
