import { t } from '../i18n';

export type Conexao = 'sim' | 'nao';
export type Canal = { nome: string; ical: Conexao; api: Conexao; nota: string };

/**
 * Canais suportados. "ical" = conexão por link de calendário; "api" = conexão por API (provedor de conectividade).
 * O nome do provedor da API não aparece no site, a pedido do cliente.
 * A disponibilidade de cada conexão depende do canal e do tipo de anúncio: confirmar na implantação.
 */
export const canais = (): Canal[] => [
  { nome: 'Airbnb', ical: 'sim', api: 'sim', nota: t('Reservas e bloqueios entram no calendário de cada imóvel. O Airbnb atualiza calendários importados em intervalos de algumas horas.') },
  { nome: 'Booking.com', ical: 'sim', api: 'sim', nota: t('Link de calendário disponível para casas e apartamentos. Para quartos e pousadas, a conexão é feita por API.') },
  { nome: 'Vrbo', ical: 'sim', api: 'sim', nota: t('Importação e exportação de calendário pelo painel do anúncio.') },
  { nome: 'Expedia', ical: 'nao', api: 'sim', nota: t('Conexão por API, com reservas e disponibilidade.') },
  { nome: 'Agoda', ical: 'nao', api: 'sim', nota: t('Conexão por API, conforme o tipo de imóvel cadastrado.') },
  { nome: 'Google Hotel', ical: 'nao', api: 'sim', nota: t('Exibição de disponibilidade e links de reserva por API.') },
  { nome: 'Hostelworld', ical: 'nao', api: 'sim', nota: t('Para quem aluga quartos ou camas.') },
  { nome: t('Outros canais com iCal'), ical: 'sim', api: 'nao', nota: t('Qualquer plataforma que importe e exporte calendário no padrão iCal (.ics).') },
  { nome: t('Reservas diretas'), ical: 'nao', api: 'nao', nota: t('Quem fecha com você pelo WhatsApp ou indicação entra no KOVARO como reserva ou bloqueio, e as datas fecham nos canais.') },
];

export const canaisNomes = () => ['Airbnb', 'Booking.com', 'Vrbo', 'Expedia', 'Agoda', 'Google Hotel', 'Hostelworld', t('Reserva direta')];

/** [pergunta, resposta, assunto, link opcional: [slug, rótulo]] */
export type Pergunta = [string, string, string, [string, string]?];

export const perguntas = (): Pergunta[] => [
  [t('Para quem é o KOVARO?'), t('Para quem tem vários imóveis de temporada em nome próprio e anuncia em mais de um canal. Ele foi pensado para quem cuida da agenda sozinho ou com ajuda de poucas pessoas, sem estrutura de empresa.'), t('Sistema')],
  [t('O que quer dizer sistema particular?'), t('Que o sistema é só seu. Não existe cadastro aberto, não aparece anúncio e seus dados não ficam misturados com os de outras pessoas. Só entra você e quem você convidar.'), t('Sistema')],
  [t('Preciso ter empresa ou CNPJ?'), t('Não. O KOVARO foi feito para pessoa física que aluga os próprios imóveis por temporada.'), t('Sistema')],
  [t('Quantos imóveis cabem?'), t('O sistema é ajustado para a sua carteira. Funciona bem de 2 imóveis a algumas dezenas, e cresce junto quando você compra ou assume mais um.'), t('Sistema')],
  [t('Quais canais posso conectar?'), t('Airbnb, Booking.com e Vrbo por link de calendário. Por API, também Expedia, Agoda, Google Hotel, Hostelworld e outros.'), t('Canais'), ['canais/', t('Ver a lista completa')]],
  [t('O bloqueio de datas é instantâneo?'), t('Pelo link de calendário (iCal), não. A leitura é periódica e cada canal tem o próprio intervalo para importar o calendário. Por isso o KOVARO mostra a hora da última leitura de cada anúncio e avisa quando há atraso ou conflito. Pela conexão por API a troca de informações é mais rápida.'), t('Canais')],
  [t('Preciso informar a senha do Airbnb ou do Booking.com?'), t('Não. Na conexão por calendário você só copia os links de calendário dos anúncios. Na conexão por API, o acesso usa chaves com permissões limitadas, guardadas criptografadas.'), t('Canais')],
  [t('Consigo lançar quem fecha comigo direto?'), t('Sim. Reservas fechadas pelo WhatsApp ou por indicação entram no KOVARO como reserva direta, e as datas passam a aparecer ocupadas nos canais.'), t('Canais')],
  [t('Posso dar acesso para quem me ajuda?'), t('Sim. Você convida por e-mail e escolhe o que cada pessoa pode fazer: um co-anfitrião pode mexer na agenda; a faxina ou alguém da família só consulta quem entra e quem sai.'), t('Uso')],
  [t('Funciona no celular?'), t('Sim. No celular o calendário vira uma lista por dia, com check-ins, check-outs e avisos de conflito no topo.'), t('Uso')],
  [t('O KOVARO mostra valores e dados dos hóspedes?'), t('Pelo link de calendário os canais não enviam valores nem dados completos de hóspedes, então você pode lançar à mão. Pela conexão por API, valores e hóspedes chegam conforme as permissões da conta.'), t('Uso')],
  [t('Como começa?'), t('Com uma conversa pelo WhatsApp sobre seus imóveis e canais. Depois configuramos tudo com você e testamos os bloqueios em cada canal.'), t('Uso'), ['implantacao/', t('Ver o passo a passo')]],
  [t('E meus dados e os dos hóspedes?'), t('O KOVARO guarda o mínimo de dados pessoais, criptografa os links e chaves dos canais e segue a LGPD. Seus dados não são usados para nada além do seu próprio sistema.'), t('Privacidade')],
];
