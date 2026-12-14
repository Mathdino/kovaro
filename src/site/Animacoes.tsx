/*
 * Animações e interações do site inteiro (GSAP + ScrollTrigger), aplicadas por classe/atributo depois do render.
 * - .h2 / .h-anim: palavras sobem por trás de uma máscara (SplitText)
 * - [data-fill]: texto grande que "acende" palavra por palavra conforme a rolagem
 * - LOTES: listas e cartões entram em cascata por grupo
 * - [data-par="n"]: paralaxe (n = intensidade)
 * - [data-conta]: números contam de zero
 * - [data-tilt]: cartão inclina seguindo o mouse; [data-luz]: brilho segue o mouse
 * - .escuro: faixas escuras abrem com clip-path conforme a rolagem
 * Nada roda com prefers-reduced-motion. Componentes com animação própria não usam essas classes.
 */
import type { RefObject } from 'react';
import { FINO, gsap, REDUZ, SplitText, useGSAP } from '../lib/gsap';

const LOTES = [
  '.lista-x li', '.pares > div', '.recursos dl > div', '.checklist li', '.passos li', '.qa > .qa__i', '.assunto', '.seu__i',
  '.modo', '.tb--canais tbody tr', '.tb--escuro tbody tr', '.legenda li', '.caixa', '.prosa p', '.prosa--doc h2', '.cartoes > *', '.bento > *',
];

export function useAnimacoes(scope: RefObject<HTMLElement | null>) {
  useGSAP(() => {
    const raiz = scope.current; if (!raiz) { return; }
    const q = gsap.utils.selector(raiz);

    // interações de mouse (não dependem de rolagem)
    if (FINO) {
      q('[data-luz]').forEach((el: HTMLElement) => {
        el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--x', `${e.clientX - r.left}px`); el.style.setProperty('--y', `${e.clientY - r.top}px`); });
      });
      if (!REDUZ) {
        q('[data-tilt]').forEach((el: HTMLElement) => {
          const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' }), ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });
          gsap.set(el, { transformPerspective: 900 });
          el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 8); rx(-((e.clientY - r.top) / r.height - 0.5) * 8); });
          el.addEventListener('pointerleave', () => { rx(0); ry(0); });
        });
      }
    }
    if (REDUZ) { return; }

    // títulos de seção: palavras sobem com leve giro
    q('.h2, .h-anim').forEach((el: Element) => {
      const s = SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'ln' });
      gsap.from(s.words, { yPercent: 120, rotate: 4, duration: 1.1, stagger: 0.045, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    // textos de apoio
    q('.lede, .cab .link, .wrap > .link, .sec-link').forEach((el: Element) => {
      gsap.from(el, { y: 20, autoAlpha: 0, duration: 0.9, delay: 0.15, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

    // texto que acende palavra por palavra
    q('[data-fill]').forEach((el: Element) => {
      const s = SplitText.create(el, { type: 'words' });
      gsap.fromTo(s.words, { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: 0.5 } });
    });

    // cascatas por grupo
    LOTES.forEach((sel) => {
      const grupos = new Map<Element, Element[]>();
      q(sel).forEach((el: Element) => { const p = el.parentElement!; grupos.set(p, [...(grupos.get(p) || []), el]); });
      grupos.forEach((itens, pai) => {
        gsap.from(itens, { y: 36, autoAlpha: 0, duration: 0.9, stagger: 0.07, scrollTrigger: { trigger: pai, start: 'top 88%', once: true } });
      });
    });

    // paralaxe
    q('[data-par]').forEach((el: HTMLElement) => {
      const n = Number(el.dataset.par || 1);
      gsap.fromTo(el, { yPercent: 8 * n }, { yPercent: -8 * n, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // números que contam
    q('[data-conta]').forEach((el: HTMLElement) => {
      const fim = Number(el.dataset.conta), suf = el.dataset.suf || '';
      const o = { v: 0 };
      gsap.to(o, { v: fim, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => { el.textContent = Math.round(o.v) + suf; } });
    });

    // faixas escuras abrem conforme a rolagem
    q('.escuro').forEach((el: Element) => {
      gsap.fromTo(el, { clipPath: 'inset(4% 4% 0% 4% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 25%', scrub: 0.6 } });
    });
  }, { scope });
}
