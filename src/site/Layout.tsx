import { StrictMode, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { CONFIG, PAGINAS } from '../config';
import { LANG, LANGS, t, trocarIdioma, type Lang } from '../i18n';
import { carregarGtm, evento, ouvirCliques } from '../lib/leads';
import { gsap, REDUZ, ScrollTrigger, useGSAP } from '../lib/gsap';
import { definirTema, temaAtual, type Tema } from '../lib/tema';
import { useAnimacoes } from './Animacoes';
import { Formulario } from './Formulario';
import { Icon } from './Icon';
import { asset, href, SLUG_ATUAL, Wa } from './ui';
import '../index.css';

/** Nomes das páginas (traduzidos). */
export const nomePagina = (slug: string) => ({
  '': t('Início'), 'sistema/': t('O sistema'), 'canais/': t('Canais'), 'sistema-proprio/': t('Sistema particular'),
  'implantacao/': t('Implantação'), 'contato/': t('Contato'), 'perguntas-frequentes/': t('Perguntas frequentes'), 'privacidade/': t('Privacidade'),
} as Record<string, string>)[slug] || slug;

const MENU = PAGINAS.filter((p) => p.menu);

/** Logo: as duas versões no DOM; o CSS mostra a certa para o tema. */
function Logo({ sempreBranco }: { sempreBranco?: boolean }) {
  if (sempreBranco) { return <img className="logo" src={asset('imagens/logo-kovaro-branco.webp')} alt="KOVARO" width={1426} height={256} />; }
  return (
    <>
      <img className="logo logo--claro" src={asset('imagens/logo-kovaro.webp')} alt="KOVARO" width={1426} height={256} />
      <img className="logo logo--escuro" src={asset('imagens/logo-kovaro-branco.webp')} alt="" aria-hidden="true" width={1426} height={256} />
    </>
  );
}

/** Idioma (menu) + tema (botão). Ficam no canto superior direito. */
function Controles() {
  const [aberto, setAberto] = useState(false);
  const [tema, setTema] = useState<Tema>(temaAtual);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) { return; }
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) { setAberto(false); } };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); } };
    document.addEventListener('click', fora); addEventListener('keydown', esc);
    if (!REDUZ) { gsap.fromTo(caixa.current!.querySelectorAll('.idi__item'), { y: -6, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3, stagger: 0.03 }); }
    return () => { document.removeEventListener('click', fora); removeEventListener('keydown', esc); };
  }, [aberto]);
  /**
   * Troca de tema animada: o novo modo entra num círculo que cresce a partir do botão,
   * o antigo recua e desfoca por baixo (View Transitions). Sem suporte: véu da cor nova que cobre e some.
   */
  const alterna = (e: React.MouseEvent<HTMLButtonElement>) => {
    const novo: Tema = tema === 'claro' ? 'escuro' : 'claro';
    const aplica = () => { definirTema(novo); setTema(novo); evento('trocar_tema', { tema: novo }); };
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    if (REDUZ) { aplica(); return; }
    const d = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void>; finished: Promise<void> } };
    if (d.startViewTransition) {
      const vt = d.startViewTransition(aplica);
      vt.ready.then(() => {
        const el = document.documentElement;
        el.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] }, { duration: 800, easing: 'cubic-bezier(.7, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
        el.animate({ transform: ['scale(1)', 'scale(.94)'], filter: ['blur(0px)', 'blur(6px)'], opacity: [1, 0.4] }, { duration: 800, easing: 'cubic-bezier(.7, 0, .2, 1)', pseudoElement: '::view-transition-old(root)' });
      });
      vt.finished.then(() => ScrollTrigger.refresh());
      return;
    }
    const veu = document.createElement('div');
    veu.className = 'veu-tema';
    veu.style.background = novo === 'escuro' ? '#0d0f12' : '#ffffff';
    document.body.appendChild(veu);
    gsap.timeline({ onComplete: () => { veu.remove(); ScrollTrigger.refresh(); } })
      .fromTo(veu, { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${raio}px at ${x}px ${y}px)`, duration: 0.6, ease: 'power3.inOut' })
      .call(aplica)
      .to(veu, { autoAlpha: 0, duration: 0.35 });
  };
  const atual = LANGS.find((l) => l.id === LANG)!;
  return (
    <div className="ctrl">
      <div className="idi" ref={caixa}>
        <button type="button" className="ctrl__btn idi__btn" aria-haspopup="listbox" aria-expanded={aberto} onClick={() => setAberto((v) => !v)}>
          <Icon n="globe" /><span>{atual.curto}</span><span className="sr">{t('Idioma')}</span>
        </button>
        {aberto && (
          <ul className="idi__lista" role="listbox" aria-label={t('Idioma')}>
            {LANGS.map((l) => (
              <li key={l.id} role="option" aria-selected={l.id === LANG}>
                <button type="button" className="idi__item" lang={l.id} onClick={() => { evento('trocar_idioma', { idioma: l.id }); trocarIdioma(l.id as Lang); }}>
                  <b>{l.curto}</b>{l.nome}{l.id === LANG && <Icon n="check" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button type="button" className="ctrl__btn tema" onClick={alterna} aria-label={tema === 'claro' ? t('Ativar modo escuro') : t('Ativar modo claro')}>
        <span className="tema__ic"><Icon n="sol" /><Icon n="lua" /></span>
      </button>
    </div>
  );
}

function Header() {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useGSAP(() => {
    const el = ref.current!;
    if (!REDUZ) { gsap.from(el.querySelectorAll('.top__logo, .top__nav a, .top__acts > *'), { y: -16, autoAlpha: 0, duration: 0.8, stagger: 0.04, delay: 0.05, clearProps: 'all' }); }
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (s) => {
        el.classList.toggle('top--rolou', s.scroll() > 8);
        if (document.body.classList.contains('travado')) { return; }
        const esconde = s.direction === 1 && s.scroll() > 320;
        gsap.to(el, { yPercent: esconde ? -110 : 0, duration: 0.35, ease: 'power3.out', overwrite: true });
      },
    });
  });

  // menu do celular: painel fora do header (o header recebe transform e prenderia o position: fixed)
  const fechar = (foco = true) => {
    const el = painel.current;
    if (!el || REDUZ) { setAberto(false); return; }
    gsap.to(el.querySelectorAll('nav > *'), { y: -16, autoAlpha: 0, duration: 0.2, stagger: 0.02, ease: 'power2.in' });
    gsap.to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.45, ease: 'expo.in', delay: 0.1, onComplete: () => { setAberto(false); if (foco) { botao.current?.focus(); } } });
  };
  useEffect(() => {
    document.body.classList.toggle('travado', aberto);
    if (!aberto) { return; }
    gsap.to(ref.current, { yPercent: 0, duration: 0.2, overwrite: true });
    const el = painel.current!;
    const itens = el.querySelectorAll('nav > *');
    if (!REDUZ) {
      gsap.timeline()
        .fromTo(el, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'expo.out' })
        .fromTo(itens, { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.05, ease: 'expo.out' }, 0.12);
    }
    el.querySelector<HTMLElement>('nav a')?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { fechar(); } };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [aberto]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const mq = matchMedia('(min-width: 1180px)'); const f = () => mq.matches && setAberto(false);
    mq.addEventListener('change', f); return () => mq.removeEventListener('change', f);
  }, []);

  return (
    <header className={'top' + (aberto ? ' top--aberto' : '')} ref={ref}>
      <a className="pular" href="#conteudo">{t('Pular para o conteúdo')}</a>
      <div className="wrap top__in">
        <a className="top__logo" href={href('')} aria-label={t('KOVARO, página inicial')}><Logo /></a>
        <nav className="top__nav" aria-label={t('Principal')}>
          {MENU.map((p) => <a key={p.slug} href={href(p.slug)} aria-current={SLUG_ATUAL === p.slug ? 'page' : undefined}>{nomePagina(p.slug)}</a>)}
        </nav>
        <div className="top__acts">
          <Controles />
          <a className="btn btn--ink btn--sm top__entrar" href={href(CONFIG.loginPath)}><span className="btn__in"><Icon n="enter" /><span>{t('Entrar')}</span></span></a>
          <button ref={botao} type="button" className="top__menu" aria-expanded={aberto} aria-controls="menu-movel" onClick={() => (aberto ? fechar() : setAberto(true))}>
            <span className="top__menu-l" aria-hidden="true" /><span className="top__menu-l" aria-hidden="true" />
            <span className="sr">{aberto ? t('Fechar menu') : t('Abrir menu')}</span>
          </button>
        </div>
      </div>
      {aberto && createPortal(
        <div id="menu-movel" ref={painel} className="movel">
          <nav aria-label={t('Menu')} className="wrap">
            {PAGINAS.filter((p) => p.menu || p.slug === '').map((p, i) => <a key={p.slug} href={href(p.slug)} aria-current={SLUG_ATUAL === p.slug ? 'page' : undefined}><small>0{i + 1}</small>{nomePagina(p.slug)}<Icon n="arrowRight" /></a>)}
            <div className="movel__acts">
              <a className="btn btn--line" href={href(CONFIG.loginPath)}><span className="btn__in"><Icon n="enter" />{t('Entrar no sistema')}</span></a>
              <Wa origem="Menu celular" tone="wa">{t('Falar no WhatsApp')}</Wa>
            </div>
          </nav>
        </div>,
        document.body,
      )}
    </header>
  );
}

function Footer() {
  const ano = new Date().getFullYear();
  return (
    <footer className="rod">
      <div className="wrap rod__in">
        <div className="rod__marca">
          <Logo sempreBranco />
          <p>{t('Sistema particular para quem aluga vários imóveis por temporada. Reservas de todos os canais em um só calendário.')}</p>
          <Wa origem="Rodapé" tone="wa">{t('Falar no WhatsApp')}</Wa>
        </div>
        <nav className="rod__col" aria-label={t('Site')}>
          <h2><Icon n="home" />{t('Site')}</h2>
          {PAGINAS.filter((p) => p.slug).map((p) => <a key={p.slug} href={href(p.slug)}><Icon n="arrowRight" />{nomePagina(p.slug)}</a>)}
        </nav>
        <div className="rod__col">
          <h2><Icon n="chat" />{t('Contato')}</h2>
          <a href={'https://wa.me/' + CONFIG.whatsapp} target="_blank" rel="noopener" data-click-track={`WhatsApp - ${CONFIG.siteNome} - Rodapé`}><Icon n="wa" />{CONFIG.whatsappExibido}</a>
          <a href={'mailto:' + CONFIG.email} data-click-track={`E-mail - ${CONFIG.siteNome} - Rodapé`}><Icon n="mail" />{CONFIG.email}</a>
          <a href={href(CONFIG.loginPath)}><Icon n="enter" />{t('Entrar no sistema')}</a>
          <a href={href('privacidade/')}><Icon n="shield" />{t('Privacidade')}</a>
        </div>
      </div>
      <div className="wrap rod__bar">
        <p>Todos direitos reservados © {ano} KOVARO. </p>
        <a className="rod__credit" href={CONFIG.desenvolvedor.url} target="_blank" rel="noopener" data-click-track={`${CONFIG.siteNome} - Rodapé - ${CONFIG.desenvolvedor.nome}`}>
          <span>{t('Desenvolvido por')}</span>
          <img src={asset('imagens/dev/mathdino-branco.webp')} alt="" width={160} height={135} loading="lazy" />
          <b>{CONFIG.desenvolvedor.nome}</b>
        </a>
      </div>
    </footer>
  );
}

/** WhatsApp flutuante: abre um painel com formulário curto (→ e-mail + WhatsApp). */
function Flutuante() {
  const ref = useRef<HTMLDivElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) { return; }
    const st = ScrollTrigger.create({ start: () => innerHeight * 0.6, onToggle: (s) => el.classList.toggle('on', s.isActive || aberto) });
    return () => st.kill();
  }, [aberto]);
  useEffect(() => {
    if (!aberto) { return; }
    evento('abrir_formulario_whatsapp', { origem: 'Flutuante' });
    if (!REDUZ) { gsap.fromTo(painel.current, { y: 24, scale: 0.94, autoAlpha: 0, transformOrigin: '100% 100%' }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.45, ease: 'expo.out' }); }
    painel.current?.querySelector<HTMLInputElement>('input')?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAberto(false); } };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [aberto]);
  return (
    <div className={'flut' + (aberto ? ' on flut--aberto' : '')} ref={ref}>
      {aberto && (
        <div className="flut__painel" ref={painel} role="dialog" aria-modal="false" aria-labelledby="flut-t">
          <div className="flut__cab">
            <span className="flut__av"><Icon n="wa" /></span>
            <div><b id="flut-t">{t('Fale com a gente')}</b><small>{t('Responderemos pelo WhatsApp')}</small></div>
            <button type="button" className="flut__x" onClick={() => setAberto(false)} aria-label={t('Fechar')}><Icon n="close" /></button>
          </div>
          <Formulario origem="Flutuante" evento="form_submit_wf" compacto />
        </div>
      )}
      <button type="button" className="btn btn--wa flut__btn btn-whatsapp" aria-expanded={aberto} onClick={() => setAberto((v) => !v)}>
        <span className="btn__in"><Icon n={aberto ? 'close' : 'wa'} /><span className="flut__txt">{aberto ? t('Fechar') : 'WhatsApp'}</span></span>
      </button>
    </div>
  );
}

function Progresso() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => { gsap.fromTo(ref.current, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } }); });
  return <div className="progresso" ref={ref} aria-hidden="true" />;
}

/** Cortina entre páginas (ver comentário em versões anteriores): sobe ao sair, desce ao chegar. */
function Cortina() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const el = ref.current!;
    if (REDUZ) { gsap.set(el, { autoAlpha: 0 }); return; }
    gsap.fromTo(el, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut', delay: 0.05 });
    gsap.fromTo(el.querySelector('img'), { autoAlpha: 1 }, { autoAlpha: 0, y: -30, duration: 0.5, ease: 'power2.in' });
    const clique = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a') as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) { return; }
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.protocol.indexOf('http') !== 0 || (u.pathname === location.pathname && u.hash)) { return; }
      e.preventDefault();
      gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)', autoAlpha: 1 }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'expo.in', onComplete: () => { location.href = u.href; } });
      gsap.fromTo(el.querySelector('img'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.4, delay: 0.25 });
    };
    const volta = (e: PageTransitionEvent) => { if (e.persisted) { gsap.set(el, { clipPath: 'inset(0% 0% 100% 0%)' }); } };
    document.addEventListener('click', clique);
    addEventListener('pageshow', volta);
    return () => { document.removeEventListener('click', clique); removeEventListener('pageshow', volta); };
  });
  return <div className="cortina" ref={ref} aria-hidden="true"><img src={asset('imagens/logo-kovaro-branco.webp')} alt="" width={1426} height={256} /></div>;
}

function Pagina({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useAnimacoes(ref);
  return (
    <div className="site" ref={ref}>
      <Progresso />
      <Header />
      <main id="conteudo" tabIndex={-1}>{children}</main>
      <Footer />
      <Flutuante />
      <Cortina />
    </div>
  );
}

export function montar(conteudo: () => ReactNode) {
  // título e descrição traduzidos (as chaves estão em src/i18n/seo.ts)
  document.title = t(document.title);
  const desc = document.querySelector('meta[name="description"]');
  if (desc) { desc.setAttribute('content', t(desc.getAttribute('content') || '')); }
  carregarGtm();
  ouvirCliques();
  createRoot(document.getElementById('root')!).render(<StrictMode><Pagina>{conteudo()}</Pagina></StrictMode>);
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
