/*
 * Tour das telas (página O sistema): os textos rolam à esquerda e a tela fica presa à direita,
 * trocando conforme o texto ativo (troca com blur curto). No celular cada texto mostra a própria tela.
 */
import { useRef, useState, type ReactNode } from 'react';
import { gsap, REDUZ, ScrollTrigger, useGSAP } from '../lib/gsap';
import { t } from '../i18n';
import { Icon } from './Icon';

const Tag = ({ t, k }: { t: string; k: 'ok' | 'warn' | 'bad' | 'neutro' }) => <span className={'tag tag--' + k}>{k !== 'neutro' && <span className="tag__dot" aria-hidden="true" />}{t}</span>;

function Tabela({ cols, linhas }: { cols: string[]; linhas: ReactNode[][] }) {
  return (
    <table className="tb">
      <thead><tr>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{linhas.map((l, i) => <tr key={i}>{l.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export const modulos = (): { id: string; nome: string; resumo: string; tela: ReactNode }[] => [
  {
    id: t('inicio'), nome: t('Visão geral'), resumo: t('A primeira tela responde como estão seus imóveis hoje: ocupação do mês, quem entra e quem sai e qualquer canal que precise de atenção.'),
    tela: (
      <div>
        <dl className="kpis">
          <div><dt>{t('Imóveis')}</dt><dd data-conta="6">6</dd></div>
          <div><dt>{t('Ocupação no mês')}</dt><dd>78%</dd></div>
          <div><dt>{t('Check-ins hoje')}</dt><dd>3</dd></div>
          <div><dt>{t('Conflitos')}</dt><dd className="bad">1</dd></div>
        </dl>
        <Tabela cols={[t('Hoje'), t('Imóvel'), t('Canal')]} linhas={[[t('Check-in 15h'), 'Loft Pinheiros', 'Airbnb'], [t('Check-out 11h'), 'Flat Batel', 'Expedia'], [t('Check-in 14h'), 'Chalé Campos', 'Vrbo']]} />
      </div>
    ),
  },
  {
    id: t('reservas'), nome: t('Reservas'), resumo: t('Reservas de todos os canais numa lista só, com canal, período e situação. Filtre por imóvel, canal ou data sem abrir outro aplicativo.'),
    tela: <Tabela cols={[t('Imóvel'), t('Período'), t('Canal'), t('Situação')]} linhas={[
      ['Casa Ubatuba', t('14 a 18 nov'), 'Airbnb', <Tag t={t('Confirmada')} k="ok" />],
      ['Casa Ubatuba', t('16 a 19 nov'), 'Booking.com', <Tag t={t('Conflito')} k="bad" />],
      ['Studio Savassi', t('20 a 22 nov'), 'Booking.com', <Tag t={t('Confirmada')} k="ok" />],
      ['Apto Vista Mar', t('21 a 27 nov'), 'Expedia', <Tag t={t('Confirmada')} k="ok" />],
      ['Loft Pinheiros', t('23 a 25 nov'), t('Reserva direta'), <Tag t={t('Bloqueada')} k="neutro" />],
    ]} />,
  },
  {
    id: t('conflitos'), nome: t('Conflitos'), resumo: t('Quando duas reservas caem na mesma noite, o KOVARO abre um aviso com as duas lado a lado, para você decidir e falar com o canal.'),
    tela: (
      <div>
        <p className="alerta"><Icon n="alert" /><span><b>{t('Conflito na Casa Ubatuba')}</b> {t('2 noites, 16 e 17 nov')}</span></p>
        <div className="conf__lados">
          <div><small>Airbnb</small><b>{t('14 a 18 nov')}</b><span>{t('Lida às 09:12')}</span></div>
          <div><small>Booking.com</small><b>{t('16 a 19 nov')}</b><span>{t('Lida às 09:27')}</span></div>
        </div>
        <p className="conf__nota">{t('Reservas feitas nos canais são alteradas no próprio canal. O aviso fica aberto até a sobreposição sumir.')}</p>
      </div>
    ),
  },
  {
    id: t('canais'), nome: t('Canais'), resumo: t('Cada anúncio mostra quando foi a última leitura e se o canal respondeu. Atrasos aparecem antes de virarem problema.'),
    tela: <Tabela cols={[t('Anúncio'), t('Canal'), t('Última leitura'), t('Estado')]} linhas={[
      ['Loft Pinheiros', 'Airbnb', t('há 6 min'), <Tag t={t('Em dia')} k="ok" />],
      ['Loft Pinheiros', 'Booking.com', t('há 9 min'), <Tag t={t('Em dia')} k="ok" />],
      ['Chalé Campos', 'Vrbo', t('há 3 h'), <Tag t={t('Atrasado')} k="warn" />],
      ['Flat Batel', 'Expedia', t('há 4 min'), <Tag t={t('Em dia')} k="ok" />],
    ]} />,
  },
  {
    id: t('pessoas'), nome: t('Quem ajuda você'), resumo: t('Você convida por e-mail e escolhe o que cada pessoa pode fazer. Ninguém entra sem convite.'),
    tela: <Tabela cols={[t('Pessoa'), t('Pode'), t('Situação')]} linhas={[
      [t('Mariana (você)'), t('Tudo'), <Tag t={t('Ativa')} k="ok" />],
      [t('Rafael, co-anfitrião'), t('Agenda e reservas'), <Tag t={t('Ativo')} k="ok" />],
      [t('Dona Cida, faxina'), t('Só consultar'), <Tag t={t('Ativa')} k="ok" />],
      [t('Lucas, filho'), t('Só consultar'), <Tag t={t('Convite enviado')} k="neutro" />],
    ]} />,
  },
];

function Tela({ m }: { m: ReturnType<typeof modulos>[number] }) {
  return (
    <div className="tela">
      <div className="tela__bar"><span className="tela__dots" aria-hidden="true"><i /><i /><i /></span><span>KOVARO</span><span className="tela__aba">{m.nome}</span></div>
      <div className="tela__corpo"><p className="tela__t">{m.nome}</p>{m.tela}</div>
    </div>
  );
}

export function Tour() {
  const MODULOS = modulos();
  const [ativo, setAtivo] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const itens = gsap.utils.toArray<HTMLElement>('.tour__item', ref.current);
    itens.forEach((el, i) => ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && setAtivo(i) }));
  }, { scope: ref });
  useGSAP(() => {
    if (REDUZ || !tela.current) { return; }
    gsap.fromTo(tela.current, { autoAlpha: 0.3, filter: 'blur(6px)', y: 12, scale: 0.98 }, { autoAlpha: 1, filter: 'blur(0px)', y: 0, scale: 1, duration: 0.45, ease: 'power3.out', clearProps: 'filter' });
  }, { dependencies: [ativo] });

  return (
    <div className="tour" ref={ref}>
      <ol className="tour__lista">
        {MODULOS.map((m, i) => (
          <li key={m.id} className={'tour__item' + (i === ativo ? ' on' : '')}>
            <span className="tour__n">0{i + 1}</span>
            <h3>{m.nome}</h3>
            <p>{m.resumo}</p>
            <div className="tour__tela-movel"><Tela m={m} /></div>
          </li>
        ))}
      </ol>
      <div className="tour__fixa" aria-live="polite">
        <div ref={tela}><Tela m={MODULOS[ativo]} /></div>
        <div className="tour__pontos" aria-hidden="true">{MODULOS.map((m, i) => <span key={m.id} className={i === ativo ? 'on' : ''} />)}</div>
        <p className="nota">{t('Tela ilustrativa, com dados fictícios.')}</p>
      </div>
    </div>
  );
}
