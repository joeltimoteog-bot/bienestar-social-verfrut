/* ═════════════════════════════════════════════════════════════════════
   bs-avisos.js — _BS_AVISOS_V1 (26-dic-2026) · Centro de avisos de Bienestar
   Reemplaza los correos que mandaba Google (accidente nuevo, sugerencia nueva, vencimientos de quejas).
   · Botón 📬 en la barra de arriba (portal, panel y módulos) con el número de avisos sin ver.
   · Al abrirlo: vencimientos (vencidos / por vencer, por módulo) y los registros nuevos de los últimos 30 días.
   · Cada usuario ve solo los módulos que tiene permitidos y su sede (lo decide el servidor: Edge bs/avisos).
   · "Visto" se recuerda en este navegador (no se guarda nada en el servidor).
   Sin costo extra: se consulta al abrir la página y cada 5 minutos.  Apagar: localStorage.bs_avisos = 'off'.
   ═════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._BS_AVISOS_V1) return; window._BS_AVISOS_V1 = true;
  try { if (localStorage.getItem('bs_avisos') === 'off') return; } catch (e) { return; }
  var URL = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/bs/avisos?forceFunctionRegion=sa-east-1';
  var EN_MOD = location.pathname.indexOf('/modulos/') >= 0, PRE = EN_MOD ? '' : 'modulos/';
  var PAG = { accidentes: 'accidentes.html', sugerencias: 'sugerencias.html', quejas: 'quejas.html', hostigamiento: 'hostigamiento.html',
    subsidios: 'subsidios.html', descansos: 'descansos.html', gestion_social: 'gestion-social.html' };
  var ICO = { accidentes: '🚑', sugerencias: '💡', quejas: '📝', hostigamiento: '🛡️', subsidios: '💰', descansos: '🩺', gestion_social: '🤝' };
  var datos = null, btn = null, panel = null, reloj = null;

  function sesion() { try { return JSON.parse(localStorage.getItem('bienestarSocialAuth') || 'null') || {}; } catch (e) { return {}; } }
  function yo() { return String(sesion().usuario || '').toLowerCase(); }
  function claveVisto() { return 'bs_avisos_visto_' + yo(); }
  function visto() { try { return localStorage.getItem(claveVisto()) || ''; } catch (e) { return ''; } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pagDe(modulo) { var k = String(modulo || '').toLowerCase().replace(/\s+/g, '_'); for (var p in PAG) if (k.indexOf(p.slice(0, 6)) === 0) return PRE + PAG[p]; return ''; }
  function hace(iso) {
    var t = Date.parse(iso || ''); if (!t) return '';
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'ahora'; if (m < 60) return 'hace ' + m + ' min'; var h = Math.round(m / 60); if (h < 24) return 'hace ' + h + ' h';
    var d = Math.round(h / 24); return d === 1 ? 'ayer' : 'hace ' + d + ' días';
  }
  function nuevos() { var v = visto(), me = yo(); return ((datos && datos.items) || []).filter(function (x) { return x.fecha > v && String(x.por || '').toLowerCase() !== me; }); }
  function totVenc() { var r = 0, a = 0, V = (datos && datos.vencimientos) || {}; Object.keys(V).forEach(function (k) { r += V[k].rojo || 0; a += V[k].ambar || 0; }); return { rojo: r, ambar: a }; }

  function estilos() {
    if (document.getElementById('bsAvEst')) return;
    var st = document.createElement('style'); st.id = 'bsAvEst';
    st.textContent = '.bsav-btn{position:relative;cursor:pointer;border:1px solid rgba(0,51,160,.25);background:#fff;color:#0033A0;border-radius:10px;padding:6px 10px;font:600 13px system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px;margin-right:6px}' +
      '.bsav-btn:hover{background:#eef3ff}.bsav-btn.flot{position:fixed;left:16px;bottom:16px;z-index:9000;box-shadow:0 4px 14px rgba(0,0,0,.15)}' +
      '.bsav-n{min-width:18px;height:18px;border-radius:9px;background:#dc2626;color:#fff;font-size:11px;line-height:18px;text-align:center;padding:0 5px}' +
      '.bsav-n.cero{background:#94a3b8}.bsav-p{position:fixed;z-index:2147483000;width:min(380px,calc(100vw - 24px));max-height:70vh;overflow:auto;background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 18px 40px rgba(15,23,42,.22);font:13px system-ui,sans-serif}' +
      '.bsav-h{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid #eef2f7;font-weight:700;color:#0033A0;position:sticky;top:0;background:#fff}' +
      '.bsav-s{padding:8px 14px 4px;font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.04em}' +
      '.bsav-i{display:flex;gap:10px;padding:9px 14px;border-bottom:1px solid #f1f5f9;text-decoration:none;color:inherit}.bsav-i:hover{background:#f8fafc}' +
      '.bsav-i.nuevo{background:#f0f6ff}.bsav-t{font-weight:600}.bsav-m{color:#64748b;font-size:12px;margin-top:2px}' +
      '.bsav-r{color:#dc2626;font-weight:700}.bsav-a{color:#d97706;font-weight:700}.bsav-v{padding:14px;color:#64748b;text-align:center}' +
      '.bsav-x{border:0;background:#0033A0;color:#fff;border-radius:8px;padding:5px 10px;font:600 12px system-ui,sans-serif;cursor:pointer}' +
      'body.dark .bsav-p,html.dark .bsav-p,[data-theme=dark] .bsav-p{background:#0f172a;color:#e2e8f0;border-color:#1e293b}' +
      'body.dark .bsav-h,html.dark .bsav-h,[data-theme=dark] .bsav-h{background:#0f172a}';
    document.head.appendChild(st);
  }
  function ponerBoton() {
    if (btn) return;
    estilos();
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'bsav-btn'; btn.id = 'bsAvisosBtn';
    btn.title = 'Avisos de Bienestar'; btn.setAttribute('aria-label', 'Avisos de Bienestar');
    btn.innerHTML = '📬 <span class="bsav-n cero" id="bsAvisosN">0</span>';
    btn.onclick = function (ev) { ev.stopPropagation(); if (panel) cerrar(); else abrir(); };
    var dest = document.querySelector('.top .tools') || document.querySelector('.bs-topbar-user') || document.querySelector('.topbar .right');
    if (dest) dest.insertBefore(btn, dest.firstChild); else { btn.className += ' flot'; document.body.appendChild(btn); }
  }
  function pintarNumero() {
    if (!btn) return;
    var n = nuevos().length, v = totVenc(), el = document.getElementById('bsAvisosN');
    var total = n + v.rojo;
    el.textContent = total > 99 ? '99+' : String(total);
    el.className = 'bsav-n' + (total ? '' : ' cero');
    btn.title = 'Avisos de Bienestar: ' + n + ' nuevo(s), ' + v.rojo + ' vencido(s), ' + v.ambar + ' por vencer';
  }
  function cerrar() { if (panel) { panel.remove(); panel = null; } }
  function abrir() {
    cerrar(); if (!datos) return;
    panel = document.createElement('div'); panel.className = 'bsav-p'; panel.id = 'bsAvisosPanel';
    var r = btn.getBoundingClientRect(), w = Math.min(380, window.innerWidth - 24);
    panel.style.top = Math.min(r.bottom + 6, window.innerHeight - 120) + 'px';
    panel.style.left = Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12)) + 'px';
    var v = visto(), me = yo(), h = '<div class="bsav-h">📬 Avisos de Bienestar <button class="bsav-x" id="bsAvVisto">Marcar como visto</button></div>';
    var V = datos.vencimientos || {}, mods = Object.keys(V);
    h += '<div class="bsav-s">Vencimientos</div>';
    if (!mods.length) h += '<div class="bsav-v">Sin casos vencidos ni por vencer ✅</div>';
    mods.forEach(function (k) {
      var p = pagDe(k), c = V[k];
      h += '<a class="bsav-i" ' + (p ? 'href="' + esc(p) + '"' : '') + '><div>⏰</div><div><div class="bsav-t">' + esc(k) + '</div><div class="bsav-m">' +
        (c.rojo ? '<span class="bsav-r">' + c.rojo + ' vencido(s)</span>' : '') + (c.rojo && c.ambar ? ' · ' : '') + (c.ambar ? '<span class="bsav-a">' + c.ambar + ' por vencer</span>' : '') + '</div></div></a>';
    });
    var it = datos.items || [];
    h += '<div class="bsav-s">Registros nuevos · últimos 30 días</div>';
    if (!it.length) h += '<div class="bsav-v">' + (datos.activo === false ? 'Los avisos de registros nuevos aún no están activados.' : 'No hay registros nuevos.') + '</div>';
    it.slice(0, 50).forEach(function (x) {
      var nuevo = x.fecha > v && String(x.por || '').toLowerCase() !== me, p = pagDe(x.modulo);
      h += '<a class="bsav-i' + (nuevo ? ' nuevo' : '') + '" ' + (p ? 'href="' + esc(p) + '"' : '') + '><div>' + (ICO[x.modulo] || '🔔') + '</div><div><div class="bsav-t">' + esc(x.titulo) +
        (x.registro_id ? ' #' + esc(x.registro_id) : '') + (nuevo ? ' <span class="bsav-r">•</span>' : '') + '</div><div class="bsav-m">' +
        [x.empresa, x.por ? (String(x.por).toLowerCase() === me ? 'por ti' : 'por ' + x.por) : '', hace(x.fecha)].filter(Boolean).map(esc).join(' · ') + '</div></div></a>';
    });
    panel.innerHTML = h;
    document.body.appendChild(panel);
    document.getElementById('bsAvVisto').onclick = function (ev) {
      ev.stopPropagation();
      try { localStorage.setItem(claveVisto(), new Date().toISOString()); } catch (e) {}
      pintarNumero(); abrir();
    };
    panel.onclick = function (ev) { ev.stopPropagation(); };
  }
  document.addEventListener('click', function () { cerrar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });

  function cargar() {
    var tk = sesion().rl_token; if (!tk) return;
    fetch(URL, { headers: { Authorization: 'Bearer ' + tk } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.ok) return;
      datos = j; ponerBoton(); pintarNumero();
    })['catch'](function () {});
  }
  function iniciar() {
    if (!sesion().rl_token) return;
    cargar();
    reloj = setInterval(function () { if (!document.hidden) cargar(); }, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && datos && Date.now() - Date.parse(datos.generado || 0) > 60000) cargar(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
