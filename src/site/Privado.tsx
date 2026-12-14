/* Faixa escura "sistema particular": texto que acende com a rolagem + o que é só seu. Comparação sem rolagem lateral. */
import { t } from '../i18n';
import { Icon } from './Icon';
import { href, Wa } from './ui';

const seu = (): [string, string, string][] => [
  ['lock', t('Sem cadastro aberto'), t('Ninguém cria conta sozinho. Só entra quem você convidar, com o acesso que você escolher.')],
  ['eyeOff', t('Seus dados não se misturam'), t('Seus imóveis, reservas e hóspedes ficam numa base só sua, separada de qualquer outra pessoa.')],
  ['shield', t('Links e chaves protegidos'), t('Os links de calendário e as chaves dos canais ficam criptografados e podem ser trocados quando quiser.')],
  ['users', t('Do seu jeito'), t('Os imóveis, os canais e quem ajuda você são configurados com você. Nada de telas que você não usa.')],
  ['sync', t('Cresce com a carteira'), t('Comprou ou assumiu mais um imóvel? Ele entra no mesmo calendário, com os anúncios dele.')],
  ['key', t('Suas contas continuam suas'), t('Suas contas no Airbnb, no Booking.com e nos outros canais seguem no seu nome, como sempre.')],
];

const compara = (): [string, string, string][] => [
  [t('Quem está na base'), t('Só você e quem você convidar'), t('Milhares de usuários, separados por conta')],
  [t('Telas e configuração'), t('Ajustadas aos seus imóveis'), t('Iguais para todo mundo, com o que você não usa')],
  [t('Cadastro'), t('Fechado, só por convite'), t('Aberto, por plano')],
  [t('Como se paga'), t('Combinado com você antes de começar'), t('Mensalidade, em geral por imóvel')],
  [t('Se um dia parar'), t('Seus dados são entregues a você'), t('Depende da exportação oferecida')],
];

export function Privado({ resumo }: { resumo?: boolean }) {
  return (
    <section className="escuro" aria-labelledby="priv-t">
      <div className="wrap">
        <h2 id="priv-t" className="h2 escuro__t">{t('Um sistema particular. Só seu.')}</h2>
        <p className="escuro__fill" data-fill>
          {t('O KOVARO não é um aplicativo aberto para qualquer pessoa. É um sistema fechado, montado para os seus imóveis, onde só entra você e quem você chamar para ajudar. Sem anúncio, sem cadastro aberto, sem seus dados misturados com os de ninguém.')}
        </p>
        <dl className="seu">
          {seu().map(([i, ti, d]) => <div className="seu__i" key={ti} data-luz><dt><span className="seu__ic"><Icon n={i} /></span>{ti}</dt><dd>{d}</dd></div>)}
        </dl>
        {resumo ? (
          <div className="acts acts--escuro">
            <a className="btn btn--paper" href={href('sistema-proprio/')}><span className="btn__in">{t('Como funciona o sistema particular')}</span></a>
            <Wa origem="Sistema particular home" tone="ghost" msg={t('Quero entender como funciona o KOVARO como sistema particular.')}>{t('Tirar uma dúvida')}</Wa>
          </div>
        ) : (
          <div className="compara" role="table" aria-label={t('KOVARO comparado a um aplicativo aberto por assinatura')}>
            <div className="compara__cab" role="row">
              <span role="columnheader"><span className="sr">{t('Item')}</span></span>
              <span role="columnheader" className="compara__nos"><Icon n="lock" />{t('KOVARO, sistema particular')}</span>
              <span role="columnheader">{t('Aplicativo aberto por assinatura')}</span>
            </div>
            {compara().map(([a, b, c]) => (
              <div className="compara__lin" role="row" key={a}>
                <span role="rowheader">{a}</span>
                <span role="cell" className="compara__nos"><Icon n="check" />{b}</span>
                <span role="cell" className="compara__eles"><Icon n="minus" />{c}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
