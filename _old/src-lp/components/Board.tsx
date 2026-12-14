/* Agenda consolidada: reservas entram por imóvel, leitura periódica e alerta de conflito */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { entra, FINO, gsap, REDUZ, ScrollTrigger, useGSAP } from '../lib/gsap';
import { Icon } from './Icon';

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export function proximosDias(n: number) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  return Array.from({ length: n }, (_, i) => { const d = new Date(hoje); d.setDate(d.getDate() + i); return { sem: SEMANA[d.getDay()], dia: String(d.getDate()).padStart(2, '0') }; });
}

export const IMOVEIS = ['Loft Centro', 'Apto Vista Mar', 'Studio Jardins', 'Casa Lago'];
type Canal = 'a' | 'b' | 'm';
// imóvel, início, noites, canal — conflito proposital no Studio Jardins (noite 6)
const RESERVAS: [number, number, number, Canal][] = [
  [0, 0, 3, 'a'], [0, 5, 4, 'b'], [0, 10, 3, 'a'],
  [1, 1, 5, 'b'], [1, 8, 2, 'm'], [1, 11, 3, 'a'],
  [2, 0, 2, 'a'], [2, 3, 4, 'a'], [2, 6, 3, 'b'],
  [3, 2, 6, 'b'], [3, 9, 4, 'a'],
];
const ROTULO: Record<Canal, string> = { a: 'Airbnb', b: 'Booking', m: 'Bloqueio' };

export function Board() {
  const ref = useRef<HTMLElement>(null);
  const dias = useMemo(() => proximosDias(14), []);
  const [lendo, setLendo] = useState(false);
  const [lidoEm, setLidoEm] = useState(Date.now());
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 15000); return () => clearInterval(t); }, []);
  const min = Math.floor((agora - lidoEm) / 60000);
  const ler = () => { setLendo(true); setTimeout(() => { setLendo(false); setLidoEm(Date.now()); setAgora(Date.now()); }, 1100); };

  useGSAP(() => {
    const q = gsap.utils.selector(ref);
    const bars = q('.kv-bar'), clash = q('.kv-clash')[0], alerta = q('.kv-alert')[0];
    const conflito = () => {
      clash.classList.add('is-on');
      if (REDUZ) { gsap.set([clash, alerta], { autoAlpha: 1 }); return; }
      gsap.fromTo(clash, { autoAlpha: 0, scale: 1.3 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' });
      gsap.fromTo(alerta, { autoAlpha: 0, y: 20, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: 'expo.out', delay: 0.35 });
    };
    if (REDUZ) { ler(); conflito(); return; }
    gsap.set(bars, { scaleX: 0, autoAlpha: 0 });
    entra(q('.kv-board__head > *'), { y: 16, autoAlpha: 0 }, { stagger: 0.08 }, ref.current, 'top 85%');
    ScrollTrigger.create({
      trigger: q('.kv-cal')[0], start: 'top 80%', once: true,
      onEnter: () => {
        ler();
        const tl = gsap.timeline({ delay: 0.3 });
        q('.kv-cal__row[data-prop]').forEach((row, i) => { tl.to(row.querySelectorAll('.kv-bar'), { scaleX: 1, autoAlpha: 1, duration: 0.7, ease: 'expo.out', stagger: 0.12 }, i * 0.18); });
        tl.call(conflito, undefined, '+=.2');
      },
    });
    // releitura periódica só com a agenda na tela
    let t: number | undefined;
    ScrollTrigger.create({
      trigger: q('.kv-cal')[0], start: 'top bottom', end: 'bottom top',
      onToggle: (s) => { clearInterval(t); if (s.isActive) { t = window.setInterval(() => { ler(); gsap.fromTo(bars, { filter: 'brightness(1.35)' }, { filter: 'brightness(1)', duration: 0.8, stagger: 0.02, clearProps: 'filter' }); }, 9000); } },
    });
    if (FINO) {
      bars.forEach((b) => {
        b.addEventListener('pointerenter', () => gsap.to(b, { y: -3, boxShadow: '0 10px 18px -8px rgba(16,18,20,.55)', duration: 0.25 }));
        b.addEventListener('pointerleave', () => gsap.to(b, { y: 0, boxShadow: '0 0 0 rgba(0,0,0,0)', duration: 0.35 }));
      });
    }
    return () => clearInterval(t);
  }, { scope: ref });

  return (
    <section className="kv-board" ref={ref} aria-labelledby="kv-board-t">
      <div className="kv-wrap">
        <div className="kv-board__head">
          <h2 id="kv-board-t" className="kv-board__t"><span className="kv-dot" aria-hidden="true" />Agenda consolidada <small>exemplo com 4 imóveis</small></h2>
          <div className="kv-board__legend" aria-label="Legenda">
            <span className="kv-lg kv-lg--a">Airbnb</span><span className="kv-lg kv-lg--b">Booking.com</span><span className="kv-lg kv-lg--m">Bloqueio</span>
            <span className={'kv-sync' + (lendo ? ' is-lendo' : '')}><Icon n="sync" /> Última leitura <b>{lendo ? 'lendo...' : min < 1 ? 'agora' : `há ${min} min`}</b></span>
          </div>
        </div>
        <div className="kv-cal" role="img" aria-label="Calendário de exemplo com reservas do Airbnb, do Booking.com e um conflito no Studio Jardins">
          <div className="kv-cal__row kv-cal__row--head">
            <span className="kv-cal__prop">Imóvel</span>
            {dias.map((d, i) => <span key={i} className={'kv-cal__day' + (i === 0 ? ' is-hoje' : '')}><small>{d.sem}</small>{d.dia}</span>)}
          </div>
          {IMOVEIS.map((nome, pi) => (
            <div className="kv-cal__row" data-prop={pi} key={nome}>
              <span className="kv-cal__prop"><Icon n="home" />{nome}</span>
              <div className="kv-cal__track">
                {RESERVAS.filter((r) => r[0] === pi).map((r, i) => (
                  <span key={i} className={'kv-bar kv-bar--' + r[3]} style={{ '--s': r[1], '--n': r[2] } as CSSProperties}>{ROTULO[r[3]]}<small>{r[2]} noites</small></span>
                ))}
                {pi === 2 && <span className="kv-clash" style={{ '--s': 6, '--n': 1 } as CSSProperties} aria-hidden="true" />}
              </div>
            </div>
          ))}
          <div className="kv-alert" role="status">
            <Icon n="alert" />
            <div><strong>Conflito no Studio Jardins</strong><span>Airbnb e Booking.com na mesma noite (dia {dias[6].dia}). Resolva antes do check-in.</span></div>
          </div>
        </div>
        <p className="kv-note-ilus">Tela ilustrativa. Nomes de imóveis e reservas fictícios.</p>
      </div>
    </section>
  );
}
