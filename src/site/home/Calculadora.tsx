/*
 * "Monte a sua agenda" como mapa: um bairro ilustrado com o KOVARO no centro.
 * Cada imóvel adicionado cai no mapa como uma casinha (quica, solta uma onda) e se liga ao KOVARO por uma linha.
 * Ao lado, a conta: calendários separados (imóveis × canais) contra 1 calendário no KOVARO. Sem preços.
 */
import { useRef, useState } from 'react';
import { t } from '../../i18n';
import { gsap, REDUZ, useGSAP } from '../../lib/gsap';
import { evento } from '../../lib/leads';
import { Icon } from '../Icon';
import { asset, Wa } from '../ui';

const CASAS: { nome: string; x: number; y: number }[] = [
  { nome: 'Loft Pinheiros', x: 17, y: 26 }, { nome: 'Apto Vista Mar', x: 72, y: 20 }, { nome: 'Casa Ubatuba', x: 22, y: 74 },
  { nome: 'Studio Savassi', x: 43, y: 17 }, { nome: 'Chalé Campos', x: 86, y: 44 }, { nome: 'Flat Batel', x: 62, y: 66 },
  { nome: 'Casa da Serra', x: 9, y: 50 }, { nome: 'Cobertura Centro', x: 45, y: 84 },
];
const HUB = { x: 48, y: 47 };
type Id = 'airbnb' | 'booking' | 'vrbo' | 'direto';
const CANAIS: [Id, string][] = [['airbnb', 'Airbnb'], ['booking', 'Booking.com'], ['vrbo', 'Vrbo'], ['direto', 'Reserva direta']];
const MAX = CASAS.length;

function Num({ v }: { v: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const atual = useRef(v);
  useGSAP(() => {
    const el = ref.current!; const o = { n: atual.current };
    if (REDUZ) { el.textContent = String(v); atual.current = v; return; }
    gsap.to(o, { n: v, duration: 0.6, ease: 'power3.out', onUpdate: () => { el.textContent = String(Math.round(o.n)); }, onComplete: () => { atual.current = v; } });
    gsap.fromTo(el, { scale: 1.25 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
  }, { dependencies: [v] });
  return <span ref={ref} className="num">{v}</span>;
}

/** Bairro ilustrado (só decoração): água, parque, ruas e quadras. Cores pelos tokens do tema. */
function Bairro() {
  return (
    <svg className="bairro__fundo" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="1600" height="1000" className="b-terra" />
      <path className="b-agua" d="M1600 520C1450 560 1380 700 1250 760S1050 900 1010 1000H1600Z" />
      <path className="b-agua-borda" d="M1600 520C1450 560 1380 700 1250 760S1050 900 1010 1000" />
      <rect className="b-parque" x="560" y="560" width="230" height="170" rx="40" />
      <circle className="b-arvore" cx="620" cy="620" r="22" /><circle className="b-arvore" cx="700" cy="660" r="28" /><circle className="b-arvore" cx="650" cy="690" r="18" />
      {[[90, 90, 260, 150], [420, 70, 240, 170], [820, 60, 300, 140], [1220, 80, 250, 200], [80, 330, 220, 200], [920, 300, 240, 190], [1240, 360, 180, 120], [120, 640, 300, 200], [420, 820, 260, 140], [860, 560, 180, 190]].map(([x, y, w, h], i) => (
        <rect key={i} className="b-quadra" x={x} y={y} width={w} height={h} rx="22" />
      ))}
      <path className="b-rua" d="M0 270H1600M0 560C400 540 500 520 820 500S1300 470 1600 470M360 0C380 300 340 600 380 1000M860 0C820 260 880 420 820 1000M1180 0V540" />
      <path className="b-faixa" d="M0 270H1600M0 560C400 540 500 520 820 500S1300 470 1600 470M360 0C380 300 340 600 380 1000M860 0C820 260 880 420 820 1000M1180 0V540" />
    </svg>
  );
}

export function Calculadora() {
  const [qtd, setQtd] = useState(3);
  const [ativos, setAtivos] = useState<Id[]>(['airbnb', 'booking']);
  const [ocupado, setOcupado] = useState(false);
  const mapa = useRef<HTMLDivElement>(null);
  const caiu = useRef<number | null>(null);
  const total = qtd * ativos.length;

  /** Animação de uma casa caindo: casa quica, sombra cresce, onda se espalha, linha liga ao KOVARO e o KOVARO pulsa. */
  const queda = (i: number, atraso = 0) => {
    const el = mapa.current; if (!el || REDUZ) { return; }
    const casa = el.querySelector(`[data-casa="${i}"]`), linha = el.querySelector(`[data-linha="${i}"]`);
    if (!casa) { return; }
    gsap.timeline({ delay: atraso })
      .fromTo(casa.querySelector('.casa__pino'), { y: -160, rotate: -12, autoAlpha: 0 }, { y: 0, rotate: 0, autoAlpha: 1, duration: 0.9, ease: 'bounce.out' })
      .fromTo(casa.querySelector('.casa__sombra'), { scale: 0.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.9, ease: 'bounce.out' }, '<')
      .fromTo(casa.querySelector('.casa__onda'), { scale: 0, autoAlpha: 0.7 }, { scale: 3.2, autoAlpha: 0, duration: 0.9, ease: 'power2.out' }, '-=0.45')
      .fromTo(casa.querySelector('.casa__nome'), { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.4 }, '<')
      .fromTo(linha, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.6, ease: 'power2.inOut' }, '<')
      .fromTo(el.querySelector('.hub'), { '--anel': 0 }, { '--anel': 1, duration: 0.9, ease: 'power2.out' }, '-=0.15')
      .fromTo(el.querySelector('.hub__logo'), { scale: 1.12 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' }, '<');
  };

  // primeira vez na tela: as casas iniciais caem em sequência
  useGSAP(() => {
    if (REDUZ) { return; }
    const el = mapa.current!;
    gsap.set(el.querySelectorAll('.casa__pino, .casa__sombra, .casa__nome'), { autoAlpha: 0 });
    gsap.set(el.querySelectorAll('.bairro__linha'), { strokeDashoffset: 1 });
    gsap.from(el.querySelector('.hub'), { scale: 0.6, autoAlpha: 0, duration: 0.9, ease: 'back.out(1.8)', scrollTrigger: { trigger: el, start: 'top 75%', once: true, onEnter: () => { for (let i = 0; i < qtd; i++) { queda(i, 0.4 + i * 0.35); } } } });
  }, { scope: mapa });

  // casa nova: cai assim que entra no DOM
  useGSAP(() => { if (caiu.current !== null) { queda(caiu.current); caiu.current = null; } }, { dependencies: [qtd], scope: mapa });

  const mais = () => {
    if (qtd >= MAX || ocupado) { return; }
    caiu.current = qtd; setQtd(qtd + 1);
    evento('simulador_imovel', { imoveis: qtd + 1 });
  };
  const menos = () => {
    if (qtd <= 1 || ocupado) { return; }
    const el = mapa.current, i = qtd - 1;
    if (!el || REDUZ) { setQtd(i); return; }
    setOcupado(true);
    gsap.timeline({ onComplete: () => { setQtd(i); setOcupado(false); } })
      .to(el.querySelector(`[data-linha="${i}"]`), { strokeDashoffset: 1, duration: 0.3, ease: 'power2.in' })
      .to(el.querySelectorAll(`[data-casa="${i}"] > *`), { y: -60, autoAlpha: 0, duration: 0.35, ease: 'power2.in', stagger: 0.03 }, 0);
  };
  const alterna = (c: Id) => {
    const liga = !ativos.includes(c);
    if (!liga && ativos.length === 1) { return; }
    setAtivos((a) => (liga ? [...a, c] : a.filter((x) => x !== c)));
    if (!REDUZ) { requestAnimationFrame(() => gsap.fromTo(mapa.current!.querySelectorAll('.casa__canais'), { scale: 0.6 }, { scale: 1, duration: 0.5, ease: 'back.out(3)', stagger: 0.04 })); }
  };

  return (
    <section className="sec calc" aria-labelledby="calc-t">
      <div className="wrap">
        <div className="cab">
          <h2 id="calc-t" className="h2">{t('Monte a sua agenda.')}</h2>
          <p className="lede">{t('Coloque seus imóveis no mapa e marque onde você anuncia. Todos se ligam ao mesmo calendário do KOVARO.')}</p>
        </div>

        <div className="calc__in">
          <aside className="calc__ctrl">
            <div className="calc__bloco">
              <span className="calc__rot">{t('Seus imóveis')}</span>
              <div className="passo" role="group" aria-label={t('Quantidade de imóveis')}>
                <button type="button" onClick={menos} disabled={qtd <= 1} aria-label={t('Remover imóvel')}><Icon n="minus" /></button>
                <b aria-live="polite"><Num v={qtd} /></b>
                <button type="button" onClick={mais} disabled={qtd >= MAX} aria-label={t('Adicionar imóvel')}><Icon n="plus" /></button>
              </div>
            </div>
            <div className="calc__bloco">
              <span className="calc__rot">{t('Onde você anuncia')}</span>
              <div className="calc__chips">
                {CANAIS.map(([id, nome]) => (
                  <button key={id} type="button" className="chipc" aria-pressed={ativos.includes(id)} onClick={() => alterna(id)}>
                    <span className={'chipc__m bar--' + id} aria-hidden="true" />{t(nome)}
                  </button>
                ))}
              </div>
            </div>
            <dl className="calc__res">
              <div><dt>{t('calendários que você confere hoje')}</dt><dd><Num v={total} /></dd></div>
              <div className="calc__res--k"><dt>{t('calendário no KOVARO')}</dt><dd>1</dd></div>
            </dl>
            <Wa origem="Simulador" tone="ink" msg={t('Tenho {n} imóveis por temporada e quero conhecer o KOVARO.', { n: qtd })}>{t('Quero ver com os meus imóveis')}</Wa>
          </aside>

          <div className="bairro" ref={mapa} role="img" aria-label={t('Mapa com {n} imóveis ligados ao KOVARO', { n: qtd })}>
            <Bairro />
            <svg className="bairro__linhas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {CASAS.slice(0, qtd).map((c, i) => <line key={c.nome} data-linha={i} className="bairro__linha" x1={c.x} y1={c.y - 3} x2={HUB.x} y2={HUB.y} pathLength={1} />)}
            </svg>
            <div className="hub" style={{ left: `${HUB.x}%`, top: `${HUB.y}%` }} aria-hidden="true">
              <img className="hub__logo" src={asset('imagens/logo-kovaro-branco.webp')} alt="" width={1426} height={256} />
              <b>{t('1 calendário')}</b>
              <small>{t('{n} imóveis, {c} canais', { n: qtd, c: ativos.length })}</small>
            </div>
            {CASAS.slice(0, qtd).map((c, i) => (
              <div key={c.nome} data-casa={i} className="casa" style={{ left: `${c.x}%`, top: `${c.y}%` }} aria-hidden="true">
                <span className="casa__onda" />
                <span className="casa__sombra" />
                <span className="casa__pino"><Icon n="home" /></span>
                <span className="casa__nome">{c.nome}<span className="casa__canais">{ativos.map((a) => <i key={a} className={'bar--' + a} />)}</span></span>
              </div>
            ))}
            {qtd < MAX && (
              <button type="button" className="bairro__add" onClick={mais} disabled={ocupado}><Icon n="plus" />{t('Adicionar imóvel')}</button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
