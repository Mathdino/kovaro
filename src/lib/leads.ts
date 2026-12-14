/*
 * Contabilização do site (sem formulário): cliques de WhatsApp/e-mail → dataLayer (GTM) + click tracker.
 * Evento GA4: clique_contato { canal, origem, link_url }.
 * Modo teste (localhost ou ?lead_debug=1): nada é enviado, só console.log. Forçar envio: ?lead_live=1
 */
import { CONFIG } from '../config';

declare global {
  interface Window { dataLayer: Record<string, unknown>[]; gtag?: (...a: unknown[]) => void }
}

const qs = new URLSearchParams(location.search);
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const TESTE = (LOCAL || qs.get('lead_debug') === '1') && qs.get('lead_live') !== '1';
window.dataLayer = window.dataLayer || [];

const log = (t: string, d: unknown) => console.log('[site teste] ' + t, d);
const corta = (v: unknown) => { const s = v == null ? '' : String(v); return s.length > 100 ? s.slice(0, 100) : s; };

if (qs.get('gclid')) { try { sessionStorage.setItem('lp_ads', '1'); } catch { /* sem storage */ } }
const tipoTrafego = () => { try { return sessionStorage.getItem('lp_ads') ? 'ads' : 'organic'; } catch { return 'organic'; } };

export function evento(nome: string, params: Record<string, unknown> = {}) {
  const p = { lp: CONFIG.siteNome, tipo_trafego: tipoTrafego(), ...params };
  window.dataLayer.push({ event: nome, ...p });
  if (typeof window.gtag === 'function') { try { window.gtag('event', nome, p); } catch { /* */ } }
  if (TESTE) { log('Evento ' + nome, p); }
}

export function trackClick(nome: string, href = '') {
  const dados = new URLSearchParams({ acao: 'click-tracker', nome, href, ip: '', url: location.href, canonical: '', title: document.title, tipo: tipoTrafego() });
  if (TESTE) { log('Click tracker', Object.fromEntries(dados)); return; }
  try { fetch(CONFIG.trackerEndpoint, { method: 'POST', body: dados, keepalive: true }).catch(() => {}); } catch { /* */ }
}

export const waUrl = (msg: string = CONFIG.msgWhatsapp) => 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(msg);

// GTM só fora do localhost e com ID preenchido
export function carregarGtm() {
  const id = CONFIG.gtm as string;
  if (LOCAL || !id || id.includes('XXXX')) { return; }
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
  document.head.appendChild(s);
}

/** Todo link com data-click-track (WhatsApp, e-mail, crédito do rodapé) gera clique_contato + click tracker. */
export function ouvirCliques() {
  document.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest?.('[data-click-track]') as HTMLElement | null;
    if (!el) { return; }
    const href = el.getAttribute('href') || '';
    const canal = href.includes('wa.me') ? 'whatsapp' : href.startsWith('mailto:') ? 'email' : 'outro';
    trackClick(el.getAttribute('data-click-track') || '', href);
    evento('clique_contato', { canal, origem: corta(el.getAttribute('data-click-track')), link_url: corta(href) });
  }, true);
}

export type Lead = { nome: string; telefone: string; imoveis: string; canais: string; mensagem: string; origem: string };

/** Envia o lead por e-mail (envio-form-remoto). Em modo teste só registra no console. */
export function enviarEmail(d: Lead) {
  const fd = new FormData();
  fd.append('Nome', d.nome); fd.append('Telefone', d.telefone); fd.append('Imóveis', d.imoveis); fd.append('Canais', d.canais);
  fd.append('Mensagem', d.mensagem); fd.append('Local do Form', d.origem); fd.append('Página', location.href); fd.append('Idioma', document.documentElement.lang);
  fd.append('ajax', 'Contato pelo site - ' + CONFIG.nome);
  fd.append('emailsReceberEnvio', CONFIG.email);
  fd.append('siteCliente', CONFIG.nome);
  if (TESTE) { const o: Record<string, unknown> = {}; fd.forEach((v, k) => { o[k] = v; }); log('E-mail', o); return; }
  try { fetch(CONFIG.emailEndpoint, { method: 'POST', body: fd, keepalive: true }).catch(() => {}); } catch { /* */ }
}
