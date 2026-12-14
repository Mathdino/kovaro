import { useMemo, useRef, useState, type ReactNode } from 'react';
import { CONFIG } from '../config';
import { t } from '../i18n';
import { FINO, gsap, REDUZ, SplitText, useGSAP } from '../lib/gsap';
import { waUrl } from '../lib/leads';
import type { Pergunta } from './dados';
import { Icon } from './Icon';

/** Raiz do site relativa à página atual (data-root no <html>): '' na home, '../' nas internas. */
export const ROOT = document.documentElement.dataset.root || '';
export const href = (slug: string) => (/^https?:\/\//.test(slug) ? slug : ROOT + slug);
export const asset = (p: string) => ROOT + p;
export const SLUG_ATUAL = document.documentElement.dataset.page || '';

type Tom = 'ink' | 'line' | 'paper' | 'ghost' | 'wa';
type BtnProps = { children: ReactNode; tone?: Tom; className?: string };

/** Botão magnético: segue o cursor alguns pixels (só com mouse). */
export function useIma<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useGSAP(() => {
    const el = ref.current; if (!el || !FINO || REDUZ) { return; }
    const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.4)' }), y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    const mv = (e: PointerEvent) => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.25); y((e.clientY - r.top - r.height / 2) * 0.35); };
    const sai = () => { x(0); y(0); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerleave', sai);
    return () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerleave', sai); };
  });
  return ref;
}

/** Link para o WhatsApp (nova aba) com rastreio de clique_contato pela origem. */
export function Wa({ origem, msg, children, tone = 'ink', className = '' }: BtnProps & { origem: string; msg?: string }) {
  const ref = useIma<HTMLAnchorElement>();
  return (
    <a ref={ref} className={`btn btn--${tone} btn-whatsapp ${className}`} href={waUrl(msg || t(CONFIG.msgWhatsapp))} target="_blank" rel="noopener" data-click-track={`WhatsApp - ${CONFIG.siteNome} - ${origem}`}>
      <span className="btn__in"><Icon n="wa" />{children}</span>
    </a>
  );
}

export function Btn({ to, children, tone = 'line', className = '', icon }: BtnProps & { to: string; icon?: string }) {
  const ref = useIma<HTMLAnchorElement>();
  return <a ref={ref} className={`btn btn--${tone} ${className}`} href={href(to)}><span className="btn__in">{icon && <Icon n={icon} />}{children}</span></a>;
}

/** Título que entra letra por letra (uma vez, ao carregar). */
export function useLetras(sel: string, atraso = 0) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (REDUZ || !ref.current) { return; }
    const el = ref.current.querySelector(sel); if (!el) { return; }
    const s = SplitText.create(el, { type: 'lines,words,chars', mask: 'lines', linesClass: 'ln' });
    gsap.from(s.chars, { yPercent: 115, rotate: 6, duration: 1, ease: 'expo.out', stagger: 0.018, delay: atraso });
  }, { scope: ref });
  return ref;
}

/** Cabeçalho das páginas internas: título enorme em letras, resumo e uma peça visual opcional à direita. */
export function PageHead({ titulo, lede, children, visual }: { titulo: string; lede: ReactNode; children?: ReactNode; visual?: ReactNode }) {
  const ref = useLetras('.phead__t', 0.1);
  useGSAP(() => {
    if (REDUZ || !ref.current) { return; }
    gsap.from(ref.current.querySelectorAll('.phead__trail, .phead__lede, .phead__acts'), { y: 20, autoAlpha: 0, duration: 0.9, stagger: 0.08, delay: 0.35 });
    gsap.from(ref.current.querySelectorAll('.phead__vis'), { y: 60, autoAlpha: 0, scale: 0.96, duration: 1.3, delay: 0.3 });
  }, { scope: ref });
  return (
    <header className={'phead' + (visual ? ' phead--vis' : '')} ref={ref}>
      <div className="phead__grade" aria-hidden="true" />
      <div className="wrap phead__in">
        <div className="phead__txt">
          <nav className="phead__trail" aria-label={t('Trilha')}>
            <a href={href('')}>{t('Início')}</a><span aria-hidden="true">/</span><span aria-current="page">{titulo}</span>
          </nav>
          <h1 className="phead__t">{titulo}</h1>
          <p className="phead__lede">{lede}</p>
          {children && <div className="phead__acts acts">{children}</div>}
        </div>
        {visual && <div className="phead__vis" aria-hidden="true">{visual}</div>}
      </div>
    </header>
  );
}

/** Fechamento de página: frase enorme sobre faixas de noites correndo ao fundo. */
export function Fecho({ titulo, texto, origem, link }: { titulo?: string; texto?: string; origem: string; link?: [string, string] }) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    const s = SplitText.create(q('.fecho__t'), { type: 'lines,words', mask: 'lines' });
    const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: 'top 70%', once: true } });
    tl.from(s.words, { yPercent: 110, duration: 1, stagger: 0.04 })
      .from(q('.fecho__side > *'), { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.3);
    gsap.to(q('.fecho__faixa'), { xPercent: -25, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
  }, { scope: ref });
  const dias = useMemo(() => Array.from({ length: 42 }, (_, i) => i), []);
  const [lk, lr] = link || ['contato/', t('Outras formas de contato')];
  return (
    <section className="fecho" ref={ref} aria-labelledby="fecho-t">
      <div className="fecho__fundo" aria-hidden="true">
        {[0, 1, 2].map((l) => (
          <div className="fecho__faixa" key={l} style={{ marginLeft: `${-l * 9}%` }}>
            {dias.map((d) => <span key={d} className={(d * 7 + l * 5) % 11 < 4 ? 'oc' : ''} />)}
          </div>
        ))}
      </div>
      <div className="wrap fecho__in">
        <h2 id="fecho-t" className="fecho__t">{titulo || t('Quantos imóveis você tem hoje?')}</h2>
        <div className="fecho__side">
          <p>{texto || t('Conte pelo WhatsApp quantos imóveis e em quais canais. Mostramos o KOVARO com uma agenda parecida com a sua.')}</p>
          <div className="acts">
            <Wa origem={'Fecho ' + origem} tone="wa">{t('Falar no WhatsApp')}</Wa>
            <Btn to={lk} tone="ghost">{lr}</Btn>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Perguntas com <details> nativo; com `busca`, filtra por texto e por assunto. */
export function Perguntas({ itens, busca }: { itens: Pergunta[]; busca?: boolean }) {
  const [txt, setTxt] = useState('');
  const todas = t('Todas');
  const [cat, setCat] = useState(todas);
  const lista = useRef<HTMLDivElement>(null);
  const cats = [todas, ...Array.from(new Set(itens.map((i) => i[2])))];
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const visiveis = itens.filter(([q, a, c]) => (cat === todas || c === cat) && (!txt || norm(q + ' ' + a).includes(norm(txt))));
  useGSAP(() => {
    if (!busca || REDUZ || !lista.current) { return; }
    gsap.fromTo(lista.current.children, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.03, overwrite: true });
  }, { dependencies: [txt, cat], scope: lista });
  return (
    <div className="qa-wrap">
      {busca && (
        <div className="qa-busca">
          <label className="qa-busca__campo">
            <Icon n="search" /><span className="sr">{t('Buscar pergunta')}</span>
            <input type="search" value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={t('Busque por canal, celular, senha...')} />
          </label>
          <div className="qa-busca__cats" role="group" aria-label={t('Assunto')}>
            {cats.map((c) => <button key={c} type="button" className="pill" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
          </div>
        </div>
      )}
      <div className="qa" ref={lista}>
        {visiveis.map(([q, a, , link]) => (
          <details key={q} className="qa__i">
            <summary><span>{q}</span><span className="qa__mais" aria-hidden="true"><Icon n="plus" /></span></summary>
            <div className="qa__a">{a}{link && <> <a href={href(link[0])}>{link[1]}</a>.</>}</div>
          </details>
        ))}
        {!visiveis.length && <p className="qa__vazio">{t('Nenhuma pergunta com esse termo. Mande a sua pelo WhatsApp que respondemos.')}</p>}
      </div>
    </div>
  );
}
