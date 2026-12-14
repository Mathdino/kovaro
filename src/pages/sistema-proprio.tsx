import { t } from '../i18n';
import type { Pergunta } from '../site/dados';
import { montar, nomePagina } from '../site/Layout';
import { Privado } from '../site/Privado';
import { Fecho, PageHead, Perguntas, Wa } from '../site/ui';

const entrega = () => [
  t('Seus imóveis cadastrados, com os anúncios de cada canal'),
  t('Canais conectados e lendo as reservas'),
  t('Calendário e reservas juntos, com situação clara'),
  t('Links de saída importados e testados em cada canal'),
  t('Conflitos e atrasos visíveis, com hora da última leitura'),
  t('Acesso de quem ajuda você, cada um com o que pode ver'),
  t('Cópia de segurança automática dos seus dados'),
  t('Explicação de uso e suporte pelo WhatsApp'),
];

const perg = (): Pergunta[] => [
  [t('Por que não é um aplicativo aberto?'), t('Porque quem tem poucos imóveis não precisa de um sistema cheio de telas de empresa. O KOVARO é montado para os seus imóveis e canais, e só você e quem você convidar entram.'), ''],
  [t('Preciso ter empresa ou CNPJ?'), t('Não. O KOVARO foi feito para pessoa física que aluga os próprios imóveis por temporada.'), ''],
  [t('Preciso entender de tecnologia?'), t('Não. A configuração é feita com você, e o uso do dia a dia é abrir o calendário, olhar os avisos e lançar bloqueios quando precisar.'), ''],
  [t('Como funciona o pagamento?'), t('É combinado com você antes de começar, conforme quantos imóveis e canais entram. Não tem tabela no site porque cada agenda é diferente.'), ''],
  [t('E se eu vender um imóvel ou comprar outro?'), t('Você avisa e o imóvel sai ou entra no calendário, com os anúncios dele. O histórico dos outros continua igual.'), ''],
];

montar(() => (
  <>
    <PageHead titulo={nomePagina('sistema-proprio/')} lede={t('O KOVARO é um sistema fechado, montado para os seus imóveis. Não tem cadastro aberto, não tem anúncio e só entra quem você convidar.')}>
      <Wa origem="Topo Sistema particular" msg={t('Quero entender como funciona o KOVARO como sistema particular.')}>{t('Conversar sobre os meus imóveis')}</Wa>
    </PageHead>

    <Privado />

    <section className="sec wrap duas" aria-labelledby="ent-t">
      <div>
        <h2 id="ent-t" className="h2">{t('O que você recebe.')}</h2>
        <p className="lede">{t('Só consideramos pronto quando cada item abaixo foi conferido com você.')}</p>
      </div>
      <ul className="checklist">{entrega().map((x) => <li key={x}>{x}</li>)}</ul>
    </section>

    <section className="sec sec--canvas" aria-labelledby="sp-faq-t">
      <div className="wrap duv">
        <div className="duv__cab"><h2 id="sp-faq-t" className="h2">{t('Dúvidas sobre o sistema particular.')}</h2></div>
        <Perguntas itens={perg()} />
      </div>
    </section>

    <Fecho origem="Sistema particular" titulo={t('Vamos montar o seu calendário?')} texto={t('Conte quantos imóveis você tem, em quais canais e quem ajuda você. Voltamos com como ficaria e como seria o combinado.')} />
  </>
));
