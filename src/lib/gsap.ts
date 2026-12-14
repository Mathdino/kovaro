import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, useGSAP);
gsap.config({ nullTargetWarn: false });
gsap.defaults({ ease: 'expo.out' });

export const REDUZ = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const FINO = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
/** media queries usadas no gsap.matchMedia */
export const MQ = { desk: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)', movel: '(max-width: 1023px) and (prefers-reduced-motion: no-preference)' };

export { gsap, Flip, ScrollTrigger, SplitText, useGSAP };

// depuração local: expõe o gsap/ScrollTrigger (permite avançar animações com o painel do navegador oculto)
if (['localhost', '127.0.0.1'].includes(location.hostname)) { Object.assign(window, { __gsap: gsap, __st: ScrollTrigger }); }
