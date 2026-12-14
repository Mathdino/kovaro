import { useRef, useState } from 'react';
import { CONFIG } from '../config';
import { t } from '../i18n';
import { gsap, REDUZ, useGSAP } from '../lib/gsap';
import { waUrl } from '../lib/leads';
import { perguntas } from '../site/dados';
import { Formulario } from '../site/Formulario';
import { Icon } from '../site/Icon';
import { montar, nomePagina } from '../site/Layout';
import { href, PageHead, Perguntas } from '../site/ui';

/** Conversa ilustrativa no topo: digitando… e as mensagens chegam em sequência (repete enquanto visível). */
function Conversa() {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (REDUZ) { return; }
    const q = gsap.utils.selector(ref);
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 2.5, delay: 0.8 });
    q('.msg').forEach((m: Element, i: number) => {
      const lado = m.classList.contains('msg--eu') ? 1 : -1;
      tl.fromTo(q('.digitando')[0], { autoAlpha: 0, x: lado * 10 }, { autoAlpha: lado < 0 ? 1 : 0, x: 0, duration: 0.25 }, i ? '+=0.4' : 0)
        .to({}, { duration: lado < 0 ? 0.9 : 0.3 })
        .to(q('.digitando')[0], { autoAlpha: 0, duration: 0.15 })
        .fromTo(m, { autoAlpha: 0, y: 18, scale: 0.92, transformOrigin: lado > 0 ? '100% 100%' : '0% 100%' }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(1.8)' });
    });
    tl.to(q('.msg'), { autoAlpha: 0, y: -10, duration: 0.4, stagger: 0.05 }, '+=3');
  }, { scope: ref });
  return (
    <div className="conversa" ref={ref}>
      <div className="conversa__cab"><span className="conversa__av"><Icon n="wa" /></span><div><b>KOVARO</b><small>{t('online')}</small></div></div>
      <div className="conversa__corpo">
        <p className="msg msg--eu">{t('Oi! Tenho 5 imóveis no Airbnb e no Booking. Dá para juntar tudo?')}</p>
        <p className="msg">{t('Dá sim! Cada reserva cai no mesmo calendário e as datas fecham nos outros canais.')}</p>
        <p className="msg msg--eu">{t('E minha faxineira consegue ver as entradas?')}</p>
        <p className="msg">{t('Consegue, só consultando. Quer ver funcionando com os seus imóveis?')}</p>
        <p className="digitando" aria-hidden="true"><i /><i /><i /></p>
      </div>
    </div>
  );
}

function Contato() {
  const assuntos: [string, string][] = [
    ['cal', t('Quero conhecer o KOVARO')], ['lock', t('Como funciona o sistema particular')], ['sync', t('Dúvida sobre canais')], ['key', t('Já uso o KOVARO')],
  ];
  const [assunto, setAssunto] = useState(assuntos[0][1]);
  const caixa = useRef<HTMLDivElement>(null);
  const escolhe = (a: string) => {
    setAssunto(a);
    if (!REDUZ && caixa.current) { gsap.fromTo(caixa.current.querySelector('.form'), { y: 8, autoAlpha: 0.4 }, { y: 0, autoAlpha: 1, duration: 0.4 }); }
  };
  return (
    <section className="sec sec--topo0" aria-labelledby="form-t">
      <div className="wrap contato">
        <div className="contato__form" ref={caixa} data-luz>
          <h2 id="form-t" className="h3">{t('Mande sua mensagem')}</h2>
          <p className="contato__sub">{t('Escolha o assunto, preencha em 20 segundos e a conversa continua no WhatsApp.')}</p>
          <div className="assuntos" role="group" aria-label={t('Assunto')}>
            {assuntos.map(([i, a]) => (
              <button key={a} type="button" className="assunto" aria-pressed={assunto === a} onClick={() => escolhe(a)}>
                <Icon n={i} /><span>{a}</span>
              </button>
            ))}
          </div>
          <Formulario origem="Contato" evento="form_submit_contato" assunto={assunto} />
        </div>

        <aside className="contato__lado" aria-label={t('Outros canais')}>
          <a className="canal canal--wa" href={waUrl(t(CONFIG.msgWhatsapp))} target="_blank" rel="noopener" data-click-track={`WhatsApp - ${CONFIG.siteNome} - Contato número`}>
            <span className="canal__ic"><Icon n="wa" /></span>
            <span><small>WhatsApp</small><b>{CONFIG.whatsappExibido}</b></span>
            <Icon n="arrowUpRight" />
          </a>
          <a className="canal" href={'mailto:' + CONFIG.email} data-click-track={`E-mail - ${CONFIG.siteNome} - Contato`}>
            <span className="canal__ic"><Icon n="mail" /></span>
            <span><small>{t('E-mail')}</small><b>{CONFIG.email}</b></span>
            <Icon n="arrowUpRight" />
          </a>
          <a className="canal" href={href(CONFIG.loginPath)}>
            <span className="canal__ic"><Icon n="enter" /></span>
            <span><small>{t('Já usa o KOVARO?')}</small><b>{t('Entrar no sistema')}</b></span>
            <Icon n="arrowRight" />
          </a>
          <div className="caixa">
            <h3>{t('Para agilizar, conte na primeira mensagem')}</h3>
            <ul className="lista-v">
              {[t('Quantos imóveis você tem'), t('Em quais canais eles estão anunciados'), t('Se alguém ajuda você na rotina'), t('Se já usa outro sistema de reservas')].map((x) => <li key={x}><Icon n="check" />{x}</li>)}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}

montar(() => (
  <>
    <PageHead titulo={nomePagina('contato/')} lede={t('Atendemos pelo WhatsApp e por e-mail. Conte sobre seus imóveis e mostramos o KOVARO com uma agenda parecida com a sua.')} visual={<Conversa />} />
    <Contato />
    <section className="sec sec--canvas" aria-labelledby="duv-t">
      <div className="wrap duv">
        <div className="duv__cab">
          <h2 id="duv-t" className="h2">{t('Antes de chamar.')}</h2>
          <a className="link" href={href('perguntas-frequentes/')}>{t('Ver todas as perguntas')}</a>
        </div>
        <Perguntas itens={perguntas().slice(0, 4)} />
      </div>
    </section>
  </>
));
