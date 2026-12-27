/* ═════════════════════════════════════════════════════════════════════
   bs-indicadores.js — _BS_INDICADORES_V1 (26-dic-2026, pedido de Joel) · Indicadores de Bienestar (B1 a B6)
   Tarjeta al inicio de Estadísticas con los 6 indicadores del área, calculados en el servidor con datos reales
   de Supabase (Edge bs/indicadores). Solo cifras: ningún nombre ni DNI.
     B1 Atención registrada el mismo día · B2 Alertas de subsidio con expediente · B3 Hallazgos cerrados en plazo
     B4 Casos sociales con seguimiento al día · B5 Gestantes y lactancia al día · B6 Fundos con checklist de condiciones
   · Semáforo: verde cumple la meta · ámbar hasta 10 puntos por debajo · rojo más abajo · gris "sin datos" (no inventa 0% ni 100%).
   · Periodo: este mes, mes anterior, este año o fechas a elección (máximo un año).
   Capa aditiva: no cambia nada de lo que ya muestra la página.  Apagar: localStorage.bs_indicadores = 'off'.
   ═════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window._BS_INDICADORES_V1) return; window._BS_INDICADORES_V1 = true;
  try { if (localStorage.getItem('bs_indicadores') === 'off') return; } catch (e) { return; }
  var URL = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/bs/indicadores?forceFunctionRegion=sa-east-1';
  var caja = null, per = 'mes', D = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function token() { try { return (JSON.parse(localStorage.getItem('bienestarSocialAuth') || '{}') || {}).rl_token || ''; } catch (e) { return ''; } }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dmy(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function rango() {
    var h = new Date(), y = h.getFullYear(), m = h.getMonth();
    if (per === 'ant') return [ymd(new Date(y, m - 1, 1)), ymd(new Date(y, m, 0))];
    if (per === 'anio') return [y + '-01-01', ymd(h)];
    if (per === 'otro') { var a = document.getElementById('biDesde'), b = document.getElementById('biHasta'); if (a && b && a.value && b.value) return [a.value, b.value]; }
    return [ymd(new Date(y, m, 1)), ymd(h)];
  }
  var COL = { cumple: ['#15803d', '#dcfce7', 'Cumple'], riesgo: ['#b45309', '#fef3c7', 'En riesgo'], bajo: ['#b91c1c', '#fee2e2', 'Bajo la meta'], sin_datos: ['#64748b', '#f1f5f9', 'Sin datos'] };

  function estilos() {
    if (document.getElementById('biEst')) return;
    var st = document.createElement('style'); st.id = 'biEst';
    st.textContent = '#bsIndic{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:18px 18px 14px;margin:0 0 18px;box-shadow:0 1px 3px rgba(15,23,42,.05)}' +
      '#bsIndic .bi-h{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 12px}#bsIndic .bi-h h2{margin:0;font-size:18px;color:#0a2463}' +
      '#bsIndic .bi-h p{margin:2px 0 0;font-size:13px;color:#64748b}#bsIndic .bi-f{display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
      '#bsIndic .bi-f button{border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:5px 12px;font:600 12px system-ui,sans-serif;cursor:pointer;color:#334155}' +
      '#bsIndic .bi-f button.on{background:#0a2463;border-color:#0a2463;color:#fff}#bsIndic .bi-f input{padding:4px 8px;border:1px solid #cbd5e1;border-radius:8px;font:12px system-ui,sans-serif}' +
      '#bsIndic .bi-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}@media(max-width:980px){#bsIndic .bi-g{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){#bsIndic .bi-g{grid-template-columns:1fr}}' +
      '#bsIndic .bi-c{border:1px solid #e2e8f0;border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:6px;background:#fff}' +
      '#bsIndic .bi-t{display:flex;justify-content:space-between;font-size:12px;font-weight:700}#bsIndic .bi-n{font-size:14px;font-weight:700;color:#0f172a;min-height:34px}' +
      '#bsIndic .bi-v{font-size:28px;font-weight:800;line-height:1.1}#bsIndic .bi-b{height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden}#bsIndic .bi-b i{display:block;height:8px;border-radius:4px}' +
      '#bsIndic .bi-d{font-size:12px;color:#64748b;line-height:1.35}#bsIndic .bi-e{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:700}' +
      '#bsIndic .bi-p{font-size:12px;color:#64748b;margin:10px 0 0}@media print{#bsIndic .bi-f{display:none}}';
    document.head.appendChild(st);
  }
  function tarjeta(x) {
    var c = COL[x.estado] || COL.sin_datos, v = x.valor == null ? '—' : (String(x.valor).replace('.', ',') + '%');
    var extra = x.id === 'B3' && x.abiertosVencidos ? ' Hay <b>' + x.abiertosVencidos + '</b> abierto(s) con plazo vencido.' : '';
    return '<div class="bi-c" data-id="' + esc(x.id) + '" data-estado="' + esc(x.estado) + '"><div class="bi-t"><span style="color:#0f766e">' + esc(x.id) + (x.anual ? ' · anual' : '') + '</span><span style="color:' + c[0] + '">Meta ' + x.meta + '%</span></div>' +
      '<div class="bi-n">' + esc(x.nombre) + '</div><div class="bi-v" style="color:' + c[0] + '">' + v + '</div>' +
      '<div class="bi-b"><i style="width:' + (x.valor == null ? 0 : Math.max(2, Math.min(100, x.valor))) + '%;background:' + c[0] + '"></i></div>' +
      '<div><span class="bi-e" style="background:' + c[1] + ';color:' + c[0] + '">' + c[2] + '</span> <span class="bi-d">' + (x.den ? x.num + ' de ' + x.den : 'sin registros en el periodo') + (x.aproximado && x.den ? ' · aproximado' : '') + '</span></div>' +
      '<div class="bi-d">' + esc(x.nota) + extra + '</div></div>';
  }
  function pintar(cuerpo) {
    var r = rango(), bt = function (k, t) { return '<button data-p="' + k + '" class="' + (per === k ? 'on' : '') + '">' + t + '</button>'; };
    caja.innerHTML = '<div class="bi-h"><div><h2>🎯 Indicadores de Bienestar</h2><p>' + (D ? 'Del ' + dmy(D.periodo.desde) + ' al ' + dmy(D.periodo.hasta) + (D.puntaje == null ? '' : ' · puntaje general <b>' + D.puntaje + '</b> de 100 (' + D.medidos + ' de 6 indicadores con datos)') : 'Calculando…') + '</p></div>' +
      '<div class="bi-f">' + bt('mes', 'Este mes') + bt('ant', 'Mes anterior') + bt('anio', 'Este año') + bt('otro', 'Otras fechas') +
      (per === 'otro' ? ' <input type="date" id="biDesde" value="' + r[0] + '"> <input type="date" id="biHasta" value="' + r[1] + '"> <button data-p="ver" class="on">Ver</button>' : '') + '</div></div>' + cuerpo +
      (D ? '<p class="bi-p">Verde: cumple la meta · ámbar: hasta 10 puntos por debajo · rojo: más abajo · gris: sin registros en el periodo (no se inventa un porcentaje). Solo cifras del área y de tu sede.</p>' : '');
    caja.querySelectorAll('.bi-f button').forEach(function (b) {
      b.onclick = function () { var k = b.getAttribute('data-p'); if (k === 'ver') { cargar(); return; } per = k; if (k === 'otro') { pintar(D ? '<div class="bi-g">' + D.indicadores.map(tarjeta).join('') + '</div>' : ''); return; } cargar(); };
    });
  }
  function cargar() {
    var tk = token(); if (!tk) return;
    var r = rango();
    if (!D) pintar('<div class="bi-d" style="padding:14px 0">Calculando indicadores…</div>');
    fetch(URL + '&desde=' + encodeURIComponent(r[0]) + '&hasta=' + encodeURIComponent(r[1]), { headers: { Authorization: 'Bearer ' + tk } })
      .then(function (x) { return x.json().then(function (j) { j = j || {}; j.__http = x.status; return j; }); })
      .then(function (j) {
        if (j.__http === 403) { caja.remove(); return; }   /* sin permiso: la tarjeta no se muestra */
        if (!j.ok) { D = null; pintar('<div class="bi-d" style="padding:14px 0;color:#b91c1c">' + esc(j.message || 'No se pudieron calcular los indicadores. Intenta de nuevo.') + '</div>'); return; }
        D = j; pintar('<div class="bi-g">' + j.indicadores.map(tarjeta).join('') + '</div>');
      })['catch'](function () { D = null; pintar('<div class="bi-d" style="padding:14px 0;color:#b91c1c">Sin conexión con el servidor. Intenta de nuevo.</div>'); });
  }
  function iniciar() {
    if (!token()) return;
    var main = document.querySelector('main.bs-main'); if (!main || document.getElementById('bsIndic')) return;
    estilos();
    caja = document.createElement('section'); caja.id = 'bsIndic';
    var hero = main.querySelector('.bs-hero');
    if (hero && hero.nextSibling) main.insertBefore(caja, hero.nextSibling); else main.insertBefore(caja, main.firstChild);
    cargar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
