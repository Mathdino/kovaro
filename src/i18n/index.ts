/*
 * Tradução: o texto em português é a própria chave. t('Texto') devolve a tradução do idioma ativo
 * (src/i18n/<idioma>.json) ou o português quando faltar. Variáveis: t('Tenho {n} imóveis', { n: 3 }).
 * Chaves extraídas por scripts/i18n-extrair.mjs → src/i18n/chaves.json.
 * O idioma vem de ?lang=, depois do localStorage, depois do navegador. Trocar recarrega a página.
 */
import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';

export type Lang = 'pt' | 'en' | 'es' | 'de' | 'fr';
export const LANGS: { id: Lang; curto: string; nome: string }[] = [
  { id: 'pt', curto: 'PT', nome: 'Português' },
  { id: 'en', curto: 'EN', nome: 'English' },
  { id: 'es', curto: 'ES', nome: 'Español' },
  { id: 'de', curto: 'DE', nome: 'Deutsch' },
  { id: 'fr', curto: 'FR', nome: 'Français' },
];
const DICT: Record<Exclude<Lang, 'pt'>, Record<string, string>> = { en, es, de, fr };
const valido = (v: unknown): v is Lang => LANGS.some((l) => l.id === v);

function detectar(): Lang {
  const qs = new URLSearchParams(location.search).get('lang');
  if (valido(qs)) { try { localStorage.setItem('kv-lang', qs); } catch { /* */ } return qs; }
  try { const s = localStorage.getItem('kv-lang'); if (valido(s)) { return s; } } catch { /* */ }
  const nav = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  return valido(nav) ? nav : 'pt';
}

export const LANG: Lang = detectar();
document.documentElement.lang = { pt: 'pt-BR', en: 'en', es: 'es', de: 'de', fr: 'fr' }[LANG];

export function t(s: string, vars?: Record<string, string | number>): string {
  const tr = LANG === 'pt' ? s : DICT[LANG][s] || s;
  return vars ? tr.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : tr;
}

/** Locale para datas (dias da semana e meses do mapa). */
export const LOCALE = { pt: 'pt-BR', en: 'en-GB', es: 'es-ES', de: 'de-DE', fr: 'fr-FR' }[LANG];

export function trocarIdioma(l: Lang) {
  try { localStorage.setItem('kv-lang', l); } catch { /* */ }
  const u = new URL(location.href); u.searchParams.delete('lang');
  location.href = u.href;
}
