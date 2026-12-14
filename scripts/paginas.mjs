// Gera os HTML de entrada de cada página (Vite multi-página). Rodar: node scripts/paginas.mjs
// Título e descrição de cada página ficam aqui (SEO); o conteúdo fica em src/pages/<arquivo>.tsx
import { mkdirSync, writeFileSync } from 'node:fs';

const DOMINIO = 'https://www.kovaro.com.br/'; // TODO: domínio de produção (canonical/og)
const PAGINAS = [
  { slug: '', src: 'inicio', title: 'KOVARO | Todos os seus imóveis de temporada em um calendário só', desc: 'Para quem aluga vários imóveis por temporada: reservas do Airbnb, Booking.com, Vrbo e outros canais em um único calendário. Sistema particular, com acesso só por convite.' },
  { slug: 'sistema/', src: 'sistema', title: 'O sistema | KOVARO', desc: 'Calendário de todos os imóveis, reservas, avisos de conflito, leitura dos canais e acesso para quem ajuda você. Conheça as telas do KOVARO.' },
  { slug: 'canais/', src: 'canais', title: 'Canais | KOVARO', desc: 'Airbnb, Booking.com, Vrbo, Expedia, Agoda, Google Hotel e outros: veja como cada canal se conecta ao KOVARO, por link de calendário ou por API.' },
  { slug: 'sistema-proprio/', src: 'sistema-proprio', title: 'Sistema particular | KOVARO', desc: 'O KOVARO é um sistema fechado, montado para os seus imóveis: sem cadastro aberto, sem anúncios e só entra quem você convidar.' },
  { slug: 'implantacao/', src: 'implantacao', title: 'Implantação | KOVARO', desc: 'Como começar a usar o KOVARO: conversa pelo WhatsApp, configuração com você, teste dos bloqueios em cada canal e acesso pronto.' },
  { slug: 'contato/', src: 'contato', title: 'Contato | KOVARO', desc: 'Fale com a equipe KOVARO pelo WhatsApp ou e-mail. Escolha o assunto e a conversa começa com a mensagem pronta.' },
  { slug: 'perguntas-frequentes/', src: 'perguntas-frequentes', title: 'Perguntas frequentes | KOVARO', desc: 'Respostas sobre o KOVARO: sistema particular, canais conectados, sincronização por calendário e por API, acesso de quem ajuda, LGPD e implantação.' },
  { slug: 'privacidade/', src: 'privacidade', title: 'Privacidade | KOVARO', desc: 'Política de privacidade do site KOVARO.' },
];

for (const p of PAGINAS) {
  const root = p.slug ? '../'.repeat(p.slug.split('/').filter(Boolean).length) : '';
  const html = `<!doctype html>
<html lang="pt-BR" data-root="${root}" data-page="${p.slug}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${p.title}</title>
    <meta name="description" content="${p.desc}" />
    <meta name="robots" content="noindex, follow" />
    <link rel="canonical" href="${DOMINIO}${p.slug}" />
    <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#0e1012" media="(prefers-color-scheme: dark)" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${p.title}" />
    <meta property="og:description" content="${p.desc}" />
    <meta property="og:image" content="${DOMINIO}imagens/logo-kovaro.png" />
    <link rel="icon" type="image/png" sizes="32x32" href="${root}imagens/favicon-32.png" />
    <link rel="icon" type="image/png" sizes="64x64" href="${root}imagens/favicon.png" />
    <link rel="apple-touch-icon" href="${root}imagens/apple-touch-icon.png" />
    <script>(function(){try{var t=localStorage.getItem('kv-tema');if(t!=='claro'&&t!=='escuro'){t=matchMedia('(prefers-color-scheme: dark)').matches?'escuro':'claro'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='claro'}})();</script>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/pages/${p.src}.tsx"></script>
  </body>
</html>
`;
  if (p.slug) { mkdirSync(p.slug, { recursive: true }); }
  writeFileSync(p.slug + 'index.html', html);
}
writeFileSync('scripts/entradas.json', JSON.stringify(PAGINAS.map((p) => p.slug + 'index.html'), null, 2));
console.log('ok', PAGINAS.length, 'páginas');
