/*
 * LP de conversão KOVARO — comportamento compartilhado (portado das LPs Seko/PMK)
 * - Formulários → e-mail (envio-form-remoto) + planilha (salvar_json) + click tracker + evento no dataLayer,
 *   e redirecionam para o WhatsApp NA MESMA ABA depois que o GTM processa o evento:
 *     banner (#lp-hero-form)              → form_submit_orcamento
 *     flutuante (#lp-form-flutuante)      → form_submit_wf   (aberto por [data-wa-flutuante]: flutuante + barra do celular)
 *     site (#lp-form, class btn-lp)       → btn-lp (aberto pelos demais [data-lp-btn][data-wa])
 *     telefone fixo (a[href^="tel:"])      → btn-telefone (no clique)
 *   Nomes iguais nas 3 LPs; a LP vem no parâmetro "lp".
 * - Formulários abrem sempre vazios (só o interesse/potência do botão é pré-selecionado)
 * - [data-click-track]: painel de cliques Busca Orgânica
 * - Animações GSAP (entrada, saída ao rolar de volta, hover) com caminho de prefers-reduced-motion
 * - Configurador de conversor (osciloscópio) quando a página tem #lp-cfg
 *
 * Modo teste (localhost ou ?lead_debug=1): nada é enviado, só console.log. Forçar envio real: ?lead_live=1
 */
(function () {
    'use strict';

    var CFG = window.LP || {};
    var qs = new URLSearchParams(location.search);
    var TEST = (CFG.local || qs.get('lead_debug') === '1') && qs.get('lead_live') !== '1';
    var RASTREIO = ['gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    var REDUZ = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var HAS_GSAP = typeof window.gsap !== 'undefined';
    window.dataLayer = window.dataLayer || [];

    function $(s, ctx) { return (ctx || document).querySelector(s); }
    function $$(s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); }
    function log(tipo, dados) { console.log('[LP teste] ' + tipo, dados); }
    function corta(v) { v = v == null ? '' : String(v); return v.length > 100 ? v.substring(0, 100) : v; }

    /* ---------- UTMs/gclid da chegada (90 dias) ---------- */
    var UTM_KEY = 'lp_kovaro_rastreio';
    function lerRastreio() { try { return JSON.parse(localStorage.getItem(UTM_KEY) || '{}'); } catch (e) { return {}; } }
    (function guardar() {
        var mem = lerRastreio(), mudou = false;
        RASTREIO.forEach(function (k) { if (qs.get(k)) { mem[k] = qs.get(k); mudou = true; } });
        if (mudou) { mem._t = Date.now(); try { localStorage.setItem(UTM_KEY, JSON.stringify(mem)); } catch (e) {} }
    })();
    function rastreio() {
        var mem = lerRastreio(), out = {};
        if (mem._t && Date.now() - mem._t > 90 * 864e5) { return out; }
        RASTREIO.forEach(function (k) { if (mem[k]) { out[k] = mem[k]; } });
        return out;
    }

    /* ---------- Envios ---------- */
    function evento(nome, params) {
        var p = Object.assign({ lp: CFG.nome, tipo_trafego: (CFG.track || {}).tipo }, params || {});
        window.dataLayer.push(Object.assign({ event: nome }, p));
        if (typeof window.gtag === 'function') { try { window.gtag('event', nome, p); } catch (e) {} }
        if (TEST) { log('Evento ' + nome, p); }
    }

    function trackClick(nome, href) {
        var t = CFG.track || {};
        var dados = new URLSearchParams({
            acao: 'click-tracker', nome: nome || '', href: href || '',
            ip: t.ip || '', url: t.url || '', canonical: t.canonical || '', title: t.title || '', tipo: t.tipo || ''
        });
        if (TEST) { log('Click tracker', Object.fromEntries(dados)); return; }
        try { fetch(CFG.trackerEndpoint, { method: 'POST', body: dados, keepalive: true }).catch(function () {}); } catch (e) {}
    }

    function enviarEmail(campos) {
        var fd = new FormData();
        Object.keys(campos).forEach(function (k) { fd.append(k, campos[k]); });
        var r = rastreio();
        Object.keys(r).forEach(function (k) { fd.append(k, r[k]); });
        fd.append('Página', location.href);
        fd.append('ajax', 'Solicitação de Orçamento - ' + CFG.nome);
        fd.append('emailsReceberEnvio', CFG.email);
        fd.append('siteCliente', CFG.site);
        if (TEST) { var o = {}; fd.forEach(function (v, k) { o[k] = v; }); log('E-mail', o); return; }
        try { fetch(CFG.emailEndpoint, { method: 'POST', body: fd, keepalive: true }).catch(function () {}); } catch (e) {}
    }

    // Planilha de leads (kit do perfectaprint): grava o JSON em includes/forms/temp_json via salvar_json.php;
    // o Apps Script lê o index.json e leva para a aba LEAD. Mesmos nomes de campo do form.js do kit.
    function salvarPlanilha(form, d, viaWa) {
        var r = rastreio(), payload = {};
        ['tipo'].concat(RASTREIO).forEach(function (k) {
            var el = form.querySelector('[name="' + k + '"]');
            payload[k] = (el && el.value) || r[k] || '';
        });
        Object.assign(payload, {
            Nome: d.Nome, Email: d['E-mail'], Telefone: d.Telefone,
            mensagem: d.Mensagem || ('Contato pela ' + CFG.nome + '. Nome: ' + d.Nome + ' | Telefone: ' + d.Telefone),
            'Local do Form': d['Local do Form'],
            servico: d.Interesse, Interesse: d.Interesse, 'Potência': d['Potência'], Empresa: d.Empresa || '', Cidade: d.Cidade || '', Atendimento: d.Atendimento || '',
            site_cliente: CFG.site, origem_texto_botao: viaWa ? 'Enviar pelo WhatsApp' : 'Receber meu orçamento',
            pagina: location.href, data_envio_iso: new Date().toISOString(), user_agent: navigator.userAgent
        });
        payload.meta = { site_cliente: payload.site_cliente, origem_texto_botao: payload.origem_texto_botao };
        if (TEST) { log('Planilha (salvar_json)', payload); return; }
        try {
            fetch(CFG.planilhaEndpoint || 'includes/forms/salvar_json.php', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), keepalive: true
            }).then(function (res) { if (!res.ok) { console.error('Planilha: falha no envio', res.status); } }).catch(function (e) { console.error(e); });
        } catch (e) {}
    }

    // Evento de conversão (dataLayer + gtag) e redirecionamento para o WhatsApp na mesma aba.
    // Com GTM na página, espera o eventCallback (mín. 800 ms, máx. 2,5 s); sem GTM, 600 ms.
    function conversao(nome, params, link) {
        var p = Object.assign({ lp: CFG.nome, tipo_trafego: (CFG.track || {}).tipo }, params || {});
        var t0 = Date.now(), foi = false, temGtm = !!window.google_tag_manager;
        function ir() {
            if (foi || !link) { return; }
            foi = true;
            if (TEST) { log('WhatsApp (mesma aba)', link); return; }
            location.href = link;
        }
        var msg = Object.assign({ event: nome }, p);
        if (link && temGtm) {
            msg.eventCallback = function () { setTimeout(ir, Math.max(0, 800 - (Date.now() - t0))); };
            msg.eventTimeout = 2000;
        }
        window.dataLayer.push(msg);
        if (typeof window.gtag === 'function') { try { window.gtag('event', nome, p); } catch (e) {} }
        if (TEST) { log('Evento ' + nome, p); }
        if (link) { setTimeout(ir, temGtm ? 2500 : 600); }
    }

    // Voltando do WhatsApp pelo "voltar" (página restaurada do cache): formulários limpos e botões ativos
    window.addEventListener('pageshow', function (ev) {
        if (!ev.persisted) { return; }
        $$('form[data-lp-form]').forEach(function (f) { f.reset(); resetForm(f); });
        $$('dialog[open]').forEach(function (d) { d.classList.remove('is-open'); d.close(); });
        document.documentElement.style.overflow = '';
        document.documentElement.classList.remove('lp-wf-open');
    });

    document.addEventListener('click', function (ev) {
        var el = ev.target.closest ? ev.target.closest('[data-click-track]') : null;
        if (!el) { return; }
        var href = el.getAttribute('href') || '';
        trackClick(el.getAttribute('data-click-track'), href);
        // telefone fixo: um evento padrão nas 3 LPs (btn-telefone); a posição vai em "origem" (menu|barra|cta|rodape)
        if (href.indexOf('tel:') === 0) {
            evento(CFG.btnTel || 'btn-telefone', { origem: el.getAttribute('data-tel') || corta(el.getAttribute('data-click-track')), link_url: corta(href) });
            return;
        }
        evento('clique_contato', {
            canal: href.indexOf('tel:') === 0 ? 'telefone' : (href.indexOf('mailto:') === 0 ? 'email' : 'outro'),
            origem: corta(el.getAttribute('data-click-track')), link_url: corta(href)
        });
    }, true);

    /* ---------- Formulários (banner e modal): dados → WhatsApp ---------- */
    var dlg = $('#lp-modal');
    var mform = $('#lp-form');
    var panel = dlg ? $('.lp-modal__panel', dlg) : null;
    var gatilho = null;
    var fechando = false;

    function waUrl(msg) { return 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(msg); }
    function mobile() { return window.matchMedia('(max-width: 600px)').matches; }
    function campo(form, nome) { return form.querySelector('[name="' + nome + '"]'); }
    function resetForm(form) {
        var box = form.closest('.lp-formbox');
        form.hidden = false;
        if (box && $('.lp-done', box)) { $('.lp-done', box).hidden = true; }
        $$('button[type=submit]', form).forEach(function (b) {
            b.disabled = false;
            var t = b.querySelector('.lp-btn-txt');
            if (t && t.getAttribute('data-txt')) { t.textContent = t.getAttribute('data-txt'); }
        });
        $$('[aria-invalid="true"]', form).forEach(function (el) { erro(el, ''); });
    }
    function carregando(btn) {
        if (!btn) { return; }
        btn.disabled = true;
        var t = btn.querySelector('.lp-btn-txt');
        if (t) { if (!t.getAttribute('data-txt')) { t.setAttribute('data-txt', t.textContent); } t.textContent = 'Abrindo o WhatsApp...'; }
    }

    // formulário do banner visível: rola até ele e destaca; senão abre o modal
    function focarBanner(btn) {
        var sel = btn.getAttribute('data-foco'), alvo = sel ? $(sel) : null;
        if (!alvo || alvo.hidden || !alvo.offsetParent) { return false; }
        var r = alvo.getBoundingClientRect();
        if (r.bottom < 80 || r.top > window.innerHeight * .6) { return false; }
        var card = alvo.closest('.lp-formbox') || alvo;
        var nome = campo(alvo, 'Nome');
        campo(alvo, 'Local do Form').value = CFG.nome + ' - Banner (' + (btn.getAttribute('data-wa') || 'botão') + ')';
        if (r.top < 90) { window.scrollBy({ top: r.top - 110, behavior: REDUZ ? 'auto' : 'smooth' }); }
        card.classList.remove('is-focus'); void card.offsetWidth; card.classList.add('is-focus');
        if (nome) { nome.focus({ preventScroll: true }); }
        evento('focar_formulario_banner', { origem: corta(btn.getAttribute('data-wa')) });
        return true;
    }

    function abrirModal(btn) {
        if (!dlg || dlg.open) { return; }
        gatilho = btn;
        var origem = btn.getAttribute('data-wa') || 'Botão';
        mform.reset();
        resetForm(mform);
        campo(mform, 'Local do Form').value = CFG.nome + ' - ' + origem;
        var inter = btn.getAttribute('data-interesse');
        if (inter) { campo(mform, 'Interesse').value = inter; }
        var pot = btn.getAttribute('data-potencia');
        if (pot) { campo(mform, 'Potência').value = pot; }
        var msg = btn.getAttribute('data-msg');
        if (msg && campo(mform, 'Mensagem')) { campo(mform, 'Mensagem').value = msg; }

        dlg.showModal();
        document.documentElement.style.overflow = 'hidden';
        requestAnimationFrame(function () { dlg.classList.add('is-open'); });
        if (HAS_GSAP) {
            gsap.killTweensOf(panel);
            var de = mobile() || REDUZ ? { yPercent: REDUZ ? 0 : 100, autoAlpha: REDUZ ? 0 : 1 } : { y: 28, scale: .96, autoAlpha: 0 };
            gsap.fromTo(panel, de, { y: 0, yPercent: 0, scale: 1, autoAlpha: 1, duration: mobile() ? .5 : .45, ease: 'expo.out' });
            if (!REDUZ) {
                gsap.from($$('.lp-form__head, .lp-field, .lp-form > [data-lp-btn], .lp-form__note', mform), { y: 12, autoAlpha: 0, duration: .4, ease: 'power3.out', stagger: .04, delay: .08, clearProps: 'all' });
            }
        }
        setTimeout(function () { var n = campo(mform, 'Nome'); if (n && !mobile()) { n.focus(); } }, 60);
        trackClick('Abriu formulário WhatsApp - ' + CFG.nome + ' - ' + origem, '');
        evento('abrir_formulario_whatsapp', { origem: corta(origem) });
    }

    function fecharModal() {
        if (!dlg || !dlg.open || fechando) { return; }
        fechando = true;
        dlg.classList.remove('is-open');
        function fim() {
            dlg.close(); fechando = false;
            document.documentElement.style.overflow = '';
            if (gatilho && gatilho.focus) { gatilho.focus({ preventScroll: true }); }
        }
        if (HAS_GSAP) {
            var para = mobile() && !REDUZ ? { yPercent: 100 } : { y: REDUZ ? 0 : 16, scale: REDUZ ? 1 : .97, autoAlpha: 0 };
            gsap.to(panel, Object.assign({ duration: .22, ease: 'power2.in', onComplete: fim }, para));
        } else { fim(); }
    }

    /* ---------- WhatsApp flutuante: janela de chat que sai do botão (não modal) ---------- */
    var wf = $('#lp-wf');
    var wform = $('#lp-form-flutuante');
    var floatBtn = $('[data-tone="float"][data-wa-flutuante]');
    function abrirFlutuante(btn) {
        if (!wf) { return; }
        if (wf.open) { fecharFlutuante(); return; }
        wform.reset();
        resetForm(wform);
        var origem = btn.getAttribute('data-wa') || 'Botão flutuante';
        campo(wform, 'Local do Form').value = CFG.nome + ' - Formulário flutuante (' + origem + ')';
        wf.show();
        document.documentElement.classList.add('lp-wf-open');
        if (floatBtn) { floatBtn.setAttribute('aria-expanded', 'true'); }
        if (!mobile()) { setTimeout(function () { var n = campo(wform, 'Nome'); if (n) { n.focus({ preventScroll: true }); } }, 80); }
        trackClick('Abriu formulário WhatsApp - ' + CFG.nome + ' - ' + origem, '');
        evento('abrir_formulario_whatsapp', { origem: corta(origem) });
    }
    // limpa o estado na hora (não depende do evento "close" do <dialog>, que nem sempre chega)
    function estadoFechado() {
        document.documentElement.classList.remove('lp-wf-open');
        if (floatBtn) { floatBtn.setAttribute('aria-expanded', 'false'); }
    }
    function fecharFlutuante() {
        if (!wf || !wf.open) { estadoFechado(); return; }
        wf.close();
        estadoFechado();
    }
    if (wf) {
        wf.addEventListener('close', estadoFechado);
        wf.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('[data-wf-close]')) { fecharFlutuante(); } });
        document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { fecharFlutuante(); } });
        document.addEventListener('pointerdown', function (ev) {
            if (!wf.open || !ev.target.closest) { return; }
            if (wf.contains(ev.target) || ev.target.closest('[data-wa-flutuante]')) { return; }
            fecharFlutuante();
        });
    }

    document.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-lp-btn][data-wa]') : null;
        if (!btn) { return; }
        ev.preventDefault();
        if (btn.hasAttribute('data-modo')) { setModo(btn.getAttribute('data-modo')); }
        if (btn.hasAttribute('data-wa-flutuante')) { abrirFlutuante(btn); return; }
        if (!focarBanner(btn)) { abrirModal(btn); }
    });
    // links e cartões que só trocam o modo (ex.: "Realizamos manutenção" no menu)
    document.addEventListener('click', function (ev) {
        var el = ev.target.closest ? ev.target.closest('[data-modo]:not([data-lp-btn]):not(input)') : null;
        if (el) { setModo(el.getAttribute('data-modo')); }
    });
    if (dlg) {
        dlg.addEventListener('cancel', function (ev) { ev.preventDefault(); fecharModal(); });
        dlg.addEventListener('click', function (ev) {
            if (ev.target === dlg || (ev.target.closest && ev.target.closest('[data-close]'))) { fecharModal(); }
        });
    }

    /* ---------- Validação ---------- */
    var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    function mascaraTel(el) {
        var v = el.value.replace(/\D/g, '').slice(0, 11);
        if (v.length > 10) { v = v.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3'); }
        else if (v.length > 6) { v = v.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3'); }
        else if (v.length > 2) { v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2'); }
        else if (v.length) { v = '(' + v; }
        el.value = v;
    }
    $$('input[type=tel]').forEach(function (el) { el.addEventListener('input', function () { mascaraTel(el); }); });

    function erro(input, msg) {
        var f = input.closest('.lp-field');
        f.classList.toggle('is-invalid', !!msg);
        input.setAttribute('aria-invalid', msg ? 'true' : 'false');
        $('.lp-field__err', f).textContent = msg || '';
        if (msg && HAS_GSAP && !REDUZ) { gsap.fromTo(input, { x: -6 }, { x: 0, duration: .4, ease: 'elastic.out(1, .4)' }); }
    }
    function validar(form) {
        var nome = campo(form, 'Nome'), tel = campo(form, 'Telefone'), email = campo(form, 'E-mail'), ruins = [];
        var vn = nome.value.trim(), vt = tel.value.replace(/\D/g, ''), ve = email.value.trim();
        erro(nome, vn.length < 2 ? 'Informe seu nome.' : ''); if (vn.length < 2) { ruins.push(nome); }
        erro(tel, vt.length < 10 ? 'Informe o WhatsApp com DDD.' : ''); if (vt.length < 10) { ruins.push(tel); }
        // e-mail obrigatório: a planilha de leads (salvar_json.php) recusa envio sem e-mail
        erro(email, !ve ? 'Informe seu e-mail.' : (!RE_EMAIL.test(ve) ? 'Confira o e-mail digitado.' : '')); if (!ve || !RE_EMAIL.test(ve)) { ruins.push(email); }
        var inter = campo(form, 'Interesse');
        var rot = $('[data-f="label_inter"]', form);
        erro(inter, inter.value ? '' : 'Selecione: ' + (rot ? rot.textContent.toLowerCase() : 'interesse') + '.'); if (!inter.value) { ruins.push(inter); }
        if (ruins.length) { ruins[0].focus(); }
        return !ruins.length;
    }

    $$('form[data-lp-form]').forEach(function (form) {
        var box = form.closest('.lp-formbox');
        var tipoForm = form.getAttribute('data-lp-form'); // banner | site | flutuante
        var origemPadrao = CFG.nome + (tipoForm === 'site' ? ' - Modal' : (tipoForm === 'flutuante' ? ' - Formulário flutuante' : ' - Banner'));
        $$('input, select', form).forEach(function (el) {
            el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { if (el.getAttribute('aria-invalid') === 'true') { erro(el, ''); } });
        });

        form.addEventListener('submit', function (ev) {
            ev.preventDefault();
            if (!validar(form)) { return; }
            // site e flutuante: sempre WhatsApp. Banner: "Enviar pelo WhatsApp" abre a conversa; "Solicitar orçamento" registra e confirma na tela
            var viaWa = tipoForm !== 'banner' || (ev.submitter && ev.submitter.value === 'wa');
            var msgEl = campo(form, 'Mensagem'), potEl = campo(form, 'Potência'), empEl = campo(form, 'Empresa'), cidEl = campo(form, 'Cidade');
            var d = {
                Nome: campo(form, 'Nome').value.trim(), Telefone: campo(form, 'Telefone').value.trim(), 'E-mail': campo(form, 'E-mail').value.trim(),
                Interesse: campo(form, 'Interesse').value, 'Potência': potEl ? potEl.value : '', Mensagem: msgEl ? msgEl.value.trim() : '', Empresa: empEl ? empEl.value.trim() : '', Cidade: cidEl ? cidEl.value.trim() : '',
                'Local do Form': (campo(form, 'Local do Form').value || origemPadrao) + (viaWa ? ' (WhatsApp)' : ' (Orçamento)')
            };
            var rotInter = $('[data-f="label_inter"]', form);
            if (MODOS && modoAtual) { d.Atendimento = MODOS[modoAtual].rotulo; }
            var msg = CFG.waMsg + '\n\nNome: ' + d.Nome + '\n' + (rotInter ? rotInter.textContent : 'Interesse') + ': ' + d.Interesse;
            if (d['Potência'] && d['Potência'] !== 'Não sei') { var lbPot = potEl && form.querySelector('label[for=\"' + potEl.id + '\"]'); msg += '\n' + (lbPot ? lbPot.textContent.trim() : 'Potência') + ': ' + d['Potência']; }
            if (d.Empresa) { msg += '\nEmpresa: ' + d.Empresa; }
            if (d.Cidade) { msg += '\nCidade/UF: ' + d.Cidade; }
            if (d['E-mail']) { msg += '\nE-mail: ' + d['E-mail']; }
            if (d.Mensagem) { msg += '\n' + ((msgEl && msgEl.getAttribute('data-wa-label')) || 'Detalhes') + ': ' + d.Mensagem; }
            var url = waUrl(msg);

            // envios em segundo plano (keepalive); o WhatsApp abre na mesma aba depois do evento
            enviarEmail(d);
            salvarPlanilha(form, d, viaWa);
            trackClick((viaWa ? 'WhatsApp - ' : 'Formulário - ') + d['Local do Form'], viaWa ? url : '');
            var nomeEvento = tipoForm === 'site' ? (CFG.btnLp || 'btn-lp') : (tipoForm === 'flutuante' ? 'form_submit_wf' : 'form_submit_orcamento');
            if (viaWa) { carregando(ev.submitter || $('button[type=submit]', form)); }
            conversao(nomeEvento, {
                form_name: CFG.nome + ' - ' + (tipoForm === 'site' ? 'Formulário do site' : (tipoForm === 'flutuante' ? 'Formulário flutuante' : 'Formulário do banner')),
                form_location: corta(d['Local do Form']), canal: viaWa ? 'whatsapp' : 'formulario', interesse: corta(d.Interesse),
                user_name: d.Nome, user_phone: d.Telefone, user_email: d['E-mail'],
                page_title: document.title, page_url: location.href
            }, viaWa ? url : '');
            if (tipoForm === 'flutuante') { return; } // a janela do chat fica com "Abrindo o WhatsApp..."

            $('[data-done-t]', box).textContent = viaWa ? 'Conversa aberta no WhatsApp' : 'Pedido recebido!';
            $('[data-done-p]', box).textContent = viaWa ? 'Recebemos seus dados e estamos abrindo o WhatsApp. Se não abrir, toque no botão abaixo.' : 'Nossa equipe técnica retorna em horário comercial. Quer adiantar? Fale agora pelo WhatsApp.';
            $('[data-done-link] span', box).textContent = viaWa ? 'Abrir o WhatsApp' : 'Continuar no WhatsApp';
            $('[data-done-link]', box).href = url;
            mostrarSucesso(form, $('.lp-done', box));
        });
    });

    function mostrarSucesso(form, done) {
        if (!HAS_GSAP || REDUZ) { form.hidden = true; done.hidden = false; return; }
        gsap.to(form, {
            autoAlpha: 0, y: -10, duration: .2, ease: 'power2.in', onComplete: function () {
                form.hidden = true; gsap.set(form, { clearProps: 'all' }); done.hidden = false;
                var c = $('.lp-done__ico circle', done), p = $('.lp-done__ico path', done);
                [c, p].forEach(function (el) { var l = el.getTotalLength(); gsap.set(el, { strokeDasharray: l, strokeDashoffset: l }); });
                gsap.timeline()
                    .from(done.children, { y: 14, autoAlpha: 0, duration: .45, ease: 'expo.out', stagger: .06 })
                    .to(c, { strokeDashoffset: 0, duration: .5, ease: 'power2.out' }, 0)
                    .to(p, { strokeDashoffset: 0, duration: .35, ease: 'power2.out' }, .3);
            }
        });
    }

    /* ---------- Modos do formulário (ex.: comprar / manutenção) ---------- */
    var MODOS = CFG.modos || null;
    var modoAtual = MODOS ? Object.keys(MODOS)[0] : null;
    function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
    function setModo(m, silencioso) {
        if (!MODOS || !MODOS[m]) { return; }
        var mudou = m !== modoAtual, M = MODOS[m];
        modoAtual = m; CFG.waMsg = M.wa;
        document.documentElement.setAttribute('data-lp-modo', m);
        $$('input[data-modo-radio]').forEach(function (r) { r.checked = r.value === m; });
        $$('form[data-lp-form]').forEach(function (form) {
            $$('[data-f]', form).forEach(function (el) { var k = el.getAttribute('data-f'); if (M[k] != null) { el.textContent = M[k]; } });
            var sel = campo(form, 'Interesse'), atual = sel.value;
            sel.innerHTML = '<option value="">Selecione</option>' + M.opcoes.map(function (o) { return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join('');
            if (M.opcoes.indexOf(atual) > -1) { sel.value = atual; }
            var ta = campo(form, 'Mensagem');
            if (ta) { ta.placeholder = M.ph_msg; ta.setAttribute('data-wa-label', M.wa_label); }
            if (!sel) { return; }
            if (mudou && HAS_GSAP && !REDUZ && form.offsetParent) {
                gsap.fromTo($$('[data-f], select[name="Interesse"]', form), { autoAlpha: .2, y: 6 }, { autoAlpha: 1, y: 0, duration: .45, ease: 'expo.out', stagger: .03, overwrite: true, clearProps: 'transform,opacity,visibility' });
            }
        });
        if (mudou && !silencioso) { evento('lp_modo', { modo: m }); }
    }
    document.addEventListener('change', function (ev) {
        if (ev.target.matches && ev.target.matches('input[data-modo-radio]')) { setModo(ev.target.value); }
    });
    if (MODOS) { setModo(modoAtual, true); }

    // variações por ?linha= (título, texto, modo e interesse)
    var VAR = CFG.variants && CFG.variants[(qs.get('linha') || '').toLowerCase()];
    if (VAR) {
        if (VAR.h1 && $('#lp-h1')) { $('#lp-h1').innerHTML = VAR.h1; }
        if (VAR.lead && $('.lp-hero__lead')) { $('.lp-hero__lead').textContent = VAR.lead; }
        if (VAR.modo) { setModo(VAR.modo, true); }
        if (VAR.prod) { $$('form[data-lp-form]').forEach(function (f) { campo(f, 'Interesse').value = VAR.prod; }); }
    }

    // utilidades para o JS próprio de cada LP (assets/js/lp/{slug}.js)
    window.LPX = { $: $, $$: $$, REDUZ: REDUZ, setModo: setModo, evento: evento, campo: campo };

    /* ---------- FAQ: abre e fecha com altura animada ---------- */
    $$('.lp-qa').forEach(function (d) {
        var s = $('summary', d), a = $('.lp-qa__a', d);
        s.addEventListener('click', function (ev) {
            if (!HAS_GSAP || REDUZ) { return; }
            ev.preventDefault();
            if (d.open) {
                gsap.to(a, { height: 0, autoAlpha: 0, duration: .25, ease: 'power2.in', onComplete: function () { d.open = false; gsap.set(a, { clearProps: 'all' }); } });
            } else {
                $$('.lp-qa[open]').forEach(function (o) { if (o !== d) { $('summary', o).click(); } });
                d.open = true;
                gsap.fromTo(a, { height: 0, autoAlpha: 0 }, { height: 'auto', autoAlpha: 1, duration: .45, ease: 'expo.out', clearProps: 'height' });
            }
        });
    });

    /* ---------- Carrossel de produtos (mobile) ---------- */
    var cards = $('#lp-cards');
    $$('[data-slide]').forEach(function (b) {
        b.addEventListener('click', function () {
            var c = $('.lp-card', cards); if (!c) { return; }
            cards.scrollBy({ left: (c.offsetWidth + 22) * parseInt(b.getAttribute('data-slide'), 10), behavior: REDUZ ? 'auto' : 'smooth' });
        });
    });

    /* ---------- Configurador (osciloscópio) ---------- */
    var cfg = $('#lp-cfg');
    var KVA = [1, 2, 3, 5, 7.5, 10, 15, 20, 30, 40, 50, 75, 100, 150, 200];
    var onda = { inC: 3, outC: 2.5, amp: [1, 1, 1], tri: 1, fase: 0, outAmp: 1 };
    var scopePaths = { in: $$('.lp-ph[data-scope="in"]'), out: $$('.lp-ph[data-scope="out"]') };

    function pathOnda(ciclos, fase, ph, amp) {
        var w = 300, h = 120, mid = 60, a = 44 * amp, pts = 90, d = '';
        for (var i = 0; i <= pts; i++) {
            var x = (i / pts) * w;
            var y = mid - a * Math.sin((i / pts) * ciclos * Math.PI * 2 - fase + ph * (Math.PI * 2 / 3));
            d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
        }
        return d;
    }
    function desenhar() {
        ['in', 'out'].forEach(function (k) {
            var c = k === 'in' ? onda.inC : onda.outC;
            var f = k === 'in' ? onda.fase * 1.2 : onda.fase * (onda.outC / onda.inC) * 1.2;
            scopePaths[k].forEach(function (p, i) {
                var amp = i === 0 ? (k === 'out' ? onda.outAmp : 1) : onda.tri * (k === 'out' ? onda.outAmp : 1);
                p.setAttribute('d', pathOnda(c, f, i, amp));
                p.style.opacity = i === 0 ? 1 : onda.tri;
            });
        });
    }

    if (cfg) {
        var range = $('#lp-kva'), out = $('#lp-kva-out'), kvaShow = { v: 15 };
        function val(n) { var el = $('input[name="' + n + '"]:checked', cfg); return el ? el.value : ''; }
        function fmt(n) { return (Math.round(n * 10) / 10).toString().replace('.', ','); }
        function atualizar(anima) {
            var fases = val('fases'), vin = val('vin'), fo = val('fout'), vo = val('vout');
            var kva = KVA[parseInt(range.value, 10)];
            range.style.setProperty('--p', (range.value / range.max * 100) + '%');
            range.setAttribute('aria-valuetext', fmt(kva) + ' kVA');
            var foTxt = fo === 'outra' ? 'outra frequência' : fo + ' Hz';
            $('#lp-in-lbl').textContent = vin + ' V / 60 Hz';
            $('#lp-out-lbl').textContent = vo + ' V / ' + (fo === 'outra' ? 'sob medida' : fo + ' Hz');
            var sum = 'Conversor ' + fases.toLowerCase() + ' ' + vin + ' V / 60 Hz → ' + vo + ' V / ' + foTxt + ', cerca de ' + fmt(kva) + ' kVA';
            $('#lp-cfg-sum').textContent = sum;
            var btn = $('#lp-cfg-btn');
            btn.setAttribute('data-msg', sum + '.');
            btn.setAttribute('data-interesse', fo === '60' ? 'Conversão de tensão' : (fo === 'outra' ? 'Outra conversão de tensão/frequência' : (fases === 'Trifásico' ? 'Conversor trifásico' : 'Conversor 60Hz para 50Hz')));
            btn.setAttribute('data-potencia', kva <= 5 ? '1kVA a 5kVA' : (kva <= 20 ? '5kVA a 20kVA' : (kva <= 50 ? '20kVA a 50kVA' : '50kVA a 200kVA')));

            var alvo = { outC: fo === '50' ? 2.5 : (fo === '60' ? 3 : 4.6), tri: fases === 'Trifásico' ? 1 : 0, outAmp: Math.min(1, .55 + parseInt(vo, 10) / 900) };
            if (HAS_GSAP && anima && !REDUZ) {
                gsap.to(onda, Object.assign({ duration: .7, ease: 'expo.out', overwrite: 'auto', onUpdate: desenhar }, alvo));
                gsap.to(kvaShow, { v: kva, duration: .45, ease: 'power3.out', overwrite: true, onUpdate: function () { out.textContent = fmt(kva < 10 ? kvaShow.v : Math.round(kvaShow.v)) + ' kVA'; } });
                gsap.fromTo('#lp-cfg-sum', { autoAlpha: .3, y: 4 }, { autoAlpha: 1, y: 0, duration: .35, ease: 'power2.out', overwrite: true });
            } else {
                Object.assign(onda, alvo); kvaShow.v = kva; out.textContent = fmt(kva) + ' kVA'; desenhar();
            }
        }
        cfg.addEventListener('change', function () { atualizar(true); });
        range.addEventListener('input', function () { atualizar(true); });
        atualizar(false);
    }

    /* ---------- Osciloscópio do CTA final: rede 60 Hz → máquina 50 Hz ---------- */
    var FIN = { hz: 50, fase: 0, amp: 1 };
    var finIn = $('.lp-final__in'), finOut = $('.lp-final__out'), finHz = $('[data-hz]');
    function ondaFinal(ciclos, fase, amp) {
        var w = 400, mid = 100, a = 68 * amp, pts = 120, d = '';
        for (var i = 0; i <= pts; i++) {
            var t = i / pts;
            d += (i ? 'L' : 'M') + (t * w).toFixed(1) + ' ' + (mid - a * Math.sin(t * ciclos * Math.PI * 2 - fase)).toFixed(1);
        }
        return d;
    }
    function desenharFinal() {
        if (!finIn) { return; }
        finIn.setAttribute('d', ondaFinal(3, FIN.fase, .8));
        finOut.setAttribute('d', ondaFinal(3 * FIN.hz / 60, FIN.fase * FIN.hz / 60, FIN.amp));
        if (finHz) { finHz.textContent = FIN.hz.toFixed(1).replace('.', ','); }
    }
    desenharFinal();
    desenhar();

    /* ---------- Header: some ao descer, volta ao subir ---------- */
    var header = $('#lp-header');
    function initHeader() {
        var hdr = gsap.to(header, { yPercent: -160, duration: REDUZ ? .01 : .4, ease: 'power3.inOut', paused: true });
        ScrollTrigger.create({
            start: 0, end: 'max',
            onUpdate: function (st) {
                var y = st.scroll();
                header.classList.toggle('is-scrolled', y > 40);
                if (y < 160 || (dlg && dlg.open) || header.contains(document.activeElement)) { hdr.reverse(); return; }
                if (st.direction === 1) { hdr.play(); } else { hdr.reverse(); }
            }
        });
    }

    /* =====================================================================
       Animações
       ===================================================================== */
    function mostrarFixos() { document.documentElement.classList.add('lp-fixos'); }
    setTimeout(mostrarFixos, 2500); // garantia caso a animação não rode
    if (!HAS_GSAP) { document.documentElement.classList.add('lp-ready'); mostrarFixos(); return; }
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) { gsap.registerPlugin(SplitText); }
    gsap.config({ nullTargetWarn: false }); // cada LP tem só parte das seções

    initHeader();
    var mm = gsap.matchMedia();

    mm.add({ motion: '(prefers-reduced-motion: no-preference)', reduce: '(prefers-reduced-motion: reduce)', desk: '(min-width: 961px)' }, function (ctx) {
        var c = ctx.conditions;

        /* --- Entrada do hero (o único momento orquestrado) --- */
        if (c.reduce) {
            document.documentElement.classList.add('lp-ready');
            gsap.from('[data-intro], [data-split], .lp-hero__form, .lp-hero__ticks, .lp-header__bar', { autoAlpha: 0, duration: .5, stagger: .05 });
            return;
        }
        var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
        var titulo = $('[data-split]');
        var split = window.SplitText ? SplitText.create(titulo, { type: 'lines', linesClass: 'lp-line', mask: 'lines' }) : null;
        var ems = $$('.lp-hero__title em');
        document.documentElement.classList.add('lp-ready');

        tl.from('.lp-header__bar', { y: -90, autoAlpha: 0, duration: .9 }, 0)
            .from('.lp-hero__badge', { y: 16, autoAlpha: 0, duration: .7 }, .1);
        if (split) { tl.from(split.lines, { yPercent: 110, duration: 1.05, stagger: .1 }, .18); }
        else { tl.from(titulo, { y: 30, autoAlpha: 0, duration: .9 }, .18); }
        tl.fromTo(ems, { '--u': 0 }, { '--u': 1, duration: .9, ease: 'power3.inOut' }, .85)
            .from('.lp-hero__lead', { y: 20, autoAlpha: 0, duration: .8 }, .5)
            .from('.lp-hero__ctas [data-lp-btn]', { y: 18, autoAlpha: 0, duration: .7, stagger: .08 }, .62)
            .from('.lp-hero__ticks li', { x: -14, autoAlpha: 0, duration: .6, stagger: .07 }, .78)
            .from('.lp-hero__ticks svg', { scale: 0, rotation: -90, duration: .6, ease: 'back.out(2)', stagger: .07 }, .82)
            .from('.lp-hero__form .lp-formbox', { y: 70, rotationX: 10, transformPerspective: 1200, transformOrigin: '50% 100%', autoAlpha: 0, duration: 1.2 }, .3)
            .fromTo('.lp-hero__form', { '--pl': 0 }, { '--pl': 1, duration: 1, ease: 'power3.out' }, .9)
            .from('.lp-hero__form .lp-form__head, .lp-hero__form .lp-field, .lp-hero__form .lp-form > [data-lp-btn], .lp-hero__form .lp-form__or', { y: 14, autoAlpha: 0, duration: .6, stagger: .04 }, .55)
            .from('.lp-marquee', { y: 30, autoAlpha: 0, duration: 1 }, .7)
            .from('.lp-stat', { y: 20, autoAlpha: 0, duration: .7, stagger: .08 }, .9);

        var hero = $('.lp-hero');
        var fino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

        /* --- Faixa de produtos passando: acelera com a rolagem, desacelera no hover --- */
        var track = $('.lp-marquee__track');
        if (track) {
            var marquee = gsap.to(track, { xPercent: -50, duration: c.desk ? 42 : 30, ease: 'none', repeat: -1 });
            ScrollTrigger.create({
                trigger: '.lp-marquee', start: 'top bottom', end: 'bottom top',
                onToggle: function (s) { s.isActive ? marquee.play() : marquee.pause(); },
                onUpdate: function (s) {
                    var boost = 1 + Math.min(Math.abs(s.getVelocity()) / 250, 7);
                    gsap.to(marquee, { timeScale: boost, duration: .2, overwrite: true });
                    gsap.to(marquee, { timeScale: 1, duration: 1.4, delay: .25, ease: 'power2.out' });
                }
            });
            if (fino) {
                var mq = $('.lp-marquee');
                mq.addEventListener('pointerenter', function () { gsap.to(marquee, { timeScale: .15, duration: .6, overwrite: true }); });
                mq.addEventListener('pointerleave', function () { gsap.to(marquee, { timeScale: 1, duration: .8, overwrite: true }); });
            }
        }

        /* --- Brilho que segue o cursor no banner --- */
        var glow = $('.lp-hero__glow');
        if (glow && fino) {
            var gx = gsap.quickTo(glow, 'x', { duration: .9, ease: 'power3.out' });
            var gy = gsap.quickTo(glow, 'y', { duration: .9, ease: 'power3.out' });
            hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); gx(e.clientX - r.left); gy(e.clientY - r.top); });
            hero.addEventListener('pointerenter', function () { gsap.to(glow, { opacity: 1, duration: .6, overwrite: 'auto' }); });
            hero.addEventListener('pointerleave', function () { gsap.to(glow, { opacity: 0, duration: .6, overwrite: 'auto' }); });
        }

        /* --- Saída do banner ao rolar --- */
        gsap.to('.lp-hero__copy', { yPercent: -10, autoAlpha: .35, ease: 'none', scrollTrigger: { trigger: '.lp-hero__inner', start: 'top top', end: 'bottom top', scrub: true } });
        if (c.desk) { gsap.to('.lp-hero__form', { y: -50, ease: 'none', scrollTrigger: { trigger: '.lp-hero__inner', start: 'top top', end: 'bottom top', scrub: true } }); }

        /* --- Revelações por seção (cada bloco com sua própria entrada; revertem ao rolar de volta) --- */
        var TA = 'play none none reverse';
        $$('.lp-section .lp-head, .lp-apps__head, .lp-faq__grid > div:first-child, .lp-steps__t, .lp-about__grid > div').forEach(function (bloco) {
            var itens = $$('[data-reveal]', bloco).filter(function (el) { return el.getAttribute('data-reveal') === ''; });
            if (!itens.length) { return; }
            gsap.from(itens, { y: 34, autoAlpha: 0, duration: .9, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: bloco, start: 'top 82%', toggleActions: TA } });
        });

        // produtos: cards sobem em cascata com leve rotação 3D; a imagem entra depois
        gsap.from('.lp-card', { y: 90, rotationX: -14, transformOrigin: '50% 100%', autoAlpha: 0, duration: 1.1, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '#lp-cards', start: 'top 85%', toggleActions: TA } });
        gsap.from('.lp-card__media img, .lp-card__draw', { scale: .8, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: .12, delay: .25, scrollTrigger: { trigger: '#lp-cards', start: 'top 85%', toggleActions: TA } });

        // configurador: painel expande de uma faixa (clip-path) e as ondas "ligam"
        gsap.from('.lp-config__panel', { clipPath: 'inset(12% 8% 12% 8% round 26px)', autoAlpha: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.lp-config__panel', start: 'top 80%', toggleActions: TA } });
        gsap.from('.lp-opt', { x: -24, autoAlpha: 0, duration: .7, ease: 'expo.out', stagger: .06, delay: .2, scrollTrigger: { trigger: '.lp-config__panel', start: 'top 80%', toggleActions: TA } });
        gsap.from('.lp-screen', { scale: .94, autoAlpha: 0, duration: .8, ease: 'expo.out', stagger: .12, delay: .3, scrollTrigger: { trigger: '.lp-config__panel', start: 'top 80%', toggleActions: TA } });

        // osciloscópio só roda visível
        if (cfg) {
            var scopeRun = gsap.to(onda, { fase: Math.PI * 2, duration: 1.6, ease: 'none', repeat: -1, paused: true, onUpdate: desenhar });
            ScrollTrigger.create({ trigger: '.lp-config', start: 'top bottom', end: 'bottom top', onToggle: function (s) { s.isActive ? scopeRun.play() : scopeRun.pause(); } });
        }

        // aplicações: linhas entram da direita com a linha de base desenhando
        gsap.from('.lp-app', { x: 40, autoAlpha: 0, duration: .8, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: '.lp-apps__list', start: 'top 80%', toggleActions: TA } });

        // sobre: imagem revela por máscara + parallax, números contam
        gsap.from('.lp-about__img', { clipPath: 'inset(0 0 100% 0 round 24px)', duration: 1.2, ease: 'expo.inOut', scrollTrigger: { trigger: '.lp-about__img', start: 'top 80%', toggleActions: TA } });
        gsap.fromTo('.lp-about__img img', { scale: 1.15, yPercent: -4 }, { scale: 1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.lp-about__img', start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.from('.lp-about__facts > div', { y: 24, autoAlpha: 0, duration: .8, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.lp-about__facts', start: 'top 85%', toggleActions: TA } });
        $$('[data-count]').forEach(function (el) {
            var n = { v: 0 }, alvo = parseInt(el.getAttribute('data-count'), 10);
            gsap.to(n, { v: alvo, duration: 1.6, ease: 'power3.out', onUpdate: function () { var v = Math.round(n.v); el.textContent = el.hasAttribute('data-raw') ? v : v.toLocaleString('pt-BR'); }, scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: TA } });
        });

        // processo: trilho desenha com a rolagem e acende cada etapa
        var passos = $$('.lp-step');
        gsap.from(passos, { y: 30, autoAlpha: 0, duration: .8, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '#lp-steps', start: 'top 75%', toggleActions: TA } });
        if (c.desk) {
            gsap.to('#lp-rail', {
                scaleX: 1, ease: 'none',
                scrollTrigger: {
                    trigger: '#lp-steps', start: 'top 65%', end: 'bottom 55%', scrub: .6,
                    onUpdate: function (s) { passos.forEach(function (p, i) { p.classList.toggle('is-on', s.progress >= i / (passos.length - 1) - .02); }); }
                }
            });
        } else {
            passos.forEach(function (p) { ScrollTrigger.create({ trigger: p, start: 'top 70%', onToggle: function (s) { p.classList.toggle('is-on', s.isActive || s.progress > 0); }, end: 'max' }); });
        }

        // selo da marca: entra como um carimbo quando a imagem aparece (uma vez)
        if ($('.lp-selo')) {
            gsap.set('.lp-selo', { autoAlpha: 0 });
            ScrollTrigger.batch('.lp-selo', {
                start: 'top 92%', once: true,
                onEnter: function (els) {
                    gsap.fromTo(els, { scale: 1.35, rotation: -8, autoAlpha: 0 }, { scale: 1, rotation: 0, autoAlpha: 1, duration: .55, ease: 'back.out(2)', stagger: .08, delay: .35, clearProps: 'transform,opacity,visibility' });
                }
            });
        }

        // FAQ
        gsap.from('.lp-faq__cta [data-lp-btn]', { y: 20, autoAlpha: 0, duration: .7, ease: 'expo.out', delay: .3, scrollTrigger: { trigger: '.lp-faq__cta', start: 'top 92%', toggleActions: TA } });
        gsap.from('.lp-qa', { y: 20, autoAlpha: 0, duration: .7, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: '.lp-faq__list', start: 'top 82%', toggleActions: TA } });

        // CTA final: caixa abre, título sobe por linha e o osciloscópio converte 60 Hz em 50 Hz
        var fbox = $('#lp-final');
        var fsplit = null;
        if (fbox) {
            fsplit = window.SplitText ? SplitText.create('.lp-final__t', { type: 'lines', linesClass: 'lp-line', mask: 'lines' }) : null;
            var ftl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
            ftl.fromTo(fbox, { clipPath: 'inset(10% 6% 10% 6% round 60px)' }, { clipPath: 'inset(0% 0% 0% 0% round 32px)', duration: 1.2, ease: 'expo.inOut' }, 0)
                .from('.lp-final__glow', { scale: .3, autoAlpha: 0, duration: 1.4 }, .1)
                .from('.lp-final__status', { y: 14, autoAlpha: 0, duration: .7 }, .35)
                .from(fsplit ? fsplit.lines : '.lp-final__t', { yPercent: 110, duration: 1, stagger: .1 }, .4)
                .from('.lp-final__p', { y: 18, autoAlpha: 0, duration: .8 }, .6)
                .from('.lp-final__acts [data-lp-btn]', { y: 18, autoAlpha: 0, duration: .7, stagger: .08 }, .7)
                .from('[data-tel="cta"]', { autoAlpha: 0, duration: .6 }, .9)
                .from('.lp-final__scope', { x: 60, rotationY: -16, transformPerspective: 1200, autoAlpha: 0, duration: 1.2 }, .3)
                .from('.lp-final__ok', { scale: .8, autoAlpha: 0, duration: .6, ease: 'back.out(2)' }, 2.5);
            if (finIn) { ftl.fromTo(FIN, { hz: 60 }, { hz: 50, duration: 1.8, ease: 'power2.inOut', onUpdate: desenharFinal }, .9); }
            window.LPX.finalTl = ftl; // a LP pode encaixar a própria animação no CTA final
            ScrollTrigger.create({ trigger: fbox, start: 'top 80%', onEnter: function () { ftl.timeScale(1).play(); }, onLeaveBack: function () { ftl.timeScale(1.8).reverse(); } });

            if (finIn) {
                var frun = gsap.to(FIN, { fase: Math.PI * 2, duration: 2, ease: 'none', repeat: -1, paused: true, onUpdate: desenharFinal });
                ScrollTrigger.create({ trigger: fbox, start: 'top bottom', end: 'bottom top', onToggle: function (s) { s.isActive ? frun.play() : frun.pause(); } });
            }

            if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                var fg = $('.lp-final__glow');
                var fx = gsap.quickTo(fg, 'x', { duration: 1, ease: 'power3.out' });
                var fy = gsap.quickTo(fg, 'y', { duration: 1, ease: 'power3.out' });
                fbox.addEventListener('pointermove', function (e) { var r = fbox.getBoundingClientRect(); fx(e.clientX - r.left - r.width * .75); fy(e.clientY - r.top - r.height * .4); });
                var sc = $('.lp-final__scope');
                if (sc) sc.addEventListener('pointerenter', function () { gsap.to(FIN, { amp: 1.2, duration: .5, ease: 'power3.out', overwrite: 'auto' }); });
                if (sc) sc.addEventListener('pointerleave', function () { gsap.to(FIN, { amp: 1, duration: .8, ease: 'power3.out', overwrite: 'auto' }); });
            }
        }

        // botão flutuante e barra mobile: entram logo depois do banner (transição em CSS, ver .lp-fixos)
        tl.call(mostrarFixos, null, 1.2);

        /* --- Hover: inclinação 3D dos cards (só ponteiro fino) --- */
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            $$('.lp-card').forEach(function (card) {
                var rx = gsap.quickTo(card, 'rotationX', { duration: .5, ease: 'power3.out' });
                var ry = gsap.quickTo(card, 'rotationY', { duration: .5, ease: 'power3.out' });
                var ty = gsap.quickTo(card, 'y', { duration: .5, ease: 'power3.out' });
                card.addEventListener('pointermove', function (e) {
                    var r = card.getBoundingClientRect();
                    ry(((e.clientX - r.left) / r.width - .5) * 8);
                    rx(-((e.clientY - r.top) / r.height - .5) * 6);
                    ty(-6);
                });
                card.addEventListener('pointerleave', function () { rx(0); ry(0); ty(0); });
            });

            // botões principais: leve atração magnética do cursor
            $$('#lp-cfg-btn').forEach(function (b) { // PMK: botões do banner e do CTA final ficam fixos (a atração desalinhava os botões)
                var mx = gsap.quickTo(b, 'x', { duration: .4, ease: 'power3.out' });
                var my = gsap.quickTo(b, 'y', { duration: .4, ease: 'power3.out' });
                b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * .18); my((e.clientY - r.top - r.height / 2) * .25); });
                b.addEventListener('pointerleave', function () { mx(0); my(0); });
            });
        }

        return function () { if (split) { split.revert(); } if (fsplit) { fsplit.revert(); } };
    });

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
