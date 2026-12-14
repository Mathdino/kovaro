/*
 * Mapa de ocupação: imóveis nas linhas, noites nas colunas. Versão enxuta para leitura rápida:
 * 4 imóveis, no máximo 14 noites, poucas reservas e um único conflito.
 * Momento animado: as reservas entram, uma do Booking.com cai sobre noites do Airbnb e o conflito acende.
 * "Simular nova leitura" repete. Dados ilustrativos. Dias e meses no idioma ativo.
 */
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { LOCALE, t } from '../i18n';
import { gsap, REDUZ, useGSAP } from '../lib/gsap';
import { Icon } from './Icon';

type Origem = 'airbnb' | 'booking' | 'vrbo' | 'direto';
export const origemNome = (o: Origem | 'expedia' | 'bloqueio') => ({ airbnb: 'Airbnb', booking: 'Booking.com', vrbo: 'Vrbo', expedia: 'Expedia', direto: t('Reserva direta'), bloqueio: t('Bloqueio') })[o];

const IMOVEIS = ['Loft Pinheiros', 'Apto Vista Mar', 'Casa Ubatuba', 'Studio Savassi'];
// [imóvel, primeira noite, noites, origem]
const RESERVAS: [number, number, number, Origem][] = [
  [0, 0, 3, 'airbnb'], [0, 5, 4, 'booking'], [0, 11, 3, 'airbnb'],
  [1, 1, 4, 'booking'], [1, 7, 5, 'vrbo'],
  [2, 0, 2, 'direto'], [2, 3, 4, 'airbnb'], [2, 10, 4, 'vrbo'],
  [3, 2, 5, 'airbnb'], [3, 9, 4, 'booking'],
];
const INTRUSA: [number, number, number, Origem] = [2, 5, 3, 'booking'];
const CONFLITO = { linha: 2, de: 5, ate: 6 };

function noites(n: number) {
  const h = new Date(); h.setHours(0, 0, 0, 0);
  const sem = new Intl.DateTimeFormat(LOCALE, { weekday: 'short' });
  return Array.from({ length: n }, (_, i) => { const d = new Date(h); d.setDate(d.getDate() + i); return { d, sem: sem.format(d).replace('.', ''), dia: d.getDate(), fim: d.getDay() === 0 || d.getDay() === 6 }; });
}
const dataCurta = (d: Date) => new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'short' }).format(d).replace('.', '');

/** Quantas noites cabem: mede a largura do próprio mapa. */
function useColunas(ref: RefObject<HTMLElement | null>) {
  const calc = (w: number) => (w >= 760 ? 14 : w >= 520 ? 10 : 7);
  const [n, setN] = useState(() => calc(Math.min(innerWidth, 1240)));
  useEffect(() => {
    const el = ref.current; if (!el) { return; }
    const ro = new ResizeObserver(([e]) => setN(calc(e.contentRect.width))); ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return n;
}

export function Mapa({ compacto }: { compacto?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const n = useColunas(ref);
  const dias = useMemo(() => noites(n), [n]);
  const [fase, setFase] = useState<'lendo' | 'lido' | 'conflito'>(REDUZ ? 'conflito' : 'lendo');

  const barra = ([l, s, k, o]: [number, number, number, Origem], extra = '') => {
    if (s >= n) { return null; }
    const k2 = Math.min(k, n - s);
    return (
      <span key={`${l}-${s}-${o}${extra}`} className={`bar bar--${o} ${extra}`} style={{ left: `${(s / n) * 100}%`, width: `${(k2 / n) * 100}%` }}>
        <b>{origemNome(o)}</b>
      </span>
    );
  };

  const { contextSafe } = useGSAP(() => {
    const q = gsap.utils.selector(ref);
    if (REDUZ) { return; }
    const tm = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: compacto ? 1.1 : 0, scrollTrigger: compacto ? undefined : { trigger: ref.current, start: 'top 75%', once: true } });
    tm.call(() => setFase('lendo'))
      .fromTo(q('.bar:not(.bar--intrusa)'), { clipPath: 'inset(0 100% 0 0 round 8px)' }, { clipPath: 'inset(0 0% 0 0 round 8px)', duration: 0.8, stagger: 0.05 }, 0.25)
      .call(() => setFase('lido'))
      .fromTo(q('.bar--intrusa'), { clipPath: 'inset(0 100% 0 0 round 8px)', y: -6 }, { clipPath: 'inset(0 0% 0 0 round 8px)', y: 0, duration: 0.6 }, '+=0.6')
      .fromTo(q('.bar--sobre'), { height: 'calc(100% - 12px)' }, { height: 'calc(50% - 6px)', duration: 0.45, ease: 'power3.out' }, '<')
      .fromTo(q('.conflito'), { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'back.out(2)' }, '>-0.05')
      .call(() => setFase('conflito'));
    tl.current = tm;
  }, { scope: ref, dependencies: [n], revertOnUpdate: true });

  const releitura = contextSafe(() => { tl.current?.restart(); });
  const d1 = dias[CONFLITO.de]?.d, d2 = dias[Math.min(CONFLITO.ate, n - 1)]?.d;
  const status = fase === 'lendo' ? t('Lendo os calendários dos canais') : fase === 'lido' ? t('{n} reservas lidas agora', { n: RESERVAS.length }) : t('Conflito na Casa Ubatuba: {a} e {b}', { a: d1 ? dataCurta(d1) : '', b: d2 ? dataCurta(d2) : '' });

  return (
    <figure className={'mapa' + (compacto ? ' mapa--compacto' : '')} ref={ref} style={{ ['--n' as string]: n }} aria-labelledby="mapa-cap">
      <div className="mapa__grid" aria-hidden="true">
        <div className="mapa__head">
          <span className="mapa__lab mapa__lab--head">{t('Imóvel')}</span>
          <div className="mapa__dias">
            {dias.map((x, i) => (
              <span key={i} className={'dia' + (x.fim ? ' dia--fim' : '') + (i === 0 ? ' dia--hoje' : '')}>
                <small>{i === 0 ? t('hoje') : x.sem}</small>{x.dia}
              </span>
            ))}
          </div>
        </div>
        {IMOVEIS.map((nome, l) => (
          <div className="mapa__row" key={nome}>
            <span className="mapa__lab">{nome}</span>
            <div className="mapa__track">
              {dias.map((x, i) => x.fim && <span key={i} className="fim" style={{ left: `${(i / n) * 100}%`, width: `${100 / n}%` }} />)}
              {RESERVAS.filter((r) => r[0] === l).map((r) => barra(r, l === CONFLITO.linha && r[1] === 3 ? 'bar--sobre' : ''))}
              {l === INTRUSA[0] && barra(INTRUSA, 'bar--intrusa')}
              {l === CONFLITO.linha && CONFLITO.de < n && (
                <span className="conflito" style={{ left: `${(CONFLITO.de / n) * 100}%`, width: `${((Math.min(CONFLITO.ate, n - 1) - CONFLITO.de + 1) / n) * 100}%` }}>
                  <em><Icon n="alert" />{t('Conflito')}</em>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mapa__foot" id="mapa-cap">
        <span className={'mapa__status mapa__status--' + fase} role="status"><span className="pulse" aria-hidden="true" />{status}</span>
        <button type="button" className="mapa__again" onClick={releitura}><Icon n="sync" />{t('Simular nova leitura')}</button>
      </figcaption>
    </figure>
  );
}

export function Legenda() {
  const o: Origem[] = ['airbnb', 'booking', 'vrbo', 'direto'];
  return (
    <ul className="legenda" aria-label={t('Legenda das origens')}>
      {o.map((x) => <li key={x}><span className={`chip bar--${x}`} aria-hidden="true" />{origemNome(x)}</li>)}
      <li className="legenda__nota">{t('Dados ilustrativos')}</li>
    </ul>
  );
}
