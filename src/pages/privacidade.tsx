import { CONFIG } from '../config';
import { t } from '../i18n';
import { montar, nomePagina } from '../site/Layout';
import { PageHead } from '../site/ui';

montar(() => (
  <>
    <PageHead titulo={nomePagina('privacidade/')} lede={t('Como este site trata os dados de quem o visita. O tratamento de dados dentro do sistema KOVARO é combinado com cada cliente.')} />
    <section className="sec wrap sec--topo0 prosa prosa--doc">
      <h2>{t('Dados coletados neste site')}</h2>
      <p>{t('Os formulários do site pedem nome, WhatsApp e, se você quiser, quantos imóveis tem e onde anuncia. Esses dados chegam por e-mail à equipe KOVARO e são usados só para responder e dar andamento à conversa.')}</p>
      <p>{t('Registramos, de forma anônima, cliques nos botões de contato e páginas visitadas, para saber quais conteúdos ajudam mais. Quando ativado, isso é feito pelo Google Tag Manager e pelo Google Analytics.')}</p>
      <h2>{t('Cookies e preferências')}</h2>
      <p>{t('O site guarda no seu navegador o idioma e o tema (claro ou escuro) que você escolheu. Pode usar também cookies de medição de audiência, que você pode bloquear nas configurações do navegador.')}</p>
      <h2>{t('Compartilhamento')}</h2>
      <p>{t('Não vendemos nem compartilhamos dados pessoais com terceiros para fins de publicidade. Fornecedores de medição e de mensagens recebem só o necessário para funcionar.')}</p>
      <h2>{t('Seus direitos')}</h2>
      <p>{t('Conforme a LGPD, você pode pedir acesso, correção ou exclusão dos seus dados escrevendo para')} <a href={'mailto:' + CONFIG.email}>{CONFIG.email}</a>.</p>
      <h2>{t('Atualizações')}</h2>
      <p>{t('Esta política pode mudar. A versão em vigor é sempre a publicada nesta página.')}</p>
    </section>
  </>
));
