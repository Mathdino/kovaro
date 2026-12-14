document.addEventListener("DOMContentLoaded", function () {
  const params = new URLSearchParams(window.location.search);
  const utms = [
    "gclid",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
  ];

  [
    "#form-flutuante",
    "#form-ads",
    "#form-padrao",
    "#form-padrao2",
    "#form-contato",
    "#lp-hero-form" /* LPs: formulário do banner */,
    "#lp-form" /* LPs: formulário do modal (botões de WhatsApp) */,
    "#lp-form-flutuante" /* LPs: formulário do WhatsApp flutuante */,
  ].forEach(function (sel) {
    const form = document.querySelector(sel);
    if (!form) return;
    utms.forEach(function (utm) {
      const input = form.querySelector('input[name="' + utm + '"]');
      if (input) input.value = params.get(utm) || "";
    });
  });
});
