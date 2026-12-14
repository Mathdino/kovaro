/* Implantação: sequência real (a numeração carrega a ordem). Horizontal na home, linha do tempo vertical na página. */
import { useRef } from 'react';
import { t } from '../i18n';
import { gsap, REDUZ, useGSAP } from '../lib/gsap';
import { Icon } from './Icon';

export const etapas = (): { t: string; d: string; itens: string[]; i: string }[] => [
  { i: 'wa', t: t('Conversa pelo WhatsApp'), d: t('Você conta quantos imóveis tem, em quais canais anuncia e quem ajuda na rotina.'), itens: [t('Lista dos imóveis'), t('Canais de cada imóvel'), t('Quem precisa de acesso')] },
  { i: 'cal', t: t('Configuração com você'), d: t('Cadastramos os imóveis, ligamos cada anúncio e montamos os links de saída para cada canal.'), itens: [t('Links de calendário ou conexão por API'), t('Links de saída por canal'), t('Seu acesso criado')] },
  { i: 'check', t: t('Teste dos bloqueios'), d: t('Primeira leitura, conferência das reservas com cada canal e teste de bloqueio de ponta a ponta.'), itens: [t('Reservas conferidas por imóvel'), t('Links importados nos canais'), t('Bloqueio testado em cada canal')] },
  { i: 'users', t: t('Pronto para usar'), d: t('Você recebe o acesso, convida quem ajuda e aprende o básico em uma chamada curta. Depois, suporte combinado.'), itens: [t('Convites de quem ajuda'), t('Explicação de uso'), t('Suporte pelo WhatsApp')] },
];

export function Etapas() {
  const ref = useRef<HTMLOListElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    const tl = gsap.timeline({ scrollTrigger: { trigger: ref.current, start: 'top 80%', once: true } });
    tl.from(q('.etapa__linha'), { scaleX: 0, transformOrigin: 'left center', duration: 1, ease: 'power3.inOut', stagger: 0.2 })
      .from(q('.etapa__ic'), { scale: 0, rotate: -40, duration: 0.6, ease: 'back.out(2.4)', stagger: 0.2 }, 0.2)
      .from(q('.etapa__n, .etapa h3, .etapa p'), { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.06 }, 0.35);
  }, { scope: ref });
  return (
    <ol className="etapas" ref={ref}>
      {etapas().map((e, i) => (
        <li key={e.t} className="etapa">
          <span className="etapa__linha" aria-hidden="true" />
          <span className="etapa__ic" aria-hidden="true"><Icon n={e.i} /></span>
          <span className="etapa__n">{t('Passo {n}', { n: i + 1 })}</span>
          <h3>{e.t}</h3>
          <p>{e.d}</p>
        </li>
      ))}
    </ol>
  );
}

/** Linha do tempo vertical: a linha enche conforme a rolagem e cada passo acende ao ser alcançado. */
export function LinhaTempo() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    gsap.fromTo(q('.lt__fill'), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 60%', end: 'bottom 60%', scrub: 0.4 } });
    q('.lt__i').forEach((li: Element) => {
      gsap.timeline({ scrollTrigger: { trigger: li, start: 'top 75%', once: true } })
        .to(li, { '--on': 1, duration: 0.4 })
        .from(li.querySelectorAll('.lt__card > *'), { y: 30, autoAlpha: 0, duration: 0.7, stagger: 0.06 }, 0);
    });
  }, { scope: ref });
  return (
    <div className="lt" ref={ref}>
      <span className="lt__linha" aria-hidden="true"><span className="lt__fill" /></span>
      <ol className="lt__lista">
        {etapas().map((e, i) => (
          <li key={e.t} className="lt__i" style={{ ['--on' as string]: 0 }}>
            <span className="lt__ponto" aria-hidden="true"><Icon n={e.i} /></span>
            <div className="lt__card" data-luz>
              <span className="lt__n">{t('Passo {n}', { n: i + 1 })}</span>
              <h3>{e.t}</h3>
              <p>{e.d}</p>
              <ul>{e.itens.map((x) => <li key={x}><Icon n="check" />{x}</li>)}</ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
