import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
gsap.config({ nullTargetWarn: false });

export const REDUZ = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const FINO = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
export const TA = 'play none none reverse';

/** Entrada com estado final explícito + clearProps (gsap.from deixava elementos invisíveis nas LPs anteriores). */
export function entra(alvos: gsap.TweenTarget, de: gsap.TweenVars, extra: gsap.TweenVars = {}, trigger?: gsap.DOMTarget, start = 'top 84%') {
  if (REDUZ) { return; }
  const para: gsap.TweenVars = { y: 0, x: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: 0.9, ease: 'expo.out', clearProps: 'transform,opacity,visibility' };
  return gsap.fromTo(alvos, de, { ...para, ...extra, scrollTrigger: { trigger: (trigger || alvos) as gsap.DOMTarget, start, toggleActions: TA } });
}

export { gsap, ScrollTrigger, SplitText, useGSAP };

// depuração local: expõe o gsap/ScrollTrigger (permite avançar animações com o painel do navegador oculto)
if (['localhost', '127.0.0.1'].includes(location.hostname)) { Object.assign(window, { __gsap: gsap, __st: ScrollTrigger }); }
