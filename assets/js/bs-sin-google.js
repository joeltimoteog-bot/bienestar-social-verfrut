/* ═════════════════════════════════════════════════════════════════════
   bs-sin-google.js — _BS_SIN_GOOGLE_V1 (26-dic-2026)
   Bienestar se está pasando por completo a Supabase (sin costo extra). Este archivo NO cambia nada de lo
   que hace la página: solo ANOTA cada vez que algo todavía le pide datos a Google Apps Script.
     · Cada acción se anota una sola vez al día por navegador, en la auditoría de Bienestar (Edge bs/auditar),
       con la acción GOOGLE_LLAMADA, el nombre de la acción de Google y la página.
     · Con eso sabemos, con datos reales, qué falta pasar antes de apagar Google.
   Apagar: localStorage.bs_sin_google = 'off'.
   ═════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._BS_SIN_GOOGLE_V1) return; window._BS_SIN_GOOGLE_V1 = true;
  try { if (localStorage.getItem('bs_sin_google') === 'off') return; } catch (e) { return; }
  var fOrig = window.fetch;
  if (typeof fOrig !== 'function') return;
  var EDGE = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/bs/auditar';

  function hoy() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function rlToken() {
    try { var a = JSON.parse(localStorage.getItem('bienestarSocialAuth') || '{}') || {}; if (a.rl_token) return a.rl_token; } catch (e) {}
    try { return sessionStorage.getItem('rl_token') || ''; } catch (e) { return ''; }
  }
  function accionDe(init) {
    try { var b = JSON.parse((init && typeof init.body === 'string') ? init.body : '{}'); return String((b && (b.action || b.accion)) || 'sin-accion').slice(0, 60); } catch (e) { return 'sin-accion'; }
  }
  function anotar(accion) {
    var clave = 'bs_sg_' + accion, dia = hoy();
    try { if (localStorage.getItem(clave) === dia) return; localStorage.setItem(clave, dia); } catch (e) { return; }
    var pagina = (location.pathname.split('/').pop() || 'index.html');
    try { console.info('[_BS_SIN_GOOGLE_V1] todavía va a Google: ' + accion + ' (' + pagina + ')'); } catch (e) {}
    var tk = rlToken(); if (!tk) return;
    try {
      fOrig.call(window, EDGE, { method: 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' },
        body: JSON.stringify({ accion: 'GOOGLE_LLAMADA', modulo: 'sistema', detalle: accion + ' · ' + pagina }) })['catch'](function () {});
    } catch (e) {}
  }
  var envuelto = function (input, init) {
    try {
      var u = typeof input === 'string' ? input : ((input && input.url) || '');
      if (u.indexOf('script.google.com/macros/') >= 0) anotar(accionDe(init));
    } catch (e) {}
    return fOrig.apply(this, arguments);
  };
  envuelto._bsSinGoogle = true;
  window.fetch = envuelto;
})();
