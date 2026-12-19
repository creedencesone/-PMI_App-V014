// ============================================================
// ENTREGABLES DEL PROYECTO — Planificación PMI (B.2)
// Entregables por sitio y por hito (dataset del contratista).
// ============================================================
// Script clásico global: expone funciones en window para el HTML y los tests.
// Un entregable es un resultado verificable del proyecto: nombre, hito,
// sitio, estado, responsable y criterios de aceptación. Se puede crear a
// mano, cargarse del dataset del contratista (entregables-contrato.js) o extraerse
// del contrato con la IA (ContratoIA). Todo editable.

const ENT_ESTADOS = Object.freeze({
    // Vocabulario base PMI (se conserva para entregables manuales/legacy)
    pendiente: 'Pendiente',
    en_curso: 'En curso',
    entregado: 'Entregado',
    aceptado: 'Aceptado',
    rechazado: 'Rechazado',
    // Vocabulario del dataset del contratista (Anexo D / D2.1)
    no_comenzado: 'No comenzado',
    en_desarrollo: 'En desarrollo',
    en_revision_interna: 'En revisión interna',
    con_observaciones: 'Con observaciones',
    entregado_indra: 'Entregado a INDRA',
    aprobado: 'Aprobado',
    pend_desbloqueo_geci: 'Pendiente de desbloqueo de GECI',
    pend_desbloqueo_indra: 'Pendiente de desbloqueo de INDRA',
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

function entLista() {
    if (typeof proyecto === 'undefined' || !proyecto) return [];
    if (!Array.isArray(proyecto.entregables)) proyecto.entregables = [];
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

// ---------- Hitos y sitios (dataset del contrato si está disponible) ----------

function entHitosConocidos() {
    const hitos = [];
    if (typeof DATASET_CONTRATO !== 'undefined' && Array.isArray(DATASET_CONTRATO.hitos)) {
        DATASET_CONTRATO.hitos.forEach(h => hitos.push({ id: h.id, codigo: h.codigo, nombre: h.nombre, corto: h.corto }));
    }
    return hitos;
}

function entSitiosConocidos() {
    const sitios = [];
    if (typeof DATASET_CONTRATO !== 'undefined' && Array.isArray(DATASET_CONTRATO.sitios)) {
        DATASET_CONTRATO.sitios.forEach(s => sitios.push(s.id));
    }
    return sitios;
}

function entHitoLabel(hito) {
    if (!hito) return '—';
    const h = entHitosConocidos().find(x => x.id === hito);
    return h ? `${h.codigo} · ${h.corto}` : hito;
}

function entOpcionesHito() {
    const vistos = [];
    entHitosConocidos().forEach(h => { if (vistos.indexOf(h.id) < 0) vistos.push(h.id); });
    entLista().forEach(e => { if (e.hito && vistos.indexOf(e.hito) < 0) vistos.push(e.hito); });
    return vistos.sort();
}

function entOpcionesSitio() {
    const vistos = entSitiosConocidos().slice();
    entLista().forEach(e => { if (e.sitio && vistos.indexOf(e.sitio) < 0) vistos.push(e.sitio); });
    return vistos;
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
    return lista.filter(e =>
        (!f.estado || (e.estado || 'pendiente') === f.estado) &&
        (!f.hito || (e.hito || '') === f.hito) &&
        (!f.sitio || (e.sitio || '') === f.sitio) &&
        (!f.texto || `${e.codigo || ''} ${e.nombre || ''} ${e.responsable || ''} ${e.sitio || ''}`.toLowerCase().indexOf(f.texto) >= 0)
    );
}

/** Clic en una celda de la matriz: filtra por sitio+hito (o limpia si ya estaba activo). */
function entFiltrarMatriz(sitio, hito) {
    const selSitio = document.getElementById('entFiltroSitio');
    const selHito = document.getElementById('entFiltroHito');
    const activo = selSitio && selHito && selSitio.value === sitio && selHito.value === hito;
    if (selSitio) selSitio.value = activo ? '' : sitio;
    if (selHito) selHito.value = activo ? '' : hito;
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
    if (!lista.length) {
        tabla.innerHTML = '<tbody><tr><td class="u-text-center">Sin entregables que mostrar.</td></tr></tbody>';
        return;
    }
    const hitos = entOpcionesHito();
    const sitios = entOpcionesSitio().filter(s => lista.some(e => (e.sitio || '') === s));
    const sinSitio = lista.some(e => !e.sitio);
    const conteo = (sitio, hito) => lista.filter(e => (e.sitio || '') === sitio && (e.hito || '') === hito).length;
    let html = '<thead><tr><th scope="col">Sitio</th>';
    hitos.forEach(h => { html += `<th scope="col" title="${entEsc(entHitoLabel(h))}">${entEsc(entHitoLabel(h))}</th>`; });
    html += '<th scope="col" title="Entregables sin hito asignado">Sin hito</th><th scope="col">Total</th></tr></thead><tbody>';
    const fila = (etiquetaSitio, sitioValor) => {
        let celdas = '';
        hitos.forEach(h => {
            const n = conteo(sitioValor, h);
            celdas += `<td class="ent-celda ${n === 0 ? 'ent-celda--cero' : ''}" onclick="entFiltrarMatriz('${entEsc(sitioValor)}','${entEsc(h)}')" title="${entEsc(etiquetaSitio)} · ${entEsc(entHitoLabel(h))}: ${n}">${n}</td>`;
        });
        const sinHito = conteo(sitioValor, '');
        celdas += `<td class="ent-celda ${sinHito === 0 ? 'ent-celda--cero' : ''}" onclick="entFiltrarMatriz('${entEsc(sitioValor)}','')" title="${entEsc(etiquetaSitio)} · sin hito: ${sinHito}">${sinHito}</td>`;
        const total = lista.filter(e => (e.sitio || '') === sitioValor).length;
        celdas += `<td><strong>${total}</strong></td>`;
        return `<tr><th scope="row">${entEsc(etiquetaSitio)}</th>${celdas}</tr>`;
    };
    sitios.forEach(s => { html += fila(s, s); });
    if (sinSitio) html += fila('Sin sitio', '');
    html += '</tbody>';
    tabla.innerHTML = html;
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
    poblar('entFiltroHito', entOpcionesHito().map(h => ({ value: h, label: entHitoLabel(h) })));
    poblar('entFiltroSitio', entOpcionesSitio());
    // Estado: opciones agrupadas por grupo funcional
    const selEstado = document.getElementById('entFiltroEstado');
    if (selEstado) {
        const valor = selEstado.value;
        selEstado.innerHTML = '<option value="">Todos los estados</option>' + entOpcionesEstadoHtml(valor);
        selEstado.value = valor;
    }

    const filtrados = entFiltrar(lista, f);

    renderEntKpis(lista);
    renderEntMatriz(lista);

    const tbody = document.getElementById('entregablesBody');
    if (tbody) {
        tbody.innerHTML = filtrados.map(e => {
            const estado = e.estado || 'pendiente';
            const estadoCelda = editable
                ? `<select class="ent-est-sel" aria-label="Estado de ${entEsc(e.codigo || 'entregable')}" onchange="cambiarEstadoEntregable('${entEsc(e.id)}', this.value)">${entOpcionesEstadoHtml(estado)}</select>`
                : `<span class="req-badge req-badge--estado">${entEsc(ENT_ESTADOS[estado] || estado)}</span>`;
            return `<tr>
                <th scope="row">${entEsc(e.codigo || String(e.id))}</th>
                <td>
                    <strong>${entEsc(e.nombre || 'Sin nombre')}</strong>
                    <div class="u-fs-11 u-text-muted">${entEsc(e.descripcion || '')}</div>
                </td>
                <td>${entEsc(entHitoLabel(e.hito))}</td>
                <td>${entEsc(e.sitio || '—')}</td>
                <td>${estadoCelda}</td>
                <td>${entEsc(e.fechaEntrega || '—')}</td>
                <td>${entEsc(e.responsable || '—')}</td>
                <td class="req-acciones">${editable ? `
                    <button type="button" class="edit-btn" onclick="abrirModalEntregable('${entEsc(e.id)}')" aria-label="Editar ${entEsc(e.codigo || 'entregable')}">Editar</button>
                    <button type="button" class="delete-btn" onclick="eliminarEntregable('${entEsc(e.id)}')" aria-label="Eliminar ${entEsc(e.codigo || 'entregable')}">Eliminar</button>` : '<span class="u-text-muted">Solo lectura</span>'}</td>
            </tr>`;
        }).join('') || '<tr><td colspan="8" class="u-text-center">No hay entregables que coincidan con los filtros.</td></tr>';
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
    const item = id != null ? lista.find(e => String(e.id) === String(id)) : null;
    const hoy = new Date().toISOString().split('T')[0];
    const valor = (clave, defecto) => entEsc(item && item[clave] != null ? item[clave] : (defecto != null ? defecto : ''));

    const opcionesHito = ['<option value="">— Sin hito —</option>']
        .concat(entOpcionesHito().map(h => `<option value="${entEsc(h)}" ${item && item.hito === h ? 'selected' : ''}>${entEsc(entHitoLabel(h))}</option>`))
        .join('');
    const opcionesSitio = ['<option value="">— Sin sitio —</option>']
        .concat(entOpcionesSitio().map(s => `<option value="${entEsc(s)}" ${item && item.sitio === s ? 'selected' : ''}>${entEsc(s)}</option>`))
        .join('');

    const container = document.getElementById('modalContainer');
    if (!container) return;
    container.innerHTML = `<div class="modal u-flex" id="genericModal">
        <div class="modal-content modal-600">
            <div class="modal-header">
                <h3 id="entModalTitulo">${item ? 'Editar' : 'Nuevo'} entregable</h3>
                <span class="close-modal" onclick="cerrarModalGeneric()" aria-label="Cerrar diálogo">&times;</span>
            </div>
            <form onsubmit="event.preventDefault(); guardarEntregable(${item ? `'${entEsc(item.id)}'` : 'null'});">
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
                    <div class="form-group"><label for="entHito">Hito</label><select id="entHito">${opcionesHito}</select></div>
                    <div class="form-group"><label for="entSitio">Sitio</label><select id="entSitio">${opcionesSitio}</select></div>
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
        estado: valor('entEstado') || 'pendiente',
        fechaEntrega: valor('entFechaEntrega'),
        responsable: valor('entResponsable'),
        criteriosAceptacion: valor('entCriterios'),
        fecha: valor('entFecha')
    };

    const lista = entLista();
    const anterior = id != null ? lista.find(e => String(e.id) === String(id)) : null;
    const antes = anterior && typeof clonarParaBitacora === 'function' ? clonarParaBitacora(anterior) : (anterior ? { ...anterior } : null);
    let entidadId = id;

    if (anterior) {
        Object.assign(anterior, datos);
    } else {
        entidadId = Date.now();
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
window.siguienteCodigoEntregable = siguienteCodigoEntregable;
window.esEntregableEntregado = esEntregableEntregado;
window.resumenEntregables = resumenEntregables;
window.renderizarEntregables = renderizarEntregables;
window.entFiltrarMatriz = entFiltrarMatriz;
window.abrirModalEntregable = abrirModalEntregable;
window.guardarEntregable = guardarEntregable;
window.cambiarEstadoEntregable = cambiarEstadoEntregable;
window.eliminarEntregable = eliminarEntregable;