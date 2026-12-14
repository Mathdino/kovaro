<?php /* Rodapé, botões fixos, formulário (modal) antes do WhatsApp e scripts das LPs */ ?>
<footer class="lp-footer">
    <div class="lp-wrap lp-footer__grid">
        <div>
            <img src="<?php echo $url . $logo_cliente; ?>" alt="<?php echo $nome_empresa; ?>" width="1426" height="256" loading="lazy">
            <p><?php echo $lp['footer_txt']; ?></p>
        </div>
        <div>
            <h2>Contato</h2>
            <ul>
                <?php if (!empty($u1['link_tel'])) : ?><li><a class="<?php echo $lpBtnTel; ?>" data-tel="rodape" href="tel:+55<?php echo $u1['link_tel']; ?>" data-click-track="Telefone - <?php echo $lp['nome']; ?> - Rodapé">Telefone <?php echo $u1['tel']; ?></a></li>
<?php endif; ?>
                <li><button type="button" class="<?php echo $lpBtn; ?>" data-lp-btn data-tone="link" data-wa="Rodapé">WhatsApp <?php echo $u1['wpp']; ?></button></li>
                <li><a href="mailto:<?php echo $emailContato; ?>" data-click-track="E-mail - <?php echo $lp['nome']; ?> - Rodapé"><?php echo $emailContato; ?></a></li>
            </ul>
        </div>
        <div>
            <h2>Plataforma</h2>
            <address>Gestão de imóveis por temporada<br>Airbnb · Booking.com · iCal<br>Integração Beds24 API V2</address>
        </div>
    </div>
    <div class="lp-footer__bar">
        <div class="lp-wrap lp-footer__bot">
            <span>© <?php echo date('Y'); ?> <?php echo $nome_empresa; ?>.<?php echo $cnpj ? ' CNPJ ' . $cnpj . '.' : ''; ?> Airbnb e Booking.com são marcas de seus respectivos donos.</span>
            <a class="lp-footer__credit" href="https://www.midiaetrafego.com.br/" target="_blank" rel="noopener" data-click-track="<?php echo $lp['nome']; ?> - Rodapé - Mídia & Tráfego">
                <span>Desenvolvido por</span>
                <img src="<?php echo $url; ?>imagens/lp/midiaetrafego.webp" alt="Mídia & Tráfego" width="520" height="106" loading="lazy">
            </a>
        </div>
    </div>
</footer>

<button type="button" class="<?php echo $lpBtnWa; ?>" data-lp-btn data-tone="float" data-wa="Botão flutuante" data-wa-flutuante aria-label="Falar no WhatsApp" aria-controls="lp-wf" aria-expanded="false"><svg class="lp-float__ico" viewBox="0 0 24 24" aria-hidden="true"><use class="lp-float__wa" href="#i-wa" width="24" height="24" /><use class="lp-float__x" href="#i-close" x="3" y="3" width="18" height="18" /></svg></button>

<div class="lp-mbar">
    <?php if (!empty($u1['link_tel'])) : ?><a class="<?php echo $lpBtnTel; ?>" data-tel="barra" href="tel:+55<?php echo $u1['link_tel']; ?>" aria-label="Ligar para <?php echo $u1['tel']; ?>" data-click-track="Telefone - <?php echo $lp['nome']; ?> - Barra mobile"><svg aria-hidden="true"><use href="#i-phone" /></svg></a><?php endif; ?>
    <button type="button" class="<?php echo $lpBtnWa; ?>" data-lp-btn data-wa="Barra mobile" data-wa-flutuante data-tone="wa" data-block><svg aria-hidden="true"><use href="#i-wa" /></svg> Orçamento pelo WhatsApp</button>
</div>

<dialog class="lp-modal" id="lp-modal" aria-labelledby="lp-form-t">
    <div class="lp-modal__panel">
        <button type="button" class="<?php echo $lpBtnNav; ?>" data-lp-btn data-tone="close" data-close aria-label="Fechar"><svg aria-hidden="true"><use href="#i-close" /></svg></button>

        <?php lpForm('lp-form', 'modal', $lp); ?>
    </div>
</dialog>

<?php lpFormFlutuante($lp); ?>

<script>
    window.LP = {
        local: <?php echo $isLocal ? 'true' : 'false'; ?>,
        nome: <?php echo json_encode($lp['nome'], JSON_UNESCAPED_UNICODE); ?>,
        whatsapp: '<?php echo $whatsapp_botao; ?>',
        btnLp: '<?php echo $lpBtn; ?>', // evento do formulário dos botões do site (demais botões de WhatsApp)
        btnTel: '<?php echo $lpBtnTel; ?>', // evento do clique no telefone fixo
        waMsg: <?php echo json_encode($lp['msg_wa'], JSON_UNESCAPED_UNICODE); ?>,
        modos: <?php echo json_encode(isset($lp['modos']) ? $lp['modos'] : null, JSON_UNESCAPED_UNICODE); ?>,
        variants: <?php echo json_encode(isset($lp['variants']) ? $lp['variants'] : null, JSON_UNESCAPED_UNICODE); ?>,
        email: '<?php echo $emailContato; ?>',
        site: <?php echo json_encode($nome_empresa, JSON_UNESCAPED_UNICODE); ?>,
        emailEndpoint: 'https://www.buscaorganica.com.br/includes/email/envio-form-remoto.php',
        trackerEndpoint: 'https://www.buscaorganica.com.br/includes/buscaorganica/clicktracker.php',
        track: {
            ip: '<?php echo $_SERVER['REMOTE_ADDR']; ?>',
            url: 'https://<?php echo $dominio; ?>/', // domínio de produção cadastrado no painel (não a URL local/aprov)
            canonical: '<?php echo $lp['slug']; ?>',
            title: <?php echo json_encode($lp['title'], JSON_UNESCAPED_UNICODE); ?>,
            tipo: '<?php echo $lpTipo; ?>'
        }
    };
</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/gsap.min.js" defer></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/ScrollTrigger.min.js" defer></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.13.0/SplitText.min.js" defer></script>
<script src="<?php echo $url; ?>assets/js/tools/gtmCatch.js?v=<?php echo filemtime(__DIR__ . '/../../assets/js/tools/gtmCatch.js'); ?>" defer></script>
<script src="<?php echo $url; ?>assets/js/lp/lp.js?v=<?php echo $lpV; ?>" defer></script>
<?php if ($lpJsPag) : ?><script src="<?php echo $url . $lpJsPag; ?>?v=<?php echo $lpV; ?>" defer></script><?php endif; ?>
<?php if (!$isLocal && $lpGa) : ?>
    <script async src="https://www.googletagmanager.com/gtag/js?id=<?php echo $lpGa; ?>"></script>
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag() { dataLayer.push(arguments); }
        gtag('js', new Date());
        gtag('config', '<?php echo $lpGa; ?>');
    </script>
<?php endif; ?>
