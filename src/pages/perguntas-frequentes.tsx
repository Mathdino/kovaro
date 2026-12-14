import { t } from '../i18n';
import { perguntas } from '../site/dados';
import { montar, nomePagina } from '../site/Layout';
import { Fecho, PageHead, Perguntas } from '../site/ui';

montar(() => {
  // FAQPage (schema) no idioma ativo
  const lista = perguntas();
  const s = document.createElement('script'); s.type = 'application/ld+json';
  s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: lista.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  document.head.appendChild(s);
  return (
    <>
      <PageHead titulo={nomePagina('perguntas-frequentes/')} lede={t('O que mais perguntam sobre o KOVARO, os canais e o sistema particular. Busque pelo assunto ou pela palavra.')} />
      <section className="sec wrap sec--topo0 faqp" aria-label={t('Perguntas')}>
        <Perguntas itens={lista} busca />
      </section>
      <Fecho origem="Perguntas frequentes" titulo={t('Não achou a sua?')} texto={t('Mande a sua pergunta pelo WhatsApp. Se ela aparecer bastante, entra nesta página.')} />
    </>
  );
});
