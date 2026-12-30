// Versión pública: solo lee las obras publicadas.
const todo = fetch(new URL('../contenido/ejemplo.json', import.meta.url)).then(r => r.json());
export const datos = { obras: async () => (await todo).obras, exposiciones: async () => (await todo).exposiciones };
export const urlDe = m => m ? new URL('..' + m.src, import.meta.url).href : '';
