/*
 * Peças vivas do bento (todas animam só com o bloco na tela e param fora dela):
 * - CalVivo: calendário de verdade (imóveis, dias, reservas com o canal escrito, linha de hoje);
 *   em loop, uma reserva nova cai numa noite livre e um aviso aparece.
 * - Celular: aparelho com ilha, barra de status e a lista do dia; a lista anda sozinha e
 *   uma notificação desce do topo a cada volta.
 * - Senha: o link do calendário é "digitado", o campo de senha mostra que não é necessário
 *   e o cadeado fecha com "Conectado".
 */
import { useMemo, useRef } from 'react';
import { LOCALE, t } from '../../i18n';
import { gsap, REDUZ, ScrollTrigger, useGSAP } from '../../lib/gsap';
import { Icon } from '../Icon';
import { origemNome } from '../Mapa';

/** Liga/desliga uma timeline conforme o elemento entra ou sai da tela. */
function soVisivel(el: Element, tl: gsap.core.Timeline) {
  ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
}

/* ---------------- calendário ---------------- */
type C = 'airbnb' | 'booking' | 'vrbo' | 'direto';
const NOITES = 10;
const LINHAS: { nome: string; r: [number, number, C][] }[] = [
  { nome: 'Loft Pinheiros', r: [[0, 3, 'airbnb'], [4, 4, 'booking']] },
  { nome: 'Apto Vista Mar', r: [[1, 4, 'booking'], [6, 3, 'vrbo']] },
  { nome: 'Casa Ubatuba', r: [[0, 2, 'direto']] }, // noites 3–6 ficam livres para a reserva nova
  { nome: 'Studio Savassi', r: [[2, 5, 'airbnb'], [8, 2, 'booking']] },
  { nome: 'Chalé Campos', r: [[0, 1, 'vrbo'], [3, 3, 'airbnb'], [7, 3, 'direto']] },
];
const NOVA: [number, number, number, C] = [2, 3, 4, 'airbnb'];

export function CalVivo() {
  const ref = useRef<HTMLDivElement>(null);
  const dias = useMemo(() => {
    const h = new Date(); const f = new Intl.DateTimeFormat(LOCALE, { weekday: 'narrow' });
    return Array.from({ length: NOITES }, (_, i) => { const d = new Date(h); d.setDate(h.getDate() + i); return { n: d.getDate(), s: f.format(d) }; });
  }, []);
  const mes = useMemo(() => { const m = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' }).format(new Date()); return m.charAt(0).toUpperCase() + m.slice(1); }, []);
  useGSAP(() => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    gsap.from(q('.cv__kpis > div'), { y: 20, autoAlpha: 0, duration: 0.7, stagger: 0.08, scrollTrigger: { trigger: ref.current, start: 'top 80%', once: true } });
    gsap.from(q('.cv__bar:not(.cv__bar--nova)'), { clipPath: 'inset(0 100% 0 0 round 7px)', duration: 0.9, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: ref.current, start: 'top 80%', once: true } });
    gsap.set(q('.cv__bar--nova, .cv__aviso'), { autoAlpha: 0 });
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1, paused: true, delay: 1.5 });
    tl.fromTo(q('.cv__bar--nova'), { autoAlpha: 1, y: -46, scale: 0.9 }, { y: 0, scale: 1, duration: 0.8, ease: 'bounce.out' })
      .fromTo(q('.cv__onda'), { scale: 0.6, autoAlpha: 0.8 }, { scale: 1.6, autoAlpha: 0, duration: 0.8, ease: 'power2.out' }, '-=0.3')
      .fromTo(q('.cv__aviso'), { autoAlpha: 0, y: 16, scale: 0.95 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(2)' }, '-=0.6')
      .to({}, { duration: 2.6 })
      .to(q('.cv__aviso'), { autoAlpha: 0, y: -10, duration: 0.3 })
      .to(q('.cv__bar--nova'), { autoAlpha: 0, scale: 0.9, duration: 0.3 }, '<');
    soVisivel(ref.current!, tl);
  }, { scope: ref });
  const barra = ([s, k, c]: [number, number, C], extra = '') => (
    <span key={s + c + extra} className={`cv__bar bar--${c} ${extra}`} style={{ left: `${(s / NOITES) * 100}%`, width: `${(k / NOITES) * 100}%` }}><b>{origemNome(c)}</b></span>
  );
  return (
    <div className="cv" ref={ref} aria-hidden="true" style={{ ['--n' as string]: NOITES }}>
      <div className="cv__barra">
        <span className="cv__mes"><Icon n="cal" />{mes}</span>
        <span className="cv__filtro on">{t('Todos os canais')}</span>
        <span className="cv__filtro">{t('{n} imóveis', { n: LINHAS.length })}</span>
      </div>
      <div className="cv__cab">
        <span className="cv__lab">{t('Imóvel')}</span>
        <div className="cv__dias">{dias.map((d, i) => <span key={i} className={i === 0 ? 'hoje' : ''}><small>{i === 0 ? t('hoje') : d.s}</small>{d.n}</span>)}</div>
      </div>
      <div className="cv__corpo">
        <span className="cv__agora" />
        {LINHAS.map((l, i) => (
          <div className="cv__linha" key={l.nome}>
            <span className="cv__lab">{l.nome}</span>
            <div className="cv__trilho">
              {l.r.map((r) => barra(r))}
              {i === NOVA[0] && <>{barra([NOVA[1], NOVA[2], NOVA[3]], 'cv__bar--nova')}<span className="cv__onda" style={{ left: `${((NOVA[1] + NOVA[2] / 2) / NOITES) * 100}%` }} /></>}
            </div>
          </div>
        ))}
      </div>
      <dl className="cv__kpis">
        <div><dt>{t('Ocupação no mês')}</dt><dd>78%</dd></div>
        <div><dt>{t('Check-ins hoje')}</dt><dd>3</dd></div>
        <div><dt>{t('Conflitos')}</dt><dd>0</dd></div>
      </dl>
      <div className="cv__aviso"><span className="av__i"><Icon n="bell" /></span><span><b>{t('Reserva nova')}</b><small>Casa Ubatuba, Airbnb</small></span></div>
    </div>
  );
}

/* ---------------- celular ---------------- */
const eventos = () => [
  { h: '10:00', tipo: 'out', im: 'Flat Batel', c: 'booking' as C },
  { h: '11:00', tipo: 'out', im: 'Studio Savassi', c: 'airbnb' as C },
  { h: '14:00', tipo: 'in', im: 'Chalé Campos', c: 'vrbo' as C },
  { h: '15:00', tipo: 'in', im: 'Loft Pinheiros', c: 'airbnb' as C },
  { h: '16:00', tipo: 'in', im: 'Casa Ubatuba', c: 'direto' as C },
  { h: '18:30', tipo: 'in', im: 'Apto Vista Mar', c: 'booking' as C },
];

export function Celular() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    const lista = q('.fone__lista')[0] as HTMLElement;
    const item = q('.fone__ev')[0] as HTMLElement;
    const passo = () => item.offsetHeight + 8;
    const n = eventos().length;
    gsap.set(q('.fone__notif'), { yPercent: -140, autoAlpha: 0 });
    const tl = gsap.timeline({ repeat: -1, paused: true });
    for (let i = 1; i <= n; i++) {
      tl.to(lista, { y: () => -passo() * i, duration: 0.7, ease: 'power3.inOut' }, '+=1.1');
      if (i === 2) {
        tl.to(q('.fone__notif'), { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: 'back.out(1.6)' }, '+=0.2')
          .to(q('.fone__notif'), { yPercent: -140, autoAlpha: 0, duration: 0.45, ease: 'power3.in' }, '+=2');
      }
    }
    tl.set(lista, { y: 0 });
    soVisivel(ref.current!, tl);
  }, { scope: ref });
  const ev = eventos();
  const linha = (e: ReturnType<typeof eventos>[number], k: string) => (
    <div key={k} className={'fone__ev fone__ev--' + e.tipo}>
      <span className="fone__ic"><Icon n={e.tipo === 'in' ? 'enter' : 'arrowUpRight'} /></span>
      <span className="fone__txt"><b>{e.tipo === 'in' ? 'Check-in' : 'Check-out'} {e.h}</b><small>{e.im}</small></span>
      <span className={'fone__canal bar--' + e.c} />
    </div>
  );
  return (
    <div className="fone-cena" ref={ref} aria-hidden="true">
      <div className="fone">
        <span className="fone__ilha" />
        <div className="fone__tela">
          <div className="fone__status"><b>9:41</b><span className="fone__sinais"><i /><i /><i /><span className="fone__bat" /></span></div>
          <div className="fone__notif"><span className="fone__notif-ic"><Icon n="home" /></span><span><b>KOVARO</b><small>{t('Reserva nova')}: Casa Ubatuba, Airbnb</small></span><em>{t('agora')}</em></div>
          <div className="fone__cab"><b>{t('Hoje')}</b><span className="fone__abas"><i className="on">{t('Hoje')}</i><i>{t('Amanhã')}</i><i>{t('Semana')}</i></span></div>
          <div className="fone__janela"><div className="fone__lista">{ev.map((e, i) => linha(e, 'a' + i))}{ev.map((e, i) => linha(e, 'b' + i))}</div></div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- senha ---------------- */
const LINK = 'https://www.airbnb.com/calendar/ical/4829163.ics?s=a7f2';

export function Senha() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const q = gsap.utils.selector(ref);
    const campo = q('.sn__link span')[0] as HTMLElement;
    if (REDUZ) { campo.textContent = LINK; return; }
    const o = { n: 0 };
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2, paused: true });
    tl.set(o, { n: 0 }).call(() => { campo.textContent = ''; ref.current!.classList.remove('ok'); })
      .fromTo(q('.sn__colar'), { scale: 1 }, { scale: 0.9, duration: 0.12, yoyo: true, repeat: 1 }, 0.4)
      .to(o, { n: LINK.length, duration: 1.6, ease: 'none', onUpdate: () => { campo.textContent = LINK.slice(0, Math.round(o.n)); } }, 0.6)
      .fromTo(q('.sn__risco'), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power3.inOut' }, '+=0.2')
      .fromTo(q('.sn__nao'), { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.35 }, '-=0.15')
      .call(() => ref.current!.classList.add('ok'))
      .fromTo(q('.sn__ok'), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2.5)' }, '+=0.1')
      .fromTo(q('.sn__arco'), { y: -5 }, { y: 0, duration: 0.4, ease: 'bounce.out' }, '<')
      .to({}, { duration: 2.6 })
      .to(q('.sn__ok, .sn__nao'), { autoAlpha: 0, duration: 0.3 })
      .set(q('.sn__risco'), { scaleX: 0 });
    soVisivel(ref.current!, tl);
  }, { scope: ref });
  return (
    <div className="sn" ref={ref} aria-hidden="true">
      <span className="sn__rot">{t('Link de calendário')}</span>
      <div className="sn__link"><Icon n="cal" /><span>{LINK}</span><i className="sn__cursor" /><b className="sn__colar">⌘V</b></div>
      <span className="sn__rot">{t('Senha da plataforma')}</span>
      <div className="sn__senha"><Icon n="key" /><span className="sn__pontos">••••••••••<i className="sn__risco" /></span><em className="sn__nao">{t('não é necessária')}</em></div>
      <div className="sn__ok">
        <svg className="sn__cadeado" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path className="sn__arco" d="M8 11V7a4 4 0 0 1 8 0v4" /><rect x="5" y="11" width="14" height="10" rx="2.5" /></svg>
        <span><b>{t('Conectado')}</b><small>Airbnb</small></span>
      </div>
    </div>
  );
}
