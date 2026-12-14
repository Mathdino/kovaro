/*
 * LP KOVARO — componentes próprios (carrega depois de assets/js/lp/lp.js; usa window.LPX)
 * - Agenda consolidada: reservas entram por imóvel, leitura periódica (ícone gira) e alerta de conflito
 * - Antes x depois (chave "Hoje / Com o KOVARO")
 * - Fluxo iCal: pacotes percorrem os fios Airbnb/Booking → KOVARO → feeds de saída
 * - Simulador: arrastar reservas (mouse, toque ou setas) e ver o conflito
 * - Painel: KPIs, barras e linhas de sincronização
 * - Modo iCal x Beds24 (chave troca as linhas da tabela)
 * - Recursos: preenchimento que nasce do cursor
 * - CTA final: lista "sincronização concluída" marca imóvel por imóvel (LPX.finalTl)
 * Entradas com fromTo + estado final explícito + clearProps (gsap.from deixava elementos invisíveis).
 */
(function () {
    'use strict';
    var X = window.LPX;
    if (!X) { return; }
    var $ = X.$, $$ = X.$$, REDUZ = X.REDUZ;
    var G = typeof window.gsap !== 'undefined' && !REDUZ;
    var FINO = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var TA = 'play none none reverse';

    function entra(alvos, de, extra, trigger, start) {
        if (!G) { return; }
        var els = typeof alvos === 'string' ? $$(alvos) : alvos;
        if (!els || !els.length) { return; }
        var para = { y: 0, x: 0, scale: 1, rotation: 0, autoAlpha: 1, duration: .9, ease: 'expo.out', clearProps: 'transform,opacity,visibility' };
        gsap.fromTo(els, de, Object.assign(para, extra || {}, { scrollTrigger: { trigger: trigger || els[0], start: start || 'top 84%', toggleActions: TA } }));
    }
    function quando(el, fn, start) {
        if (!el) { return; }
        if (window.ScrollTrigger) { ScrollTrigger.create({ trigger: el, start: start || 'top 75%', once: true, onEnter: fn }); } else { fn(); }
    }

    /* ---------- chave deslizante (indicador acompanha o botão ativo) ---------- */
    function chave(box, onTroca) {
        if (!box) { return; }
        var btns = $$('.kv-switch__btn', box), ind = $('.kv-switch__ind', box);
        function mover(b, inst) {
            var v = { x: b.offsetLeft, y: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight };
            if (G && !inst) { gsap.to(ind, Object.assign({ duration: .45, ease: 'expo.out', overwrite: true }, v)); }
            else if (window.gsap) { gsap.set(ind, v); } else { ind.style.cssText = 'transform:translate(' + v.x + 'px,' + v.y + 'px);width:' + v.width + 'px;height:' + v.height + 'px'; }
        }
        function ativar(b, inst) {
            if (b.getAttribute('aria-pressed') === 'true' && !inst) { return; }
            btns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
            mover(b, inst);
            if (!inst) { onTroca(b); }
        }
        btns.forEach(function (b) { b.addEventListener('click', function () { ativar(b); }); });
        var atual = btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || btns[0];
        mover(atual, true);
        window.addEventListener('resize', function () { mover(btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0], true); });
        if (document.fonts && document.fonts.ready) { document.fonts.ready.then(function () { mover(btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0], true); }); }
        return { ativar: ativar, btns: btns };
    }

    /* =====================================================================
       Agenda consolidada
       ===================================================================== */
    var cal = $('#kv-cal');
    if (cal) {
        var sync = $('#kv-sync'), syncT = $('#kv-sync-t'), alerta = $('#kv-alert'), clash = $('.kv-clash', cal);
        var lidoEm = Date.now();
        function lerAgora() {
            sync.classList.add('is-lendo'); syncT.textContent = 'lendo...';
            setTimeout(function () { sync.classList.remove('is-lendo'); lidoEm = Date.now(); syncT.textContent = 'agora'; }, 1100);
        }
        setInterval(function () {
            if (sync.classList.contains('is-lendo')) { return; }
            var min = Math.floor((Date.now() - lidoEm) / 60000);
            syncT.textContent = min < 1 ? 'agora' : 'há ' + min + ' min';
        }, 15000);
        function mostrarConflito() {
            clash.classList.add('is-on');
            if (G) {
                gsap.fromTo(clash, { autoAlpha: 0, scale: 1.3 }, { autoAlpha: 1, scale: 1, duration: .5, ease: 'back.out(2)' });
                gsap.fromTo(alerta, { autoAlpha: 0, y: 20, scale: .96 }, { autoAlpha: 1, y: 0, scale: 1, duration: .6, ease: 'expo.out', delay: .35 });
            } else { clash.style.opacity = 1; alerta.style.opacity = 1; alerta.style.visibility = 'visible'; }
        }
        if (G) {
            gsap.set($$('.kv-bar', cal), { scaleX: 0, autoAlpha: 0 });
            quando(cal, function () {
                lerAgora();
                var tl = gsap.timeline({ delay: .3 });
                $$('.kv-cal__row[data-prop]', cal).forEach(function (row, i) {
                    tl.to($$('.kv-bar', row), { scaleX: 1, autoAlpha: 1, duration: .7, ease: 'expo.out', stagger: .12 }, i * .18);
                });
                tl.call(mostrarConflito, null, '+=.2');
            }, 'top 80%');
            // releitura periódica enquanto a agenda está na tela
            var releitura = null;
            ScrollTrigger.create({ trigger: cal, start: 'top bottom', end: 'bottom top', onToggle: function (s) {
                clearInterval(releitura);
                if (s.isActive) { releitura = setInterval(function () { lerAgora(); gsap.fromTo($$('.kv-bar', cal), { filter: 'brightness(1.35)' }, { filter: 'brightness(1)', duration: .8, stagger: .02, clearProps: 'filter' }); }, 9000); }
            } });
            // hover nas barras: levanta levemente
            if (FINO) {
                $$('.kv-bar', cal).forEach(function (b) {
                    b.addEventListener('pointerenter', function () { gsap.to(b, { y: -3, boxShadow: '0 10px 18px -8px rgba(16,18,20,.55)', duration: .25, ease: 'power3.out' }); });
                    b.addEventListener('pointerleave', function () { gsap.to(b, { y: 0, boxShadow: '0 0 0 rgba(0,0,0,0)', duration: .35, ease: 'power3.out' }); });
                });
            }
        } else { lerAgora(); mostrarConflito(); }
    }

    /* =====================================================================
       Antes x depois
       ===================================================================== */
    var cmp = $('#kv-compare');
    if (cmp) {
        var antes = $('.kv-compare__antes', cmp), depois = $('.kv-compare__depois', cmp);
        var ch = chave($('.kv-pain .kv-switch'), function (b) { trocar(b.getAttribute('data-modo-kv')); });
        function trocar(estado) {
            var sai = estado === 'depois' ? antes : depois, vem = estado === 'depois' ? depois : antes;
            if (!G) { cmp.setAttribute('data-estado', estado); return; }
            gsap.to($$('li', sai), { y: estado === 'depois' ? 30 : -20, autoAlpha: 0, rotation: estado === 'depois' ? 'random(-8, 8)' : 0, duration: .3, ease: 'power2.in', stagger: .04, onComplete: function () {
                cmp.setAttribute('data-estado', estado);
                gsap.set($$('li', sai), { clearProps: 'all' });
                gsap.fromTo($$('li', vem), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .6, ease: 'expo.out', stagger: .07, clearProps: 'opacity,visibility,y' });
            } });
            X.evento('lp_antes_depois', { estado: estado });
        }
        // mostra a virada uma vez, sozinha, quando o visitante chega na seção
        quando(cmp, function () { setTimeout(function () { if (cmp.getAttribute('data-estado') === 'antes' && ch) { ch.ativar(ch.btns[1]); } }, 2200); }, 'top 60%');
        entra($$('li', antes), { y: 30, autoAlpha: 0 }, { stagger: .08, clearProps: 'opacity,visibility' }, cmp);
    }

    /* =====================================================================
       Fluxo iCal: pacotes nos fios
       ===================================================================== */
    var dia = $('#kv-diagram');
    if (dia && G) {
        var fios = ['#kv-p1', '#kv-p2', '#kv-p3', '#kv-p4'].map(function (id) { return $(id); });
        var pkts = $$('.kv-pkt', dia);
        var loops = pkts.map(function (pk, i) {
            var p = fios[i], L = p.getTotalLength(), o = { t: 0 };
            return gsap.to(o, { t: 1, duration: 1.6, ease: 'power1.inOut', repeat: -1, repeatDelay: .6, delay: i < 2 ? i * .4 : 1 + (i - 2) * .4, paused: true, onUpdate: function () {
                var pt = p.getPointAtLength(o.t * L); pk.setAttribute('cx', pt.x); pk.setAttribute('cy', pt.y); pk.style.opacity = Math.sin(o.t * Math.PI);
            } });
        });
        var hub = $('.kv-node--hub', dia);
        var pulso = gsap.to(hub, { boxShadow: '0 0 0 18px rgba(49,94,209,0), 0 30px 60px -20px rgba(0,0,0,.8)', duration: 1.6, repeat: -1, ease: 'power2.out', paused: true });
        ScrollTrigger.create({ trigger: dia, start: 'top bottom', end: 'bottom top', onToggle: function (s) { loops.forEach(function (l) { s.isActive ? l.play() : l.pause(); }); s.isActive ? pulso.play() : pulso.pause(); } });
        // fios se desenham na entrada
        $$('.kv-wire', dia).forEach(function (w) { var L = w.getTotalLength(); gsap.fromTo(w, { strokeDashoffset: L, strokeDasharray: L }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut', scrollTrigger: { trigger: dia, start: 'top 75%', toggleActions: TA }, onComplete: function () { w.style.strokeDasharray = ''; w.style.strokeDashoffset = ''; } }); });
        entra($$('.kv-node', dia), { y: 24, scale: .94, autoAlpha: 0 }, { stagger: .1 }, dia, 'top 78%');
        entra('.kv-steps li', { y: 30, autoAlpha: 0 }, { stagger: .08 }, '.kv-steps');
        entra('.kv-honest', { y: 20, autoAlpha: 0 }, {}, '.kv-honest', 'top 92%');
    }

    /* =====================================================================
       Simulador de conflito
       ===================================================================== */
    var sim = $('#kv-sim');
    if (sim) {
        var COLS = 10, barras = $$('.kv-sim__bar', sim), clashBox = $('#kv-sim-clash'), badge = $('#kv-sim-badge'), txt = $('#kv-sim-txt');
        var dias = $$('.kv-sim__days span', sim).map(function (s) { return s.firstChild.textContent.trim(); });
        var avisou = false;
        function pos(b) { var s = +b.getAttribute('data-s'), n = +b.getAttribute('data-n'); b.style.left = 'calc(100% / ' + COLS + ' * ' + s + ' + 3px)'; b.style.width = 'calc(100% / ' + COLS + ' * ' + n + ' - 6px)'; }
        function checar() {
            var a = barras[0], b = barras[1];
            var a0 = +a.getAttribute('data-s'), a1 = a0 + +a.getAttribute('data-n'), b0 = +b.getAttribute('data-s'), b1 = b0 + +b.getAttribute('data-n');
            var i0 = Math.max(a0, b0), i1 = Math.min(a1, b1), noites = i1 - i0;
            var track = $('.kv-sim__track', sim), tr = track.getBoundingClientRect(), br = sim.getBoundingClientRect(), cw = tr.width / COLS;
            if (noites > 0) {
                clashBox.style.left = (tr.left - br.left + i0 * cw) + 'px'; clashBox.style.width = (noites * cw) + 'px';
                clashBox.style.top = (tr.top - br.top) + 'px'; clashBox.style.height = (tr.height * 2) + 'px';
                badge.className = 'kv-badge kv-badge--bad'; badge.textContent = 'Conflito em ' + noites + (noites > 1 ? ' noites' : ' noite');
                txt.textContent = 'Airbnb e Booking.com no dia ' + dias[i0] + (noites > 1 ? ' até o dia ' + dias[i1 - 1] : '') + '. O KOVARO mostra o alerta no painel.';
                if (G) { gsap.to(clashBox, { autoAlpha: 1, duration: .25, overwrite: true }); gsap.fromTo(badge, { scale: .85 }, { scale: 1, duration: .4, ease: 'back.out(3)' }); } else { clashBox.style.opacity = 1; }
                if (!avisou) { avisou = true; X.evento('lp_simulador_conflito', { noites: noites }); }
            } else {
                badge.className = 'kv-badge kv-badge--ok'; badge.textContent = 'Sem conflitos';
                txt.textContent = 'As duas reservas estão em noites diferentes.';
                if (G) { gsap.to(clashBox, { autoAlpha: 0, duration: .2, overwrite: true }); } else { clashBox.style.opacity = 0; }
            }
        }
        function mover(b, s) {
            var n = +b.getAttribute('data-n'); s = Math.max(0, Math.min(COLS - n, s));
            if (s === +b.getAttribute('data-s')) { return; }
            b.setAttribute('data-s', s); pos(b); checar();
            if (G) { gsap.fromTo(b, { scale: 1.04 }, { scale: 1, duration: .3, ease: 'power3.out' }); }
        }
        barras.forEach(function (b) {
            pos(b);
            var ini = null;
            b.addEventListener('pointerdown', function (e) {
                var tr = b.parentElement.getBoundingClientRect();
                ini = { x: e.clientX, s: +b.getAttribute('data-s'), cw: tr.width / COLS };
                b.setPointerCapture(e.pointerId); b.classList.add('is-drag');
            });
            b.addEventListener('pointermove', function (e) { if (ini) { mover(b, ini.s + Math.round((e.clientX - ini.x) / ini.cw)); } });
            function fim() { ini = null; b.classList.remove('is-drag'); }
            b.addEventListener('pointerup', fim); b.addEventListener('pointercancel', fim);
            b.addEventListener('keydown', function (e) {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); mover(b, +b.getAttribute('data-s') + (e.key === 'ArrowRight' ? 1 : -1)); }
            });
        });
        window.addEventListener('resize', checar);
        checar();
        // demonstração: a reserva do Booking escorrega sobre a do Airbnb uma vez
        quando(sim, function () {
            if (avisou) { return; }
            setTimeout(function () { mover(barras[1], 4); setTimeout(function () { mover(barras[1], 3); }, 450); }, 900);
        }, 'top 65%');
    }

    /* =====================================================================
       Painel
       ===================================================================== */
    var dash = $('#kv-dash');
    if (dash && G) {
        entra(dash, { y: 60, autoAlpha: 0, rotationX: 8, transformPerspective: 1400 }, { duration: 1.2 }, dash, 'top 85%');
        entra($$('.kv-kpi', dash), { y: 20, autoAlpha: 0 }, { stagger: .08, delay: .3 }, dash, 'top 80%');
        gsap.fromTo($$('.kv-kpi__bar', dash), { '--v': 0 }, { '--v': .76, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: dash, start: 'top 75%', toggleActions: TA } });
        entra($$('.kv-syncs li, .kv-next li', dash), { x: -14, autoAlpha: 0 }, { stagger: .05, delay: .5, duration: .7 }, dash, 'top 78%');
        gsap.to($('.kv-badge--warn', dash), { scale: 1.06, duration: .8, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }

    /* =====================================================================
       Modo iCal x Beds24
       ===================================================================== */
    var modos = $('#kv-modes');
    if (modos) {
        chave($('.kv-modes .kv-switch'), function (b) {
            var m = b.getAttribute('data-modo-api'), dds = $$('dd', modos);
            function troca() { modos.setAttribute('data-modo', m); dds.forEach(function (d) { d.textContent = d.getAttribute('data-' + m); }); }
            X.evento('lp_modo_integracao', { modo: m });
            if (!G) { troca(); return; }
            gsap.to(dds, { y: -10, autoAlpha: 0, duration: .2, ease: 'power2.in', stagger: .03, onComplete: function () {
                troca();
                gsap.fromTo(dds, { y: 12, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .5, ease: 'expo.out', stagger: .05, clearProps: 'transform,opacity,visibility' });
            } });
        });
        entra($$(':scope > div', modos), { x: 30, autoAlpha: 0 }, { stagger: .07 }, modos);
    }

    /* =====================================================================
       Recursos: preenchimento a partir do cursor
       ===================================================================== */
    $$('.kv-fcard').forEach(function (c) {
        c.addEventListener('pointerenter', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
        c.addEventListener('pointerleave', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    });

    /* =====================================================================
       CTA final: imóveis marcados um a um
       ===================================================================== */
    var fin = $('.kv-fin__card');
    if (fin && G && X.finalTl) {
        var checks = $$('.kv-check', fin);
        gsap.set(checks, { scale: 0 });
        X.finalTl.fromTo(fin, { x: 50, rotation: 4, autoAlpha: 0 }, { x: 0, rotation: -2, autoAlpha: 1, duration: 1, ease: 'expo.out' }, .4)
            .fromTo($$('li', fin), { x: 14, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .5, ease: 'power3.out', stagger: .1 }, .7)
            .to(checks, { scale: 1, duration: .45, ease: 'back.out(2.6)', stagger: .2 }, 1)
            .fromTo('.kv-fin__f', { autoAlpha: 0 }, { autoAlpha: 1, duration: .5 }, 1.9);
        if (FINO) {
            var box = $('#lp-final'), rx = gsap.quickTo(fin, 'rotationY', { duration: .6, ease: 'power3.out' }), ry = gsap.quickTo(fin, 'rotationX', { duration: .6, ease: 'power3.out' });
            box.addEventListener('pointermove', function (e) { var r = box.getBoundingClientRect(); rx(((e.clientX - r.left) / r.width - .5) * 12); ry(-((e.clientY - r.top) / r.height - .5) * 10); });
            box.addEventListener('pointerleave', function () { rx(0); ry(0); });
        }
    }

    /* =====================================================================
       Entradas por seção
       ===================================================================== */
    entra('.kv-board__head > *', { y: 16, autoAlpha: 0 }, { stagger: .08 }, '.kv-board', 'top 85%');
    entra('.kv-fcard', { y: 40, autoAlpha: 0 }, { stagger: .07 }, '.kv-feat__grid');
    entra('.kv-sec__list li', { x: 30, autoAlpha: 0 }, { stagger: .08 }, '.kv-sec__list');
    entra('.kv-plan', { y: 50, autoAlpha: 0 }, { stagger: .12, duration: 1 }, '.kv-plans__grid');
})();
