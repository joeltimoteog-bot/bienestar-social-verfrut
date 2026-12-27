/* ═════════════════════════════════════════════════════════════════════
   bs-portal-plus.js — _BS_PORTAL_PLUS_V1 (26-dic-2026) · Portal de Bienestar: resumen del área
   Debajo de "Indicadores" agrega la fila "Resumen del área" con accesos directos a lo nuevo:
     🎯 Puntaje de los indicadores de Bienestar del mes (abre Estadísticas)
     🏥 Trabajadores que pasaron los 20 días de descanso sin expediente de subsidio (abre Descansos › Del Sistema RR.LL.)
     📅 Descansos médicos vigentes hoy (abre la misma pestaña)
   · Datos del servidor (Edge bs/indicadores y bs/descansos_rl), por los permisos y la sede del usuario.
     Si el usuario no tiene permiso para uno, ese recuadro no aparece; si no tiene ninguno, la fila no se muestra.
   · Solo cifras. Capa aditiva: no cambia nada de lo que ya hace el portal.  Apagar: localStorage.bs_portal_plus = 'off'.
   ═════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._BS_PORTAL_PLUS_V1) return; window._BS_PORTAL_PLUS_V1 = true;
  try { if (localStorage.getItem('bs_portal_plus') === 'off') return; } catch (e) { return; }
  var API = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/bs/';
  function token() { try { return (JSON.parse(localStorage.getItem('bienestarSocialAuth') || '{}') || {}).rl_token || ''; } catch (e) { return ''; } }
  function pedir(ruta) {
    return fetch(API + ruta + (ruta.indexOf('?') < 0 ? '?' : '&') + 'forceFunctionRegion=sa-east-1', { headers: { Authorization: 'Bearer ' + token() } })
      .then(function (r) { return r.ok ? r.json() : null; })['catch'](function () { return null; });
  }
  function chip(color, valor, texto, href, titulo) {
    return '<a class="pro-chip" href="' + href + '" title="' + titulo + '" style="text-decoration:none;color:inherit;cursor:pointer"><b>' + valor + '</b><span class="l"><span class="dot" style="background:' + color + '"></span>' + texto + '</span></a>';
  }
  function iniciar() {
    if (!token() || document.getElementById('bsPortalPlus')) return;
    var chips = document.getElementById('proChips'); if (!chips) return;
    var sec = chips.closest ? chips.closest('section') : chips.parentNode; if (!sec || !sec.parentNode) return;
    Promise.all([pedir('indicadores'), pedir('descansos_rl')]).then(function (R) {
      var I = R[0], D = R[1], h = '';
      if (I && I.ok) {
        var p = I.puntaje, col = p == null ? '#94a3b8' : p >= 90 ? '#15803d' : p >= 75 ? '#d97706' : '#b91c1c';
        h += chip(col, p == null ? '—' : p + '<small style="font-size:14px;font-weight:600"> / 100</small>', 'Indicadores del mes (' + (I.medidos || 0) + ' de 6 con datos)', 'modulos/estadisticas.html', 'Ver los indicadores de Bienestar');
      }
      if (D && D.ok && D.kpis) {
        var k = D.kpis, sin = k.rojoSinExpediente;
        h += chip(sin ? '#b91c1c' : '#15803d', sin == null ? (k.rojo || 0) : sin, sin == null ? 'Pasaron los 20 días de descanso' : 'Pasaron 20 días de descanso sin expediente de subsidio', 'modulos/descansos.html?tab=rrll', 'Ver los descansos registrados en el Sistema RR.LL.');
        h += chip('#0369a1', k.vigentesHoy || 0, 'Descansos médicos vigentes hoy', 'modulos/descansos.html?tab=rrll', 'Ver los descansos registrados en el Sistema RR.LL.');
      }
      if (!h || document.getElementById('bsPortalPlus')) return;
      var nueva = document.createElement('section'); nueva.className = 'sect'; nueva.id = 'bsPortalPlus';
      nueva.innerHTML = '<h2>Resumen del área <span>indicadores y descansos médicos del Sistema RR.LL. · toca un recuadro para abrirlo</span></h2><div class="pro-chips">' + h + '</div>';
      sec.parentNode.insertBefore(nueva, sec.nextSibling);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
