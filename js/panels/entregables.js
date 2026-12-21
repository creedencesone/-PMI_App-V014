// ============================================================
// ENTREGABLES DEL PROYECTO — Planificación PMI (B.2)
// Entregables por sitio y por hito (dataset del contratista).
// ============================================================
// Script clásico global: expone funciones en window para el HTML y los tests.
// Un entregable es un resultado verificable del proyecto: nombre, hito,
// sitio, estado, responsable y criterios de aceptación. Se puede crear a
// mano o importar desde cualquier contrato con la IA. Todo editable.

const ENT_ESTADOS = Object.freeze({
    // Vocabulario base PMI (se conserva para entregables manuales/legacy)
    pendiente: 'Pendiente',
    en_curso: 'En curso',
    entregado: 'Entregado',
    aceptado: 'Aceptado',
    rechazado: 'Rechazado',
    // Estados habituales de importación (se mantienen por compatibilidad)
    no_comenzado: 'No comenzado',
    en_desarrollo: 'En desarrollo',
    en_revision_interna: 'En revisión interna',
    con_observaciones: 'Con observaciones',
    entregado_indra: 'Entregado al cliente',
    aprobado: 'Aprobado',
    pend_desbloqueo_geci: 'Pendiente de desbloqueo del equipo',
    pend_desbloqueo_indra: 'Pendiente de desbloqueo del cliente',
    pend_actualizar: 'Pendiente de actualizar',
    no_aplica: 'No aplica'
});

// Grupo funcional de cada estado (KPIs, filtros y badges)
const ENT_GRUPOS = Object.freeze({
    pendiente: 'pendiente',
    no_comenzado: 'pendiente',
    pend_desbloqueo_geci: 'bloqueado',
    pend_desbloqueo_indra: 'bloqueado',
    pend_actualizar: 'sin_estado',
    no_aplica: 'no_aplica',
    en_curso: 'curso',
    en_desarrollo: 'curso',
    en_revision_interna: 'curso',
    con_observaciones: 'curso',
    entregado: 'cerrado',
    aceptado: 'cerrado',
    entregado_indra: 'cerrado',
    aprobado: 'cerrado',
    rechazado: 'otros'
});

const ENT_GRUPO_NOMBRE = Object.freeze({
    pendiente: 'Pendiente',
    curso: 'En curso',
    cerrado: 'Cerrado',
    bloqueado: 'Bloqueado',
    sin_estado: 'Sin estado',
    no_aplica: 'No aplica',
    otros: 'Otros'
});

function entGrupo(estado) {
    return ENT_GRUPOS[estado] || 'pendiente';
}

function entEsc(valor) {
    return typeof escapeHtml === 'function' ? escapeHtml(valor == null ? '' : String(valor)) : String(valor ?? '');
}

// Centinela de filtro: distingue "sin sitio/hito" del valor vacío que significa "todos".
const ENT_SIN_VALOR = '__sin__';

function entTexto(valor) {
    return String(valor == null ? '' : valor).trim();
}

function entLista() {
    if (typeof proyecto === 'undefined' || !proyecto) return [];
    if (!Array.isArray(proyecto.entregables)) proyecto.entregables = [];
    // Legado: importaciones antiguas sin id. Se repara en memoria para que
    // editar/eliminar/cambiar estado apunten siempre a la fila correcta.
    let maximo = proyecto.entregables.reduce((max, e) => {
        const n = Number(e && e.id);
        return Number.isFinite(n) && n > max ? n : max;
    }, 0);
    let base = Math.max(maximo, Date.now());
    proyecto.entregables.forEach(e => {
        if (e && (e.id == null || e.id === '')) e.id = ++base;
    });
    return proyecto.entregables;
}

/** Siguiente correlativo ENT-001, ENT-002... tolera importaciones sucias. */
function siguienteCodigoEntregable(lista) {
    const maximo = (lista || []).reduce((acc, e) => {
        const match = String((e && e.codigo) || '').match(/^ENT-(\d+)$/i);
        return match ? Math.max(acc, parseInt(match[1], 10)) : acc;
    }, 0);
    return `ENT-${String(maximo + 1).padStart(3, '0')}`;
}

function esEntregableEntregado(e) {
    return !!e && ['entregado', 'aceptado', 'entregado_indra', 'aprobado'].indexOf(e.estado) >= 0;
}

function resumenEntregables(lista) {
    const ents = lista || [];
    const grupo = e => entGrupo((e && e.estado) || 'pendiente');
    return {
        total: ents.length,
        pendientes: ents.filter(e => grupo(e) === 'pendiente').length,
        enCurso: ents.filter(e => grupo(e) === 'curso').length,
        entregados: ents.filter(e => grupo(e) === 'cerrado').length,
        aceptados: ents.filter(e => e.estado === 'aceptado' || e.estado === 'aprobado').length
    };
}

function puedeEditarEntregables() {
    if (typeof AuthSystem === 'undefined') return true;
    let proyectoId = localStorage.getItem('proyectoSeleccionado');
    if (proyectoId && typeof DataService !== 'undefined' && typeof DataService.resolveId === 'function') {
        proyectoId = DataService.resolveId(proyectoId);
    }
    // Entregables comparte el módulo gobernante de Requisitos (planificación).
    return AuthSystem.puedeEditarModulo(proyectoId, 'requisitos');
}

// ---------- Hitos y sitios del proyecto actual ----------

/** Hitos del cronograma Gantt, indexados por código WBS (o nombre si no hay código). */
function entHitosCronograma() {
    if (typeof proyecto === 'undefined' || !proyecto) return [];
    return (proyecto.elementosGantt || [])
        .filter(e => e && e.tipo === 'hito')
        .map(e => {
            const nombre = entTexto(e.nombre);
            const codigo = entTexto(e.codigo);
            const id = codigo || nombre;
            return id ? { id, codigo, nombre: nombre || codigo, corto: nombre || codigo } : null;
        })
        .filter(Boolean);
}

function entHitosConocidos() {
    const vistos = new Set();
    const elementos = entMapElementosCronograma();
    const resultado = [];
    entLista().forEach(e => {
        const h = entClaveHito(e.hito);
        if (!h || vistos.has(h)) return;
        vistos.add(h);
        const el = elementos.get(h);
        resultado.push(el
            ? { id: h, nombre: entTexto(el.nombre) || h, codigo: entTexto(el.codigo), corto: entTexto(el.nombre) || entTexto(el.codigo) || h }
            : { id: h, nombre: h });
    });
    return resultado;
}

/**
 * Clave canónica de un hito: el id del elemento del cronograma cuando el
 * texto coincide con su id, código o nombre; si no, el texto tal cual.
 * Así un entregable que guarda «H06», el nombre o el id numérico cae en la
 * misma columna, filtro y etiqueta.
 */
function entClaveHito(hito) {
    const texto = entTexto(hito);
    if (!texto) return '';
    return entIdDeHito(texto) || texto;
}

/** Elementos del cronograma en ejecución (o copia de planificación si aún no se abrió). */
function entElementosEjecucion() {
    if (typeof proyecto === 'undefined' || !proyecto) return [];
    if (Array.isArray(proyecto.elementosGanttEjecucion)) return proyecto.elementosGanttEjecucion;
    // Al abrir el cronograma en ejecución por primera vez se copia el de
    // planificación conservando los ids, así que sirve como referencia previa.
    return Array.isArray(proyecto.elementosGantt) ? proyecto.elementosGantt : [];
}

/** Actividades del cronograma en ejecución, en su orden, para asignar entregables. */
function entActividadesEjecucion() {
    const vistos = new Set();
    const resultado = [];
    entElementosEjecucion().forEach(e => {
        if (!e || (e.tipo !== 'actividad' && e.tipo !== 'tarea') || e.id == null || e.id === '') return;
        const id = String(e.id);
        if (vistos.has(id)) return;
        vistos.add(id);
        const codigo = entTexto(e.codigo);
        const nombre = entTexto(e.nombre) || 'Actividad';
        resultado.push({
            id,
            codigo,
            nombre,
            etiqueta: codigo && codigo !== nombre ? `${codigo} · ${nombre}` : nombre
        });
    });
    return resultado;
}

function entActividadEjecucionLabel(id) {
    const clave = entTexto(id);
    if (!clave) return '';
    const actividad = entActividadesEjecucion().find(a => String(a.id) === String(clave));
    return actividad ? actividad.etiqueta : `Actividad no disponible (${clave})`;
}

function entSitiosConocidos() {
    const vistos = new Set();
    return entLista().map(e => entTexto(e.sitio)).filter(s => {
        if (!s || vistos.has(s)) return false;
        vistos.add(s);
        return true;
    });
}

function entHitoLabel(hito) {
    const clave = entTexto(hito);
    if (!clave) return '—';
    const h = entHitosConocidos().find(x => x.id === entClaveHito(clave));
    return h ? (h.codigo && h.corto ? `${h.codigo} · ${h.corto}` : (h.nombre || h.id)) : clave;
}

function entOpcionesHito() {
    const vistos = [];
    entHitosConocidos().forEach(h => { if (vistos.indexOf(h.id) < 0) vistos.push(h.id); });
    entLista().forEach(e => {
        const h = entClaveHito(e.hito);
        if (h && vistos.indexOf(h) < 0) vistos.push(h);
    });
    return vistos.sort();
}

function entOpcionesSitio() {
    const vistos = entSitiosConocidos().slice();
    entLista().forEach(e => { const s = entTexto(e.sitio); if (s && vistos.indexOf(s) < 0) vistos.push(s); });
    return vistos.sort();
}

/** <datalist> con sugerencias únicas para los campos editables de hito/sitio. */
function entDatalistHtml(id, valores) {
    const unicos = [];
    (valores || []).forEach(v => {
        const valor = entTexto(v);
        if (valor && unicos.indexOf(valor) < 0) unicos.push(valor);
    });
    return `<datalist id="${id}">` + unicos.map(v => `<option value="${entEsc(v)}"></option>`).join('') + '</datalist>';
}

/** <select> de estados agrupado por grupo funcional (para filtros y filas). */
function entOpcionesEstadoHtml(seleccionado) {
    const orden = ['pendiente', 'curso', 'cerrado', 'bloqueado', 'sin_estado', 'no_aplica', 'otros'];
    const porGrupo = {};
    Object.keys(ENT_ESTADOS).forEach(clave => {
        const g = entGrupo(clave);
        if (!porGrupo[g]) porGrupo[g] = [];
        porGrupo[g].push(clave);
    });
    let html = '';
    orden.forEach(g => {
        if (!porGrupo[g]) return;
        html += `<optgroup label="${entEsc(ENT_GRUPO_NOMBRE[g] || g)}">`;
        porGrupo[g].forEach(clave => {
            html += `<option value="${entEsc(clave)}" ${String(seleccionado || '') === clave ? 'selected' : ''}>${entEsc(ENT_ESTADOS[clave])}</option>`;
        });
        html += '</optgroup>';
    });
    return html;
}

function entFiltroValor(id) {
    const el = document.getElementById(id);
    return el && el.value ? el.value : '';
}

function entFiltrar(lista, f) {
    const filtro = f || {};
    const estado = filtro.estado || '';
    const hito = filtro.hito || '';
    const sitio = filtro.sitio || '';
    const texto = entTexto(filtro.texto).toLowerCase();
    return lista.filter(e => {
        const sinSitio = !entTexto(e.sitio);
        const sinHito = !entTexto(e.hito);
        const coincideSitio = !sitio || (sitio === ENT_SIN_VALOR ? sinSitio : entTexto(e.sitio) === sitio);
        const coincideHito = !hito || (hito === ENT_SIN_VALOR ? sinHito : entClaveHito(e.hito) === hito);
        const coincideEstado = !estado || (e.estado || 'pendiente') === estado;
        const coincideTexto = !texto || `${e.codigo || ''} ${e.nombre || ''} ${e.responsable || ''} ${e.sitio || ''} ${entActividadEjecucionLabel(e.actividadEjecucionId)}`.toLowerCase().indexOf(texto) >= 0;
        return coincideSitio && coincideHito && coincideEstado && coincideTexto;
    });
}

/** Clic en una celda de la matriz: filtra por sitio+hito (o limpia si ya estaba activo). */
function entFiltrarMatriz(sitio, hito) {
    const selSitio = document.getElementById('entFiltroSitio');
    const selHito = document.getElementById('entFiltroHito');
    // Una celda "Sin sitio"/"Sin hito" usa el centinela para no confundirse con "Todos".
    const valorSitio = entTexto(sitio) || ENT_SIN_VALOR;
    const valorHito = entTexto(hito) || ENT_SIN_VALOR;
    const activo = selSitio && selHito && selSitio.value === valorSitio && selHito.value === valorHito;
    if (selSitio) selSitio.value = activo ? '' : valorSitio;
    if (selHito) selHito.value = activo ? '' : valorHito;
    renderizarEntregables();
}

// ============================================================
// Matriz EDT × hito (filas = EDT del cronograma, columnas = hitos)
// Las filas son los EDT del cronograma (en su orden); los entregables
// sin EDT (hito sin EDT en la jerarquía) van a «Común (todos)».
// ============================================================

/** Mapa de elementos del cronograma (planificación o en ejecución) por id. */
function entMapElementosCronograma() {
    const m = new Map();
    entElementosEjecucion().forEach(e => { if (e && e.id != null && !m.has(String(e.id))) m.set(String(e.id), e); });
    return m;
}

/** Resuelve el id del elemento del cronograma cuyo id/código/nombre coincide con el texto. */
function entIdDeHito(hito) {
    const id = entTexto(hito);
    if (!id) return '';
    const m = entMapElementosCronograma();
    if (m.has(id)) return id;
    for (const e of m.values()) {
        if (entTexto(e.codigo) === id || entTexto(e.nombre) === id) return String(e.id);
    }
    return '';
}

/** EDT (elemento tipo 'edt') más cercano por la jerarquía dependeDe de un hito. */
function entEdtDeHito(hito) {
    const id = entIdDeHito(hito);
    if (!id) return null;
    const m = entMapElementosCronograma();
    const visitar = (id, vistos) => {
        if (!id || vistos.has(id)) return null;
        vistos.add(id);
        const e = m.get(id);
        if (!e) return null;
        if (e.tipo === 'edt') return e;
        const dep = e.dependeDe;
        if (dep == null) return null;
        const padres = Array.isArray(dep) ? dep : [dep];
        for (const p of padres) { const r = visitar(String(p), vistos); if (r) return r; }
        return null;
    };
    return visitar(id, new Set());
}

/** Fila de la matriz de un entregable: su EDT (o «Común (todos)» si no hay). */
function entEdtFila(e) {
    if (!entTexto(e.hito)) return { clave: null, etiqueta: 'Común (todos)' };
    const edt = entEdtDeHito(e.hito);
    if (!edt) return { clave: null, etiqueta: 'Común (todos)' };
    return { clave: String(edt.id), etiqueta: entTexto(edt.nombre) || entTexto(edt.codigo) || `EDT ${String(edt.id)}` };
}

/** Filas de la matriz: un por EDT del cronograma (en su orden). */
function entFilasMatriz() {
    const filas = [];
    const vistos = new Set();
    entElementosEjecucion().forEach(e => {
        if (!e || e.tipo !== 'edt') return;
        const clave = String(e.id);
        if (vistos.has(clave)) return;
        vistos.add(clave);
        filas.push({ clave, etiqueta: entTexto(e.nombre) || entTexto(e.codigo) || clave });
    });
    return filas;
}

/** Columnas de la matriz: hitos del cronograma (con su nombre) más los hitos que tengan entregables. */
function entColumnasMatriz(lista) {
    const columnas = [];
    const vistos = new Set();
    const elementos = entMapElementosCronograma();
    entElementosEjecucion().forEach(e => {
        if (!e || e.tipo !== 'hito') return;
        const id = String(e.id);
        if (vistos.has(id)) return;
        vistos.add(id);
        columnas.push({ id, codigo: entTexto(e.codigo), nombre: entTexto(e.nombre) || entTexto(e.codigo) || id });
    });
    (lista || []).forEach(e => {
        const h = entClaveHito(e.hito);
        if (!h || vistos.has(h)) return;
        vistos.add(h);
        const el = elementos.get(h);
        columnas.push({ id: h, codigo: el ? entTexto(el.codigo) : '', nombre: el ? (entTexto(el.nombre) || h) : h });
    });
    return columnas;
}

/** Conteo de entregables de una fila (EDT) y columna (hito). */
function entConteoMatriz(lista, clave, idHito) {
    return lista.filter(e => {
        if (entEdtFila(e).clave !== clave) return false;
        if (idHito === 'Sin hito') return !entTexto(e.hito);
        return entClaveHito(e.hito) === idHito;
    }).length;
}

// Paleta de sombreado de las celdas de la matriz (grados de claro a oscuro).
const ENT_MATIZRA_PALETA = ['#F1F5F9', '#E2E8F0', '#CBD5E1', '#94A3B8', '#64748B', '#475569', '#1E293B'];

/** Sombra (fondo y color de texto) según el conteo relativo al máximo. */
function entSombraMatriz(n, maximo) {
    if (!maximo) return { fondo: 'transparent', texto: 'var(--text-muted, #9CA3AF)' };
    const proporcion = Math.min(1, Math.max(0, n / maximo));
    const idx = Math.max(0, Math.min(ENT_MATIZRA_PALETA.length - 1, Math.round(proporcion * ENT_MATIZRA_PALETA.length)));
    return { fondo: ENT_MATIZRA_PALETA[idx], texto: idx >= ENT_MATIZRA_PALETA.length - 2 ? '#FFFFFF' : '#1E293B' };
}

/** Filtra el resto de filtros al hacer clic en una celda/columna de la matriz. */
function entFiltrarMatrizCelda(hito) {
    const selHito = document.getElementById('entFiltroHito');
    if (selHito) {
        const valor = (hito === 'Sin hito') ? ENT_SIN_VALOR : hito;
        selHito.value = (selHito.value === valor) ? '' : valor;
    }
    renderizarEntregables();
}

// ---------- Render ----------

function renderEntKpis(lista) {
    const r = resumenEntregables(lista);
    const avance = r.total ? Math.round((r.entregados / r.total) * 100) : 0;
    const set = (id, valor) => { const el = document.getElementById(id); if (el) el.textContent = String(valor); };
    set('entKpiTotal', r.total);
    set('entKpiPendientes', r.pendientes);
    set('entKpiCurso', r.enCurso);
    set('entKpiCerrados', r.entregados);
    set('entKpiAvance', avance + '%');
}

function renderEntMatriz(lista) {
    const tabla = document.getElementById('entMatrizTabla');
    if (!tabla) return;
    if (!lista || !lista.length) {
        tabla.innerHTML = '<tbody><tr><td class="u-text-center">Sin entregables que mostrar.</td></tr></tbody>';
        return;
    }
    // Columnas: hitos del cronograma y «Sin hito» si hay entregables sin hito.
    const columnas = entColumnasMatriz(lista);
    if (lista.some(e => !entTexto(e.hito))) columnas.push({ id: 'Sin hito', nombre: 'Sin hito' });
    // Filas: EDTs del cronograma y «Común (todos)» si hay entregables sin EDT.
    const filas = entFilasMatriz();
    if (lista.some(e => !entEdtFila(e).clave) && !filas.some(f => f.clave === null)) {
        filas.push({ clave: null, etiqueta: 'Común (todos)' });
    }
    // Celdas y máximo de conteo (para el sombreado).
    let maximo = 0;
    const celdas = [];
    filas.forEach(f => {
        const filaConteos = [];
        columnas.forEach(c => { filaConteos.push(entConteoMatriz(lista, f.clave, c.id)); });
        celdas.push(filaConteos);
    });
    celdas.forEach(fila => fila.forEach(n => { if (n > maximo) maximo = n; }));
    // Totales por fila y por columna.
    const totalFila = filas.map(f => lista.filter(e => entEdtFila(e).clave === f.clave).length);
    const totalCol = columnas.map((c, i) => celdas.reduce((s, fila) => s + fila[i], 0));
    const totalGeneral = lista.length;

    let html = '<thead><tr><th scope="col" class="ent-matriz-col-fila">EDT</th>';
    columnas.forEach(c => {
        html += `<th scope="col" class="ent-matriz-col-hito" data-hito="${entEsc(c.id)}" onclick="entFiltrarMatrizCelda(this.dataset.hito)" title="${entEsc(c.codigo || c.id)} · ${entEsc(c.nombre)}"><span class="ent-matriz-hito-cod">${entEsc(c.codigo || c.id)}</span><span class="ent-matriz-hito-nom">${entEsc(c.nombre)}</span></th>`;
    });
    html += '<th scope="col" class="ent-matriz-col-total">Total</th></tr></thead><tbody>';
    filas.forEach((f, fi) => {
        html += `<tr><th scope="row" class="ent-matriz-fila">${entEsc(f.etiqueta)}</th>`;
        celdas[fi].forEach((n, ci) => {
            const c = columnas[ci];
            if (!n) {
                html += `<td class="ent-matriz-celda ent-matriz-celda--vacia" data-hito="${entEsc(c.id)}" onclick="entFiltrarMatrizCelda(this.dataset.hito)" title="${entEsc(f.etiqueta)} · ${entEsc(c.id)}: 0">·</td>`;
            } else {
                const s = entSombraMatriz(n, maximo);
                html += `<td class="ent-matriz-celda" style="background:${s.fondo};color:${s.texto}" data-hito="${entEsc(c.id)}" onclick="entFiltrarMatrizCelda(this.dataset.hito)" title="${entEsc(f.etiqueta)} · ${entEsc(c.id)}: ${n}">${n}</td>`;
            }
        });
        html += `<td class="ent-matriz-total">${totalFila[fi]}</td></tr>`;
    });
    html += '<tr><th scope="row" class="ent-matriz-fila">Total</th>';
    totalCol.forEach((t, i) => {
        html += `<td class="ent-matriz-celda ent-matriz-celda--total">${t}</td>`;
    });
    html += `<td class="ent-matriz-total">${totalGeneral}</td></tr>`;
    html += '</tbody>';
    tabla.innerHTML = html;
}

/** Tarjeta «Avance por hito»: porcentaje global y detalle por hito con barras. */
function renderEntAvance(lista) {
    const cont = document.getElementById('entAvance');
    if (!cont) return;
    const total = lista ? lista.length : 0;
    const cerrados = (lista || []).filter(esEntregableEntregado).length;
    const enCurso = (lista || []).filter(e => entGrupo((e && e.estado) || 'pendiente') === 'curso').length;
    const pendientes = total - cerrados - enCurso;
    const pct = total ? Math.round((cerrados / total) * 100) : 0;
    // Columnas de hito (mismas que en la matriz).
    const columnas = entColumnasMatriz(lista);
    if (lista && lista.some(e => !entTexto(e.hito))) columnas.push({ id: 'Sin hito', nombre: 'Sin hito' });
    let html = '<div class="ent-avance-titulo">Avance por hito</div>';
    html += '<div class="ent-avance-nota">Cerrados = Aprobado + Entregado a INDRA</div>';
    html += `<div class="ent-avance-resumen"><span class="ent-avance-pct">${pct}%</span><span class="ent-avance-resumen-text">${cerrados} cerrados · ${enCurso} en curso · ${pendientes} pendientes</span></div>`;
    html += `<div class="ent-avance-total">sobre ${total} entregable${total === 1 ? '' : 's'} aplicables</div>`;
    html += '<ul class="ent-avance-list">';
    columnas.forEach(c => {
        const del = (lista || []).filter(e => (c.id === 'Sin hito' ? !entTexto(e.hito) : entClaveHito(e.hito) === c.id));
        const cerr = del.filter(esEntregableEntregado).length;
        const cur = del.filter(e => entGrupo((e && e.estado) || 'pendiente') === 'curso').length;
        const totalH = del.length;
        const fracc = totalH ? cerr / totalH : 0;
        const fraccCur = totalH ? cur / totalH : 0;
        const fraccPen = totalH ? (totalH - cerr - cur) / totalH : 0;
        const p = totalH ? Math.round((cerr / totalH) * 100) : 0;
        html += `<li class="ent-avance-fila">
            <span class="ent-avance-hito">${entEsc(c.codigo || c.id)} · ${entEsc(c.nombre)}</span>
            <span class="ent-avance-fila-res">${cerr}/${totalH} · ${p}%</span>
            <span class="ent-avance-bar" role="img" aria-label="${cerr} cerrados, ${cur} en curso, ${totalH - cerr - cur} pendientes">
                <span class="ent-avance-bar-cerrado" style="width:${Math.round(fracc * 100)}%"></span>
                <span class="ent-avance-bar-curso" style="width:${Math.round(fraccCur * 100)}%"></span>
                <span class="ent-avance-bar-pendiente" style="width:${Math.round(fraccPen * 100)}%"></span>
            </span>
        </li>`;
    });
    html += '</ul>';
    html += '<div class="ent-avance-leyenda">';
    html += '<span class="ent-avance-leyenda-item"><span class="ent-avance-leyenda-sq ent-avance-leyenda-cerrado"></span>Cerrados</span>';
    html += '<span class="ent-avance-leyenda-item"><span class="ent-avance-leyenda-sq ent-avance-leyenda-en-curso"></span>En curso</span>';
    html += '<span class="ent-avance-leyenda-item"><span class="ent-avance-leyenda-sq ent-avance-leyenda-pendiente"></span>Pendientes</span>';
    html += '</div>';
    cont.innerHTML = html;
}

function renderizarEntregables() {
    const lista = entLista();
    const f = {
        texto: entFiltroValor('entFiltroTexto').trim().toLowerCase(),
        estado: entFiltroValor('entFiltroEstado'),
        hito: entFiltroValor('entFiltroHito'),
        sitio: entFiltroValor('entFiltroSitio')
    };
    const editable = puedeEditarEntregables();

    // Poblar filtros (hito, sitio) conservando la selección actual
    const poblar = (id, opciones) => {
        const sel = document.getElementById(id);
        if (!sel) return;
        const valor = sel.value;
        let html = `<option value="">${id === 'entFiltroHito' ? 'Todos los hitos' : 'Todos los sitios'}</option>`;
        opciones.forEach(op => {
            const v = typeof op === 'object' ? op.value : op;
            const label = typeof op === 'object' ? op.label : op;
            html += `<option value="${entEsc(v)}" ${valor === v ? 'selected' : ''}>${entEsc(label)}</option>`;
        });
        sel.innerHTML = html;
        sel.value = valor;
    };
    poblar('entFiltroHito', entOpcionesHito().map(h => ({ value: h, label: entHitoLabel(h) })).concat([{ value: ENT_SIN_VALOR, label: 'Sin hito' }]));
    poblar('entFiltroSitio', entOpcionesSitio().concat([{ value: ENT_SIN_VALOR, label: 'Sin sitio' }]));
    // Estado: opciones agrupadas por grupo funcional
    const selEstado = document.getElementById('entFiltroEstado');
    if (selEstado) {
        const valor = selEstado.value;
        selEstado.innerHTML = '<option value="">Todos los estados</option>' + entOpcionesEstadoHtml(valor);
        selEstado.value = valor;
    }

    const filtrados = entFiltrar(lista, f);

    renderEntKpis(lista);
    renderEntMatriz(filtrados);
    renderEntAvance(filtrados);

    const tbody = document.getElementById('entregablesBody');
    if (tbody) {
        tbody.innerHTML = filtrados.map(e => {
            const estado = e.estado || 'pendiente';
            const idSeguro = entEsc(String(e.id));
            const sitio = entEsc(e.sitio || '—');
            const hito = entEsc(entHitoLabel(e.hito) || '—');
            const actividad = entEsc(entActividadEjecucionLabel(e.actividadEjecucionId) || '—');
            const codigo = entEsc(e.codigo || '—');
            const documento = entEsc(e.nombre || '—');
            const responsable = entEsc(e.responsable || '—');
            const fecha = entEsc(e.fechaEntrega || '—');
            const observaciones = entEsc(e.descripcion || '—');
            const estadoCelda = editable
                ? `<select class="ent-est-sel" data-id="${idSeguro}" aria-label="Estado de ${entEsc(codigo)}" onchange="cambiarEstadoEntregable(this.dataset.id, this.value)">${entOpcionesEstadoHtml(estado)}</select>`
                : `<span class="req-badge req-badge--estado">${entEsc(ENT_ESTADOS[estado] || estado)}</span>`;
            return `<tr>
                <td>${sitio}</td>
                <td>${hito}</td>
                <td>${actividad}</td>
                <td>${editable ? `<button type="button" class="ent-codigo-btn" data-id="${idSeguro}" onclick="abrirModalEntregable(this.dataset.id)" aria-label="Editar ${entEsc(codigo)}">${codigo}</button>` : codigo}</td>
                <td>${documento}</td>
                <td>${responsable}</td>
                <td>${estadoCelda}</td>
                <td>${fecha}</td>
                <td>${fecha}</td>
                <td>${observaciones}</td>
            </tr>`;
        }).join('') || '<tr><td colspan="10" class="u-text-center">No hay entregables que coincidan con los filtros.</td></tr>';
    }

    const resumen = resumenEntregables(lista);
    const resumenEl = document.getElementById('entResumen');
    if (resumenEl) {
        resumenEl.textContent = `${filtrados.length} de ${resumen.total} entregable(s) · ${resumen.pendientes} pendiente(s) · ${resumen.enCurso} en curso · ${resumen.entregados} entregado(s) · ${resumen.aceptados} aceptado(s)`;
    }

    if (typeof feather !== 'undefined' && typeof feather.replace === 'function') feather.replace();
}

function abrirModalEntregable(id) {
    if (!puedeEditarEntregables()) {
        mostrarToast('No tienes permisos de edición en Entregables', 'error');
        return;
    }
    const lista = entLista();
    const item = id != null && id !== '' ? lista.find(e => String(e.id) === String(id)) : null;
    const hoy = new Date().toISOString().split('T')[0];
    const valor = (clave, defecto) => entEsc(item && item[clave] != null ? item[clave] : (defecto != null ? defecto : ''));

    // Hito y sitio son texto libre con sugerencias: permite elegir valores
    // existentes (incluidos hitos del cronograma) o crear nuevos.
    const hitosDatalist = entDatalistHtml('entHitosLista', entOpcionesHito().concat(entHitosCronograma().map(h => h.id)));
    const sitiosDatalist = entDatalistHtml('entSitiosLista', entOpcionesSitio());

    // Actividades del cronograma en ejecución para asignar el entregable.
    const actividades = entActividadesEjecucion();
    const actividadActual = item ? entTexto(item.actividadEjecucionId) : '';
    let actividadOpts = '<option value="">— Sin asignar —</option>';
    actividades.forEach(a => {
        actividadOpts += `<option value="${entEsc(a.id)}" ${actividadActual === a.id ? 'selected' : ''}>${entEsc(a.etiqueta)}</option>`;
    });
    if (actividadActual && !actividades.some(a => a.id === actividadActual)) {
        actividadOpts += `<option value="${entEsc(actividadActual)}" selected>${entEsc(entActividadEjecucionLabel(actividadActual))}</option>`;
    }
    const ayudaActividad = actividades.length
        ? 'Selecciona la actividad del cronograma en ejecución a la que contribuye este entregable.'
        : 'El cronograma en ejecución aún no tiene actividades.';

    const container = document.getElementById('modalContainer');
    if (!container) return;
    container.innerHTML = `<div class="modal u-flex" id="genericModal">
        <div class="modal-content modal-600">
            <div class="modal-header">
                <h3 id="entModalTitulo">${item ? 'Editar' : 'Nuevo'} entregable</h3>
                <span class="close-modal" onclick="cerrarModalGeneric()" aria-label="Cerrar diálogo">&times;</span>
            </div>
            <form data-id="${item ? entEsc(String(item.id)) : ''}" onsubmit="event.preventDefault(); guardarEntregable(this.dataset.id || null);">
                <input type="hidden" id="entId" value="${valor('id')}">
                <div class="form-group">
                    <label for="entCodigo">Código</label>
                    <input type="text" id="entCodigo" value="${item ? valor('codigo') : entEsc(siguienteCodigoEntregable(lista))}" readonly>
                </div>
                <div class="form-group">
                    <label for="entNombre">Nombre *</label>
                    <input type="text" id="entNombre" value="${valor('nombre')}" required maxlength="300" autofocus placeholder="Nombre del entregable">
                </div>
                <div class="form-group">
                    <label for="entDescripcion">Descripción</label>
                    <textarea id="entDescripcion" rows="2" maxlength="2000" placeholder="Qué se entrega y alcance">${valor('descripcion')}</textarea>
                </div>
                <div class="form-row">
                    <div class="form-group"><label for="entHito">Hito</label><input type="text" id="entHito" list="entHitosLista" maxlength="120" value="${valor('hito')}" placeholder="Selecciona o escribe un hito"></div>
                    <div class="form-group"><label for="entSitio">Sitio</label><input type="text" id="entSitio" list="entSitiosLista" maxlength="160" value="${valor('sitio')}" placeholder="Selecciona o escribe un sitio"></div>
                </div>
                ${hitosDatalist}
                ${sitiosDatalist}
                <div class="form-group">
                    <label for="entActividadEjecucionId">Actividad del cronograma en ejecución</label>
                    <select id="entActividadEjecucionId" aria-describedby="entActividadEjecucionAyuda">${actividadOpts}</select>
                    <small id="entActividadEjecucionAyuda" class="form-text">${entEsc(ayudaActividad)}</small>
                </div>
                <div class="form-row">
                    <div class="form-group"><label for="entEstado">Estado</label><select id="entEstado">${entOpcionesEstadoHtml(item && item.estado ? item.estado : 'pendiente')}</select></div>
                    <div class="form-group"><label for="entFechaEntrega">Fecha de entrega prevista</label><input type="date" id="entFechaEntrega" value="${valor('fechaEntrega')}"></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label for="entResponsable">Responsable</label><input type="text" id="entResponsable" value="${valor('responsable')}" placeholder="Persona que lo entrega"></div>
                    <div class="form-group"><label for="entFecha">Fecha de registro</label><input type="date" id="entFecha" value="${valor('fecha', hoy)}"></div>
                </div>
                <div class="form-group">
                    <label for="entCriterios">Criterios de aceptación</label>
                    <textarea id="entCriterios" rows="2" maxlength="2000" placeholder="Verificables y medibles">${valor('criteriosAceptacion')}</textarea>
                </div>
                <div class="modal-footer-actions">
                    ${item ? `<button type="button" class="btn btn-danger" data-id="${entEsc(String(item.id))}" onclick="eliminarEntregable(this.dataset.id)">Eliminar</button>` : ''}
                    <button type="button" class="btn btn-secondary" onclick="cerrarModalGeneric()">Cancelar</button>
                    <button type="submit" class="btn btn-primary">Guardar</button>
                </div>
            </form>
        </div>
    </div>`;
    const modal = document.getElementById('genericModal');
    if (modal && typeof window.abrirModalAccesible === 'function') window.abrirModalAccesible(modal);
}

function guardarEntregable(id) {
    if (!puedeEditarEntregables()) {
        mostrarToast('No tienes permisos de edición en Entregables', 'error');
        return;
    }
    const valor = clave => { const el = document.getElementById(clave); return (el && el.value ? el.value : '').trim(); };
    const nombre = valor('entNombre');
    if (!nombre) { mostrarToast('El nombre del entregable es obligatorio', 'error'); return; }

    const datos = {
        codigo: valor('entCodigo'),
        nombre,
        descripcion: valor('entDescripcion'),
        hito: valor('entHito'),
        sitio: valor('entSitio'),
        actividadEjecucionId: valor('entActividadEjecucionId') || null,
        estado: valor('entEstado') || 'pendiente',
        fechaEntrega: valor('entFechaEntrega'),
        responsable: valor('entResponsable'),
        criteriosAceptacion: valor('entCriterios'),
        fecha: valor('entFecha')
    };

    const lista = entLista();
    const idEdicion = id == null || id === '' || id === 'null' || id === 'undefined' ? null : id;
    const anterior = idEdicion != null ? lista.find(e => String(e.id) === String(idEdicion)) : null;
    const antes = anterior && typeof clonarParaBitacora === 'function' ? clonarParaBitacora(anterior) : (anterior ? { ...anterior } : null);
    let entidadId = idEdicion;

    if (anterior) {
        Object.assign(anterior, datos);
    } else {
        entidadId = Date.now();
        while (lista.some(e => String(e.id) === String(entidadId))) entidadId++;
        lista.push({ id: entidadId, ...datos });
    }

    if (typeof registrarBitacora === 'function') registrarBitacora('entregable', entidadId, anterior ? 'actualizar' : 'crear', antes, datos);
    guardarProyecto();
    cerrarModalGeneric();
    renderizarEntregables();
    mostrarToast(anterior ? ' Entregable actualizado' : ' Entregable creado', 'success');
}

function cambiarEstadoEntregable(id, estado) {
    if (!puedeEditarEntregables()) {
        mostrarToast('No tienes permisos de edición en Entregables', 'error');
        return;
    }
    const e = entLista().find(x => String(x.id) === String(id));
    if (!e) return;
    const antes = typeof clonarParaBitacora === 'function' ? clonarParaBitacora(e) : { ...e };
    e.estado = estado;
    if (typeof registrarBitacora === 'function') registrarBitacora('entregable', e.id, 'cambiar_estado', antes, { estado: e.estado });
    guardarProyecto();
    renderizarEntregables();
    mostrarToast(` Entregable ${ENT_ESTADOS[estado] || estado}`, 'success');
}

function eliminarEntregable(id) {
    if (!puedeEditarEntregables()) {
        mostrarToast('No tienes permisos de edición en Entregables', 'error');
        return;
    }
    const lista = entLista();
    const indice = lista.findIndex(e => String(e.id) === String(id));
    if (indice < 0) return;
    const antes = typeof clonarParaBitacora === 'function' ? clonarParaBitacora(lista[indice]) : { ...lista[indice] };
    const eliminado = lista.splice(indice, 1)[0];
    if (typeof registrarBitacora === 'function') registrarBitacora('entregable', eliminado.id, 'eliminar', antes, null);
    guardarProyecto();
    renderizarEntregables();
    mostrarToast(' Entregable eliminado', 'success');
}

window.ENT_ESTADOS = ENT_ESTADOS;
window.ENT_GRUPOS = ENT_GRUPOS;
window.ENT_SIN_VALOR = ENT_SIN_VALOR;
window.siguienteCodigoEntregable = siguienteCodigoEntregable;
window.esEntregableEntregado = esEntregableEntregado;
window.resumenEntregables = resumenEntregables;
window.entFiltrar = entFiltrar;
window.entHitosCronograma = entHitosCronograma;
window.entActividadesEjecucion = entActividadesEjecucion;
window.entActividadEjecucionLabel = entActividadEjecucionLabel;
window.renderEntMatriz = renderEntMatriz;
window.renderEntAvance = renderEntAvance;
window.entFiltrarMatrizCelda = entFiltrarMatrizCelda;
window.renderizarEntregables = renderizarEntregables;
window.entFiltrarMatriz = entFiltrarMatriz;
window.abrirModalEntregable = abrirModalEntregable;
window.guardarEntregable = guardarEntregable;
window.cambiarEstadoEntregable = cambiarEstadoEntregable;
window.eliminarEntregable = eliminarEntregable;