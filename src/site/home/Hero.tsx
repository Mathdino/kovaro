/*
 * Hero: título em letras + o próprio KOVARO aberto (janela com menu lateral e o mapa de ocupação),
 * inclinado em 3D. Ao rolar a janela endireita; com o mouse ela acompanha o cursor.
 * Notificações flutuam em camadas de profundidade diferentes ao redor da janela.
 */
import { useRef } from 'react';
import { FINO, gsap, MQ, REDUZ, useGSAP } from '../../lib/gsap';
import { Icon } from '../Icon';
import { Mapa } from '../Mapa';
import { t } from '../../i18n';
import { Btn, useLetras, Wa } from '../ui';

const avisos = () => [
  { c: 'av--a', i: 'bell', t: t('Reserva nova no Booking.com'), s: t('Casa Ubatuba, 3 noites'), p: 1.4 },
  { c: 'av--b', i: 'home', t: t('Check-in hoje às 15h'), s: 'Loft Pinheiros', p: 0.8 },
  { c: 'av--c', i: 'alert', t: t('Conflito em 2 noites'), s: 'Casa Ubatuba', p: 1.9, bad: true },
];
const menu = () => [['home', t('Visão geral')], ['cal', t('Calendário')], ['list', t('Reservas')], ['key', t('Imóveis')], ['sync', t('Canais')], ['users', t('Pessoas')]];

export function Hero() {
  const AVISOS = avisos();
  const ref = useLetras('.hero__t', 0.25);
  const cena = useRef<HTMLDivElement>(null);

  useGSAP((_c, contextSafe) => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    gsap.from(q('.hero__pill, .hero__side > *'), { y: 24, autoAlpha: 0, duration: 1, stagger: 0.08, delay: 0.5 });

    const mm = gsap.matchMedia();
    mm.add(MQ.desk, () => {
      const app = q('.app')[0], avisos = q('.av');
      // entrada: a janela sobe deitada e para inclinada
      gsap.fromTo(app, { y: 160, rotationX: 38, scale: 0.86, autoAlpha: 0 }, { y: 0, rotationX: 16, scale: 0.94, autoAlpha: 1, duration: 1.6, ease: 'expo.out', delay: 0.35 });
      gsap.from(avisos, { y: 40, scale: 0.8, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.6)', stagger: 0.35, delay: 2.2 });
      avisos.forEach((a: HTMLElement, i: number) => gsap.to(a, { y: '+=10', duration: 2.4 + i * 0.3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 3 + i * 0.2 }));
      // rolagem endireita a janela e espalha os avisos em profundidade
      gsap.timeline({ scrollTrigger: { trigger: cena.current, start: 'top 85%', end: 'top 15%', scrub: 0.8 } })
        .to(app, { rotationX: 0, scale: 1, ease: 'none' }, 0)
        .to(avisos, { yPercent: (i: number) => -60 * AVISOS[i].p, ease: 'none' }, 0);
      // mouse: a cena acompanha o cursor
      if (FINO) {
        const ry = gsap.quickTo(cena.current, 'rotationY', { duration: 1, ease: 'power3.out' });
        const xs = avisos.map((a: HTMLElement) => gsap.quickTo(a, 'x', { duration: 1.2, ease: 'power3.out' }));
        const mover = contextSafe!((e: PointerEvent) => { const n = e.clientX / innerWidth - 0.5; ry(n * 6); xs.forEach((f, i) => f(n * -30 * AVISOS[i].p)); });
        addEventListener('pointermove', mover);
        return () => removeEventListener('pointermove', mover);
      }
    });
    mm.add(MQ.movel, () => {
      gsap.from(q('.app'), { y: 80, autoAlpha: 0, duration: 1.2, delay: 0.4 });
      gsap.from(q('.av'), { y: 20, autoAlpha: 0, duration: 0.8, stagger: 0.25, delay: 1.6 });
    });
  }, { scope: ref });

  return (
    <section className="hero" ref={ref} aria-labelledby="hero-t">
      <div className="hero__grade" aria-hidden="true" />
      <div className="wrap hero__top">
        <div>
          <p className="hero__pill"><span className="hero__pill-dot" aria-hidden="true" />{t('Para quem aluga vários imóveis por temporada')}</p>
          <h1 id="hero-t" className="hero__t">{t('Todos os seus imóveis. No mesmo sistema.')}</h1>
        </div>
        <div className="hero__side">
          <p>{t('Reservas do Airbnb, Booking.com, Vrbo e outros canais caem em um único calendário. Quando uma noite é vendida em um canal, ela fecha nos outros, e você vê tudo pelo celular.')}</p>
          <div className="acts">
            <Wa origem="Hero" tone="ink">{t('Quero ver funcionando')}</Wa>
            <Btn to="sistema/" icon="arrowRight">{t('Conhecer o sistema')}</Btn>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="cena" ref={cena}>
          <div className="app" role="img" aria-label={t('Tela do KOVARO com o calendário de quatro imóveis e reservas de vários canais')}>
            <div className="app__bar" aria-hidden="true">
              <span className="app__dots"><i /><i /><i /></span>
              <span className="app__busca"><Icon n="search" />{t('Buscar imóvel ou reserva')}</span>
              <span className="app__eu">M</span>
            </div>
            <div className="app__corpo">
              <aside className="app__menu" aria-hidden="true">
                {menu().map(([i, t], k) => <span key={t} className={k === 1 ? 'on' : ''}><Icon n={i} />{t}</span>)}
                <span className="app__menu-pe"><b>Mariana</b><small>{t('{n} imóveis', { n: 4 })}</small></span>
              </aside>
              <div className="app__main">
                <div className="app__cab" aria-hidden="true">
                  <div><b>{t('Calendário')}</b><small>{t('Todos os imóveis')}</small></div>
                  <span className="pill pill--ok"><span className="tag__dot" />{t('Canais em dia')}</span>
                </div>
                <Mapa compacto />
              </div>
            </div>
          </div>
          {AVISOS.map((a) => (
            <div key={a.t} className={`av ${a.c}${a.bad ? ' av--bad' : ''}`} aria-hidden="true">
              <span className="av__i"><Icon n={a.i} /></span>
              <span><b>{a.t}</b><small>{a.s}</small></span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
