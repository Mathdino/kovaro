<?php
/*
 * LP de conversão — KOVARO: gestão de imóveis por temporada (Airbnb + Booking.com)
 * Fonte do conteúdo: KOVARO_Projeto_Completo_Claude.pdf (especificação v2.0, 10/11/2026).
 * Base em includes/lp/ (portada das LPs Seko/PMK): header, rodapé, formulários → e-mail + planilha + WhatsApp.
 * Visual e animações próprios em assets/css/lp/kovaro.css e assets/js/lp/kovaro.js.
 * Classes padrão p/ GTM: btn-lp (botões → #lp-form), btn-whatsapp (flutuante/barra do celular → #lp-form-flutuante).
 * Regra da spec: nunca prometer bloqueio instantâneo nem "zero overbooking" na fase iCal.
 */
$lp = array(
    'slug'        => 'kovaro',
    'canonical'   => '',
    'nome'        => 'LP KOVARO',
    'title'       => 'KOVARO | Airbnb e Booking.com em um só calendário',
    'description' => 'Centralize imóveis, reservas e disponibilidade do Airbnb e do Booking.com em um painel. Calendário unificado, alerta de conflitos e evolução para a API da Beds24.',
    'og'          => '../logo-kovaro.png',
    'msg_wa'      => 'Olá! Vim pelo site e quero conhecer o KOVARO para gerenciar meus imóveis.',
    'selo'        => 'Gestão de<br>reservas',
    'form_tag'    => 'Demonstração gratuita',
    'header_cta'  => 'Agendar demonstração',
    'footer_txt'  => 'Sistema de gestão de imóveis por temporada: reservas do Airbnb e do Booking.com, disponibilidade e equipe em um só lugar.',
    'interesses'  => array('Calendário unificado Airbnb + Booking', 'Alertas de conflito e bloqueios', 'Gestão da equipe e permissões', 'Integração via API Beds24', 'Sistema próprio (licença ou compra)', 'Quero conhecer o KOVARO'),
    'potencias'   => array('1 a 3 imóveis', '4 a 10 imóveis', '11 a 30 imóveis', 'Mais de 30 imóveis'),
    'form'        => array(
        'titulo'      => 'Agende uma demonstração',
        'sub'         => 'Mostramos o KOVARO com a realidade dos seus imóveis.',
        'label_inter' => 'O que você procura',
        'label_pot'   => 'Quantos imóveis?',
        'label_msg'   => 'Conte como você gerencia hoje (opcional)',
        'ph_msg'      => 'Ex.: 6 apartamentos no Airbnb e no Booking, controle em planilha...',
        'wa_label'    => 'Como gerencio hoje',
        'btn'         => 'Quero minha demonstração',
        'ico'         => '<svg viewBox="0 0 32 32"><rect x="4" y="7" width="24" height="21" rx="3" /><path d="M4 13h24M11 4v6M21 4v6" /><rect class="kv-ico-a" x="8" y="17" width="9" height="3" rx="1.5" /><rect class="kv-ico-b" x="14" y="22" width="10" height="3" rx="1.5" /></svg>',
        'ico_class'   => 'lp-form__ico--kv',
    ),
);
include 'includes/lp/lp-head.php';

// demo do calendário unificado (14 noites a partir de hoje, 4 imóveis fictícios)
$kvImoveis = array('Loft Centro', 'Apto Vista Mar', 'Studio Jardins', 'Casa Lago');
$kvDias = array();
$hoje = new DateTime('today');
$semana = array('dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb');
for ($d = 0; $d < 14; $d++) { $dt = (clone $hoje)->modify("+$d day"); $kvDias[] = array($semana[(int) $dt->format('w')], $dt->format('d')); }
// reservas: imóvel, início, noites, canal (a = Airbnb, b = Booking, m = bloqueio manual)
$kvReservas = array(
    array(0, 0, 3, 'a'), array(0, 5, 4, 'b'), array(0, 10, 3, 'a'),
    array(1, 1, 5, 'b'), array(1, 8, 2, 'm'), array(1, 11, 3, 'a'),
    array(2, 0, 2, 'a'), array(2, 3, 4, 'a'), array(2, 6, 3, 'b'), // conflito proposital: noites 6 do Studio
    array(3, 2, 6, 'b'), array(3, 9, 4, 'a'),
);

$kvRecursos = array(
    array('i-cal', 'Calendário unificado', 'Todas as reservas e bloqueios por imóvel e por canal, em visão mensal, semanal ou lista no celular.'),
    array('i-bell', 'Alertas de conflito', 'Duas reservas na mesma noite viram um alerta visível, com imóvel, datas e canais de origem.'),
    array('i-lock', 'Bloqueios manuais', 'Reserve datas para manutenção ou uso próprio e envie a indisponibilidade aos canais pelo feed.'),
    array('i-history', 'Histórico de sincronização', 'Hora da última leitura de cada calendário, falhas e atrasos registrados para você agir.'),
    array('i-users', 'Equipe e permissões', 'Convide gerentes e visualizadores. Cada pessoa vê e edita só o que a função permite.'),
    array('i-key', 'Feeds com token secreto', 'Os calendários de saída têm endereço privado e mostram só a indisponibilidade, sem dados de hóspedes.'),
);

$kvFaq = array(
    array('O KOVARO funciona com Airbnb e Booking.com?', 'Sim. Na primeira fase, você cola os links de calendário (iCal) dos seus anúncios do Airbnb e do Booking.com e o KOVARO monta uma agenda única. Ele também gera feeds de saída para os canais importarem os bloqueios.'),
    array('O bloqueio de datas é instantâneo?', 'Não na fase iCal, e preferimos ser claros sobre isso. iCal é uma sincronização periódica: o próprio Airbnb atualiza calendários importados em intervalos de algumas horas. Por isso o KOVARO mostra a hora da última leitura e alerta atrasos e conflitos. Para mais agilidade, o sistema já nasce preparado para a API V2 da Beds24.'),
    array('Preciso passar a senha das minhas contas?', 'Não. Na fase iCal o sistema usa apenas os links privados de calendário dos anúncios. Na fase Beds24 a conexão é feita por token com permissões limitadas, sem a senha das plataformas.'),
    array('Para quantos imóveis o KOVARO é indicado?', 'Ele foi desenhado para quem administra de 4 a 10 imóveis com equipe, mas a estrutura aceita crescer. Conte quantos imóveis você tem na demonstração e indicamos o melhor formato.'),
    array('Posso dar acesso para minha equipe?', 'Sim. O proprietário convida pessoas por e-mail e define a função de cada uma: proprietário, gerente ou visualizador. O acesso é só por convite, sem cadastro público.'),
    array('Como migro do iCal para a API depois?', 'A troca é feita imóvel por imóvel, sem refazer telas nem perder o histórico. Cada imóvel tem o seu modo de sincronização, então dá para testar a Beds24 em um imóvel antes de levar os outros.'),
);
?>

<body class="kv">
    <?php include 'includes/lp/lp-header.php'; ?>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
        <defs>
            <symbol id="i-cal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h4M13 17h4"/></symbol>
            <symbol id="i-bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></symbol>
            <symbol id="i-history" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></symbol>
            <symbol id="i-users" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></symbol>
            <symbol id="i-key" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/></symbol>
            <symbol id="i-sync" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/></symbol>
            <symbol id="i-home" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></symbol>
            <symbol id="i-link" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></symbol>
            <symbol id="i-copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></symbol>
            <symbol id="i-grip" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="7" r="1.5"/><circle cx="15" cy="7" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="17" r="1.5"/><circle cx="15" cy="17" r="1.5"/></symbol>
        </defs>
    </svg>

    <main id="topo">
        <!-- HERO -->
        <section class="lp-hero kv-hero" aria-labelledby="lp-h1">
            <div class="lp-hero__bg" aria-hidden="true"><span class="kv-hero__grid"></span><span class="lp-hero__glow"></span></div>
            <div class="lp-wrap lp-hero__inner">
                <div class="lp-hero__copy">
                    <p class="lp-hero__badge" data-intro><span>Airbnb + Booking.com</span> Gestão de imóveis por temporada</p>
                    <h1 id="lp-h1" class="lp-hero__title" data-split>Todos os seus imóveis e reservas em <em>um só calendário</em></h1>
                    <p class="lp-hero__lead" data-intro>O KOVARO junta as agendas do Airbnb e do Booking.com, mostra ocupação, check-ins e conflitos num painel único e envia os bloqueios de volta aos canais. Comece pelo iCal e evolua para a API da Beds24 sem refazer nada.</p>
                    <div class="lp-hero__ctas" data-intro>
                        <button type="button" class="<?php echo $lpBtn; ?>" data-lp-btn data-wa="Hero" data-foco=".lp-hero__form .lp-form" data-size="lg">Agendar demonstração <svg aria-hidden="true"><use href="#i-arrow" /></svg></button>
                        <a class="<?php echo $lpBtnNav; ?>" data-lp-btn href="#como-funciona" data-tone="outline" data-size="lg">Ver como funciona <svg aria-hidden="true"><use href="#i-down" /></svg></a>
                    </div>
                    <ul class="lp-hero__ticks">
                        <li><svg aria-hidden="true"><use href="#i-check" /></svg>Agenda única por imóvel e canal</li>
                        <li><svg aria-hidden="true"><use href="#i-check" /></svg>Alerta de reservas conflitantes</li>
                        <li><svg aria-hidden="true"><use href="#i-check" /></svg>Equipe com permissões</li>
                    </ul>
                </div>
                <div class="lp-hero__form" id="demonstracao">
                    <?php lpForm('lp-hero-form', 'banner', $lp); ?>
                </div>
            </div>
        </section>

        <!-- CALENDÁRIO UNIFICADO (demo animada) -->
        <section class="kv-board" aria-labelledby="kv-board-t">
            <div class="lp-wrap">
                <div class="kv-board__head">
                    <h2 id="kv-board-t" class="kv-board__t"><span class="kv-dot" aria-hidden="true"></span>Agenda consolidada <small>exemplo com 4 imóveis</small></h2>
                    <div class="kv-board__legend" aria-label="Legenda">
                        <span class="kv-lg kv-lg--a">Airbnb</span>
                        <span class="kv-lg kv-lg--b">Booking.com</span>
                        <span class="kv-lg kv-lg--m">Bloqueio</span>
                        <span class="kv-sync" id="kv-sync"><svg aria-hidden="true"><use href="#i-sync" /></svg> Última leitura <b id="kv-sync-t">agora</b></span>
                    </div>
                </div>
                <div class="kv-cal" id="kv-cal" role="img" aria-label="Calendário de exemplo com reservas do Airbnb, do Booking.com e um conflito no Studio Jardins">
                    <div class="kv-cal__row kv-cal__row--head">
                        <span class="kv-cal__prop">Imóvel</span>
                        <?php foreach ($kvDias as $i => $d) : ?><span class="kv-cal__day<?php echo $i === 0 ? ' is-hoje' : ''; ?>"><small><?php echo $d[0]; ?></small><?php echo $d[1]; ?></span><?php endforeach; ?>
                    </div>
                    <?php foreach ($kvImoveis as $pi => $nomeIm) : ?>
                        <div class="kv-cal__row" data-prop="<?php echo $pi; ?>">
                            <span class="kv-cal__prop"><svg aria-hidden="true"><use href="#i-home" /></svg><?php echo $nomeIm; ?></span>
                            <div class="kv-cal__track">
                                <?php foreach ($kvReservas as $r) : if ($r[0] !== $pi) { continue; } ?>
                                    <span class="kv-bar kv-bar--<?php echo $r[3]; ?>" style="--s:<?php echo $r[1]; ?>;--n:<?php echo $r[2]; ?>"><?php echo $r[3] === 'a' ? 'Airbnb' : ($r[3] === 'b' ? 'Booking' : 'Bloqueio'); ?><small><?php echo $r[2]; ?> noites</small></span>
                                <?php endforeach; ?>
                                <?php if ($pi === 2) : ?><span class="kv-clash" style="--s:6;--n:1" aria-hidden="true"></span><?php endif; ?>
                            </div>
                        </div>
                    <?php endforeach; ?>
                    <div class="kv-alert" id="kv-alert" role="status">
                        <svg aria-hidden="true"><use href="#i-alert" /></svg>
                        <div><strong>Conflito no Studio Jardins</strong><span>Airbnb e Booking.com na mesma noite (<?php echo $kvDias[6][1]; ?>). Resolva antes do check-in.</span></div>
                    </div>
                </div>
                <p class="kv-board__note">Tela ilustrativa. Nomes de imóveis e reservas fictícios.</p>
            </div>
        </section>

        <!-- O PROBLEMA -->
        <section class="lp-section kv-pain" aria-labelledby="kv-pain-t">
            <div class="lp-wrap kv-pain__grid">
                <div class="lp-head">
                    <p class="kv-kicker" data-reveal>O problema</p>
                    <h2 class="lp-title" id="kv-pain-t" data-reveal>Duas agendas, abas abertas e um risco de reserva dupla</h2>
                    <p class="lp-lede" data-reveal>Quem anuncia o mesmo imóvel em mais de um canal vive conferindo calendários. Basta um bloqueio esquecido para duas reservas caírem na mesma noite.</p>
                    <div class="kv-switch" data-reveal>
                        <button type="button" class="<?php echo $lpBtnNav; ?> kv-switch__btn" aria-pressed="true" data-modo-kv="antes">Hoje</button>
                        <button type="button" class="<?php echo $lpBtnNav; ?> kv-switch__btn" aria-pressed="false" data-modo-kv="depois">Com o KOVARO</button>
                        <span class="kv-switch__ind" aria-hidden="true"></span>
                    </div>
                </div>
                <div class="kv-compare" id="kv-compare" data-estado="antes">
                    <ul class="kv-compare__antes" aria-label="Como é hoje">
                        <li><span class="kv-tab">airbnb.com/hosting</span><p>Abre o painel do Airbnb, confere o mês de cada anúncio.</p></li>
                        <li><span class="kv-tab">admin.booking.com</span><p>Abre o extranet do Booking e repete o processo.</p></li>
                        <li><span class="kv-tab">planilha-reservas.xlsx</span><p>Atualiza a planilha da equipe à mão, quando dá tempo.</p></li>
                        <li class="is-bad"><span class="kv-tab">WhatsApp do grupo</span><p>“Alguém bloqueou o Studio para o feriado?”</p></li>
                    </ul>
                    <ul class="kv-compare__depois" aria-label="Com o KOVARO">
                        <li><svg aria-hidden="true"><use href="#i-cal" /></svg><p><strong>Uma agenda</strong> com todos os imóveis e canais.</p></li>
                        <li><svg aria-hidden="true"><use href="#i-bell" /></svg><p><strong>Alerta automático</strong> quando duas reservas se sobrepõem.</p></li>
                        <li><svg aria-hidden="true"><use href="#i-history" /></svg><p><strong>Hora da última leitura</strong> de cada calendário à vista.</p></li>
                        <li><svg aria-hidden="true"><use href="#i-users" /></svg><p><strong>Equipe no mesmo painel</strong>, cada um com sua permissão.</p></li>
                    </ul>
                </div>
            </div>
        </section>

        <!-- COMO FUNCIONA: fluxo iCal -->
        <section class="lp-section kv-flow lp-dark" id="como-funciona" aria-labelledby="kv-flow-t">
            <div class="lp-wrap">
                <div class="lp-head lp-head--row">
                    <div>
                        <p class="kv-kicker" data-reveal>Como funciona</p>
                        <h2 class="lp-title" id="kv-flow-t" data-reveal>Conecte os canais em minutos, sem senha das plataformas</h2>
                    </div>
                    <p class="lp-lede" data-reveal>Você cola os links de calendário dos anúncios. O KOVARO lê, organiza e devolve um feed de saída para cada canal importar os bloqueios.</p>
                </div>
                <div class="kv-diagram" id="kv-diagram" aria-hidden="true">
                    <svg viewBox="0 0 1000 300" preserveAspectRatio="none" class="kv-diagram__svg">
                        <path id="kv-p1" class="kv-wire" d="M190 90 C 330 90, 360 150, 430 150" />
                        <path id="kv-p2" class="kv-wire" d="M190 210 C 330 210, 360 150, 430 150" />
                        <path id="kv-p3" class="kv-wire kv-wire--out" d="M570 150 C 640 150, 670 90, 810 90" />
                        <path id="kv-p4" class="kv-wire kv-wire--out" d="M570 150 C 640 150, 670 210, 810 210" />
                        <circle class="kv-pkt" r="6" /><circle class="kv-pkt" r="6" /><circle class="kv-pkt kv-pkt--out" r="6" /><circle class="kv-pkt kv-pkt--out" r="6" />
                    </svg>
                    <div class="kv-node kv-node--a" style="left:2%;top:18%"><b>Airbnb</b><small>.ics de entrada</small></div>
                    <div class="kv-node kv-node--b" style="left:2%;top:58%"><b>Booking.com</b><small>.ics de entrada</small></div>
                    <div class="kv-node kv-node--hub" style="left:43%;top:30%"><img src="<?php echo $url; ?>imagens/logo-kovaro-branco.webp" alt="" width="1426" height="256"><small>lê, organiza e detecta conflitos</small></div>
                    <div class="kv-node kv-node--out" style="right:2%;top:18%"><b>Feed para o Airbnb</b><small>só indisponibilidade</small></div>
                    <div class="kv-node kv-node--out" style="right:2%;top:58%"><b>Feed para o Booking</b><small>token secreto</small></div>
                </div>
                <ol class="kv-steps">
                    <li><span>1</span><h3>Cadastre os imóveis</h3><p>Nome, apelido e fuso de cada unidade.</p></li>
                    <li><span>2</span><h3>Cole os links iCal</h3><p>Do Airbnb e do Booking.com, um por anúncio.</p></li>
                    <li><span>3</span><h3>Veja a agenda única</h3><p>Reservas, bloqueios e conflitos num só lugar.</p></li>
                    <li><span>4</span><h3>Exporte os feeds</h3><p>Copie o feed de saída e importe em cada canal.</p></li>
                </ol>
                <p class="kv-honest"><svg aria-hidden="true"><use href="#i-alert" /></svg><span><strong>Sincronização periódica, sem promessa milagrosa.</strong> No iCal, os canais atualizam os calendários importados em intervalos (o Airbnb fala em cerca de 3 horas). Por isso o KOVARO mostra a hora da última leitura e alerta atrasos e conflitos. Quer mais agilidade? O sistema já nasce pronto para a API V2 da Beds24.</span></p>
            </div>
        </section>

        <!-- SIMULADOR DE CONFLITO -->
        <section class="lp-section kv-sim" aria-labelledby="kv-sim-t">
            <div class="lp-wrap kv-sim__grid">
                <div class="lp-head">
                    <p class="kv-kicker" data-reveal>Teste na prática</p>
                    <h2 class="lp-title" id="kv-sim-t" data-reveal>Arraste as reservas e veja o alerta de conflito</h2>
                    <p class="lp-lede" data-reveal>Mova a reserva do Airbnb ou do Booking.com sobre o calendário. Quando as noites se encontram, o KOVARO avisa na hora em que lê os calendários.</p>
                    <div class="kv-sim__status" id="kv-sim-status" aria-live="polite" data-reveal>
                        <span class="kv-badge kv-badge--ok" id="kv-sim-badge">Sem conflitos</span>
                        <p id="kv-sim-txt">As duas reservas estão em noites diferentes.</p>
                    </div>
                    <button type="button" class="<?php echo $lpBtn; ?>" data-lp-btn data-wa="Simulador de conflito" data-interesse="Alertas de conflito e bloqueios" data-reveal>Quero esse alerta nos meus imóveis <svg aria-hidden="true"><use href="#i-arrow" /></svg></button>
                </div>
                <div class="kv-sim__box" id="kv-sim" data-reveal>
                    <div class="kv-sim__days" aria-hidden="true">
                        <?php for ($d = 0; $d < 10; $d++) : ?><span><?php echo $kvDias[$d][1]; ?><small><?php echo $kvDias[$d][0]; ?></small></span><?php endfor; ?>
                    </div>
                    <div class="kv-sim__lane"><span class="kv-sim__lbl">Airbnb</span><div class="kv-sim__track"><button type="button" class="<?php echo $lpBtnNav; ?> kv-sim__bar kv-sim__bar--a" data-canal="Airbnb" data-s="1" data-n="3" aria-label="Reserva do Airbnb: use as setas para mover"><svg aria-hidden="true"><use href="#i-grip" /></svg><span>Airbnb · 3 noites</span></button></div></div>
                    <div class="kv-sim__lane"><span class="kv-sim__lbl">Booking.com</span><div class="kv-sim__track"><button type="button" class="<?php echo $lpBtnNav; ?> kv-sim__bar kv-sim__bar--b" data-canal="Booking.com" data-s="5" data-n="3" aria-label="Reserva do Booking.com: use as setas para mover"><svg aria-hidden="true"><use href="#i-grip" /></svg><span>Booking · 3 noites</span></button></div></div>
                    <div class="kv-sim__clash" id="kv-sim-clash" aria-hidden="true"></div>
                    <p class="kv-sim__hint"><svg aria-hidden="true"><use href="#i-grip" /></svg> Arraste as barras ou use as setas do teclado</p>
                </div>
            </div>
        </section>

        <!-- PAINEL -->
        <section class="lp-section kv-dash-s" aria-labelledby="kv-dash-t">
            <div class="lp-wrap">
                <div class="lp-head lp-head--row">
                    <div>
                        <p class="kv-kicker" data-reveal>Visão geral</p>
                        <h2 class="lp-title" id="kv-dash-t" data-reveal>Abra o painel e saiba como está cada imóvel</h2>
                    </div>
                    <p class="lp-lede" data-reveal>Ocupação, próximos check-ins e check-outs, conflitos e o estado de cada sincronização logo na primeira tela.</p>
                </div>
                <div class="kv-dash" id="kv-dash">
                    <aside class="kv-dash__side" aria-hidden="true">
                        <img src="<?php echo $url; ?>imagens/logo-kovaro.webp" alt="" width="1426" height="256">
                        <ul><li class="is-on"><svg><use href="#i-home" /></svg>Visão geral</li><li><svg><use href="#i-home" /></svg>Imóveis</li><li><svg><use href="#i-cal" /></svg>Calendário</li><li><svg><use href="#i-sync" /></svg>Integrações</li><li><svg><use href="#i-users" /></svg>Equipe</li></ul>
                    </aside>
                    <div class="kv-dash__main">
                        <p class="kv-dash__hi">Bom dia, Mariana</p>
                        <div class="kv-kpis">
                            <div class="kv-kpi"><span>Imóveis ativos</span><strong data-count="8" data-raw>8</strong></div>
                            <div class="kv-kpi"><span>Ocupação do mês</span><strong><b data-count="76" data-raw>76</b>%</strong><i class="kv-kpi__bar" style="--v:.76"></i></div>
                            <div class="kv-kpi"><span>Check-ins hoje</span><strong data-count="3" data-raw>3</strong></div>
                            <div class="kv-kpi is-alert"><span>Conflitos</span><strong>1</strong><em>Studio Jardins</em></div>
                        </div>
                        <div class="kv-dash__cols">
                            <div class="kv-panel">
                                <h3>Sincronização</h3>
                                <ul class="kv-syncs">
                                    <li><span>Loft Centro</span><span class="kv-badge kv-badge--ok">Em dia · 8 min</span></li>
                                    <li><span>Apto Vista Mar</span><span class="kv-badge kv-badge--ok">Em dia · 12 min</span></li>
                                    <li><span>Studio Jardins</span><span class="kv-badge kv-badge--warn">Atrasado · 2 h</span></li>
                                    <li><span>Casa Lago</span><span class="kv-badge kv-badge--ok">Em dia · 5 min</span></li>
                                </ul>
                            </div>
                            <div class="kv-panel">
                                <h3>Próximos check-ins</h3>
                                <ul class="kv-next">
                                    <li><b><?php echo $kvDias[0][1]; ?></b><span>Loft Centro</span><em class="kv-src kv-src--a">Airbnb</em></li>
                                    <li><b><?php echo $kvDias[1][1]; ?></b><span>Apto Vista Mar</span><em class="kv-src kv-src--b">Booking</em></li>
                                    <li><b><?php echo $kvDias[2][1]; ?></b><span>Casa Lago</span><em class="kv-src kv-src--b">Booking</em></li>
                                    <li><b><?php echo $kvDias[3][1]; ?></b><span>Studio Jardins</span><em class="kv-src kv-src--a">Airbnb</em></li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
                <p class="kv-board__note">Tela ilustrativa.</p>
            </div>
        </section>

        <!-- RECURSOS -->
        <section class="lp-section kv-feat" aria-labelledby="kv-feat-t">
            <div class="lp-wrap">
                <div class="lp-head">
                    <p class="kv-kicker" data-reveal>Recursos</p>
                    <h2 class="lp-title" id="kv-feat-t" data-reveal>O essencial para operar, sem excesso</h2>
                </div>
                <ul class="kv-feat__grid">
                    <?php foreach ($kvRecursos as $rc) : ?>
                        <li class="kv-fcard"><span class="kv-fcard__ico" aria-hidden="true"><svg><use href="#<?php echo $rc[0]; ?>" /></svg></span><h3><?php echo $rc[1]; ?></h3><p><?php echo $rc[2]; ?></p></li>
                    <?php endforeach; ?>
                </ul>
            </div>
        </section>

        <!-- iCal → Beds24 -->
        <section class="lp-section kv-modes lp-dark" aria-labelledby="kv-modes-t">
            <div class="lp-wrap kv-modes__grid">
                <div class="lp-head">
                    <p class="kv-kicker" data-reveal>Cresce com você</p>
                    <h2 class="lp-title" id="kv-modes-t" data-reveal>Comece pelo iCal. Evolua para a API sem refazer nada.</h2>
                    <p class="lp-lede" data-reveal>Cada imóvel tem o seu modo de sincronização. A migração para a Beds24 é feita imóvel por imóvel, mantendo telas e histórico.</p>
                    <div class="kv-switch kv-switch--dark" data-reveal>
                        <button type="button" class="<?php echo $lpBtnNav; ?> kv-switch__btn" aria-pressed="true" data-modo-api="ical">Modo iCal</button>
                        <button type="button" class="<?php echo $lpBtnNav; ?> kv-switch__btn" aria-pressed="false" data-modo-api="beds24">Modo Beds24 API</button>
                        <span class="kv-switch__ind" aria-hidden="true"></span>
                    </div>
                </div>
                <dl class="kv-modes__tbl" id="kv-modes" data-modo="ical">
                    <div><dt>Disponível</dt><dd data-ical="Desde o primeiro dia" data-beds24="Quando você contratar a Beds24">Desde o primeiro dia</dd></div>
                    <div><dt>Atualização</dt><dd data-ical="Periódica, com hora da última leitura" data-beds24="Mais ágil, com webhooks de alteração">Periódica, com hora da última leitura</dd></div>
                    <div><dt>Dados recebidos</dt><dd data-ical="Datas reservadas e bloqueadas" data-beds24="Reservas estruturadas e, quando habilitado, valores e hóspedes">Datas reservadas e bloqueadas</dd></div>
                    <div><dt>Envio aos canais</dt><dd data-ical="Feed iCal com token secreto" data-beds24="Disponibilidade pela API da Beds24">Feed iCal com token secreto</dd></div>
                    <div><dt>Credenciais</dt><dd data-ical="Só os links de calendário" data-beds24="Token com permissões limitadas">Só os links de calendário</dd></div>
                </dl>
            </div>
        </section>

        <!-- SEGURANÇA -->
        <section class="lp-section kv-sec" aria-labelledby="kv-sec-t">
            <div class="lp-wrap kv-sec__grid">
                <div class="lp-head">
                    <p class="kv-kicker" data-reveal>Segurança e LGPD</p>
                    <h2 class="lp-title" id="kv-sec-t" data-reveal>Seus dados e os dos hóspedes protegidos por padrão</h2>
                    <p class="lp-lede" data-reveal>Acesso só por convite, permissões por função e o mínimo de dados circulando entre os canais.</p>
                </div>
                <ul class="kv-sec__list">
                    <li><svg aria-hidden="true"><use href="#i-lock" /></svg><div><h3>Acesso por convite</h3><p>Sem cadastro público. Links de convite expiram e valem uma única vez.</p></div></li>
                    <li><svg aria-hidden="true"><use href="#i-users" /></svg><div><h3>Permissões por função</h3><p>Proprietário, gerente e visualizador, cada um com o seu limite.</p></div></li>
                    <li><svg aria-hidden="true"><use href="#i-key" /></svg><div><h3>Feeds sem dados pessoais</h3><p>Os calendários de saída mostram só indisponibilidade, por endereço secreto.</p></div></li>
                    <li><svg aria-hidden="true"><use href="#i-shield" /></svg><div><h3>Sem senha das plataformas</h3><p>Nada de compartilhar login do Airbnb ou do Booking.com.</p></div></li>
                </ul>
            </div>
        </section>

        <!-- MODELOS DE CONTRATAÇÃO -->
        <section class="lp-section kv-plans" aria-labelledby="kv-plans-t">
            <div class="lp-wrap">
                <div class="lp-head">
                    <p class="kv-kicker" data-reveal>Como contratar</p>
                    <h2 class="lp-title" id="kv-plans-t" data-reveal>Use como serviço ou tenha o sistema como seu</h2>
                    <p class="lp-lede" data-reveal>Escolha o formato na demonstração. Escopo, suporte e licença ficam definidos em contrato.</p>
                </div>
                <div class="kv-plans__grid">
                    <article class="kv-plan">
                        <p class="kv-plan__tag">Mais rápido para começar</p>
                        <h3>Licença de uso</h3>
                        <p>Você usa o KOVARO no seu domínio, com mensalidade e sem taxa inicial. A evolução e a manutenção ficam com a gente.</p>
                        <ul><li>Imóveis e equipe conforme contrato</li><li>Atualizações e correções incluídas</li><li>Suporte com prazo definido</li></ul>
                        <button type="button" class="<?php echo $lpBtn; ?>" data-lp-btn data-wa="Contratação - Licença de uso" data-interesse="Sistema próprio (licença ou compra)" data-msg="Tenho interesse na licença de uso do KOVARO." data-block>Quero a licença de uso <svg aria-hidden="true"><use href="#i-arrow" /></svg></button>
                    </article>
                    <article class="kv-plan kv-plan--dark">
                        <p class="kv-plan__tag">Para quem quer o código</p>
                        <h3>Sistema próprio</h3>
                        <p>Projeto fechado, do MVP com iCal à versão completa com Beds24, com entrega do código conforme a licença contratada.</p>
                        <ul><li>Escopo e aceite detalhados</li><li>Contas e domínio em nome da sua empresa</li><li>Manutenção mensal opcional</li></ul>
                        <button type="button" class="<?php echo $lpBtn; ?>" data-lp-btn data-wa="Contratação - Sistema próprio" data-interesse="Sistema próprio (licença ou compra)" data-msg="Tenho interesse em ter o KOVARO como sistema próprio." data-block>Quero o sistema próprio <svg aria-hidden="true"><use href="#i-arrow" /></svg></button>
                    </article>
                </div>
            </div>
        </section>

        <!-- FAQ -->
        <section class="lp-section lp-faq" aria-labelledby="lp-faq-t">
            <div class="lp-wrap lp-faq__grid">
                <div>
                    <p class="kv-kicker" data-reveal>Dúvidas</p>
                    <h2 class="lp-title" id="lp-faq-t" data-reveal>Perguntas frequentes</h2>
                    <p class="lp-lede" data-reveal>Não encontrou a sua? Fale com a gente pelo WhatsApp.</p>
                </div>
                <div class="lp-faq__list">
                    <?php foreach ($kvFaq as $q) : ?>
                        <details class="lp-qa">
                            <summary><?php echo $q[0]; ?><svg aria-hidden="true"><use href="#i-plus" /></svg></summary>
                            <div class="lp-qa__a"><p><?php echo $q[1]; ?></p></div>
                        </details>
                    <?php endforeach; ?>
                </div>
                <div class="lp-faq__cta">
                    <button type="button" class="<?php echo $lpBtn; ?>" data-lp-btn data-wa="FAQ" data-tone="wa"><svg aria-hidden="true"><use href="#i-wa" /></svg> Tirar uma dúvida</button>
                </div>
            </div>
        </section>

        <!-- CTA FINAL -->
        <section class="lp-final" aria-labelledby="lp-final-t">
            <div class="lp-wrap">
                <div class="lp-final__box" id="lp-final">
                    <span class="lp-final__glow" aria-hidden="true"></span>
                    <div class="lp-final__txt">
                        <p class="lp-final__status"><span aria-hidden="true"></span>Demonstração com os seus imóveis</p>
                        <h2 id="lp-final-t" class="lp-final__t">Pare de conferir duas agendas</h2>
                        <p class="lp-final__p">Mostramos o KOVARO funcionando com os seus anúncios do Airbnb e do Booking.com e o melhor formato para a sua operação.</p>
                        <div class="lp-final__acts">
                            <button type="button" class="<?php echo $lpBtn; ?>" data-lp-btn data-wa="CTA final - Demonstração" data-size="lg">Agendar demonstração <svg aria-hidden="true"><use href="#i-arrow" /></svg></button>
                            <button type="button" class="<?php echo $lpBtn; ?>" data-lp-btn data-wa="CTA final - WhatsApp" data-tone="ghost-dark" data-size="lg"><svg aria-hidden="true"><use href="#i-wa" /></svg> Chamar no WhatsApp</button>
                        </div>
                    </div>
                    <div class="kv-fin" aria-hidden="true">
                        <div class="kv-fin__card">
                            <p class="kv-fin__h"><span class="kv-dot"></span>Sincronização concluída</p>
                            <ul>
                                <li><span>Loft Centro</span><i class="kv-check"><svg><use href="#i-check" /></svg></i></li>
                                <li><span>Apto Vista Mar</span><i class="kv-check"><svg><use href="#i-check" /></svg></i></li>
                                <li><span>Studio Jardins</span><i class="kv-check"><svg><use href="#i-check" /></svg></i></li>
                                <li><span>Casa Lago</span><i class="kv-check"><svg><use href="#i-check" /></svg></i></li>
                            </ul>
                            <p class="kv-fin__f"><b>4 imóveis</b> · Airbnb + Booking.com</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <?php include 'includes/lp/lp-footer.php'; ?>
</body>

</html>
