/*
 * Recursos em bento: cada bloco tem um pedaço vivo do sistema (calendário rodando, avisos chegando,
 * relógio da próxima leitura, celular rolando, pessoas com acesso). Blocos inclinam com o mouse.
 */
import { useEffect, useRef, useState } from 'react';
import { gsap, REDUZ, ScrollTrigger, useGSAP } from '../../lib/gsap';
import { t } from '../../i18n';
import { Icon } from '../Icon';
import { CalVivo, Celular, Senha } from './BentoVivo';

const avisos = () => [
  ['bell', t('Reserva nova'), 'Studio Savassi, Airbnb'], ['alert', t('Conflito em 2 noites'), 'Casa Ubatuba'], ['check', t('Datas fechadas no Vrbo'), 'Loft Pinheiros'],
  ['home', t('Check-out às 11h'), 'Flat Batel'], ['sync', t('Booking.com em dia'), t('leitura há 2 min')],
] as const;

function Avisos() {
  const AVISOS = avisos();
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (REDUZ) { return; }
    let t: number | undefined;
    const st = ScrollTrigger.create({ trigger: ref.current, start: 'top bottom', end: 'bottom top', onToggle: (s) => { clearInterval(t); if (s.isActive) { t = window.setInterval(() => setI((x) => x + 1), 2200); } } });
    return () => { clearInterval(t); st.kill(); };
  }, []);
  useGSAP(() => { if (!REDUZ && i) { gsap.from(ref.current!.firstElementChild, { y: -40, scale: 0.9, autoAlpha: 0, duration: 0.6, ease: 'back.out(1.8)' }); } }, { dependencies: [i], scope: ref });
  const lista = [0, 1, 2].map((k) => AVISOS[(i - k + AVISOS.length * 10) % AVISOS.length]);
  return (
    <div className="bt__avisos" ref={ref} aria-hidden="true">
      {lista.map(([ic, t, s], k) => (
        <div key={`${i}-${k}`} className={'av av--pilha' + (ic === 'alert' ? ' av--bad' : '')} style={{ ['--k' as string]: k }}>
          <span className="av__i"><Icon n={ic} /></span><span><b>{t}</b><small>{s}</small></span>
        </div>
      ))}
    </div>
  );
}

function Relogio() {
  const [s, setS] = useState(14 * 60 + 32);
  useEffect(() => { const t = setInterval(() => setS((x) => (x <= 0 ? 15 * 60 : x - 1)), 1000); return () => clearInterval(t); }, []);
  const mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
  return (
    <div className="bt__relogio" aria-hidden="true">
      <span className="bt__tempo">{mm}:{ss}</span>
      <span className="bt__regua"><span style={{ transform: `scaleX(${1 - s / 900})` }} /></span>
      <small>{t('até a próxima leitura dos canais')}</small>
    </div>
  );
}

export function Bento() {
  const ref = useRef<HTMLElement>(null);
  return (
    <section className="sec bento-sec" ref={ref} aria-labelledby="bento-t">
      <div className="wrap">
        <div className="cab">
          <h2 id="bento-t" className="h2">{t('O que o KOVARO faz por você.')}</h2>
          <p className="lede">{t('Feito para quem cuida da própria agenda, com ou sem ajuda. Sem telas de empresa, sem configuração que você não usa.')}</p>
        </div>
        <div className="bento">
          <article className="bt bt--cal" data-tilt data-luz>
            <div><h3>{t('Calendário de todos os imóveis')}</h3><p>{t('Cada imóvel numa linha, cada reserva com o nome do canal escrito. Filtre por imóvel, canal ou data.')}</p></div>
            <CalVivo />
          </article>
          <article className="bt bt--av" data-tilt data-luz>
            <div><h3>{t('Avisos que importam')}</h3><p>{t('Reserva nova, conflito, canal atrasado. No topo da tela e, se quiser, por e-mail.')}</p></div>
            <Avisos />
          </article>
          <article className="bt bt--rel" data-tilt data-luz>
            <div><h3>{t('Leitura a cada 15 minutos')}</h3><p>{t('Cada anúncio mostra quando foi lido pela última vez.')}</p></div>
            <Relogio />
          </article>
          <article className="bt bt--cel" data-tilt data-luz>
            <div><h3>{t('No celular')}</h3><p>{t('O calendário vira uma lista do dia: quem entra, quem sai.')}</p></div>
            <Celular />
          </article>
          <article className="bt bt--pes" data-tilt data-luz>
            <div><h3>{t('Quem ajuda você')}</h3><p>{t('Convide o co-anfitrião, a faxina ou alguém da família, cada um com o que pode ver.')}</p></div>
            <ul className="bt__pes" aria-hidden="true">
              {[['M', t('Você'), t('tudo')], ['R', t('Co-anfitrião'), t('agenda e reservas')], ['F', t('Faxina'), t('só consulta')], ['L', t('Família'), t('só consulta')]].map(([i, n, p]) => <li key={n}><span className="bt__avatar">{i}</span><b>{n}</b><small>{p}</small></li>)}
            </ul>
          </article>
          <article className="bt bt--senha" data-tilt data-luz>
            <div><h3>{t('Sem senha das plataformas')}</h3><p>{t('Na conexão por calendário você só cola os links dos anúncios. Nenhum canal pede sua senha ao KOVARO.')}</p></div>
            <Senha />
          </article>
        </div>
      </div>
    </section>
  );
}
