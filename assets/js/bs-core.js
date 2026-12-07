/* =========================================================================
 * BS-CORE · Funciones compartidas por todos los módulos
 * Bienestar Social · Unifrutti Group
 * -------------------------------------------------------------------------
 * Antes, api(), esc() y logout() estaban copiadas en cada módulo (10 veces).
 * Ahora viven aquí: un arreglo se hace una sola vez y aplica a todo el sistema.
 *
 * USO: <script src="../assets/js/bs-core.js"></script> en el <head>, después
 *      de modal-system.js y bs-mejoras.js. Cada módulo sigue declarando su
 *      BS_API_URL; estas funciones la leen al momento de llamarlas.
 * ========================================================================= */
(function () {
  'use strict';
  if (window.__BS_CORE__) return; window.__BS_CORE__ = true;

  function urlApi() {
    try { if (typeof BS_API_URL === 'string' && BS_API_URL) return BS_API_URL; } catch (e) {}
    return window.BS_API_URL || 'https://script.google.com/macros/s/AKfycbyJIUtdpApEc35Jj4ZNP-3ONqGe64J1VhaRvkt87vVUNTgSagrOgOS0T99eIt0-w3Yi/exec';
  }

  /* ---- Llamada al backend (token automático, manejo de 401 y errores legibles) ---- */
  window.api = async function api(action, payload) {
    var res;
    try {
      res = await fetch(urlApi(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ action: action, token: (window.bsToken ? bsToken() : '') }, payload || {}))
      });
    } catch (e) {
      throw new Error('Sin conexión con el servidor. Verifica tu internet e intenta de nuevo.');
    }
    if (!res.ok) throw new Error('El servidor respondió con error ' + res.status + '. Intenta de nuevo.');
    var j;
    try { j = await res.json(); } catch (e) { throw new Error('Respuesta inválida del servidor. Intenta de nuevo en unos segundos.'); }
    if (window.bsSesionInvalida && bsSesionInvalida(j)) throw new Error('Sesión expirada. Vuelve a iniciar sesión.');
    return j;
  };

  /* ---- Escape HTML ---- */
  window.esc = function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---- Cerrar sesión (limpia sesión y cachés) ---- */
  window.logout = async function logout() {
    var ok = window.appConfirm ? await appConfirm('¿Cerrar sesión?') : window.confirm('¿Cerrar sesión?');
    if (!ok) return;
    try { sessionStorage.setItem('bs_salio', '1'); } catch (e) {}   /* _BS_AUTO_ENTRADA_V1: no reingresar solo tras cerrar sesion */
    try {
      localStorage.removeItem('bienestarSocialAuth');
      Object.keys(localStorage).forEach(function (k) { if (k.indexOf('bs_cache_') === 0) localStorage.removeItem(k); });
      Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf('bs_cache_') === 0) sessionStorage.removeItem(k); });
    } catch (e) {}
    window.location.href = (location.pathname.indexOf('/modulos/') >= 0 ? '../' : '') + 'index.html';
  };

  /* ---- Utilidades de formato (disponibles para módulos nuevos) ---- */
  window.bsSoles = function (n) { return 'S/ ' + (Number(n) || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  window.bsFecha = function (v) { return v ? (window.bsFechaDMY ? bsFechaDMY(v) : v) : '—'; };
  window.bsEsAdmin = function (u) { u = u || {}; if (u.esAdminBS !== undefined) return u.esAdminBS === true || String(u.usuario || '').toLowerCase() === 'jtimoteo'; return /admin|geren/i.test(u.rol || '') || ['jtimoteo', 'ovilela'].indexOf(String(u.usuario || '').toLowerCase()) >= 0; };   /* _BS_SOLO_MARCADO_V1 */
  /* _BS_SOLO_MARCADO_V1 (07-dic-2026): si se entra DIRECTO a un modulo con una sesion anterior (sin alinear), se piden los permisos a
     Supabase (Acceso a Modulos) y la sesion queda como la deja el portal: modulos = casillas; administrador = casilla bs_admin o jtimoteo. */
  (function () {
    try {
      var s = JSON.parse(localStorage.getItem('bienestarSocialAuth') || 'null'); if (!s || !s.usuario || s.esAdminBS !== undefined) return;
      var tk = ''; try { tk = sessionStorage.getItem('rl_token') || s.rl_token || ''; } catch (e) { tk = s.rl_token || ''; } if (!tk) return;
      fetch('https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/bs/permisos?forceFunctionRegion=sa-east-1', { headers: { Authorization: 'Bearer ' + tk } })
        .then(function (r) { return r.json(); }).then(function (j) {
          if (!j || !j.success) return;
          var a = JSON.parse(localStorage.getItem('bienestarSocialAuth') || 'null'); if (!a || String(a.usuario).toLowerCase() !== String(s.usuario).toLowerCase()) return;
          var p = {}; Object.keys(j.permisos || {}).forEach(function (k) { if (j.permisos[k]) p[k] = true; });
          if (j.esAdmin) ['quejas', 'accidentes', 'hostigamiento', 'subsidios', 'rendiciones', 'panel', 'estadisticas'].forEach(function (k) { p[k] = true; });
          var jt = String(a.usuario || '').toLowerCase() === 'jtimoteo', antes = a.rol;
          a.permisos = p; a.permisosFuente = 'rrll'; a.permisos_fuente = 'rrll'; a.esAdminBS = jt || j.esAdmin === true;
          if (!a.rol_rrll) a.rol_rrll = a.rol || '';
          a.rol = a.esAdminBS ? (a.rol_rrll || a.rol) : (/admin|geren|coordinador|jef/i.test(a.rol_rrll || '') ? 'usuario' : (a.rol_rrll || a.rol));
          localStorage.setItem('bienestarSocialAuth', JSON.stringify(a));
          if (a.rol !== antes) location.reload();
        }).catch(function () {});
    } catch (e) {}
  })();
})();
