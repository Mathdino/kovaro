/*
 * "Caos → ordem" (fixado na tela no desktop): calendários de cada canal, planilha, WhatsApp e lembretes
 * flutuam soltos; uma reserva duplicada acende; no último passo tudo é puxado para o centro
 * e vira um único calendário do KOVARO. No celular vira uma sequência simples, sem fixar.
 */
import { useRef } from 'react';
import { gsap, MQ, REDUZ, useGSAP } from '../../lib/gsap';
import { t } from '../../i18n';
import { asset } from '../ui';

const passos = () => [
  { t: t('Um calendário por canal, em cada imóvel.'), p: t('Com 6 imóveis em 3 canais são 18 calendários para conferir. Somando a planilha, o WhatsApp e os lembretes, a agenda fica espalhada.') },
  { t: t('Um bloqueio esquecido vira duas reservas.'), p: t('A reserva entra no Booking.com, a noite continua aberta no Airbnb, e você só descobre quando o segundo hóspede manda mensagem.') },
  { t: t('Com o KOVARO, tudo cai em um lugar só.'), p: t('Cada reserva entra no calendário do imóvel certo e as datas fecham nos outros canais. Se algo se cruzar, você é avisado.') },
];

function MiniCal({ canal, cls, cheios, conflito }: { canal: string; cls: string; cheios: number[]; conflito?: number[] }) {
  return (
    <div className={'frag frag--cal ' + cls}>
      <p className="frag__t"><b>{canal}</b><small>Casa Ubatuba</small></p>
      <div className="frag__dias">
        {Array.from({ length: 28 }, (_, i) => <i key={i} className={(cheios.includes(i) ? 'cheio' : '') + (conflito?.includes(i) ? ' x' : '')} />)}
      </div>
    </div>
  );
}

export function Caos() {
  const PASSOS = passos();
  const ref = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    const mm = gsap.matchMedia();
    mm.add(MQ.desk, () => {
      const palco = q('.caos__palco')[0] as HTMLElement, frags = q('.frag') as HTMLElement[], passos = q('.caos__passo'), pontos = q('.caos__ponto'), card = q('.caos__kovaro')[0];
      gsap.set(passos.slice(1), { autoAlpha: 0, y: 40 });
      gsap.set(card, { autoAlpha: 0, scale: 0.55, rotate: -6 });
      const paraCentro = (el: HTMLElement) => ({ x: palco.offsetWidth / 2 - (el.offsetLeft + el.offsetWidth / 2), y: palco.offsetHeight / 2 - (el.offsetTop + el.offsetHeight / 2) });
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: ref.current, start: 'top top', end: '+=220%', pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true } });
      const soltos = frags.filter((f) => !f.classList.contains('frag--alerta'));
      gsap.set(q('.frag--alerta'), { autoAlpha: 0 });
      tl.fromTo(soltos, { y: (i) => 60 + (i % 3) * 30, rotate: (i) => (i % 2 ? -10 : 10), autoAlpha: 0.3 }, { y: (i) => (i % 2 ? -18 : 18), rotate: (i) => [-6, 4, -3, 5, -4, 7, -2][i % 7], autoAlpha: 1, stagger: 0.05, duration: 1 })
        .addLabel('p2')
        .to(passos[0], { autoAlpha: 0, y: -40, duration: 0.3 }, 'p2')
        .to(passos[1], { autoAlpha: 1, y: 0, duration: 0.3 }, 'p2+=0.15')
        .to(pontos[1], { '--on': 1, duration: 0.2 }, 'p2')
        .fromTo(q('.frag--alerta'), { scale: 0.6, autoAlpha: 0 }, { scale: 1.08, autoAlpha: 1, duration: 0.35, ease: 'back.out(3)' }, 'p2+=0.1')
        .to(q('.frag__dias .x'), { backgroundColor: '#b83232', duration: 0.2 }, 'p2+=0.15')
        .to(q('.frag--nota'), { rotate: 12, x: 14, duration: 0.15, yoyo: true, repeat: 3 }, 'p2+=0.2')
        .to({}, { duration: 0.5 })
        .addLabel('p3')
        .to(passos[1], { autoAlpha: 0, y: -40, duration: 0.3 }, 'p3')
        .to(passos[2], { autoAlpha: 1, y: 0, duration: 0.3 }, 'p3+=0.15')
        .to(pontos[2], { '--on': 1, duration: 0.2 }, 'p3')
        .to(frags, { x: (_i, el) => paraCentro(el).x, y: (_i, el) => paraCentro(el).y, rotate: 0, scale: 0.25, autoAlpha: 0, duration: 0.7, stagger: 0.04, ease: 'power2.in' }, 'p3')
        .to(card, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.6, ease: 'back.out(1.4)' }, 'p3+=0.55')
        .from(q('.caos__kovaro .kb'), { scaleX: 0, transformOrigin: 'left center', stagger: 0.03, duration: 0.4, ease: 'power3.out' }, 'p3+=0.8')
        .to({}, { duration: 0.4 });
    });
    // celular: só o passo 3 e o cartão do KOVARO; o cartão sobe e as reservas dele correm
    mm.add(MQ.movel, () => {
      const passo = q('.caos__passo:last-child')[0];
      gsap.from(passo.children, { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.08, scrollTrigger: { trigger: passo, start: 'top 85%', once: true } });
      gsap.timeline({ scrollTrigger: { trigger: q('.caos__kovaro')[0], start: 'top 88%', once: true } })
        .from(q('.caos__kovaro'), { y: 60, scale: 0.92, rotate: -3, autoAlpha: 0, duration: 1, ease: 'expo.out' })
        .from(q('.caos__kovaro .kb'), { scaleX: 0, transformOrigin: 'left center', stagger: 0.05, duration: 0.5, ease: 'power3.out' }, 0.4);
    });
  }, { scope: ref });

  return (
    <section className="caos" ref={ref} aria-labelledby="caos-t">
      <div className="wrap caos__in">
        <div className="caos__txt">
          <h2 id="caos-t" className="sr">{t('Antes e depois do KOVARO')}</h2>
          <div className="caos__passos">
            {PASSOS.map((p, i) => (
              <div className="caos__passo" key={p.t}>
                <span className="caos__n">0{i + 1}</span>
                <h3>{p.t}</h3>
                <p>{p.p}</p>
              </div>
            ))}
          </div>
          <div className="caos__pontos" aria-hidden="true">{PASSOS.map((p, i) => <span key={p.t} className="caos__ponto" style={{ ['--on' as string]: i ? 0 : 1 }} />)}</div>
        </div>
        <div className="caos__palco" aria-hidden="true">
          <MiniCal canal="Airbnb" cls="f1" cheios={[2, 3, 4, 5, 9, 10, 16, 17, 18, 19, 24]} conflito={[17, 18]} />
          <MiniCal canal="Booking.com" cls="f2" cheios={[0, 1, 7, 8, 17, 18, 19, 26, 27]} conflito={[17, 18]} />
          <MiniCal canal="Vrbo" cls="f3" cheios={[12, 13, 14, 21, 22]} />
          <div className="frag frag--plan f4">
            <p className="frag__t"><b>{t('reservas')}-2026.xlsx</b></p>
            <table><tbody>
              <tr><td>Loft</td><td>12/11</td><td>Airbnb</td></tr>
              <tr><td>Casa</td><td>16/11</td><td>Booking</td></tr>
              <tr><td>Studio</td><td>20/11</td><td>?</td></tr>
              <tr><td>Flat</td><td>21/11</td><td>Vrbo</td></tr>
            </tbody></table>
          </div>
          <div className="frag frag--wa f5"><small>WhatsApp</small><p>{t('Oi! A casa da praia tá livre de 16 a 19?')}</p></div>
          <div className="frag frag--nota f6"><p>{t('bloquear 17 e 18 no Booking!!')}</p></div>
          <div className="frag frag--alerta f7"><b>{t('Duas reservas na mesma noite')}</b><small>Casa Ubatuba</small></div>
          <div className="caos__kovaro">
            <img src={asset('imagens/logo-kovaro-branco.webp')} alt="" width={1426} height={256} />
            <div className="caos__mini">
              {[[0, 30, 'a'], [38, 25, 'b'], [70, 22, 'a'], [5, 40, 'b'], [52, 30, 'd'], [12, 22, 'v'], [44, 46, 'a'], [0, 18, 'd'], [26, 30, 'v'], [64, 30, 'b']].map(([l, w, c], i) => (
                <span key={i} className={'kb kb--' + c} style={{ left: `${l}%`, width: `${w}%`, top: `${Math.floor(i / 2.5) * 25}%` }} />
              ))}
            </div>
            <p><b>{t('1 calendário')}</b> {t('para 6 imóveis e todos os canais')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
