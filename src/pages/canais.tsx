import { useLayoutEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import { Flip, gsap, REDUZ } from '../lib/gsap';
import { canais, type Conexao } from '../site/dados';
import { Faixa } from '../site/home/Faixa';
import { Icon } from '../site/Icon';
import { montar, nomePagina } from '../site/Layout';
import { Rede } from '../site/Rede';
import { Fecho, PageHead, Wa } from '../site/ui';

const Cel = ({ v }: { v: Conexao }) => v === 'nao'
  ? <span className="cx cx--nao"><Icon n="minus" /><span>{t('Não')}</span></span>
  : <span className="cx cx--sim"><Icon n="check" /><span>{t('Sim')}</span></span>;

type Filtro = 'todos' | 'ical' | 'api';

/** Cartões de canais filtráveis: a troca de filtro reorganiza os cartões com Flip. */
function Canais() {
  const [f, setF] = useState<Filtro>('todos');
  const grade = useRef<HTMLUListElement>(null);
  const estado = useRef<Flip.FlipState | null>(null);
  const filtros: [Filtro, string][] = [['todos', t('Todos')], ['ical', t('Por link de calendário')], ['api', t('Por API')]];
  const lista = canais().filter((c) => f === 'todos' || (f === 'ical' ? c.ical === 'sim' : c.api === 'sim'));
  useLayoutEffect(() => {
    if (!estado.current || REDUZ) { return; }
    Flip.from(estado.current, { duration: 0.7, ease: 'expo.inOut', stagger: 0.03, absolute: true,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.85 }, { autoAlpha: 1, scale: 1, duration: 0.5, stagger: 0.04 }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.85, duration: 0.3 }) });
    estado.current = null;
  }, [f]);
  const muda = (v: Filtro) => { if (grade.current) { estado.current = Flip.getState(grade.current.children); } setF(v); };
  return (
    <>
      <div className="filtros" role="group" aria-label={t('Filtrar canais')}>
        {filtros.map(([v, ti]) => <button key={v} type="button" className="pill" aria-pressed={f === v} onClick={() => muda(v)}>{ti}</button>)}
        <span className="filtros__n" aria-live="polite">{t('{n} opções', { n: lista.length })}</span>
      </div>
      <ul className="cartoes-canais" ref={grade}>
        {lista.map((c) => (
          <li key={c.nome} data-flip-id={c.nome} className="cc" data-luz>
            <h3>{c.nome}</h3>
            <div className="cc__cx"><span><small>{t('Link de calendário')}</small><Cel v={c.ical} /></span><span><small>API</small><Cel v={c.api} /></span></div>
            <p>{c.nota}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

montar(() => (
  <>
    <PageHead titulo={nomePagina('canais/')} lede={t('O KOVARO lê as reservas de cada canal e devolve as datas ocupadas para os outros. Veja quais canais conectam e como.')} />

    <section className="wrap sec--rede" aria-label={t('Fluxo entre os canais e o KOVARO')}><Rede /></section>
    <Faixa />

    <section className="sec" aria-labelledby="lista-t">
      <div className="wrap">
        <div className="cab">
          <h2 id="lista-t" className="h2">{t('Canal por canal.')}</h2>
          <p className="lede">{t('Alguns canais se conectam por link de calendário; outros, por uma API de conectividade, que traz reservas mais completas. Filtre pelo tipo de conexão.')}</p>
        </div>
        <Canais />
        <p className="nota">{t('A conexão de cada canal depende do tipo de anúncio. Confirmamos canal por canal na implantação.')} <Wa origem="Canais canal fora da lista" tone="ghost" className="btn--inline" msg={t('Uso um canal que não está na lista do site e quero saber se o KOVARO conecta.')}>{t('Seu canal não está aqui? Pergunte')}</Wa></p>
      </div>
    </section>

    <section className="sec sec--canvas" aria-labelledby="fluxo-t">
      <div className="wrap duas">
        <div><h2 id="fluxo-t" className="h2">{t('Como um bloqueio viaja entre os canais.')}</h2></div>
        <ol className="passos">
          <li><b>{t('Uma reserva entra no Booking.com.')}</b> {t('Ela aparece no calendário do anúncio.')}</li>
          <li><b>{t('O KOVARO lê o canal')}</b> {t('na próxima leitura e marca as noites no calendário do imóvel.')}</li>
          <li><b>{t('O Airbnb passa a ver essas noites')}</b> {t('como ocupadas no link de saída do KOVARO.')}</li>
          <li><b>{t('O Airbnb fecha as datas')}</b> {t('no próprio intervalo de importação. Até lá, o KOVARO mostra a última leitura e avisa se surgir conflito.')}</li>
        </ol>
      </div>
    </section>

    <Fecho origem="Canais" titulo={t('Em quais canais você anuncia?')} texto={t('Conte pelo WhatsApp. Dizemos como cada imóvel se conecta.')} />
  </>
));
