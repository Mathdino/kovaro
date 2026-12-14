import { t } from '../i18n';
import { perguntas } from '../site/dados';
import { Etapas } from '../site/Etapas';
import { Bento } from '../site/home/Bento';
import { Calculadora } from '../site/home/Calculadora';
import { Caos } from '../site/home/Caos';
import { Faixa } from '../site/home/Faixa';
import { Hero } from '../site/home/Hero';
import { montar } from '../site/Layout';
import { Privado } from '../site/Privado';
import { Rede } from '../site/Rede';
import { Fecho, href, Perguntas } from '../site/ui';

montar(() => (
  <>
    <Hero />
    <Faixa />
    <Caos />

    <section className="sec sec--canvas canais" aria-labelledby="canais-t">
      <div className="wrap">
        <div className="cab">
          <h2 id="canais-t" className="h2">{t('Todos os canais chegam ao mesmo lugar.')}</h2>
          <p className="lede">{t('As reservas entram de cada canal, o KOVARO organiza por imóvel e devolve as datas ocupadas para os outros. Sem pedir a senha de nenhuma plataforma.')}</p>
        </div>
        <Rede />
        <a className="link" href={href('canais/')}>{t('Como cada canal se conecta')}</a>
      </div>
    </section>

    <Calculadora />
    <Bento />
    <Privado resumo />

    <section className="sec" aria-labelledby="etp-t">
      <div className="wrap">
        <div className="cab">
          <h2 id="etp-t" className="h2">{t('Do primeiro “oi” ao calendário rodando.')}</h2>
          <p className="lede">{t('Você não configura nada sozinho. A gente monta com você, imóvel por imóvel, até cada canal receber os bloqueios certos.')}</p>
        </div>
        <Etapas />
        <a className="link" href={href('implantacao/')}>{t('Como funciona a implantação')}</a>
      </div>
    </section>

    <section className="sec sec--canvas" aria-labelledby="duv-t">
      <div className="wrap duv">
        <div className="duv__cab">
          <h2 id="duv-t" className="h2">{t('Perguntas que sempre aparecem.')}</h2>
          <a className="link" href={href('perguntas-frequentes/')}>{t('Ver todas as perguntas')}</a>
        </div>
        <Perguntas itens={perguntas().slice(0, 6)} />
      </div>
    </section>

    <Fecho origem="Início" />
  </>
));
