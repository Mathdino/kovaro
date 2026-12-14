import { t } from '../i18n';
import { Bento } from '../site/home/Bento';
import { montar, nomePagina } from '../site/Layout';
import { Legenda, Mapa } from '../site/Mapa';
import { Tour } from '../site/Paineis';
import { Fecho, PageHead, Wa } from '../site/ui';

const recursos = (): { g: string; itens: [string, string, boolean?][] }[] => [
  { g: t('Calendário e reservas'), itens: [
    [t('Calendário de todos os imóveis'), t('Imóveis nas linhas, noites nas colunas, com o canal escrito em cada reserva. No celular vira lista por dia.')],
    [t('Lista de reservas'), t('Todas as reservas com canal, período e situação, com filtros por canal, imóvel e data.')],
    [t('Bloqueios e reservas diretas'), t('Feche datas para uso próprio, manutenção ou quem fechou com você pelo WhatsApp. As datas fecham nos canais.')],
  ] },
  { g: t('Canais'), itens: [
    [t('Leitura a cada 15 minutos'), t('O sistema lê o calendário de cada anúncio, com tratamento de falhas, alterações e cancelamentos.')],
    [t('Link de saída por canal'), t('Cada canal recebe o próprio link com as datas ocupadas, protegido por um código que pode ser trocado.')],
    [t('Conexão por API'), t('Para mais canais, valores e reservas mais detalhadas, o imóvel pode ser conectado por API.')],
  ] },
  { g: t('Avisos'), itens: [
    [t('Conflito de reservas'), t('Duas reservas na mesma noite abrem um aviso com as duas lado a lado.')],
    [t('Canal atrasado'), t('Se um calendário para de responder ou volta vazio, o anúncio fica marcado.')],
    [t('Avisos por e-mail'), t('Conflitos e falhas também podem chegar no seu e-mail.'), true],
  ] },
  { g: t('Sob medida'), itens: [
    [t('Financeiro simples'), t('Quanto cada imóvel rendeu no mês, com valores lançados à mão ou vindos da conexão por API.'), true],
    [t('Ficha do hóspede'), t('O mínimo necessário de cada hóspede, dentro da LGPD.'), true],
    [t('Tarefas da rotina'), t('Faxina, entrega de chaves e observações por imóvel.'), true],
  ] },
];

montar(() => (
  <>
    <PageHead titulo={nomePagina('sistema/')} lede={t('Um calendário para todos os seus imóveis, os avisos que importam e acesso para quem ajuda você. Role para ver cada tela.')}>
      <Wa origem="Topo O sistema" msg={t('Quero ver o KOVARO funcionando.')}>{t('Ver funcionando')}</Wa>
    </PageHead>

    <section className="wrap sec--mapa" aria-label={t('Calendário de ocupação')}>
      <Mapa />
      <Legenda />
    </section>

    <section className="sec" aria-labelledby="tour-t">
      <div className="wrap">
        <div className="cab"><h2 id="tour-t" className="h2">{t('As telas do dia a dia.')}</h2><p className="lede">{t('São as mesmas telas que você vai usar. Os dados aqui são de exemplo.')}</p></div>
        <Tour />
      </div>
    </section>

    <Bento />

    <section className="sec sec--canvas" aria-labelledby="rec-t">
      <div className="wrap">
        <div className="cab"><h2 id="rec-t" className="h2">{t('Tudo o que vem no sistema.')}</h2><p className="lede">{t('Os marcados como “sob medida” entram quando a sua rotina pedir.')}</p></div>
        <div className="recursos">
          {recursos().map((g) => (
            <div className="recursos__g" key={g.g} data-luz>
              <h3>{g.g}</h3>
              <dl>{g.itens.map(([ti, d, opc]) => <div key={ti}><dt>{ti}{opc && <span className="tag tag--neutro">{t('sob medida')}</span>}</dt><dd>{d}</dd></div>)}</dl>
            </div>
          ))}
        </div>
      </div>
    </section>

    <Fecho origem="O sistema" titulo={t('Quer ver com os seus imóveis?')} texto={t('Mande pelo WhatsApp quantos imóveis e quais canais você usa. Mostramos o KOVARO com uma agenda parecida com a sua.')} />
  </>
));
