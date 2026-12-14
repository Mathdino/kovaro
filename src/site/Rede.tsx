/*
 * Fluxo de canais: canais dos dois lados, o KOVARO no centro e fios entre eles.
 * Pacotes de tinta = reservas chegando dos canais; pacotes azuis = bloqueios voltando para os canais.
 * Os fios são calculados a partir da posição real dos cartões (funciona no desktop e no celular).
 * Loops só rodam com o diagrama na tela.
 */
import { useLayoutEffect, useRef, useState } from 'react';
import { gsap, REDUZ, ScrollTrigger, useGSAP } from '../lib/gsap';
import { t } from '../i18n';
import { asset } from './ui';

const ESQ = ['Airbnb', 'Booking.com', 'Vrbo', 'Expedia'];
const DIR = ['Agoda', 'Google Hotel', 'Hostelworld', 'Reserva direta'];

type Caminho = { d: string; id: string };

function calcular(box: HTMLElement): { w: number; h: number; fios: Caminho[] } {
  const b = box.getBoundingClientRect();
  const hub = box.querySelector<HTMLElement>('.rede__hub')!.getBoundingClientRect();
  const H = { l: hub.left - b.left, r: hub.right - b.left, t: hub.top - b.top, bt: hub.bottom - b.top, cx: hub.left - b.left + hub.width / 2, cy: hub.top - b.top + hub.height / 2 };
  const nos = [...box.querySelectorAll<HTMLElement>('.rede__no')];
  const fios = nos.map((no, i) => {
    const r = no.getBoundingClientRect();
    const n = { l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, bt: r.bottom - b.top, cx: r.left - b.left + r.width / 2, cy: r.top - b.top + r.height / 2 };
    const lado = Number(no.dataset.i) % 4; // posição no grupo (0..3), espalha a chegada no hub
    const abre = (lado - 1.5) * 0.16;
    let d: string;
    if (n.r <= H.l) { // canal à esquerda
      const ey = H.cy + abre * hub.height, mx = (n.r + H.l) / 2;
      d = `M${n.r} ${n.cy} C ${mx} ${n.cy}, ${mx} ${ey}, ${H.l} ${ey}`;
    } else if (n.l >= H.r) { // canal à direita
      const ey = H.cy + abre * hub.height, mx = (n.l + H.r) / 2;
      d = `M${n.l} ${n.cy} C ${mx} ${n.cy}, ${mx} ${ey}, ${H.r} ${ey}`;
    } else if (n.bt <= H.t) { // acima (celular)
      const ex = H.cx + abre * hub.width, my = (n.bt + H.t) / 2;
      d = `M${n.cx} ${n.bt} C ${n.cx} ${my}, ${ex} ${my}, ${ex} ${H.t}`;
    } else { // abaixo (celular)
      const ex = H.cx + abre * hub.width, my = (n.t + H.bt) / 2;
      d = `M${n.cx} ${n.t} C ${n.cx} ${my}, ${ex} ${my}, ${ex} ${H.bt}`;
    }
    return { d, id: 'f' + i };
  });
  return { w: b.width, h: b.height, fios };
}

export function Rede() {
  const ref = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; fios: Caminho[] }>({ w: 0, h: 0, fios: [] });
  const [cont, setCont] = useState({ lidas: 0, enviados: 0 });

  useLayoutEffect(() => {
    const el = ref.current!; let raf = 0;
    const medir = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setGeo(calcular(el))); };
    setGeo(calcular(el));
    const ro = new ResizeObserver(medir); ro.observe(el);
    document.fonts?.ready.then(medir);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  useGSAP(() => {
    if (!geo.fios.length) { return; }
    const q = gsap.utils.selector(ref);
    const fios = q('.rede__fio') as unknown as SVGPathElement[];
    const nos = q('.rede__no'), hub = q('.rede__hub')[0];

    if (REDUZ) { return; }

    // entrada: canais deslizam dos lados, hub cresce, fios se desenham
    const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: 'top 78%', once: true } });
    tl.from(hub, { scale: 0.8, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.6)' })
      .from(nos, { x: (i) => (i < 4 ? -50 : 50), autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: { each: 0.06, from: 'center' } }, 0.1)
      .fromTo(fios, { strokeDasharray: (_i, el: SVGPathElement) => el.getTotalLength(), strokeDashoffset: (_i, el: SVGPathElement) => el.getTotalLength() }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.05, clearProps: 'strokeDasharray,strokeDashoffset' }, 0.35);

    // pacotes: cada fio leva uma reserva até o hub e devolve um bloqueio
    const loops: gsap.core.Tween[] = [];
    fios.forEach((p, i) => {
      const L = p.getTotalLength();
      const anda = (pk: SVGCircleElement, volta: boolean, atraso: number, aoChegar: () => void) => {
        const o = { t: 0 };
        return gsap.to(o, {
          t: 1, duration: 1.5 + (i % 3) * 0.2, ease: 'power1.inOut', repeat: -1, repeatDelay: 1.6 + (i % 4) * 0.35, delay: atraso, paused: true,
          onUpdate: () => { const pt = p.getPointAtLength((volta ? 1 - o.t : o.t) * L); pk.setAttribute('cx', String(pt.x)); pk.setAttribute('cy', String(pt.y)); pk.style.opacity = String(Math.min(1, Math.sin(o.t * Math.PI) * 1.6)); },
          onRepeat: aoChegar,
        });
      };
      const [pin, pout] = [q('.pk-in')[i], q('.pk-out')[i]] as unknown as SVGCircleElement[];
      loops.push(anda(pin, false, (i % 4) * 0.45 + (i >= 4 ? 0.2 : 0), () => {
        setCont((c) => ({ ...c, lidas: c.lidas + 1 }));
        gsap.fromTo(hub, { '--anel': 0 }, { '--anel': 1, duration: 0.9, ease: 'power2.out' });
      }));
      loops.push(anda(pout, true, 1.4 + (i % 4) * 0.45, () => setCont((c) => ({ ...c, enviados: c.enviados + 1 }))));
    });
    ScrollTrigger.create({ trigger: ref.current, start: 'top bottom', end: 'bottom top', onToggle: (s) => loops.forEach((l) => (s.isActive ? l.play() : l.pause())) });
  }, { scope: ref, dependencies: [geo], revertOnUpdate: true });

  const no = (nome: string, i: number) => (
    <li key={nome} className="rede__no" data-i={i}><span className="rede__dot" aria-hidden="true" /><b>{t(nome)}</b></li>
  );

  return (
    <div className="rede" ref={ref}>
      <svg className="rede__svg" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w || 1} ${geo.h || 1}`} aria-hidden="true">
        {geo.fios.map((f) => <path key={f.id} className="rede__fio" d={f.d} />)}
        {geo.fios.map((f) => <circle key={'i' + f.id} className="pk pk-in" r="5" cx="-20" cy="-20" />)}
        {geo.fios.map((f) => <circle key={'o' + f.id} className="pk pk-out" r="5" cx="-20" cy="-20" />)}
      </svg>
      <ul className="rede__col rede__col--esq" aria-label={t('Canais')}>{ESQ.map((c, i) => no(c, i))}</ul>
      <div className="rede__hub">
        <img src={asset('imagens/logo-kovaro-branco.webp')} alt="KOVARO" width={1426} height={256} />
        <dl className="rede__cont" aria-live="off">
          <div><dt>{t('reservas lidas')}</dt><dd>{cont.lidas}</dd></div>
          <div><dt>{t('bloqueios enviados')}</dt><dd>{cont.enviados}</dd></div>
        </dl>
      </div>
      <ul className="rede__col rede__col--dir" aria-label={t('Mais canais')}>{DIR.map((c, i) => no(c, i + 4))}</ul>
      <p className="rede__leg"><span><i className="pk-chip" />{t('reserva chegando')}</span><span><i className="pk-chip pk-chip--out" />{t('bloqueio voltando')}</span><span>{t('Ilustração do fluxo, sem dados reais')}</span></p>
    </div>
  );
}
