// Títulos e descrições das páginas (scripts/paginas.mjs) registrados como chaves de tradução.
// A função nunca roda: só existe para o extrator encontrar as chaves. Layout traduz document.title e a meta description.
import { t } from './index';

export const SEO = () => [
  t('Olá! Vim pelo site e quero conhecer o KOVARO para gerenciar meus imóveis.'),
  t('KOVARO | Todos os seus imóveis de temporada em um calendário só'), t('Para quem aluga vários imóveis por temporada: reservas do Airbnb, Booking.com, Vrbo e outros canais em um único calendário. Sistema particular, com acesso só por convite.'),
  t('O sistema | KOVARO'), t('Calendário de todos os imóveis, reservas, avisos de conflito, leitura dos canais e acesso para quem ajuda você. Conheça as telas do KOVARO.'),
  t('Canais | KOVARO'), t('Airbnb, Booking.com, Vrbo, Expedia, Agoda, Google Hotel e outros: veja como cada canal se conecta ao KOVARO, por link de calendário ou por API.'),
  t('Sistema particular | KOVARO'), t('O KOVARO é um sistema fechado, montado para os seus imóveis: sem cadastro aberto, sem anúncios e só entra quem você convidar.'),
  t('Implantação | KOVARO'), t('Como começar a usar o KOVARO: conversa pelo WhatsApp, configuração com você, teste dos bloqueios em cada canal e acesso pronto.'),
  t('Contato | KOVARO'), t('Fale com a equipe KOVARO pelo WhatsApp ou e-mail. Escolha o assunto e a conversa começa com a mensagem pronta.'),
  t('Perguntas frequentes | KOVARO'), t('Respostas sobre o KOVARO: sistema particular, canais conectados, sincronização por calendário e por API, acesso de quem ajuda, LGPD e implantação.'),
  t('Privacidade | KOVARO'), t('Política de privacidade do site KOVARO.'),
];
