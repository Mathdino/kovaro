/* Tema claro/escuro: html[data-theme]. O <head> de cada página já aplica o tema salvo antes da pintura (sem piscar). */
export type Tema = 'claro' | 'escuro';
export const temaAtual = (): Tema => (document.documentElement.dataset.theme === 'escuro' ? 'escuro' : 'claro');
export function definirTema(t: Tema) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('kv-tema', t); } catch { /* */ }
  window.dispatchEvent(new CustomEvent('kv-tema', { detail: t }));
}
