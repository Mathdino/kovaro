/* Faixa de canais em duas linhas, em sentidos opostos. A velocidade acompanha a rolagem e inverte quando você sobe. */
import { useRef } from 'react';
import { gsap, REDUZ, ScrollTrigger, useGSAP } from '../../lib/gsap';
import { t } from '../../i18n';
import { canaisNomes } from '../dados';

function Casa() {
  return <svg className="faixa__casa" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" /></svg>;
}

export function Faixa() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const linhas = gsap.utils.toArray<HTMLElement>('.faixa__trilho', ref.current);
    const tws = linhas.map((l, i) => gsap.fromTo(l, { xPercent: i % 2 ? -50 : 0 }, { xPercent: i % 2 ? 0 : -50, duration: 38, ease: 'none', repeat: -1 }));
    let dir = 1;
    ScrollTrigger.create({
      trigger: ref.current, start: 'top bottom', end: 'bottom top',
      onToggle: (s) => tws.forEach((t) => (s.isActive ? t.play() : t.pause())),
      onUpdate: (s) => {
        dir = s.direction;
        const v = gsap.utils.clamp(1, 7, Math.abs(s.getVelocity()) / 200);
        tws.forEach((t) => { gsap.to(t, { timeScale: v * dir, duration: 0.2, overwrite: true }); gsap.to(t, { timeScale: dir, duration: 1.2, delay: 0.25, ease: 'power2.out' }); });
      },
    });
  }, { scope: ref });

  const nomes = canaisNomes();
  const itens = [...nomes, ...nomes];
  return (
    <section className="faixa" ref={ref} aria-label={t('Canais que o KOVARO reúne')}>
      <p className="sr">{t('Canais')}: {nomes.join(', ')}.</p>
      {[0, 1].map((l) => (
        <div className={'faixa__linha' + (l ? ' faixa__linha--b' : '')} key={l} aria-hidden="true">
          <div className="faixa__trilho">
            {[...itens, ...itens].map((c, i) => <span key={i} className="faixa__item">{c}<Casa /></span>)}
          </div>
        </div>
      ))}
    </section>
  );
}
