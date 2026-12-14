// =============================================================================
//  Dados do KOVARO para a LP. >>> PREENCHER os itens TODO antes de publicar.
// =============================================================================
export const CONFIG = {
  nome: 'KOVARO',
  lpNome: 'LP KOVARO', // vai no parâmetro "lp" dos eventos e na origem dos leads
  whatsapp: '5511900000000', // TODO: WhatsApp que recebe as conversas (DDI + DDD + número)
  whatsappExibido: '(11) 90000-0000', // TODO
  email: 'contato@kovaro.com.br', // TODO: e-mail que recebe os leads
  dominio: 'kovaro.com.br', // TODO: domínio de produção (click tracker)
  gtm: 'GTM-XXXXXXX', // TODO: container do GTM (XXXX = desligado)
  msgWhatsapp: 'Olá! Vim pelo site e quero conhecer o KOVARO para gerenciar meus imóveis.',
  emailEndpoint: 'https://www.buscaorganica.com.br/includes/email/envio-form-remoto.php',
  trackerEndpoint: 'https://www.buscaorganica.com.br/includes/buscaorganica/clicktracker.php',
  planilhaEndpoint: 'includes/forms/salvar_json.php', // relativo: funciona no servidor PHP onde o dist/ for publicado
} as const;

export const INTERESSES = [
  'Calendário unificado Airbnb + Booking',
  'Alertas de conflito e bloqueios',
  'Gestão da equipe e permissões',
  'Integração via API Beds24',
  'Sistema próprio (licença ou compra)',
  'Quero conhecer o KOVARO',
];

export const QTD_IMOVEIS = ['1 a 3 imóveis', '4 a 10 imóveis', '11 a 30 imóveis', 'Mais de 30 imóveis'];

// Classes padrão para o GTM (iguais às outras LPs): só UMA classe de rastreio por elemento
export const CLS = {
  lp: 'btn-lp', // botões do site que abrem o formulário (#lp-form) + classe do <form>
  wa: 'btn-whatsapp', // WhatsApp flutuante e botão da barra do celular (#lp-form-flutuante)
  nav: 'btn-nav', // âncoras, abas, fechar
  formOrc: 'btn-form-orcamento',
  formSite: 'btn-form-site',
  formWf: 'btn-form-flutuante',
  reabrir: 'btn-reabrir-whatsapp',
  formWfClass: 'form-flutuante',
} as const;
