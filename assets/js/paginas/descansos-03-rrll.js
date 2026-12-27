/* Bienestar Social · modulos/descansos.html · bloque 3 · _BS_DM_RRLL_V1 (26-dic-2026, pedido de Joel)
   Pestaña "📥 Del Sistema RR.LL.": TODOS los descansos médicos que los supervisores registran como atenciones en el
   Sistema RR.LL. (CITT, descanso médico, CMP, maternidad, enfermedad profesional), para que Bienestar los revise sin
   tener que buscar DNI por DNI.
   · Solo lectura: no guarda ni cambia nada. Datos del servidor (Edge bs/descansos_rl), por la sede del usuario.
   · Días ÚNICOS del año por trabajador (los días repetidos entre documentos no se cuentan doble): 🟢 menos de 15 ·
     🟡 15 a 20 · 🔴 más de 20 (desde el día 21 corresponde subsidio EsSalud) · 🔵 maternidad / enfermedad profesional.
   · A los trabajadores en rojo les dice si ya tienen expediente en Subsidios del mismo año.
   Apagar: localStorage.bs_dm_rrll = 'off'. */
(function () {
  'use strict';
  if (window._BS_DM_RRLL_V1) return; window._BS_DM_RRLL_V1 = true;
  try { if (localStorage.getItem('bs_dm_rrll') === 'off') return; } catch (e) { return; }
  var URL = 'https://exdjzbfinppzatjyimxn.supabase.co/functions/v1/api/bs/descansos_rl?forceFunctionRegion=sa-east-1';
  var D = null, cargando = false, vista = 'trab', F = { q: '', sem: '', emp: '' };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function token() { try { return (JSON.parse(localStorage.getItem('bienestarSocialAuth') || '{}') || {}).rl_token || ''; } catch (e) { return ''; } }
  function dmy(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[3] + '/' + m[2] + '/' + m[1] : '—'; }
  var SEM = { rojo: ['🔴', 'Más de 20 días', '#fee2e2', '#991b1b'], ambar: ['🟡', '15 a 20 días', '#fef3c7', '#92400e'], verde: ['🟢', 'Menos de 15', '#dcfce7', '#166534'], azul: ['🔵', 'Maternidad / SCTR', '#dbeafe', '#1e40af'] };
  function chip(k, txt) { var s = SEM[k] || SEM.verde; return '<span style="display:inline-block;background:' + s[2] + ';color:' + s[3] + ';border-radius:999px;padding:2px 9px;font-size:12px;font-weight:700;white-space:nowrap">' + s[0] + ' ' + esc(txt || s[1]) + '</span>'; }

  function estilos() {
    if ($('dmRlEst')) return;
    var st = document.createElement('style'); st.id = 'dmRlEst';
    st.textContent = '#p-rrll .rl-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 14px}' +
      '#p-rrll .rl-k div{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px}#p-rrll .rl-k b{display:block;font-size:22px;line-height:1.2}' +
      '#p-rrll .rl-k span{font-size:12px;color:#64748b}#p-rrll .rl-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 12px}' +
      '#p-rrll .rl-bar input,#p-rrll .rl-bar select{padding:.5rem .7rem;border:1px solid #cbd5e1;border-radius:8px;font:inherit}#p-rrll .rl-bar input{flex:1;min-width:200px}' +
      '#p-rrll .rl-seg button{border:1px solid #cbd5e1;background:#fff;padding:.5rem .8rem;font:inherit;font-weight:600;cursor:pointer}' +
      '#p-rrll .rl-seg button:first-child{border-radius:8px 0 0 8px}#p-rrll .rl-seg button:last-child{border-radius:0 8px 8px 0;border-left:0}' +
      '#p-rrll .rl-seg button.on{background:var(--bs-mod-dm,#be185d);border-color:var(--bs-mod-dm,#be185d);color:#fff}' +
      '#p-rrll table{width:100%;border-collapse:collapse;font-size:13px}#p-rrll th{background:#f1f5f9;text-align:left;padding:8px 10px;white-space:nowrap}' +
      '#p-rrll td{padding:8px 10px;border-top:1px solid #e2e8f0;vertical-align:top}#p-rrll .rl-nota{font-size:12px;color:#64748b;margin:10px 0 0}' +
      '#p-rrll .rl-scroll{overflow-x:auto}';
    document.head.appendChild(st);
  }

  function filtrar(lista) {
    var q = F.q.trim().toLowerCase();
    return lista.filter(function (x) {
      var sem = x.semaforo || x.estado;   /* registros traen 'semaforo'; trabajadores, 'estado' */
      if (F.sem && sem !== F.sem) return false;
      if (F.emp && String(x.empresa || '').toUpperCase().indexOf(F.emp) < 0) return false;
      if (q && (x.dni + ' ' + x.nombre + ' ' + (x.fundo || '') + ' ' + (x.supervisor || '') + ' ' + (x.documento || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function tablaTrab() {
    var L = filtrar(D.trabajadores || []);
    if (!L.length) return '<div class="bs-text-muted" style="padding:1.5rem 0;text-align:center">' + ((D.trabajadores || []).length ? 'Ningún trabajador coincide con el filtro.' : 'Ningún trabajador llega a 15 días de descanso este año ni tiene maternidad / enfermedad profesional vigente. ✅') + '</div>';
    return '<div class="rl-scroll"><table><thead><tr><th>Semáforo</th><th>Trabajador</th><th>DNI</th><th>Empresa · Fundo</th><th>Días del año</th><th>Subsidio EsSalud</th><th>Expediente en Subsidios</th><th>Último documento</th><th>Supervisor</th></tr></thead><tbody>' +
      L.map(function (t) {
        var sub = t.estado === 'rojo' ? 'Desde el <b>' + dmy(t.desde) + '</b>' + (t.enQuincena ? ' · <b>esta quincena</b>' : '') : t.estado === 'ambar' ? 'Faltan ' + t.faltan + ' día(s)' : '—';
        var exp = t.estado !== 'rojo' ? '—' : t.conExpediente === true ? '<span style="color:#166534;font-weight:700">✔ Sí</span>' : t.conExpediente === false ? '<span style="color:#991b1b;font-weight:700">✖ Falta</span>' : 'Sin dato';
        var u = t.ultimo || {};
        return '<tr><td>' + chip(t.estado, t.estado === 'azul' ? (t.maternidad ? 'Maternidad' : 'Enf. profesional') : null) + '</td><td><b>' + esc(t.nombre) + '</b></td><td>' + esc(t.dni) + '</td><td>' + esc(t.empresa) + (t.fundo ? ' · ' + esc(t.fundo) : '') +
          '</td><td style="font-weight:700;text-align:center">' + t.dias + '</td><td>' + sub + '</td><td>' + exp + '</td><td>' + esc(u.doc || '') + '<br><span style="color:#64748b">' + dmy(u.ini) + ' al ' + dmy(u.fin) + ' · atención N° ' + esc(u.nro) + '</span></td><td>' + esc(t.supervisor) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }
  function tablaReg() {
    if (!D.registros) return '<div class="bs-text-center" style="padding:2rem"><div class="bs-spinner bs-spinner-dark" style="margin:0 auto"></div><p class="rl-nota">Trayendo todos los registros del año…</p></div>';
    var L = filtrar(D.registros || []);
    if (!L.length) return '<div class="bs-text-muted" style="padding:1.5rem 0;text-align:center">' + ((D.registros || []).length ? 'Ningún registro coincide con el filtro.' : 'No hay descansos médicos registrados en el Sistema RR.LL. para este año.') + '</div>';
    var tope = 400, mas = L.length > tope;
    return '<div class="rl-scroll"><table><thead><tr><th>Inicio</th><th>Fin</th><th>Días</th><th>Trabajador</th><th>DNI</th><th>Empresa · Fundo</th><th>Documento</th><th>Acumulado del año</th><th>Atención</th><th>Supervisor</th></tr></thead><tbody>' +
      L.slice(0, tope).map(function (x) {
        return '<tr><td>' + dmy(x.inicio) + '</td><td>' + dmy(x.fin) + (x.vigente ? '<br><span style="color:#0369a1;font-weight:700;font-size:12px">Vigente hoy</span>' : '') + '</td><td style="text-align:center">' + x.dias + '</td><td><b>' + esc(x.nombre) + '</b></td><td>' + esc(x.dni) +
          '</td><td>' + esc(x.empresa) + (x.fundo ? ' · ' + esc(x.fundo) : '') + '</td><td>' + esc(x.documento) + '</td><td>' + chip(x.semaforo, x.semaforo === 'azul' ? 'No suma a los 20' : x.acumulado + ' día(s)') + '</td><td>N° ' + esc(x.nro) + '<br><span style="color:#64748b">' + esc(x.estado) + '</span></td><td>' + esc(x.supervisor) + '</td></tr>';
      }).join('') + '</tbody></table></div>' + (mas ? '<p class="rl-nota">Se muestran los primeros ' + tope + ' de ' + L.length + '. Usa el buscador o descarga el Excel para verlos todos.</p>' : '');
  }
  function pintar() {
    var c = $('p-rrll'); if (!c || !D) return;
    var k = D.kpis || {}, anioAct = new Date().getFullYear(), ops = '';
    for (var a = anioAct; a >= anioAct - 2; a--) ops += '<option value="' + a + '"' + (a === D.anio ? ' selected' : '') + '>' + a + '</option>';
    c.innerHTML = '<div class="rl-k">' +
      '<div><b>' + (k.registros || 0) + '</b><span>Descansos registrados en ' + D.anio + '</span></div>' +
      '<div><b>' + (k.trabajadores || 0) + '</b><span>Trabajadores</span></div>' +
      '<div><b>' + (k.vigentesHoy || 0) + '</b><span>Vigentes hoy</span></div>' +
      '<div><b>' + (k.diasIncapacidad || 0) + '</b><span>Días de incapacidad (únicos)</span></div>' +
      '<div><b style="color:#991b1b">' + (k.rojo || 0) + '</b><span>🔴 Pasaron los ' + D.umbral + ' días</span></div>' +
      '<div><b style="color:#92400e">' + (k.ambar || 0) + '</b><span>🟡 Entre 15 y ' + D.umbral + ' días</span></div>' +
      '<div><b style="color:#991b1b">' + (k.rojoSinExpediente == null ? '—' : k.rojoSinExpediente) + '</b><span>En rojo sin expediente de Subsidio</span></div>' +
      '</div><div class="rl-bar"><span class="rl-seg"><button data-v="trab" class="' + (vista === 'trab' ? 'on' : '') + '">Por trabajador (alertas)</button><button data-v="reg" class="' + (vista === 'reg' ? 'on' : '') + '">Todos los registros</button></span>' +
      '<select id="rlAnio">' + ops + '</select><select id="rlSem"><option value="">Semáforo: todos</option><option value="rojo">🔴 Más de 20</option><option value="ambar">🟡 15 a 20</option><option value="verde">🟢 Menos de 15</option><option value="azul">🔵 Maternidad / SCTR</option></select>' +
      '<select id="rlEmp"><option value="">Empresa: todas</option><option>RAPEL</option><option>VERFRUT</option></select>' +
      '<input id="rlQ" type="search" placeholder="Buscar DNI, nombre, fundo, supervisor…"><button class="bs-btn bs-btn-outline" id="rlRec">↻ Actualizar</button><button class="bs-btn bs-btn-outline" id="rlXls">⬇️ Excel</button></div>' +
      '<div id="rlTabla">' + (vista === 'trab' ? tablaTrab() : tablaReg()) + '</div>' +
      '<p class="rl-nota">Origen: atenciones del Sistema RR.LL. registradas por los supervisores (solo lectura). Se cuentan los días únicos del año de CITT, descanso médico y CMP; maternidad y enfermedad profesional se muestran aparte. Corte: ' + dmy(D.hoy) + '.' + (D.recortado ? ' Hay más registros de los que se muestran.' : '') + '</p>';
    $('rlSem').value = F.sem; $('rlEmp').value = F.emp; $('rlQ').value = F.q;
    c.querySelectorAll('.rl-seg button').forEach(function (b) { b.onclick = function () { vista = b.getAttribute('data-v'); pintar(); if (vista === 'reg' && !D.registros) cargar(D.anio, true); }; });
    $('rlAnio').onchange = function () { cargar(this.value, vista === 'reg'); };
    $('rlSem').onchange = function () { F.sem = this.value; $('rlTabla').innerHTML = vista === 'trab' ? tablaTrab() : tablaReg(); };
    $('rlEmp').onchange = function () { F.emp = this.value; $('rlTabla').innerHTML = vista === 'trab' ? tablaTrab() : tablaReg(); };
    $('rlQ').oninput = function () { F.q = this.value; $('rlTabla').innerHTML = vista === 'trab' ? tablaTrab() : tablaReg(); };
    $('rlRec').onclick = function () { cargar(D.anio, vista === 'reg'); };
    $('rlXls').onclick = excel;
    var n = $('nRrll'); if (n) n.textContent = k.registros ? '(' + k.registros + ')' : '';
  }
  function excel() {
    if (D && !D.registros) { pendienteExcel = true; cargar(D.anio, true); return; }   /* el Excel lleva todos los registros: se piden primero */
    if (!window.XLSX || !D) { if (window.rlAvisar) rlAvisar('No se pudo preparar el Excel. Recarga la página e intenta de nuevo.'); return; }
    var wb = XLSX.utils.book_new();
    var t = [['Semáforo', 'Trabajador', 'DNI', 'Empresa', 'Fundo', 'Días del año', 'Subsidio desde', 'Faltan días', 'Expediente en Subsidios', 'Último documento', 'Inicio', 'Fin', 'Atención N°', 'Supervisor']].concat((D.trabajadores || []).map(function (x) {
      var u = x.ultimo || {}; return [(SEM[x.estado] || SEM.verde)[1], x.nombre, x.dni, x.empresa, x.fundo, x.dias, x.desde || '', x.estado === 'ambar' ? x.faltan : '', x.estado !== 'rojo' ? '' : x.conExpediente === true ? 'Sí' : x.conExpediente === false ? 'Falta' : 'Sin dato', u.doc || '', u.ini || '', u.fin || '', u.nro || '', x.supervisor]; }));
    var r = [['Inicio', 'Fin', 'Días', 'Vigente hoy', 'Trabajador', 'DNI', 'Empresa', 'Fundo', 'Documento', 'Acumulado del año', 'Semáforo', 'Atención N°', 'Estado de la atención', 'Fecha de atención', 'Supervisor']].concat((D.registros || []).map(function (x) {
      return [x.inicio, x.fin, x.dias, x.vigente ? 'Sí' : '', x.nombre, x.dni, x.empresa, x.fundo, x.documento, x.acumulado, (SEM[x.semaforo] || SEM.verde)[1], x.nro, x.estado, x.fecha_atencion, x.supervisor]; }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(t), 'Alertas por trabajador');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(r), 'Registros');
    XLSX.writeFile(wb, 'Descansos_medicos_RRLL_' + D.anio + '_' + D.hoy + '.xlsx');
    try { if (typeof window.api === 'function') window.api('bs_registrarEvento', { accion: 'EXPORTAR', modulo: 'descansos', detalle: 'Descansos del Sistema RR.LL. ' + D.anio + ' (' + (D.registros || []).length + ' registros)' })['catch'](function () {}); } catch (e) {}
  }
  var pendienteExcel = false;
  function cargar(anio, conReg) {
    var c = $('p-rrll'); if (!c || cargando) return;
    var tk = token();
    if (!tk) { c.innerHTML = '<div class="bs-alert bs-alert-danger">Para ver los descansos del Sistema RR.LL. vuelve a iniciar sesión.</div>'; return; }
    cargando = true;
    if (!D) c.innerHTML = '<div class="bs-text-center" style="padding:2rem"><div class="bs-spinner bs-spinner-dark" style="margin:0 auto"></div></div>';
    fetch(URL + (anio ? '&anio=' + encodeURIComponent(anio) : '') + (conReg ? '&registros=1' : ''), { headers: { Authorization: 'Bearer ' + tk } })
      .then(function (r) { return r.json().then(function (j) { j = j || {}; j.__http = r.status; return j; }); })
      .then(function (j) {
        cargando = false;
        if (!j.ok) { pendienteExcel = false; c.innerHTML = '<div class="bs-alert bs-alert-danger">' + esc(j.message || j.error || (j.__http === 403 ? 'No tienes permiso para ver los descansos.' : 'No se pudo cargar. Intenta de nuevo.')) + '</div>'; return; }
        D = j; pintar();
        if (pendienteExcel) { pendienteExcel = false; if (D.registros) excel(); }
      })['catch'](function () { cargando = false; pendienteExcel = false; c.innerHTML = '<div class="bs-alert bs-alert-danger">Sin conexión con el servidor. Intenta de nuevo.</div>'; });
  }
  function iniciar() {
    var tabs = $('tabs'); if (!tabs || $('tabRrll')) return;
    estilos();
    var b = document.createElement('button'); b.id = 'tabRrll'; b.setAttribute('data-t', 'rrll'); b.innerHTML = '📥 Del Sistema RR.LL. <span id="nRrll"></span>';
    var az = $('tabAzure'); tabs.insertBefore(b, az || null);
    var p = document.createElement('div'); p.id = 'p-rrll'; p.hidden = true;
    var pa = $('p-azure'); (pa ? pa.parentNode : tabs.parentNode).insertBefore(p, pa || null);
    tabs.addEventListener('click', function (e) {
      var bt = e.target.closest('button[data-t]'); if (!bt) return;
      p.hidden = bt.getAttribute('data-t') !== 'rrll';
      if (!p.hidden && !D) cargar();
    });
    /* _BS_PORTAL_PLUS_V1: el portal abre esta pestaña directo con ?tab=rrll */
    try { if (/[?&]tab=rrll\b/.test(location.search)) setTimeout(function () { b.click(); }, 0); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
