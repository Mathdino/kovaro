import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { CLS } from '../config';
import { entra, FINO, gsap, REDUZ, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap';
import { evento } from '../lib/leads';
import { proximosDias } from './Board';
import { Icon } from './Icon';
import { Cta } from './Lead';

/* ---------- peças comuns ---------- */
export function Kicker({ children }: { children: ReactNode }) { return <p className="kv-kicker" data-reveal>{children}</p>; }

/** Cabeçalho de seção: kicker, título e lede entram em cascata (revertem ao rolar de volta) */
function Head({ kicker, titulo, lede, row, id, children }: { kicker: string; titulo: ReactNode; lede?: ReactNode; row?: boolean; id: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => { entra(gsap.utils.toArray('[data-reveal]', ref.current), { y: 34, autoAlpha: 0 }, { stagger: 0.08 }, ref.current, 'top 82%'); }, { scope: ref });
  return (
    <div className={'kv-head' + (row ? ' kv-head--row' : '')} ref={ref}>
      <div><Kicker>{kicker}</Kicker><h2 className="kv-title" id={id} data-reveal>{titulo}</h2></div>
      {lede && <p className="kv-lede" data-reveal>{lede}</p>}
      {children}
    </div>
  );
}

/** Chave deslizante (indicador acompanha o botão ativo) */
function Chave<T extends string>({ opcoes, valor, onChange, dark }: { opcoes: [T, string][]; valor: T; onChange: (v: T) => void; dark?: boolean }) {
  const box = useRef<HTMLDivElement>(null), ind = useRef<HTMLSpanElement>(null);
  const mover = (inst: boolean) => {
    const b = box.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]'); if (!b || !ind.current) { return; }
    const v = { x: b.offsetLeft, y: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight };
    if (inst || REDUZ) { gsap.set(ind.current, v); } else { gsap.to(ind.current, { ...v, duration: 0.45, ease: 'expo.out', overwrite: true }); }
  };
  const primeiro = useRef(true);
  useLayoutEffect(() => { mover(primeiro.current); primeiro.current = false; }, [valor]);
  useEffect(() => { const r = () => mover(true); window.addEventListener('resize', r); document.fonts?.ready.then(r); return () => window.removeEventListener('resize', r); }, []);
  return (
    <div className={'kv-switch' + (dark ? ' kv-switch--dark' : '')} ref={box} data-reveal>
      {opcoes.map(([v, rot]) => <button key={v} type="button" className={CLS.nav + ' kv-switch__btn'} aria-pressed={valor === v} onClick={() => onChange(v)}>{rot}</button>)}
      <span className="kv-switch__ind" ref={ind} aria-hidden="true" />
    </div>
  );
}

/* =====================================================================
   Antes x depois
   ===================================================================== */
export function Problema() {
  const [estado, setEstado] = useState<'antes' | 'depois'>('antes');
  const [mostra, setMostra] = useState<'antes' | 'depois'>('antes');
  const ref = useRef<HTMLDivElement>(null);
  const trocar = (v: 'antes' | 'depois') => {
    if (v === estado) { return; }
    setEstado(v); evento('lp_antes_depois', { estado: v });
    const sai = ref.current?.querySelectorAll(`.kv-compare__${mostra} li`);
    if (REDUZ || !sai) { setMostra(v); return; }
    gsap.to(sai, { y: v === 'depois' ? 30 : -20, autoAlpha: 0, rotation: v === 'depois' ? 'random(-8, 8)' : 0, duration: 0.3, ease: 'power2.in', stagger: 0.04, onComplete: () => { gsap.set(sai, { clearProps: 'all' }); setMostra(v); } });
  };
  useEffect(() => {
    if (REDUZ || !ref.current) { return; }
    gsap.fromTo(ref.current.querySelectorAll(`.kv-compare__${mostra} li`), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'expo.out', stagger: 0.07, clearProps: 'opacity,visibility,transform' });
  }, [mostra]);
  // a virada acontece sozinha uma vez quando a seção aparece
  const trocarRef = useRef(trocar); trocarRef.current = trocar;
  const mexeu = useRef(false);
  useGSAP(() => { ScrollTrigger.create({ trigger: ref.current, start: 'top 60%', once: true, onEnter: () => { setTimeout(() => { if (!mexeu.current) { trocarRef.current('depois'); } }, 2200); } }); }, { scope: ref });

  return (
    <section className="kv-section kv-pain" aria-labelledby="kv-pain-t">
      <div className="kv-wrap kv-split">
        <Head id="kv-pain-t" kicker="O problema" titulo="Duas agendas, abas abertas e um risco de reserva dupla" lede="Quem anuncia o mesmo imóvel em mais de um canal vive conferindo calendários. Basta um bloqueio esquecido para duas reservas caírem na mesma noite.">
          <Chave opcoes={[['antes', 'Hoje'], ['depois', 'Com o KOVARO']]} valor={estado} onChange={(v) => { mexeu.current = true; trocar(v); }} />
        </Head>
        <div className="kv-compare" ref={ref} data-estado={mostra}>
          {mostra === 'antes' ? (
            <ul className="kv-compare__antes" aria-label="Como é hoje">
              <li><span className="kv-tab">airbnb.com/hosting</span><p>Abre o painel do Airbnb, confere o mês de cada anúncio.</p></li>
              <li><span className="kv-tab">admin.booking.com</span><p>Abre o extranet do Booking e repete o processo.</p></li>
              <li><span className="kv-tab">planilha-reservas.xlsx</span><p>Atualiza a planilha da equipe à mão, quando dá tempo.</p></li>
              <li className="is-bad"><span className="kv-tab">WhatsApp do grupo</span><p>“Alguém bloqueou o Studio para o feriado?”</p></li>
            </ul>
          ) : (
            <ul className="kv-compare__depois" aria-label="Com o KOVARO">
              <li><Icon n="cal" /><p><strong>Uma agenda</strong> com todos os imóveis e canais.</p></li>
              <li><Icon n="bell" /><p><strong>Alerta automático</strong> quando duas reservas se sobrepõem.</p></li>
              <li><Icon n="history" /><p><strong>Hora da última leitura</strong> de cada calendário à vista.</p></li>
              <li><Icon n="users" /><p><strong>Equipe no mesmo painel</strong>, cada um com sua permissão.</p></li>
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   Como funciona: fluxo iCal com pacotes nos fios
   ===================================================================== */
export function ComoFunciona() {
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    const q = gsap.utils.selector(ref);
    entra(q('.kv-steps li'), { y: 30, autoAlpha: 0 }, { stagger: 0.08 }, q('.kv-steps')[0]);
    entra(q('.kv-honest'), { y: 20, autoAlpha: 0 }, {}, q('.kv-honest')[0], 'top 92%');
    if (REDUZ) { return; }
    const dia = q('.kv-diagram')[0];
    entra(q('.kv-node'), { y: 24, scale: 0.94, autoAlpha: 0 }, { stagger: 0.1 }, dia, 'top 78%');
    const fios = q('.kv-wire') as unknown as SVGPathElement[];
    fios.forEach((w) => { const L = w.getTotalLength(); gsap.fromTo(w, { strokeDasharray: L, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', scrollTrigger: { trigger: dia, start: 'top 75%', toggleActions: 'play none none reverse' }, onComplete: () => { w.style.strokeDasharray = ''; w.style.strokeDashoffset = ''; } }); });
    const loops = (q('.kv-pkt') as unknown as SVGCircleElement[]).map((pk, i) => {
      const p = fios[i], L = p.getTotalLength(), o = { t: 0 };
      return gsap.to(o, { t: 1, duration: 1.6, ease: 'power1.inOut', repeat: -1, repeatDelay: 0.6, delay: i < 2 ? i * 0.4 : 1 + (i - 2) * 0.4, paused: true, onUpdate: () => { const pt = p.getPointAtLength(o.t * L); pk.setAttribute('cx', String(pt.x)); pk.setAttribute('cy', String(pt.y)); pk.style.opacity = String(Math.sin(o.t * Math.PI)); } });
    });
    const pulso = gsap.to(q('.kv-node--hub'), { boxShadow: '0 0 0 18px rgba(49,94,209,0), 0 30px 60px -20px rgba(0,0,0,.8)', duration: 1.6, repeat: -1, ease: 'power2.out', paused: true });
    ScrollTrigger.create({ trigger: dia, start: 'top bottom', end: 'bottom top', onToggle: (s) => { loops.forEach((l) => (s.isActive ? l.play() : l.pause())); s.isActive ? pulso.play() : pulso.pause(); } });
  }, { scope: ref });

  return (
    <section className="kv-section kv-dark kv-flow" id="como-funciona" ref={ref} aria-labelledby="kv-flow-t">
      <div className="kv-wrap">
        <Head row id="kv-flow-t" kicker="Como funciona" titulo="Conecte os canais em minutos, sem senha das plataformas" lede="Você cola os links de calendário dos anúncios. O KOVARO lê, organiza e devolve um feed de saída para cada canal importar os bloqueios." />
        <div className="kv-diagram" aria-hidden="true">
          <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="kv-diagram__svg">
            <path className="kv-wire" d="M190 90 C 330 90, 360 150, 430 150" />
            <path className="kv-wire" d="M190 210 C 330 210, 360 150, 430 150" />
            <path className="kv-wire kv-wire--out" d="M570 150 C 640 150, 670 90, 810 90" />
            <path className="kv-wire kv-wire--out" d="M570 150 C 640 150, 670 210, 810 210" />
            <circle className="kv-pkt" r="6" /><circle className="kv-pkt" r="6" /><circle className="kv-pkt kv-pkt--out" r="6" /><circle className="kv-pkt kv-pkt--out" r="6" />
          </svg>
          <div className="kv-node kv-node--a"><b>Airbnb</b><small>.ics de entrada</small></div>
          <div className="kv-node kv-node--b"><b>Booking.com</b><small>.ics de entrada</small></div>
          <div className="kv-node kv-node--hub"><img src="imagens/logo-kovaro-branco.webp" alt="" width={1426} height={256} /><small>lê, organiza e detecta conflitos</small></div>
          <div className="kv-node kv-node--o1"><b>Feed para o Airbnb</b><small>só indisponibilidade</small></div>
          <div className="kv-node kv-node--o2"><b>Feed para o Booking</b><small>token secreto</small></div>
        </div>
        <ol className="kv-steps">
          {[['Cadastre os imóveis', 'Nome, apelido e fuso de cada unidade.'], ['Cole os links iCal', 'Do Airbnb e do Booking.com, um por anúncio.'], ['Veja a agenda única', 'Reservas, bloqueios e conflitos num só lugar.'], ['Exporte os feeds', 'Copie o feed de saída e importe em cada canal.']].map(([t, p], i) => (
            <li key={t}><span>{i + 1}</span><h3>{t}</h3><p>{p}</p></li>
          ))}
        </ol>
        <p className="kv-honest"><Icon n="alert" /><span><strong>Sincronização periódica, sem promessa milagrosa.</strong> No iCal, os canais atualizam os calendários importados em intervalos (o Airbnb fala em cerca de 3 horas). Por isso o KOVARO mostra a hora da última leitura e alerta atrasos e conflitos. Quer mais agilidade? O sistema já nasce pronto para a API V2 da Beds24.</span></p>
      </div>
    </section>
  );
}

/* =====================================================================
   Simulador de conflito (arrastar, toque ou setas)
   ===================================================================== */
const COLS = 10;
export function Simulador() {
  const dias = useMemo(() => proximosDias(COLS), []);
  const [pos, setPos] = useState({ a: 1, b: 5 });
  const N = 3;
  const ref = useRef<HTMLDivElement>(null);
  const clashRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const avisou = useRef(false);
  const i0 = Math.max(pos.a, pos.b), i1 = Math.min(pos.a, pos.b) + N, noites = i1 - i0;

  useEffect(() => {
    if (noites > 0 && !avisou.current) { avisou.current = true; evento('lp_simulador_conflito', { noites }); }
    if (REDUZ) { return; }
    gsap.to(clashRef.current, { autoAlpha: noites > 0 ? 1 : 0, duration: 0.25, overwrite: true });
    if (noites > 0) { gsap.fromTo(badgeRef.current, { scale: 0.85 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }); }
  }, [noites]);

  const mover = (k: 'a' | 'b', s: number) => setPos((p) => { const v = Math.max(0, Math.min(COLS - N, s)); return v === p[k] ? p : { ...p, [k]: v }; });
  const drag = useRef<{ k: 'a' | 'b'; x: number; s: number; cw: number } | null>(null);
  const down = (k: 'a' | 'b') => (e: RPointerEvent<HTMLButtonElement>) => {
    const tr = e.currentTarget.parentElement!.getBoundingClientRect();
    drag.current = { k, x: e.clientX, s: pos[k], cw: tr.width / COLS };
    e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.classList.add('is-drag');
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => { const d = drag.current; if (d) { mover(d.k, d.s + Math.round((e.clientX - d.x) / d.cw)); } };
  const up = (e: RPointerEvent<HTMLButtonElement>) => { drag.current = null; e.currentTarget.classList.remove('is-drag'); };
  const tecla = (k: 'a' | 'b') => (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); mover(k, pos[k] + (e.key === 'ArrowRight' ? 1 : -1)); } };

  // demonstração: a reserva do Booking escorrega sobre a do Airbnb uma vez
  useGSAP(() => { ScrollTrigger.create({ trigger: ref.current, start: 'top 65%', once: true, onEnter: () => { setTimeout(() => { if (!avisou.current) { mover('b', 4); setTimeout(() => mover('b', 3), 450); } }, 900); } }); entra(ref.current, { y: 40, autoAlpha: 0 }, {}, ref.current); }, { scope: ref });

  const barra = (k: 'a' | 'b', rot: string) => (
    <button type="button" className={`${CLS.nav} kv-sim__bar kv-sim__bar--${k}`} style={{ left: `calc(100% / ${COLS} * ${pos[k]} + 3px)`, width: `calc(100% / ${COLS} * ${N} - 6px)` }}
      aria-label={`Reserva do ${rot}: use as setas para mover`} onPointerDown={down(k)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={tecla(k)}>
      <Icon n="grip" /><span>{rot} · {N} noites</span>
    </button>
  );

  return (
    <section className="kv-section kv-sim" id="simulador" aria-labelledby="kv-sim-t">
      <div className="kv-wrap kv-split">
        <Head id="kv-sim-t" kicker="Teste na prática" titulo="Arraste as reservas e veja o alerta de conflito" lede="Mova a reserva do Airbnb ou do Booking.com sobre o calendário. Quando as noites se encontram, o KOVARO avisa assim que lê os calendários.">
          <div className="kv-sim__status" aria-live="polite" data-reveal>
            <span ref={badgeRef} className={'kv-badge ' + (noites > 0 ? 'kv-badge--bad' : 'kv-badge--ok')}>{noites > 0 ? `Conflito em ${noites} ${noites > 1 ? 'noites' : 'noite'}` : 'Sem conflitos'}</span>
            <p>{noites > 0 ? `Airbnb e Booking.com no dia ${dias[i0].dia}${noites > 1 ? ` até o dia ${dias[i1 - 1].dia}` : ''}. O KOVARO mostra o alerta no painel.` : 'As duas reservas estão em noites diferentes.'}</p>
          </div>
          <div data-reveal><Cta origem="Simulador de conflito" interesse="Alertas de conflito e bloqueios">Quero esse alerta nos meus imóveis <Icon n="arrow" /></Cta></div>
        </Head>
        <div className="kv-sim__box" ref={ref}>
          <div className="kv-sim__days" aria-hidden="true">{dias.map((d, i) => <span key={i}>{d.dia}<small>{d.sem}</small></span>)}</div>
          <div className="kv-sim__lanes">
            <div className="kv-sim__lane"><span className="kv-sim__lbl">Airbnb</span><div className="kv-sim__track">{barra('a', 'Airbnb')}</div></div>
            <div className="kv-sim__lane"><span className="kv-sim__lbl">Booking.com</span><div className="kv-sim__track">{barra('b', 'Booking')}</div></div>
            <div className="kv-sim__clash" ref={clashRef} aria-hidden="true" style={{ left: `calc((100% - var(--lbl)) / ${COLS} * ${Math.max(0, i0)} + var(--lbl))`, width: `calc((100% - var(--lbl)) / ${COLS} * ${Math.max(0, noites)})` }} />
          </div>
          <p className="kv-sim__hint"><Icon n="grip" /> Arraste as barras ou use as setas do teclado</p>
        </div>
      </div>
    </section>
  );
}

/* =====================================================================
   Painel ilustrativo
   ===================================================================== */
function Conta({ n, sufixo = '' }: { n: number; sufixo?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const o = { v: 0 };
    gsap.to(o, { v: n, duration: 1.6, ease: 'power3.out', onUpdate: () => { if (ref.current) { ref.current.textContent = Math.round(o.v) + sufixo; } }, scrollTrigger: { trigger: ref.current, start: 'top 90%', toggleActions: 'play none none reverse' } });
  });
  return <span ref={ref}>{n + sufixo}</span>;
}
export function Painel() {
  const ref = useRef<HTMLDivElement>(null);
  const dias = useMemo(() => proximosDias(4), []);
  useGSAP(() => {
    const q = gsap.utils.selector(ref);
    entra(ref.current, { y: 60, autoAlpha: 0, rotationX: 8, transformPerspective: 1400 }, { duration: 1.2 }, ref.current, 'top 85%');
    entra(q('.kv-kpi'), { y: 20, autoAlpha: 0 }, { stagger: 0.08, delay: 0.3 }, ref.current, 'top 80%');
    entra(q('.kv-syncs li, .kv-next li'), { x: -14, autoAlpha: 0 }, { stagger: 0.05, delay: 0.5, duration: 0.7 }, ref.current, 'top 78%');
    if (!REDUZ) {
      gsap.fromTo(q('.kv-kpi__bar i'), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: ref.current, start: 'top 75%', toggleActions: 'play none none reverse' } });
      gsap.to(q('.kv-badge--warn'), { scale: 1.06, duration: 0.8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }
  }, { scope: ref });
  const src = (c: 'a' | 'b') => <em className={'kv-src kv-src--' + c}>{c === 'a' ? 'Airbnb' : 'Booking'}</em>;
  return (
    <section className="kv-section" aria-labelledby="kv-dash-t">
      <div className="kv-wrap">
        <Head row id="kv-dash-t" kicker="Visão geral" titulo="Abra o painel e saiba como está cada imóvel" lede="Ocupação, próximos check-ins e check-outs, conflitos e o estado de cada sincronização logo na primeira tela." />
        <div className="kv-dash" ref={ref}>
          <aside className="kv-dash__side" aria-hidden="true">
            <img src="imagens/logo-kovaro.webp" alt="" width={1426} height={256} />
            <ul>{[['home', 'Visão geral'], ['home', 'Imóveis'], ['cal', 'Calendário'], ['sync', 'Integrações'], ['users', 'Equipe']].map(([i, t], k) => <li key={t} className={k === 0 ? 'is-on' : ''}><Icon n={i} />{t}</li>)}</ul>
          </aside>
          <div className="kv-dash__main">
            <p className="kv-dash__hi">Bom dia, Mariana</p>
            <div className="kv-kpis">
              <div className="kv-kpi"><span>Imóveis ativos</span><strong><Conta n={8} /></strong></div>
              <div className="kv-kpi"><span>Ocupação do mês</span><strong><Conta n={76} sufixo="%" /></strong><span className="kv-kpi__bar"><i style={{ width: '76%' }} /></span></div>
              <div className="kv-kpi"><span>Check-ins hoje</span><strong><Conta n={3} /></strong></div>
              <div className="kv-kpi is-alert"><span>Conflitos</span><strong>1</strong><em>Studio Jardins</em></div>
            </div>
            <div className="kv-dash__cols">
              <div className="kv-panel"><h3>Sincronização</h3>
                <ul className="kv-syncs">
                  <li><span>Loft Centro</span><span className="kv-badge kv-badge--ok">Em dia · 8 min</span></li>
                  <li><span>Apto Vista Mar</span><span className="kv-badge kv-badge--ok">Em dia · 12 min</span></li>
                  <li><span>Studio Jardins</span><span className="kv-badge kv-badge--warn">Atrasado · 2 h</span></li>
                  <li><span>Casa Lago</span><span className="kv-badge kv-badge--ok">Em dia · 5 min</span></li>
                </ul>
              </div>
              <div className="kv-panel"><h3>Próximos check-ins</h3>
                <ul className="kv-next">
                  <li><b>{dias[0].dia}</b><span>Loft Centro</span>{src('a')}</li>
                  <li><b>{dias[1].dia}</b><span>Apto Vista Mar</span>{src('b')}</li>
                  <li><b>{dias[2].dia}</b><span>Casa Lago</span>{src('b')}</li>
                  <li><b>{dias[3].dia}</b><span>Studio Jardins</span>{src('a')}</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
        <p className="kv-note-ilus">Tela ilustrativa.</p>
      </div>
    </section>
  );
}

/* =====================================================================
   Recursos (preenchimento nasce do cursor)
   ===================================================================== */
const RECURSOS = [
  ['cal', 'Calendário unificado', 'Todas as reservas e bloqueios por imóvel e por canal, em visão mensal, semanal ou lista no celular.'],
  ['bell', 'Alertas de conflito', 'Duas reservas na mesma noite viram um alerta visível, com imóvel, datas e canais de origem.'],
  ['lock', 'Bloqueios manuais', 'Reserve datas para manutenção ou uso próprio e envie a indisponibilidade aos canais pelo feed.'],
  ['history', 'Histórico de sincronização', 'Hora da última leitura de cada calendário, falhas e atrasos registrados para você agir.'],
  ['users', 'Equipe e permissões', 'Convide gerentes e visualizadores. Cada pessoa vê e edita só o que a função permite.'],
  ['key', 'Feeds com token secreto', 'Os calendários de saída têm endereço privado e mostram só a indisponibilidade, sem dados de hóspedes.'],
];
export function Recursos() {
  const ref = useRef<HTMLUListElement>(null);
  useGSAP(() => { entra(gsap.utils.toArray('.kv-fcard', ref.current), { y: 40, autoAlpha: 0 }, { stagger: 0.07 }, ref.current); }, { scope: ref });
  const origem = (e: RPointerEvent<HTMLLIElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--mx', e.clientX - r.left + 'px'); e.currentTarget.style.setProperty('--my', e.clientY - r.top + 'px'); };
  return (
    <section className="kv-section" aria-labelledby="kv-feat-t">
      <div className="kv-wrap">
        <Head id="kv-feat-t" kicker="Recursos" titulo="O essencial para operar, sem excesso" />
        <ul className="kv-feat" ref={ref}>
          {RECURSOS.map(([i, t, p]) => <li key={t} className="kv-fcard" onPointerEnter={origem} onPointerLeave={origem}><span className="kv-fcard__ico" aria-hidden="true"><Icon n={i} /></span><h3>{t}</h3><p>{p}</p></li>)}
        </ul>
      </div>
    </section>
  );
}

/* =====================================================================
   Modo iCal x Beds24
   ===================================================================== */
const MODOS = [
  ['Disponível', 'Desde o primeiro dia', 'Quando você contratar a Beds24'],
  ['Atualização', 'Periódica, com hora da última leitura', 'Mais ágil, com webhooks de alteração'],
  ['Dados recebidos', 'Datas reservadas e bloqueadas', 'Reservas estruturadas e, quando habilitado, valores e hóspedes'],
  ['Envio aos canais', 'Feed iCal com token secreto', 'Disponibilidade pela API da Beds24'],
  ['Credenciais', 'Só os links de calendário', 'Token com permissões limitadas'],
];
export function Modos() {
  const [modo, setModo] = useState<'ical' | 'beds24'>('ical');
  const [txt, setTxt] = useState<'ical' | 'beds24'>('ical');
  const ref = useRef<HTMLDListElement>(null);
  const trocar = (m: 'ical' | 'beds24') => {
    setModo(m); evento('lp_modo_integracao', { modo: m });
    const dds = ref.current?.querySelectorAll('dd');
    if (REDUZ || !dds) { setTxt(m); return; }
    gsap.to(dds, { y: -10, autoAlpha: 0, duration: 0.2, ease: 'power2.in', stagger: 0.03, onComplete: () => setTxt(m) });
  };
  useEffect(() => { const dds = ref.current?.querySelectorAll('dd'); if (!REDUZ && dds) { gsap.fromTo(dds, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity,visibility' }); } }, [txt]);
  useGSAP(() => { entra(gsap.utils.toArray(':scope > div', ref.current), { x: 30, autoAlpha: 0 }, { stagger: 0.07 }, ref.current); }, { scope: ref });
  return (
    <section className="kv-section kv-dark" aria-labelledby="kv-modes-t">
      <div className="kv-wrap kv-split">
        <Head id="kv-modes-t" kicker="Cresce com você" titulo="Comece pelo iCal. Evolua para a API sem refazer nada." lede="Cada imóvel tem o seu modo de sincronização. A migração para a Beds24 é feita imóvel por imóvel, mantendo telas e histórico.">
          <Chave dark opcoes={[['ical', 'Modo iCal'], ['beds24', 'Modo Beds24 API']]} valor={modo} onChange={trocar} />
        </Head>
        <dl className={'kv-modes' + (txt === 'beds24' ? ' is-b' : '')} ref={ref}>
          {MODOS.map(([dt, a, b]) => <div key={dt}><dt>{dt}</dt><dd>{txt === 'ical' ? a : b}</dd></div>)}
        </dl>
      </div>
    </section>
  );
}

/* =====================================================================
   Segurança, contratação, FAQ
   ===================================================================== */
export function Seguranca() {
  const ref = useRef<HTMLUListElement>(null);
  useGSAP(() => { entra(gsap.utils.toArray('li', ref.current), { x: 30, autoAlpha: 0 }, { stagger: 0.08 }, ref.current); }, { scope: ref });
  const itens = [['lock', 'Acesso por convite', 'Sem cadastro público. Links de convite expiram e valem uma única vez.'], ['users', 'Permissões por função', 'Proprietário, gerente e visualizador, cada um com o seu limite.'], ['key', 'Feeds sem dados pessoais', 'Os calendários de saída mostram só indisponibilidade, por endereço secreto.'], ['shield', 'Sem senha das plataformas', 'Nada de compartilhar login do Airbnb ou do Booking.com.']];
  return (
    <section className="kv-section" aria-labelledby="kv-sec-t">
      <div className="kv-wrap kv-split kv-split--top">
        <div className="kv-sticky"><Head id="kv-sec-t" kicker="Segurança e LGPD" titulo="Seus dados e os dos hóspedes protegidos por padrão" lede="Acesso só por convite, permissões por função e o mínimo de dados circulando entre os canais." /></div>
        <ul className="kv-sec" ref={ref}>{itens.map(([i, t, p]) => <li key={t}><Icon n={i} /><div><h3>{t}</h3><p>{p}</p></div></li>)}</ul>
      </div>
    </section>
  );
}

export function Contratacao() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => { entra(gsap.utils.toArray('.kv-plan', ref.current), { y: 50, autoAlpha: 0 }, { stagger: 0.12, duration: 1 }, ref.current); }, { scope: ref });
  const planos = [
    { tag: 'Mais rápido para começar', t: 'Licença de uso', p: 'Você usa o KOVARO no seu domínio, com mensalidade e sem taxa inicial. A evolução e a manutenção ficam com a gente.', l: ['Imóveis e equipe conforme contrato', 'Atualizações e correções incluídas', 'Suporte com prazo definido'], cta: 'Quero a licença de uso', msg: 'Tenho interesse na licença de uso do KOVARO.', dark: false },
    { tag: 'Para quem quer o código', t: 'Sistema próprio', p: 'Projeto fechado, do MVP com iCal à versão completa com Beds24, com entrega do código conforme a licença contratada.', l: ['Escopo e aceite detalhados', 'Contas e domínio em nome da sua empresa', 'Manutenção mensal opcional'], cta: 'Quero o sistema próprio', msg: 'Tenho interesse em ter o KOVARO como sistema próprio.', dark: true },
  ];
  return (
    <section className="kv-section kv-paper" id="contratar" aria-labelledby="kv-plans-t">
      <div className="kv-wrap">
        <Head id="kv-plans-t" kicker="Como contratar" titulo="Use como serviço ou tenha o sistema como seu" lede="Escolha o formato na demonstração. Escopo, suporte e licença ficam definidos em contrato." />
        <div className="kv-plans" ref={ref}>
          {planos.map((pl) => (
            <article key={pl.t} className={'kv-plan' + (pl.dark ? ' kv-plan--dark' : '')}>
              <p className="kv-plan__tag">{pl.tag}</p><h3>{pl.t}</h3><p>{pl.p}</p>
              <ul>{pl.l.map((x) => <li key={x}>{x}</li>)}</ul>
              <Cta origem={'Contratação - ' + pl.t} interesse="Sistema próprio (licença ou compra)" msg={pl.msg} className="kv-btn--block">{pl.cta} <Icon n="arrow" /></Cta>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQ = [
  ['O KOVARO funciona com Airbnb e Booking.com?', 'Sim. Na primeira fase, você cola os links de calendário (iCal) dos seus anúncios do Airbnb e do Booking.com e o KOVARO monta uma agenda única. Ele também gera feeds de saída para os canais importarem os bloqueios.'],
  ['O bloqueio de datas é instantâneo?', 'Não na fase iCal, e preferimos ser claros sobre isso. iCal é uma sincronização periódica: o próprio Airbnb atualiza calendários importados em intervalos de algumas horas. Por isso o KOVARO mostra a hora da última leitura e alerta atrasos e conflitos. Para mais agilidade, o sistema já nasce preparado para a API V2 da Beds24.'],
  ['Preciso passar a senha das minhas contas?', 'Não. Na fase iCal o sistema usa apenas os links privados de calendário dos anúncios. Na fase Beds24 a conexão é feita por token com permissões limitadas, sem a senha das plataformas.'],
  ['Para quantos imóveis o KOVARO é indicado?', 'Ele foi desenhado para quem administra de 4 a 10 imóveis com equipe, mas a estrutura aceita crescer. Conte quantos imóveis você tem na demonstração e indicamos o melhor formato.'],
  ['Posso dar acesso para minha equipe?', 'Sim. O proprietário convida pessoas por e-mail e define a função de cada uma: proprietário, gerente ou visualizador. O acesso é só por convite, sem cadastro público.'],
  ['Como migro do iCal para a API depois?', 'A troca é feita imóvel por imóvel, sem refazer telas nem perder o histórico. Cada imóvel tem o seu modo de sincronização, então dá para testar a Beds24 em um imóvel antes de levar os outros.'],
];
export function Faq() {
  const [aberto, setAberto] = useState<number | null>(null);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const lista = useRef<HTMLDivElement>(null);
  useGSAP(() => { entra(gsap.utils.toArray('.kv-qa', lista.current), { y: 20, autoAlpha: 0 }, { stagger: 0.06 }, lista.current); }, { scope: lista });
  const alternar = (i: number) => {
    const anterior = aberto, prox = aberto === i ? null : i;
    if (anterior !== null && refs.current[anterior]) { const el = refs.current[anterior]!; REDUZ ? gsap.set(el, { height: 0 }) : gsap.to(el, { height: 0, autoAlpha: 0, duration: 0.25, ease: 'power2.in' }); }
    if (prox !== null && refs.current[prox]) { const el = refs.current[prox]!; REDUZ ? gsap.set(el, { height: 'auto', autoAlpha: 1 }) : gsap.fromTo(el, { height: 0, autoAlpha: 0 }, { height: 'auto', autoAlpha: 1, duration: 0.45, ease: 'expo.out' }); }
    setAberto(prox);
  };
  return (
    <section className="kv-section kv-paper" aria-labelledby="kv-faq-t">
      <div className="kv-wrap kv-faq">
        <Head id="kv-faq-t" kicker="Dúvidas" titulo="Perguntas frequentes" lede="Não encontrou a sua? Fale com a gente pelo WhatsApp." />
        <div className="kv-faq__list" ref={lista}>
          {FAQ.map(([q, a], i) => (
            <div key={q} className={'kv-qa' + (aberto === i ? ' is-open' : '')}>
              <h3><button type="button" className={CLS.nav} aria-expanded={aberto === i} aria-controls={'kv-qa-' + i} onClick={() => alternar(i)}>{q}<Icon n="plus" /></button></h3>
              <div id={'kv-qa-' + i} className="kv-qa__a" ref={(el) => { refs.current[i] = el; }} style={{ height: 0, opacity: 0, visibility: 'hidden' }}><p>{a}</p></div>
            </div>
          ))}
        </div>
        <div className="kv-faq__cta"><Cta origem="FAQ" tone="kv-btn--wa"><Icon n="wa" /> Tirar uma dúvida</Cta></div>
      </div>
    </section>
  );
}

/* =====================================================================
   CTA final
   ===================================================================== */
export function CtaFinal() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    const split = SplitText.create(q('h2')[0], { type: 'lines', mask: 'lines', linesClass: 'kv-line' });
    const card = q('.kv-fin__card')[0];
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
    tl.fromTo(ref.current, { clipPath: 'inset(10% 6% 10% 6% round 60px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.2, ease: 'expo.inOut' }, 0)
      .fromTo(q('.kv-final__glow'), { scale: 0.3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.4 }, 0.1)
      .fromTo(q('.kv-final__status'), { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7 }, 0.35)
      .fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.1 }, 0.4)
      .fromTo(q('.kv-final__p, .kv-final__acts > *'), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08 }, 0.6)
      .fromTo(card, { x: 50, rotation: 4, autoAlpha: 0 }, { x: 0, rotation: -2, autoAlpha: 1, duration: 1 }, 0.4)
      .fromTo(q('.kv-fin__card li'), { x: 14, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.5, stagger: 0.1 }, 0.7)
      .fromTo(q('.kv-check'), { scale: 0 }, { scale: 1, duration: 0.45, ease: 'back.out(2.6)', stagger: 0.2 }, 1)
      .fromTo(q('.kv-fin__f'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 1.9);
    ScrollTrigger.create({ trigger: ref.current, start: 'top 80%', onEnter: () => { tl.timeScale(1).play(); }, onLeaveBack: () => { tl.timeScale(1.8).reverse(); } });
    if (FINO) {
      const rx = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' }), ry = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
      ref.current?.addEventListener('pointermove', (e) => { const r = ref.current!.getBoundingClientRect(); rx(((e.clientX - r.left) / r.width - 0.5) * 12); ry(-((e.clientY - r.top) / r.height - 0.5) * 10); });
      ref.current?.addEventListener('pointerleave', () => { rx(0); ry(0); });
    }
    return () => split.revert();
  }, { scope: ref });
  return (
    <section className="kv-final" aria-labelledby="kv-final-t">
      <div className="kv-wrap">
        <div className="kv-final__box" ref={ref}>
          <span className="kv-final__glow" aria-hidden="true" />
          <div>
            <p className="kv-final__status"><span aria-hidden="true" />Demonstração com os seus imóveis</p>
            <h2 id="kv-final-t" className="kv-final__t">Pare de conferir duas agendas</h2>
            <p className="kv-final__p">Mostramos o KOVARO funcionando com os seus anúncios do Airbnb e do Booking.com e o melhor formato para a sua operação.</p>
            <div className="kv-final__acts">
              <Cta origem="CTA final - Demonstração" tone="kv-btn--light kv-btn--lg">Agendar demonstração <Icon n="arrow" /></Cta>
              <Cta origem="CTA final - WhatsApp" tone="kv-btn--ghost kv-btn--lg"><Icon n="wa" /> Chamar no WhatsApp</Cta>
            </div>
          </div>
          <div className="kv-fin" aria-hidden="true">
            <div className="kv-fin__card">
              <p className="kv-fin__h"><span className="kv-dot" />Sincronização concluída</p>
              <ul>{['Loft Centro', 'Apto Vista Mar', 'Studio Jardins', 'Casa Lago'].map((n) => <li key={n}><span>{n}</span><i className="kv-check"><Icon n="check" /></i></li>)}</ul>
              <p className="kv-fin__f"><b>4 imóveis</b> · Airbnb + Booking.com</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
