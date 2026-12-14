import { t } from '../i18n';
import { LinhaTempo } from '../site/Etapas';
import { montar, nomePagina } from '../site/Layout';
import { Fecho, PageHead, Wa } from '../site/ui';

const precisa = (): [string, string][] => [
  [t('A lista dos seus imóveis'), t('O nome que você usa para cada um e a cidade. Endereço é opcional.')],
  [t('Acesso aos seus anúncios'), t('Para copiar o link de calendário de cada anúncio, ou para fazer a conexão por API quando for o caso.')],
  [t('Quem ajuda você'), t('Nome e e-mail de quem vai ter acesso, e o que cada pessoa pode fazer.')],
  [t('Meia hora para o teste'), t('Conferimos juntos se as datas estão fechando certo em cada canal.')],
];

montar(() => (
  <>
    <PageHead titulo={nomePagina('implantacao/')} lede={t('Você não configura nada sozinho. A gente monta com você, imóvel por imóvel, até cada canal receber os bloqueios certos.')}>
      <Wa origem="Topo Implantação" msg={t('Quero entender como seria começar a usar o KOVARO.')}>{t('Começar pela conversa')}</Wa>
    </PageHead>

    <section className="sec wrap sec--topo0" aria-label={t('Passos da implantação')}><LinhaTempo /></section>

    <section className="sec sec--canvas" aria-labelledby="prec-t">
      <div className="wrap duas">
        <div><h2 id="prec-t" className="h2">{t('O que pedimos de você.')}</h2><p className="lede">{t('Pouca coisa, e quase tudo na primeira conversa.')}</p></div>
        <dl className="pares">{precisa().map(([ti, d]) => <div key={ti}><dt>{ti}</dt><dd>{d}</dd></div>)}</dl>
      </div>
    </section>

    <section className="sec wrap duas" aria-labelledby="corte-t">
      <div><h2 id="corte-t" className="h2">{t('Trocar de conexão sem parar as reservas.')}</h2></div>
      <div className="prosa">
        <p>{t('Se um imóvel precisar passar do link de calendário para a conexão por API, a troca é feita um imóvel de cada vez. Primeiro testamos em um, conferimos as reservas e só então seguimos para os outros.')}</p>
        <p>{t('Durante a troca, as duas conexões nunca mexem na mesma disponibilidade ao mesmo tempo. Calendário, histórico e reservas continuam no mesmo lugar.')}</p>
      </div>
    </section>

    <Fecho origem="Implantação" titulo={t('Pronto para o primeiro passo?')} texto={t('Chame no WhatsApp com quantos imóveis e canais você tem. A conversa já é o passo 1.')} />
  </>
));
