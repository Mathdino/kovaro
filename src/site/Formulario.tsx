/*
 * Formulário curto → e-mail + WhatsApp. Usado no botão flutuante e na página de contato.
 * Ao enviar: valida, dispara o evento do GTM (form_submit_wf no flutuante, form_submit_contato no contato),
 * envia por e-mail (modo teste em localhost) e abre o WhatsApp com a mensagem montada.
 */
import { useId, useRef, useState, type FormEvent } from 'react';
import { CONFIG } from '../config';
import { t } from '../i18n';
import { gsap, REDUZ, useGSAP } from '../lib/gsap';
import { enviarEmail, evento, trackClick, waUrl } from '../lib/leads';
import { Icon } from './Icon';

const QTD = ['1–2', '3–5', '6–10', '10+'];
const CANAIS = ['Airbnb', 'Booking.com', 'Vrbo', 'Expedia', 'Agoda'];

const fone = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 13);
  if (d.length <= 2) { return d; }
  if (d.length <= 7) { return `(${d.slice(0, 2)}) ${d.slice(2)}`; }
  if (d.length <= 11) { return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`; }
  return '+' + d;
};

export function Formulario({ origem, evento: nomeEvento, assunto, compacto }: { origem: string; evento: string; assunto?: string; compacto?: boolean }) {
  const id = useId();
  const ref = useRef<HTMLFormElement>(null);
  const [nome, setNome] = useState('');
  const [tel, setTel] = useState('');
  const [qtd, setQtd] = useState('');
  const [canais, setCanais] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState<Record<string, boolean>>({});
  const [ok, setOk] = useState(false);

  useGSAP(() => {
    if (!ok || REDUZ) { return; }
    gsap.from(ref.current!.querySelectorAll('.form__ok > *'), { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.08 });
  }, { dependencies: [ok], scope: ref });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const er = { nome: nome.trim().length < 2, tel: tel.replace(/\D/g, '').length < 10 };
    setErro(er);
    if (er.nome || er.tel) {
      if (!REDUZ) { gsap.fromTo(ref.current!.querySelectorAll('.campo--erro'), { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' }); }
      ref.current!.querySelector<HTMLInputElement>(er.nome ? 'input[name=nome]' : 'input[name=tel]')?.focus();
      return;
    }
    const linhas = [
      t('Olá! Meu nome é {nome}.', { nome: nome.trim() }),
      qtd && t('Tenho {n} imóveis por temporada.', { n: qtd }),
      canais.length && t('Anuncio em: {c}.', { c: canais.join(', ') }),
      assunto && t('Assunto: {a}', { a: assunto }),
      msg.trim(),
    ].filter(Boolean).join('\n');
    const link = waUrl(linhas);
    evento(nomeEvento, { origem, imoveis: qtd, canais: canais.length });
    trackClick(`Formulário - ${CONFIG.siteNome} - ${origem}`, link);
    enviarEmail({ nome: nome.trim(), telefone: tel, imoveis: qtd, canais: canais.join(', '), mensagem: [assunto, msg.trim()].filter(Boolean).join(' | '), origem });
    window.open(link, '_blank', 'noopener');
    setOk(true);
  };

  if (ok) {
    return (
      <form className={'form' + (compacto ? ' form--compacto' : '')} ref={ref} onSubmit={(e) => e.preventDefault()}>
        <div className="form__ok" role="status">
          <span className="form__ok-ic"><Icon n="check" /></span>
          <b>{t('Pronto! A conversa abriu no WhatsApp.')}</b>
          <p>{t('Se a janela não abriu, toque no botão abaixo. Respondemos em horário comercial.')}</p>
          <a className="btn btn--wa" href={waUrl()} target="_blank" rel="noopener"><span className="btn__in"><Icon n="wa" />{t('Abrir o WhatsApp')}</span></a>
        </div>
      </form>
    );
  }

  return (
    <form className={'form' + (compacto ? ' form--compacto' : '')} ref={ref} onSubmit={enviar} noValidate>
      <div className="form__duas">
        <label className={'campo' + (erro.nome ? ' campo--erro' : '')}>
          <span>{t('Seu nome')}</span>
          <input name="nome" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" aria-invalid={!!erro.nome} aria-describedby={erro.nome ? id + 'en' : undefined} />
          {erro.nome && <small id={id + 'en'}>{t('Digite seu nome.')}</small>}
        </label>
        <label className={'campo' + (erro.tel ? ' campo--erro' : '')}>
          <span>{t('Seu WhatsApp')}</span>
          <input name="tel" value={tel} onChange={(e) => setTel(fone(e.target.value))} inputMode="tel" autoComplete="tel" placeholder="(11) 90000-0000" aria-invalid={!!erro.tel} aria-describedby={erro.tel ? id + 'et' : undefined} />
          {erro.tel && <small id={id + 'et'}>{t('Digite um número com DDD.')}</small>}
        </label>
      </div>
      <fieldset className="campo">
        <legend>{t('Quantos imóveis você tem?')}</legend>
        <div className="form__chips">{QTD.map((q) => <button key={q} type="button" className="pill" aria-pressed={qtd === q} onClick={() => setQtd(qtd === q ? '' : q)}>{q}</button>)}</div>
      </fieldset>
      <fieldset className="campo">
        <legend>{t('Onde você anuncia?')}</legend>
        <div className="form__chips">{CANAIS.map((c) => <button key={c} type="button" className="pill" aria-pressed={canais.includes(c)} onClick={() => setCanais((a) => (a.includes(c) ? a.filter((x) => x !== c) : [...a, c]))}>{c}</button>)}</div>
      </fieldset>
      {!compacto && (
        <label className="campo">
          <span>{t('Mensagem (opcional)')}</span>
          <textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t('Conte o que você precisa')} />
        </label>
      )}
      <button type="submit" className="btn btn--wa form__enviar"><span className="btn__in"><Icon n="wa" />{t('Continuar no WhatsApp')}</span></button>
    </form>
  );
}
