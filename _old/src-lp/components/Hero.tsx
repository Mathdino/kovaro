import { useRef } from 'react';
import { CLS } from '../config';
import { gsap, REDUZ, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap';
import { evento } from '../lib/leads';
import { Icon } from './Icon';
import { Cta, LeadForm } from './Lead';

/* ---------- Header: some ao descer, volta ao subir ---------- */
export function Header() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    const hdr = gsap.to(ref.current, { yPercent: -160, duration: REDUZ ? 0.01 : 0.4, ease: 'power3.inOut', paused: true });
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (st) => {
        const y = st.scroll();
        ref.current?.classList.toggle('is-scrolled', y > 40);
        if (y < 160 || document.querySelector('dialog.kv-modal[open]')) { hdr.reverse(); return; }
        st.direction === 1 ? hdr.play() : hdr.reverse();
      },
    });
  });
  return (
    <header className="kv-header" ref={ref}>
      <div className="kv-header__bar">
        <a href="#topo" className="kv-header__logo" aria-label="KOVARO — início"><img src="imagens/logo-kovaro.webp" alt="KOVARO" width={1426} height={256} /></a>
        <nav className="kv-header__nav" aria-label="Seções">
          <a className={CLS.nav} href="#como-funciona">Como funciona</a>
          <a className={CLS.nav} href="#simulador">Simulador</a>
          <a className={CLS.nav} href="#contratar">Contratação</a>
        </nav>
        <Cta origem="Menu" className="kv-btn--sm">Agendar demonstração</Cta>
      </div>
    </header>
  );
}

/* ---------- Hero com formulário ---------- */
export function Hero() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    const q = gsap.utils.selector(ref);
    if (REDUZ) { gsap.set(q('[data-intro], .kv-hero__form, h1, .kv-header__bar'), { autoAlpha: 1 }); return; }
    const split = SplitText.create(q('h1')[0], { type: 'lines', mask: 'lines', linesClass: 'kv-line' });
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    gsap.set(q('h1'), { autoAlpha: 1 });
    tl.fromTo(document.querySelector('.kv-header__bar'), { y: -90, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, clearProps: 'transform' }, 0)
      .fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 1.05, stagger: 0.1 }, 0.15)
      .fromTo(q('h1 em'), { '--u': 0 }, { '--u': 1, duration: 0.9, ease: 'power3.inOut' }, 0.85)
      .fromTo(q('[data-intro]'), { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08, clearProps: 'transform' }, 0.35)
      .fromTo(q('.kv-hero__ticks li'), { x: -14, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6, stagger: 0.07 }, 0.8)
      .fromTo(q('.kv-hero__form'), { y: 70, rotationX: 10, transformPerspective: 1200, transformOrigin: '50% 100%', autoAlpha: 0 }, { y: 0, rotationX: 0, autoAlpha: 1, duration: 1.2, clearProps: 'transform' }, 0.3)
      .fromTo(q('.kv-hero__form'), { '--pl': 0 }, { '--pl': 1, duration: 1, ease: 'power3.out' }, 0.9);
    // saída ao rolar: copy sobe e esmaece
    gsap.to(q('.kv-hero__copy'), { yPercent: -10, autoAlpha: 0.35, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: true } });
    // brilho que segue o cursor
    const glow = q('.kv-hero__glow')[0];
    if (glow && window.matchMedia('(pointer: fine)').matches) {
      const gx = gsap.quickTo(glow, 'x', { duration: 0.9, ease: 'power3.out' }), gy = gsap.quickTo(glow, 'y', { duration: 0.9, ease: 'power3.out' });
      ref.current?.addEventListener('pointermove', (e) => { const r = ref.current!.getBoundingClientRect(); gx(e.clientX - r.left); gy(e.clientY - r.top); });
    }
    return () => split.revert();
  }, { scope: ref });

  // botão do hero: foca o formulário do banner (sem modal)
  const focar = () => {
    const f = document.getElementById('lp-hero-form');
    const box = f?.closest('.kv-formbox');
    box?.scrollIntoView({ behavior: REDUZ ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => { (f?.querySelector('input') as HTMLInputElement | null)?.focus({ preventScroll: true }); box?.classList.remove('is-focus'); void (box as HTMLElement | undefined)?.offsetWidth; box?.classList.add('is-focus'); }, REDUZ ? 0 : 450);
    evento('focar_formulario_banner', { origem: 'Hero' });
  };

  return (
    <section className="kv-hero" ref={ref} aria-labelledby="kv-h1">
      <div className="kv-hero__bg" aria-hidden="true"><span className="kv-hero__grid" /><span className="kv-hero__glow" /></div>
      <div className="kv-wrap kv-hero__inner">
        <div className="kv-hero__copy">
          <p className="kv-badge-hero" data-intro><span>Airbnb + Booking.com</span> Gestão de imóveis por temporada</p>
          <h1 id="kv-h1" className="kv-hero__title">Todos os seus imóveis e reservas em <em>um só calendário</em></h1>
          <p className="kv-hero__lead" data-intro>O KOVARO junta as agendas do Airbnb e do Booking.com, mostra ocupação, check-ins e conflitos num painel único e envia os bloqueios de volta aos canais. Comece pelo iCal e evolua para a API da Beds24 sem refazer nada.</p>
          <div className="kv-hero__ctas" data-intro>
            <button type="button" className={CLS.lp + ' kv-btn kv-btn--lg'} data-lp-btn data-wa="Hero" onClick={focar}>Agendar demonstração <Icon n="arrow" /></button>
            <a className={CLS.nav + ' kv-btn kv-btn--lg kv-btn--outline'} data-lp-btn href="#como-funciona">Ver como funciona <Icon n="down" /></a>
          </div>
          <ul className="kv-hero__ticks">
            <li><Icon n="check" />Agenda única por imóvel e canal</li>
            <li><Icon n="check" />Alerta de reservas conflitantes</li>
            <li><Icon n="check" />Equipe com permissões</li>
          </ul>
        </div>
        <div className="kv-hero__form" id="demonstracao">
          <div className="kv-formbox">
            <div className="kv-formbox__brand">
              <img src="imagens/logo-kovaro.webp" alt="KOVARO" width={1426} height={256} />
              <span className="kv-tag"><Icon n="check" /> Demonstração gratuita</span>
            </div>
            <div className="kv-formbox__head">
              <span className="kv-formbox__ico" aria-hidden="true">
                <svg viewBox="0 0 32 32"><rect x="4" y="7" width="24" height="21" rx="3" /><path d="M4 13h24M11 4v6M21 4v6" /><rect className="a" x="8" y="17" width="9" height="3" rx="1.5" /><rect className="b" x="14" y="22" width="10" height="3" rx="1.5" /></svg>
              </span>
              <div><h2>Agende uma demonstração</h2><p>Mostramos o KOVARO com a realidade dos seus imóveis.</p></div>
            </div>
            <LeadForm variante="banner" idBase="lp-hero-form" origem="Banner" />
          </div>
        </div>
      </div>
    </section>
  );
}
