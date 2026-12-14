<?php
/*
 * LP de conversão KOVARO — base compartilhada (portada das LPs Seko/PMK).
 * Textos de marca vêm de $lp: 'selo', 'form_tag', 'footer_txt'; rótulo do 2º select em $lp['form']['label_pot'].
 * Não inclui _configuracoes.php (ele imprime o <head> do site); usa só os dados puros
 * de includes/dados/cliente.php. Antes de incluir, a página define:
 *   $lp = ['slug' => 'lp_conversor', 'title' => '', 'description' => '', 'nome' => 'LP Conversor', 'msg_wa' => '']
 */
if (session_status() === PHP_SESSION_NONE) {
    @session_start();
}
if (isset($_GET['gclid'])) {
    $_SESSION['sessao_ads'] = true;
}
$lpTipo = !empty($_SESSION['sessao_ads']) ? 'ads' : 'organic';

include_once __DIR__ . '/../dados/cliente.php';

$isLocal   = in_array($_SERVER['SERVER_NAME'], array('localhost', '127.0.0.1'));
$canonical = $url . (isset($lp['canonical']) ? $lp['canonical'] : $lp['slug']);
$lpImg     = $url . 'imagens/main/';
// CSS/JS próprios da página (assets/css/lp/{slug}.css e assets/js/lp/{slug}.js), carregados depois da base
$lpCssPag  = is_file(__DIR__ . '/../../assets/css/lp/' . $lp['slug'] . '.css') ? 'assets/css/lp/' . $lp['slug'] . '.css' : '';
$lpJsPag   = is_file(__DIR__ . '/../../assets/js/lp/' . $lp['slug'] . '.js') ? 'assets/js/lp/' . $lp['slug'] . '.js' : '';
$lpV       = max(array_map(function ($a) { return $a ? filemtime(__DIR__ . '/../../' . $a) : 0; }, array('assets/css/lp/lp.css', 'assets/js/lp/lp.js', $lpCssPag, $lpJsPag)));
$lpGa      = (strpos($codigoAnalytics, 'XXXX') === false) ? $codigoAnalytics : '';
$u1        = $unidades[1];

// Contabilização (GTM) — classe única por elemento, IGUAL nas 3 LPs (a LP vem no parâmetro "lp" do evento).
// Três eventos padrão no dataLayer:
//   form_submit_wf  → botão flutuante: envio do formulário do WhatsApp flutuante (#lp-form-flutuante)
//   btn-telefone    → telefone fixo: clique em qualquer link tel: (menu, barra do celular, CTA final, rodapé)
//   btn-lp          → demais botões que levam ao WhatsApp: envio do formulário aberto por eles (#lp-form)
// (o formulário do banner continua com form_submit_orcamento)
// Classes:
//   btn-lp        → botões do site que abrem o formulário (#lp-form) + a classe do próprio <form>
//   btn-whatsapp  → WhatsApp flutuante e botão da barra fixa do celular (abrem #lp-form-flutuante)
//   btn-telefone  → links de telefone fixo (estilo via data-tel)
// Os demais botões têm classe própria para não somar nos cliques acima:
//   btn-nav (setas, âncoras, fechar), btn-form-orcamento|site|flutuante (envio),
//   btn-reabrir-whatsapp (tela de confirmação). O visual vem do atributo data-lp-btn.
$lpBtn         = 'btn-lp';
$lpBtnWa       = 'btn-whatsapp';
$lpBtnTel      = 'btn-telefone';
$lpBtnNav      = 'btn-nav';
$lpBtnFormOrc  = 'btn-form-orcamento';
$lpBtnFormSite = 'btn-form-site';
$lpBtnFormWf   = 'btn-form-flutuante';
$lpBtnReabrir  = 'btn-reabrir-whatsapp';
$lpFormWf      = 'form-flutuante';
$lpGtm        = (isset($codigoGTM) && strpos($codigoGTM, 'XXXX') === false) ? $codigoGTM : '';

/*
 * Formulário de orçamento (banner e modal), campos do HTML de referência.
 * Banner: "Solicitar orçamento" (e-mail + tela de confirmação) ou "Enviar pelo WhatsApp".
 * Modal (botões de WhatsApp): um botão só, que abre o WhatsApp com os dados.
 * Textos vêm de $lp['form'] (padrão = LP conversor). Com $lp['modos'] (ex.: comprar/manutenção),
 * o banner ganha a troca de modo e o JS reescreve textos e opções (elementos com data-f).
 */
/*
 * Selo da marca sobre imagens (logo + "+45 anos de fábrica"). A logo vai como fundo de um span,
 * para não ser pega pelos seletores/animações de "img" das seções. $pos: br (inferior direito) | bl.
 */
function lpSelo($pos = 'br')
{
    global $url, $logo_cliente;
?>
    <span class="lp-selo" data-pos="<?php echo $pos; ?>" aria-hidden="true">
        <span class="lp-selo__logo" style="background-image:url('<?php echo $url . $logo_cliente; ?>')"></span>
        <span class="lp-selo__txt"><?php global $lp; echo isset($lp['selo']) ? $lp['selo'] : ''; ?></span>
    </span>
<?php
}

function lpForm($id, $modo, $lp)
{
    global $lpBtn, $lpBtnFormOrc, $lpBtnFormSite, $lpBtnReabrir, $url, $logo_cliente, $nome_empresa;
    $f = array_merge(array(
        'titulo'      => 'Peça seu orçamento',
        'sub'         => 'Nosso engenheiro indica o modelo certo.',
        'label_inter' => 'Equipamento',
        'label_msg'   => 'Conte sobre a peça (opcional)',
        'ph_msg'      => 'Medida e peso da maior peça, material, tipo de sujeira...',
        'wa_label'    => 'Sobre a peça',
        'btn'         => 'Receber meu orçamento',
        'ico'         => '<svg viewBox="0 0 48 24"><path d="M0 12 C 4 2, 8 2, 12 12 S 20 22, 24 12 S 32 2, 36 12 S 44 22, 48 12" /></svg>',
        'ico_class'   => 'lp-form__ico--wave',
    ), isset($lp['form']) ? $lp['form'] : array());
    $opcoes = $lp['interesses'];
    if (!empty($lp['modos'])) {
        $m1 = reset($lp['modos']);
        $f = array_merge($f, $m1);
        $opcoes = $m1['opcoes'];
    }
    $banner = $modo === 'banner';
    $titulo = $banner ? $f['titulo'] : 'Orçamento pelo WhatsApp';
    $sub    = $banner ? $f['sub'] : 'Preencha e a conversa já abre com os seus dados para o técnico.';
?>
    <div class="lp-formbox" data-modo="<?php echo $modo; ?>">
        <?php /* banner: class lp-form | modal dos botões do site: só a classe btn-lp-{nome} (GTM lê a classe do <form>) */ ?>
        <form class="<?php echo $banner ? 'lp-form' : $lpBtn; ?>" data-lp-form="<?php echo $banner ? 'banner' : 'site'; ?>" id="<?php echo $id; ?>" novalidate>
            <div class="lp-form__brand">
                <span class="lp-form__logo" role="img" aria-label="<?php echo $nome_empresa; ?>" style="background-image:url('<?php echo $url . $logo_cliente; ?>')"></span>
                <?php if ($banner) : ?>
                    <span class="lp-form__tag"><svg aria-hidden="true"><use href="#i-check" /></svg><?php echo isset($lp['form_tag']) ? $lp['form_tag'] : ''; ?></span>
                <?php else : /* modal de WhatsApp: a etiqueta é o próprio título (sem o bloco de título grande) */ ?>
                    <h2 class="lp-form__tag lp-form__tag--wa" id="<?php echo $id; ?>-t"><svg aria-hidden="true"><use href="#i-wa" /></svg><?php echo $titulo; ?></h2>
                <?php endif; ?>
            </div>
            <?php if ($banner) : ?>
                <div class="lp-form__head">
                    <span class="lp-form__ico <?php echo $f['ico_class']; ?>" aria-hidden="true"><?php echo $f['ico']; ?></span>
                    <div>
                        <h2 class="lp-form__t" id="<?php echo $id; ?>-t" data-f="titulo"><?php echo $titulo; ?></h2>
                        <p data-f="sub"><?php echo $sub; ?></p>
                    </div>
                </div>
            <?php endif; ?>
            <?php if ($banner && !empty($lp['modos'])) : ?>
                <div class="lp-seg" role="radiogroup" aria-label="Tipo de atendimento">
                    <?php $i = 0;
                    foreach ($lp['modos'] as $chave => $m) : ?>
                        <label><input type="radio" name="<?php echo $id; ?>-modo" value="<?php echo $chave; ?>" data-modo-radio <?php echo $i++ ? '' : 'checked'; ?>><span><?php echo $m['rotulo']; ?></span></label>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
            <div class="lp-field__row">
            <div class="lp-field">
                <label for="<?php echo $id; ?>-nome">Nome <span aria-hidden="true">*</span></label>
                <input id="<?php echo $id; ?>-nome" name="Nome" type="text" autocomplete="name" required>
                <span class="lp-field__err" aria-live="polite"></span>
            </div>
            <?php if (!empty($lp['empresa'])) : ?>
                <div class="lp-field">
                    <label for="<?php echo $id; ?>-emp">Empresa</label>
                    <input id="<?php echo $id; ?>-emp" name="Empresa" type="text" autocomplete="organization">
                </div>
            <?php endif; ?>
            </div>
            <div class="lp-field__row">
                <div class="lp-field">
                    <label for="<?php echo $id; ?>-tel">WhatsApp <span aria-hidden="true">*</span></label>
                    <input id="<?php echo $id; ?>-tel" name="Telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 90000-0000" required>
                    <span class="lp-field__err" aria-live="polite"></span>
                </div>
                <div class="lp-field">
                    <label for="<?php echo $id; ?>-email">E-mail <span aria-hidden="true">*</span></label>
                    <input id="<?php echo $id; ?>-email" name="E-mail" type="email" autocomplete="email" placeholder="voce@empresa.com.br" required>
                    <span class="lp-field__err" aria-live="polite"></span>
                </div>
            </div>
            <div class="lp-field__row">
                <div class="lp-field">
                    <label for="<?php echo $id; ?>-inter"><b data-f="label_inter"><?php echo $f['label_inter']; ?></b> <span aria-hidden="true">*</span></label>
                    <select id="<?php echo $id; ?>-inter" name="Interesse" required>
                        <option value="">Selecione</option>
                        <?php foreach ($opcoes as $op) : ?>
                            <option value="<?php echo htmlspecialchars($op); ?>"><?php echo $op; ?></option>
                        <?php endforeach; ?>
                    </select>
                    <span class="lp-field__err" aria-live="polite"></span>
                </div>
                <?php if (!empty($lp['potencias'])) : ?>
                    <div class="lp-field">
                    <label for="<?php echo $id; ?>-pot"><?php echo isset($lp['form']['label_pot']) ? $lp['form']['label_pot'] : 'Potência'; ?></label>
                    <select id="<?php echo $id; ?>-pot" name="Potência">
                        <?php foreach ($lp['potencias'] as $op) : ?>
                            <option value="<?php echo htmlspecialchars($op); ?>"><?php echo $op; ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <?php else : /* PMK: cidade/UF no lugar da potência */ ?>
                    <div class="lp-field">
                        <label for="<?php echo $id; ?>-cidade">Cidade / UF</label>
                        <input id="<?php echo $id; ?>-cidade" name="Cidade" type="text" autocomplete="address-level2" placeholder="Joinville/SC">
                    </div>
                <?php endif; ?>
            </div>
            <div class="lp-field">
                <label for="<?php echo $id; ?>-msg" data-f="label_msg"><?php echo $f['label_msg']; ?></label>
                <textarea id="<?php echo $id; ?>-msg" name="Mensagem" rows="2" placeholder="<?php echo htmlspecialchars($f['ph_msg']); ?>" data-wa-label="<?php echo htmlspecialchars($f['wa_label']); ?>"></textarea>
            </div>
            <input type="hidden" name="Local do Form" value="">
            <?php /* planilha de leads: mesmos campos do kit (gtmCatch.js preenche pela URL; lp.js completa com o rastreio salvo) */ ?>
            <input type="hidden" name="tipo" value="<?php echo $banner ? 'formulario-banner' : 'formulario-site'; ?>">
            <?php foreach (array('gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content') as $utm) : ?>
                <input type="hidden" name="<?php echo $utm; ?>" value="">
            <?php endforeach; ?>
            <?php if ($banner) : ?>
                <button type="submit" class="<?php echo $lpBtnFormOrc; ?>" data-lp-btn value="orcamento" data-block data-size="lg"><span data-f="btn"><?php echo $f['btn']; ?></span> <svg aria-hidden="true"><use href="#i-arrow" /></svg></button>
                <p class="lp-form__or">ou</p>
                <button type="submit" class="<?php echo $lpBtnFormOrc; ?>" data-lp-btn value="wa" data-tone="wa" data-block><svg aria-hidden="true"><use href="#i-wa" /></svg> <span class="lp-btn-txt">Enviar pelo WhatsApp</span></button>
            <?php else : ?>
                <button type="submit" class="<?php echo $lpBtnFormSite; ?>" data-lp-btn value="wa" data-tone="wa" data-block data-size="lg"><svg aria-hidden="true"><use href="#i-wa" /></svg> <span class="lp-btn-txt">Abrir conversa no WhatsApp</span></button>
            <?php endif; ?>

        </form>
        <div class="lp-done" hidden>
            <svg class="lp-done__ico" viewBox="0 0 52 52" aria-hidden="true">
                <circle cx="26" cy="26" r="24" />
                <path d="m15 27 7.5 7.5L38 19" />
            </svg>
            <p class="lp-form__t" data-done-t>Pedido recebido!</p>
            <p data-done-p>Nossa equipe técnica retorna em horário comercial. Quer adiantar? Fale agora pelo WhatsApp.</p>
            <a class="<?php echo $lpBtnReabrir; ?>" data-lp-btn href="#" data-tone="wa" data-block data-done-link><svg aria-hidden="true"><use href="#i-wa" /></svg> <span>Continuar no WhatsApp</span></a>
        </div>
    </div>
<?php
}
/*
 * Formulário do WhatsApp flutuante (form_submit_wf): janela de chat que sai do botão flutuante
 * (no celular, painel que sobe da barra fixa). Campos: nome, WhatsApp, e-mail e interesse.
 */
function lpFormFlutuante($lp)
{
    global $lpFormWf, $lpBtnFormWf, $lpBtnNav, $url, $logo_cliente, $nome_empresa;
    $f = array_merge(array('label_inter' => 'Equipamento'), isset($lp['form']) ? $lp['form'] : array());
    $opcoes = $lp['interesses'];
    if (!empty($lp['modos'])) {
        $m1 = reset($lp['modos']);
        $f = array_merge($f, $m1);
        $opcoes = $m1['opcoes'];
    }
?>
    <dialog class="lp-wf" id="lp-wf" aria-labelledby="lp-wf-t">
        <form class="<?php echo $lpFormWf; ?>" data-lp-form="flutuante" id="lp-form-flutuante" novalidate>
            <div class="lp-wf__head">
                <span class="lp-wf__avatar" aria-hidden="true" style="background-image:url('<?php echo $url . $logo_cliente; ?>')"></span>
                <div class="lp-wf__who">
                    <strong id="lp-wf-t"><?php echo $nome_empresa; ?></strong>
                    <small>Online · engenharia responde em horário comercial</small>
                </div>
                <button type="button" class="<?php echo $lpBtnNav; ?>" data-lp-btn data-tone="close" data-wf-close aria-label="Fechar"><svg aria-hidden="true"><use href="#i-close" /></svg></button>
            </div>
            <div class="lp-wf__body">
                <div class="lp-wf__msg">
                    <span class="lp-wf__typing" aria-hidden="true"><i></i><i></i><i></i></span>
                    <p class="lp-wf__bubble">Olá! Deixe seus dados e já abrimos a conversa com a nossa engenharia no WhatsApp.</p>
                </div>
                <div class="lp-field">
                    <label for="lp-form-flutuante-nome">Nome <span aria-hidden="true">*</span></label>
                    <input id="lp-form-flutuante-nome" name="Nome" type="text" autocomplete="name" required>
                    <span class="lp-field__err" aria-live="polite"></span>
                </div>
                <div class="lp-field">
                    <label for="lp-form-flutuante-tel">WhatsApp <span aria-hidden="true">*</span></label>
                    <input id="lp-form-flutuante-tel" name="Telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 90000-0000" required>
                    <span class="lp-field__err" aria-live="polite"></span>
                </div>
                <div class="lp-field">
                    <label for="lp-form-flutuante-email">E-mail <span aria-hidden="true">*</span></label>
                    <input id="lp-form-flutuante-email" name="E-mail" type="email" autocomplete="email" placeholder="voce@empresa.com.br" required>
                    <span class="lp-field__err" aria-live="polite"></span>
                </div>
                <div class="lp-field">
                    <label for="lp-form-flutuante-inter"><b data-f="label_inter"><?php echo $f['label_inter']; ?></b> <span aria-hidden="true">*</span></label>
                    <select id="lp-form-flutuante-inter" name="Interesse" required>
                        <option value="">Selecione</option>
                        <?php foreach ($opcoes as $op) : ?>
                            <option value="<?php echo htmlspecialchars($op); ?>"><?php echo $op; ?></option>
                        <?php endforeach; ?>
                    </select>
                    <span class="lp-field__err" aria-live="polite"></span>
                </div>
                <input type="hidden" name="Local do Form" value="">
                <input type="hidden" name="tipo" value="formulario-flutuante">
                <?php foreach (array('gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content') as $utm) : ?>
                    <input type="hidden" name="<?php echo $utm; ?>" value="">
                <?php endforeach; ?>
                <button type="submit" class="<?php echo $lpBtnFormWf; ?>" data-lp-btn value="wa" data-tone="wa" data-block><svg aria-hidden="true"><use href="#i-wa" /></svg> <span class="lp-btn-txt">Iniciar conversa</span></button>
                <p class="lp-wf__note"><svg aria-hidden="true"><use href="#i-lock" /></svg> Seus dados ficam só com a <?php echo $nome_empresa; ?>.</p>
            </div>
        </form>
    </dialog>
<?php
}
?>
<!DOCTYPE html>
<html lang="pt-BR">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?php echo $lp['title']; ?></title>
    <meta name="description" content="<?php echo htmlspecialchars($lp['description']); ?>">
    <meta name="robots" content="noindex, follow">
    <link rel="canonical" href="<?php echo $canonical; ?>">
    <meta property="og:type" content="website">
    <meta property="og:title" content="<?php echo htmlspecialchars($lp['title']); ?>">
    <meta property="og:description" content="<?php echo htmlspecialchars($lp['description']); ?>">
    <meta property="og:url" content="<?php echo $canonical; ?>">
    <meta property="og:image" content="<?php echo $lpImg . (isset($lp['og']) ? $lp['og'] : 'og-kovaro.png'); ?>">
    <meta name="theme-color" content="#101214">
    <link rel="icon" href="<?php echo $url; ?>imagens/favicon.png">
    <script>document.documentElement.classList.add('js');setTimeout(function(){document.documentElement.classList.add('lp-ready')},3000);</script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Geist:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?php echo $url; ?>assets/css/lp/lp.css?v=<?php echo $lpV; ?>">
    <?php if (!$isLocal && $lpGtm) : ?>
        <!-- Google Tag Manager -->
        <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','<?php echo $lpGtm; ?>');</script>
        <!-- End Google Tag Manager -->
    <?php endif; ?>
    <?php if ($lpCssPag) : ?><link rel="stylesheet" href="<?php echo $url . $lpCssPag; ?>?v=<?php echo $lpV; ?>"><?php endif; ?>
</head>
