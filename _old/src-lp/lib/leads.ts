/*
 * Leads e contabilização (portado do lp.js das LPs Seko/PMK)
 * - e-mail (envio-form-remoto) + planilha (salvar_json.php) + click tracker + dataLayer
 * - WhatsApp abre na MESMA aba depois que o GTM processa o evento (eventCallback, mín. 800 ms / máx. 2,5 s)
 * - Eventos: form_submit_orcamento (banner), btn-lp (formulário dos botões do site), form_submit_wf (flutuante)
 * Modo teste (localhost ou ?lead_debug=1): nada é enviado, só console.log. Forçar envio: ?lead_live=1
 */
import { CONFIG } from '../config';

declare global {
  interface Window { dataLayer: Record<string, unknown>[]; gtag?: (...a: unknown[]) => void; google_tag_manager?: unknown }
}

const qs = new URLSearchParams(location.search);
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const TESTE = (LOCAL || qs.get('lead_debug') === '1') && qs.get('lead_live') !== '1';
const RASTREIO = ['gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;
const UTM_KEY = 'lp_kovaro_rastreio';
window.dataLayer = window.dataLayer || [];

const log = (t: string, d: unknown) => console.log('[LP teste] ' + t, d);
const corta = (v: unknown) => { const s = v == null ? '' : String(v); return s.length > 100 ? s.slice(0, 100) : s; };

// sessão de anúncio (gclid) → tipo de tráfego
if (qs.get('gclid')) { try { sessionStorage.setItem('lp_ads', '1'); } catch { /* sem storage */ } }
const tipoTrafego = () => { try { return sessionStorage.getItem('lp_ads') ? 'ads' : 'organic'; } catch { return 'organic'; } };

// UTMs/gclid da chegada (90 dias)
function lerRastreio(): Record<string, string | number> { try { return JSON.parse(localStorage.getItem(UTM_KEY) || '{}'); } catch { return {}; } }
(function guardar() {
  const mem = lerRastreio(); let mudou = false;
  RASTREIO.forEach((k) => { const v = qs.get(k); if (v) { mem[k] = v; mudou = true; } });
  if (mudou) { mem._t = Date.now(); try { localStorage.setItem(UTM_KEY, JSON.stringify(mem)); } catch { /* */ } }
})();
export function rastreio(): Record<string, string> {
  const mem = lerRastreio(); const out: Record<string, string> = {};
  if (mem._t && Date.now() - Number(mem._t) > 90 * 864e5) { return out; }
  RASTREIO.forEach((k) => { if (mem[k]) { out[k] = String(mem[k]); } });
  RASTREIO.forEach((k) => { const v = qs.get(k); if (v) { out[k] = v; } });
  return out;
}

const base = () => ({ lp: CONFIG.lpNome, tipo_trafego: tipoTrafego() });

export function evento(nome: string, params: Record<string, unknown> = {}) {
  const p = { ...base(), ...params };
  window.dataLayer.push({ event: nome, ...p });
  if (typeof window.gtag === 'function') { try { window.gtag('event', nome, p); } catch { /* */ } }
  if (TESTE) { log('Evento ' + nome, p); }
}

export function trackClick(nome: string, href = '') {
  const dados = new URLSearchParams({ acao: 'click-tracker', nome, href, ip: '', url: 'https://' + CONFIG.dominio + '/', canonical: '', title: document.title, tipo: tipoTrafego() });
  if (TESTE) { log('Click tracker', Object.fromEntries(dados)); return; }
  try { fetch(CONFIG.trackerEndpoint, { method: 'POST', body: dados, keepalive: true }).catch(() => {}); } catch { /* */ }
}

export type Lead = { Nome: string; Telefone: string; 'E-mail': string; Interesse: string; Imoveis: string; Mensagem: string; 'Local do Form': string; tipo: string };

export function enviarEmail(d: Lead) {
  const fd = new FormData();
  Object.entries(d).forEach(([k, v]) => fd.append(k === 'Imoveis' ? 'Quantidade de imóveis' : k, v));
  Object.entries(rastreio()).forEach(([k, v]) => fd.append(k, v));
  fd.append('Página', location.href);
  fd.append('ajax', 'Solicitação de Demonstração - ' + CONFIG.lpNome);
  fd.append('emailsReceberEnvio', CONFIG.email);
  fd.append('siteCliente', CONFIG.nome);
  if (TESTE) { const o: Record<string, unknown> = {}; fd.forEach((v, k) => { o[k] = v; }); log('E-mail', o); return; }
  try { fetch(CONFIG.emailEndpoint, { method: 'POST', body: fd, keepalive: true }).catch(() => {}); } catch { /* */ }
}

// planilha de leads (kit salvar_json.php + Apps Script), mesmos campos das outras LPs
export function salvarPlanilha(d: Lead, viaWa: boolean) {
  const r = rastreio();
  const payload: Record<string, unknown> = {
    tipo: d.tipo, ...Object.fromEntries(RASTREIO.map((k) => [k, r[k] || ''])),
    Nome: d.Nome, Email: d['E-mail'], Telefone: d.Telefone,
    mensagem: d.Mensagem || `Contato pela ${CONFIG.lpNome}. Nome: ${d.Nome} | Telefone: ${d.Telefone}`,
    'Local do Form': d['Local do Form'], servico: d.Interesse, Interesse: d.Interesse, Imoveis: d.Imoveis,
    site_cliente: CONFIG.nome, origem_texto_botao: viaWa ? 'Enviar pelo WhatsApp' : 'Quero minha demonstração',
    pagina: location.href, data_envio_iso: new Date().toISOString(), user_agent: navigator.userAgent,
  };
  payload.meta = { site_cliente: payload.site_cliente, origem_texto_botao: payload.origem_texto_botao };
  if (TESTE) { log('Planilha (salvar_json)', payload); return; }
  try {
    fetch(CONFIG.planilhaEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true })
      .then((res) => { if (!res.ok) { console.error('Planilha: falha no envio', res.status); } }).catch((e) => console.error(e));
  } catch { /* */ }
}

export const waUrl = (msg: string) => 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(msg);

// evento de conversão + redirecionamento para o WhatsApp na mesma aba
export function conversao(nome: string, params: Record<string, unknown>, link?: string) {
  const p = { ...base(), ...params };
  const t0 = Date.now(); let foi = false; const temGtm = !!window.google_tag_manager;
  const ir = () => { if (foi || !link) { return; } foi = true; if (TESTE) { log('WhatsApp (mesma aba)', link); return; } location.href = link; };
  const msg: Record<string, unknown> = { event: nome, ...p };
  if (link && temGtm) { msg.eventCallback = () => setTimeout(ir, Math.max(0, 800 - (Date.now() - t0))); msg.eventTimeout = 2000; }
  window.dataLayer.push(msg);
  if (typeof window.gtag === 'function') { try { window.gtag('event', nome, p); } catch { /* */ } }
  if (TESTE) { log('Evento ' + nome, p); }
  if (link) { setTimeout(ir, temGtm ? 2500 : 600); }
}

export { corta };

// GTM só fora do localhost e com ID preenchido
export function carregarGtm() {
  const id = CONFIG.gtm as string;
  if (LOCAL || !id || id.includes('XXXX')) { return; }
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + id;
  document.head.appendChild(s);
}

// cliques com data-click-track (e-mail, crédito do rodapé...)
export function ouvirCliques() {
  document.addEventListener('click', (ev) => {
    const el = (ev.target as HTMLElement).closest?.('[data-click-track]') as HTMLElement | null;
    if (!el) { return; }
    const href = el.getAttribute('href') || '';
    trackClick(el.getAttribute('data-click-track') || '', href);
    evento('clique_contato', { canal: href.startsWith('mailto:') ? 'email' : 'outro', origem: corta(el.getAttribute('data-click-track')), link_url: corta(href) });
  }, true);
}
