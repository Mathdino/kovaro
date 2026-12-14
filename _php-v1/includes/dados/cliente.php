<?php
// =============================================================================
//  DADOS DO CLIENTE — KOVARO (LP de conversão)
//  Só dados, sem saída HTML. Lido por includes/lp/lp-head.php.
//  >>> PREENCHER antes de publicar: WhatsApp, e-mail, domínio e GTM (marcados com TODO).
// =============================================================================

// URL base: detecta sozinha (localhost/_Dev/kovaro/ ou o domínio de produção)
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
$basePath = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/';
$url = ($isHttps ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $basePath;
$canonical = $url;

// ── Identidade ────────────────────────────────────────────────────────────────
$nome_empresa = 'KOVARO';
$slogan       = 'Gestão de imóveis, reservas e disponibilidade';
$emailContato = 'contato@kovaro.com.br';        // TODO: e-mail que recebe os leads
$dominio      = 'kovaro.com.br';                // TODO: domínio de produção (click tracker)
$cnpj         = '';                             // TODO: CNPJ (vazio = não exibe)

// ── Logos (em /imagens) ────────────────────────────────────────────────────────
$logo_cliente        = 'imagens/logo-kovaro.webp';
$logo_cliente_footer = 'imagens/logo-kovaro-branco.webp';

// ── Contato (sem telefone fixo: os campos vazios escondem os links tel:) ───────
$unidades = array(
    1 => array(
        'nome'     => 'KOVARO',
        'tel'      => '',          // TODO: telefone fixo (opcional)
        'link_tel' => '',
        'wpp'      => '(11) 90000-0000',   // TODO: WhatsApp exibido
        'rua' => '', 'bairro' => '', 'cidade' => '', 'uf' => '', 'cep' => '',
    ),
);
$whatsapp_botao = '5511900000000';            // TODO: WhatsApp (DDI+DDD+número) que recebe as conversas

// ── Google Analytics / Tag Manager (XXXX = desligado) ────────────────────────
$codigoAnalytics = 'G-XXXXXXXXXX';
$codigoGTM       = 'GTM-XXXXXXX';
