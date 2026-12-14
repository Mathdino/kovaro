/*
 * Formulários antes do WhatsApp: banner (#lp-hero-form), modal dos botões do site (#lp-form, classe btn-lp)
 * e chat do botão flutuante (#lp-form-flutuante). Contexto expõe abrirModal() para qualquer botão.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CLS, CONFIG, INTERESSES, QTD_IMOVEIS } from '../config';
import { conversao, corta, enviarEmail, evento, salvarPlanilha, trackClick, waUrl, type Lead } from '../lib/leads';
import { gsap, REDUZ } from '../lib/gsap';
import { Icon } from './Icon';

type Abertura = { origem: string; interesse?: string; msg?: string };
type Ctx = { abrirModal: (a: Abertura) => void; abrirChat: (origem: string) => void; chatAberto: boolean };
const LeadCtx = createContext<Ctx>({ abrirModal: () => {}, abrirChat: () => {}, chatAberto: false });
export const useLead = () => useContext(LeadCtx);

/* ---------- máscara e validação ---------- */
function mascara(v: string) {
  let d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length > 10) { d = d.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3'); }
  else if (d.length > 6) { d = d.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3'); }
  else if (d.length > 2) { d = d.replace(/^(\d{2})(\d{0,5})/, '($1) $2'); }
  else if (d.length) { d = '(' + d; }
  return d;
}
const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
type Erros = Partial<Record<'nome' | 'tel' | 'email' | 'inter', string>>;

type Variante = 'banner' | 'site' | 'flutuante';
type FormProps = { variante: Variante; origem: string; interesse?: string; msg?: string; idBase: string };

export function LeadForm({ variante, origem, interesse = '', msg = '', idBase }: FormProps) {
  const [v, setV] = useState({ nome: '', tel: '', email: '', inter: interesse, imoveis: QTD_IMOVEIS[0], msg });
  const [erros, setErros] = useState<Erros>({});
  const [estado, setEstado] = useState<'form' | 'abrindo' | 'ok'>('form');
  const [okWa, setOkWa] = useState<{ wa: boolean; url: string }>({ wa: false, url: '' });
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setV((s) => ({ ...s, inter: interesse, msg })); setEstado('form'); setErros({}); }, [interesse, msg, origem]);

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    const val = k === 'tel' ? mascara(e.target.value) : e.target.value;
    setV((s) => ({ ...s, [k]: val }));
    if (erros[k as keyof Erros]) { setErros((x) => ({ ...x, [k]: '' })); }
  };

  function validar() {
    const e: Erros = {};
    if (v.nome.trim().length < 2) { e.nome = 'Informe seu nome.'; }
    if (v.tel.replace(/\D/g, '').length < 10) { e.tel = 'Informe o WhatsApp com DDD.'; }
    if (!v.email.trim()) { e.email = 'Informe seu e-mail.'; } else if (!RE_EMAIL.test(v.email.trim())) { e.email = 'Confira o e-mail digitado.'; }
    if (!v.inter) { e.inter = 'Selecione o que você procura.'; }
    setErros(e);
    const primeiro = Object.keys(e)[0];
    if (primeiro) {
      const el = formRef.current?.querySelector<HTMLElement>(`[data-campo="${primeiro}"]`);
      el?.focus();
      if (el && !REDUZ) { gsap.fromTo(el, { x: -6 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, .4)' }); }
    }
    return !primeiro;
  }

  function enviar(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!validar()) { return; }
    const submitter = (ev.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const viaWa = variante !== 'banner' || submitter?.value === 'wa';
    const local = `${CONFIG.lpNome} - ${variante === 'banner' ? 'Banner' : variante === 'flutuante' ? 'Formulário flutuante' : 'Modal'} (${origem})${viaWa ? ' (WhatsApp)' : ' (Demonstração)'}`;
    const d: Lead = {
      Nome: v.nome.trim(), Telefone: v.tel.trim(), 'E-mail': v.email.trim(), Interesse: v.inter, Imoveis: variante === 'flutuante' ? '' : v.imoveis,
      Mensagem: v.msg.trim(), 'Local do Form': local, tipo: variante === 'banner' ? 'formulario-banner' : variante === 'flutuante' ? 'formulario-flutuante' : 'formulario-site',
    };
    let texto = `${CONFIG.msgWhatsapp}\n\nNome: ${d.Nome}\nO que procuro: ${d.Interesse}`;
    if (d.Imoveis) { texto += `\nQuantidade: ${d.Imoveis}`; }
    texto += `\nE-mail: ${d['E-mail']}`;
    if (d.Mensagem) { texto += `\nComo gerencio hoje: ${d.Mensagem}`; }
    const url = waUrl(texto);

    enviarEmail(d);
    salvarPlanilha(d, viaWa);
    trackClick((viaWa ? 'WhatsApp - ' : 'Formulário - ') + local, viaWa ? url : '');
    const nomeEvento = variante === 'site' ? CLS.lp : variante === 'flutuante' ? 'form_submit_wf' : 'form_submit_orcamento';
    conversao(nomeEvento, {
      form_name: `${CONFIG.lpNome} - ${variante === 'site' ? 'Formulário do site' : variante === 'flutuante' ? 'Formulário flutuante' : 'Formulário do banner'}`,
      form_location: corta(local), canal: viaWa ? 'whatsapp' : 'formulario', interesse: corta(d.Interesse),
      user_name: d.Nome, user_phone: d.Telefone, user_email: d['E-mail'], page_title: document.title, page_url: location.href,
    }, viaWa ? url : '');

    if (variante === 'flutuante') { setEstado('abrindo'); return; }
    setOkWa({ wa: viaWa, url });
    if (REDUZ || !formRef.current) { setEstado('ok'); return; }
    gsap.to(formRef.current, { autoAlpha: 0, y: -10, duration: 0.2, ease: 'power2.in', onComplete: () => setEstado('ok') });
  }

  useEffect(() => {
    if (estado !== 'ok' || REDUZ || !doneRef.current) { return; }
    const c = doneRef.current.querySelector('circle'), p = doneRef.current.querySelector('path');
    [c, p].forEach((el) => { if (el) { const l = (el as SVGGeometryElement).getTotalLength(); gsap.set(el, { strokeDasharray: l, strokeDashoffset: l }); } });
    gsap.timeline().fromTo(doneRef.current.children, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, ease: 'expo.out', stagger: 0.06 })
      .to(c, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' }, 0).to(p, { strokeDashoffset: 0, duration: 0.35 }, 0.3);
  }, [estado]);

  const formClass = variante === 'banner' ? 'lp-form' : variante === 'site' ? CLS.lp : CLS.formWfClass;
  const formId = variante === 'banner' ? 'lp-hero-form' : variante === 'site' ? 'lp-form' : 'lp-form-flutuante';
  const campo = (id: keyof Erros) => (erros[id] ? 'kv-field is-invalid' : 'kv-field');
  const btnClass = variante === 'banner' ? CLS.formOrc : variante === 'site' ? CLS.formSite : CLS.formWf;

  if (estado === 'ok') {
    return (
      <div className="kv-done" ref={doneRef} role="status">
        <svg className="kv-done__ico" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="m15 27 7.5 7.5L38 19" /></svg>
        <p className="kv-done__t">{okWa.wa ? 'Conversa aberta no WhatsApp' : 'Pedido recebido!'}</p>
        <p className="kv-done__p">{okWa.wa ? 'Recebemos seus dados e estamos abrindo o WhatsApp. Se não abrir, toque no botão abaixo.' : 'Vamos combinar o melhor horário para a demonstração. Quer adiantar? Fale agora pelo WhatsApp.'}</p>
        <a className={CLS.reabrir + ' kv-btn kv-btn--wa kv-btn--block'} href={okWa.url} data-lp-btn><Icon n="wa" /> <span>{okWa.wa ? 'Abrir o WhatsApp' : 'Continuar no WhatsApp'}</span></a>
      </div>
    );
  }

  return (
    <form ref={formRef} className={formClass} id={formId} data-lp-form={variante} noValidate onSubmit={enviar}>
      <div className={'kv-row' + (variante === 'flutuante' ? ' kv-row--1' : '')}>
        <div className={campo('nome')}>
          <label htmlFor={idBase + '-nome'}>Nome <span aria-hidden="true">*</span></label>
          <input id={idBase + '-nome'} data-campo="nome" name="Nome" autoComplete="name" value={v.nome} onChange={set('nome')} aria-invalid={!!erros.nome} />
          {erros.nome && <span className="kv-err">{erros.nome}</span>}
        </div>
        <div className={campo('tel')}>
          <label htmlFor={idBase + '-tel'}>WhatsApp <span aria-hidden="true">*</span></label>
          <input id={idBase + '-tel'} data-campo="tel" name="Telefone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" value={v.tel} onChange={set('tel')} aria-invalid={!!erros.tel} />
          {erros.tel && <span className="kv-err">{erros.tel}</span>}
        </div>
      </div>
      <div className={campo('email')}>
        <label htmlFor={idBase + '-email'}>E-mail <span aria-hidden="true">*</span></label>
        <input id={idBase + '-email'} data-campo="email" name="E-mail" type="email" autoComplete="email" placeholder="voce@empresa.com.br" value={v.email} onChange={set('email')} aria-invalid={!!erros.email} />
        {erros.email && <span className="kv-err">{erros.email}</span>}
      </div>
      <div className={'kv-row' + (variante === 'flutuante' ? ' kv-row--1' : '')}>
        <div className={campo('inter')}>
          <label htmlFor={idBase + '-inter'}>O que você procura <span aria-hidden="true">*</span></label>
          <select id={idBase + '-inter'} data-campo="inter" name="Interesse" value={v.inter} onChange={set('inter')} aria-invalid={!!erros.inter}>
            <option value="">Selecione</option>
            {INTERESSES.map((o) => <option key={o}>{o}</option>)}
          </select>
          {erros.inter && <span className="kv-err">{erros.inter}</span>}
        </div>
        {variante !== 'flutuante' && (
          <div className="kv-field">
            <label htmlFor={idBase + '-imv'}>Quantos imóveis?</label>
            <select id={idBase + '-imv'} name="Imoveis" value={v.imoveis} onChange={set('imoveis')}>
              {QTD_IMOVEIS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
        )}
      </div>
      {variante !== 'flutuante' && (
        <div className="kv-field">
          <label htmlFor={idBase + '-msg'}>Conte como você gerencia hoje (opcional)</label>
          <textarea id={idBase + '-msg'} name="Mensagem" rows={2} placeholder="Ex.: 6 apartamentos no Airbnb e no Booking, controle em planilha..." value={v.msg} onChange={set('msg')} />
        </div>
      )}
      {variante === 'banner' ? (
        <>
          <button type="submit" value="demo" className={btnClass + ' kv-btn kv-btn--lg kv-btn--block'} data-lp-btn>Quero minha demonstração <Icon n="arrow" /></button>
          <p className="kv-or">ou</p>
          <button type="submit" value="wa" className={btnClass + ' kv-btn kv-btn--wa kv-btn--block'} data-lp-btn><Icon n="wa" /> Enviar pelo WhatsApp</button>
        </>
      ) : (
        <button type="submit" value="wa" disabled={estado === 'abrindo'} className={btnClass + ' kv-btn kv-btn--wa kv-btn--block' + (variante === 'site' ? ' kv-btn--lg' : '')} data-lp-btn>
          <Icon n="wa" /> {estado === 'abrindo' ? 'Abrindo o WhatsApp...' : variante === 'site' ? 'Abrir conversa no WhatsApp' : 'Iniciar conversa'}
        </button>
      )}
      <p className="kv-note"><Icon n="lock" /> Seus dados ficam só com a equipe do KOVARO.</p>
    </form>
  );
}

/* ---------- botão que abre o formulário (classe única btn-lp para o GTM) ---------- */
type CtaProps = { origem: string; interesse?: string; msg?: string; children: ReactNode; className?: string; tone?: string };
export function Cta({ origem, interesse, msg, children, className = '', tone = '' }: CtaProps) {
  const { abrirModal } = useLead();
  return (
    <button type="button" className={`${CLS.lp} kv-btn ${tone} ${className}`} data-lp-btn data-wa={origem} onClick={() => abrirModal({ origem, interesse, msg })}>
      {children}
    </button>
  );
}

/* ---------- provedor: modal + chat flutuante ---------- */
export function LeadProvider({ children }: { children: ReactNode }) {
  const [ab, setAb] = useState<Abertura & { n: number }>({ origem: '', n: 0 });
  const [chatAberto, setChatAberto] = useState(false);
  const [chatOrigem, setChatOrigem] = useState('Botão flutuante');
  const dlg = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const chat = useRef<HTMLDialogElement>(null);
  const gatilho = useRef<HTMLElement | null>(null);

  const abrirModal = useCallback((a: Abertura) => {
    gatilho.current = document.activeElement as HTMLElement;
    setAb((s) => ({ ...a, n: s.n + 1 }));
    const d = dlg.current; if (!d || d.open) { return; }
    d.showModal(); document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => d.classList.add('is-open'));
    if (!REDUZ && panel.current) { gsap.fromTo(panel.current, { y: 28, scale: 0.96, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.45, ease: 'expo.out' }); }
    trackClick(`Abriu formulário WhatsApp - ${CONFIG.lpNome} - ${a.origem}`);
    evento('abrir_formulario_whatsapp', { origem: corta(a.origem) });
  }, []);

  const fecharModal = useCallback(() => {
    const d = dlg.current; if (!d || !d.open) { return; }
    d.classList.remove('is-open');
    const fim = () => { d.close(); document.documentElement.style.overflow = ''; gatilho.current?.focus?.({ preventScroll: true }); };
    if (REDUZ || !panel.current) { fim(); return; }
    gsap.to(panel.current, { y: 16, scale: 0.97, autoAlpha: 0, duration: 0.22, ease: 'power2.in', onComplete: fim });
  }, []);

  const abrirChat = useCallback((origem: string) => {
    const c = chat.current; if (!c) { return; }
    if (c.open) { c.close(); setChatAberto(false); return; }
    setChatOrigem(origem); c.show(); setChatAberto(true);
    trackClick(`Abriu formulário WhatsApp - ${CONFIG.lpNome} - ${origem}`);
    evento('abrir_formulario_whatsapp', { origem: corta(origem) });
  }, []);

  useEffect(() => {
    const c = chat.current;
    const fora = (e: PointerEvent) => { if (!c?.open) { return; } const t = e.target as HTMLElement; if (c.contains(t) || t.closest('[data-wa-flutuante]')) { return; } c.close(); setChatAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && c?.open) { c.close(); setChatAberto(false); } };
    document.addEventListener('pointerdown', fora); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', esc); };
  }, []);

  return (
    <LeadCtx.Provider value={{ abrirModal, abrirChat, chatAberto }}>
      {children}
      <dialog className="kv-modal" ref={dlg} aria-labelledby="lp-form-t" onCancel={(e) => { e.preventDefault(); fecharModal(); }} onClick={(e) => { if (e.target === dlg.current) { fecharModal(); } }}>
        <div className="kv-modal__panel" ref={panel}>
          <button type="button" className={CLS.nav + ' kv-close'} data-lp-btn aria-label="Fechar" onClick={fecharModal}><Icon n="close" /></button>
          <div className="kv-modal__brand">
            <img src="imagens/logo-kovaro.webp" alt="KOVARO" width={1426} height={256} />
            <h2 id="lp-form-t" className="kv-tag kv-tag--wa"><Icon n="wa" /> Demonstração pelo WhatsApp</h2>
          </div>
          <LeadForm key={ab.n} variante="site" idBase="lp-form" origem={ab.origem} interesse={ab.interesse} msg={ab.msg} />
        </div>
      </dialog>
      <dialog className="kv-chat" ref={chat} aria-labelledby="kv-chat-t" onClose={() => setChatAberto(false)}>
        <div className="kv-chat__head">
          <span className="kv-chat__avatar" aria-hidden="true"><img src="imagens/favicon.png" alt="" width={64} height={64} /></span>
          <div><strong id="kv-chat-t">KOVARO</strong><small>Online · respondemos em horário comercial</small></div>
          <button type="button" className={CLS.nav + ' kv-close kv-close--dark'} data-lp-btn aria-label="Fechar" onClick={() => { chat.current?.close(); setChatAberto(false); }}><Icon n="close" /></button>
        </div>
        <div className="kv-chat__body">
          <p className="kv-chat__bubble">Olá! Deixe seus dados e já abrimos a conversa no WhatsApp para agendar a sua demonstração.</p>
          <LeadForm variante="flutuante" idBase="lp-form-flutuante" origem={chatOrigem} />
        </div>
      </dialog>
    </LeadCtx.Provider>
  );
}

/* ---------- WhatsApp flutuante + barra do celular (classe btn-whatsapp) ---------- */
export function BotoesFixos() {
  const { abrirChat, chatAberto } = useLead();
  const [visivel, setVisivel] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVisivel(true), 1300); return () => clearTimeout(t); }, []);
  return (
    <>
      <button type="button" className={`${CLS.wa} kv-float${visivel ? ' is-on' : ''}${chatAberto ? ' is-open' : ''}`} data-lp-btn data-wa="Botão flutuante" data-wa-flutuante aria-label="Falar no WhatsApp" aria-expanded={chatAberto} onClick={() => abrirChat('Botão flutuante')}>
        <Icon n={chatAberto ? 'close' : 'wa'} />
      </button>
      <div className={`kv-mbar${visivel ? ' is-on' : ''}`}>
        <button type="button" className={`${CLS.wa} kv-btn kv-btn--wa kv-btn--block`} data-lp-btn data-wa="Barra mobile" data-wa-flutuante onClick={() => abrirChat('Barra mobile')}><Icon n="wa" /> Demonstração pelo WhatsApp</button>
      </div>
    </>
  );
}
