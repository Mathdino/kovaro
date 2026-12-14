// =============================================================================
//  Dados do site KOVARO. >>> PREENCHER os itens TODO antes de publicar.
// =============================================================================
export const CONFIG = {
  nome: 'KOVARO',
  siteNome: 'Site KOVARO', // vai no parâmetro "lp" dos eventos (GTM)
  whatsapp: '5511900000000', // TODO: WhatsApp que recebe as conversas (DDI + DDD + número)
  whatsappExibido: '(11) 90000-0000', // TODO
  email: 'contato@kovaro.com.br', // TODO
  dominio: 'kovaro.com.br', // TODO: domínio de produção
  gtm: 'GTM-XXXXXXX', // TODO: container do GTM (XXXX = desligado)
  // Entrada do sistema (app Next em ./app). Local: VITE_LOGIN_URL no .env.development. Produção: TODO URL do app (ex.: https://app.dominio/login).
  loginPath: (import.meta.env.VITE_LOGIN_URL as string | undefined) ?? 'login/',
  msgWhatsapp: 'Olá! Vim pelo site e quero conhecer o KOVARO para gerenciar meus imóveis.',
  emailEndpoint: 'https://www.buscaorganica.com.br/includes/email/envio-form-remoto.php', // formulário do WhatsApp flutuante e do contato
  desenvolvedor: { nome: 'Mathdino', url: 'https://mathdinodev.vercel.app/' },
  trackerEndpoint: 'https://www.buscaorganica.com.br/includes/buscaorganica/clicktracker.php',
} as const;

export type Pagina = { slug: string; nome: string; menu?: boolean };

/** Páginas do institucional. slug = pasta gerada no dist/ (vazio = home). */
export const PAGINAS: Pagina[] = [
  { slug: '', nome: 'Início' },
  { slug: 'sistema/', nome: 'O sistema', menu: true },
  { slug: 'canais/', nome: 'Canais', menu: true },
  { slug: 'sistema-proprio/', nome: 'Sistema particular', menu: true },
  { slug: 'implantacao/', nome: 'Implantação', menu: true },
  { slug: 'contato/', nome: 'Contato', menu: true },
  { slug: 'perguntas-frequentes/', nome: 'Perguntas frequentes' },
  { slug: 'privacidade/', nome: 'Privacidade' },
];
