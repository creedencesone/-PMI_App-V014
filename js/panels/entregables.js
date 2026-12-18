// ============================================================
// ENTREGABLES DEL PROYECTO — Planificación PMI (B.2)
// ============================================================
// Script clásico global: expone funciones en window para el HTML y los tests.
// Un entregable es un resultado verificable del proyecto: nombre, fecha de
// entrega prevista, estado, responsable y criterios de aceptación. Se puede
// crear a mano o extraerse del contrato con la IA (ContratoIA). Todo editable.

const ENT_ESTADOS = Object.freeze({
    pendiente: 'Pendiente',
    en_curso: 'En curso',
    entregado: 'Entregado',
    aceptado: 'Aceptado',
    rechazado: 'Rechazado'
});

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
    return !!e && (e.estado === 'entregado' || e.estado === 'aceptado');
}

function resumenEntregables(lista) {
    const ents = lista || [];
    return {
        total: ents.length,
        pendientes: ents.filter(e => (e.estado || 'pendiente') === 'pendiente').length,
        enCurso: ents.filter(e => e.estado === 'en_curso').length,
        entregados: ents.filter(e => e.estado === 'entregado' || e.estado === 'aceptado').length,
        aceptados: ents.filter(e => e.estado === 'aceptado').length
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

function renderizarEntregables() {
    const lista = entLista();
    const filtroEstado = document.getElementById('entFiltroEstado') ? document.getElementById('entFiltroEstado').value : '';
    const filtroTextoEl = document.getElementById('entFiltroTexto');
    const filtroTexto = (filtroTextoEl && filtroTextoEl.value ? filtroTextoEl.value : '').trim().toLowerCase();
    const editable = puedeEditarEntregables();

    const filtrados = lista.filter(e =>
        (!filtroEstado || (e.estado || 'pendiente') === filtroEstado) &&
        (!filtroTexto || `${e.codigo || ''} ${e.nombre || ''} ${e.responsable || ''}`.toLowerCase().includes(filtroTexto))
    );

    const tbody = document.getElementById('entregablesBody');
    if (tbody) {
        tbody.innerHTML = filtrados.map(e => {
            const estado = e.estado || 'pendiente';
            const puedeMarcarEntregado = estado === 'pendiente' || estado === 'en_curso';
            return `<tr>
                <th scope="row">${entEsc(e.codigo || String(e.id))}</th>
                <td>
                    <strong>${entEsc(e.nombre || 'Sin nombre')}</strong>
                    <div class="u-fs-11 u-text-muted">${entEsc(e.descripcion || '')}</div>
                </td>
                <td><span class="req-badge req-badge--estado">${entEsc(ENT_ESTADOS[estado] || estado)}</span></td>
                <td>${entEsc(e.fechaEntrega || '—')}</td>
                <td>${entEsc(e.responsable || '—')}</td>
                <td class="req-acciones">${editable ? `
                    <button type="button" class="edit-btn" onclick="abrirModalEntregable('${entEsc(e.id)}')" aria-label="Editar ${entEsc(e.codigo || 'entregable')}">Editar</button>
                    ${puedeMarcarEntregado ? `<button type="button" class="btn btn-secondary btn-small" onclick="cambiarEstadoEntregable('${entEsc(e.id)}', 'entregado')" aria-label="Marcar ${entEsc(e.codigo || 'entregable')} como entregado">Entregado</button>` : ''}
                    <button type="button" class="delete-btn" onclick="eliminarEntregable('${entEsc(e.id)}')" aria-label="Eliminar ${entEsc(e.codigo || 'entregable')}">Eliminar</button>` : '<span class="u-text-muted">Solo lectura</span>'}</td>
            </tr>`;
        }).join('') || '<tr><td colspan="6" class="u-text-center">No hay entregables que coincidan con los filtros.</td></tr>';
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

    const opciones = (mapa, seleccionado) => Object.entries(mapa).map(([clave, nombre]) =>
        `<option value="${entEsc(clave)}" ${String(seleccionado || '') === clave ? 'selected' : ''}>${entEsc(nombre)}</option>`
    ).join('');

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
                    <div class="form-group"><label for="entEstado">Estado</label><select id="entEstado">${opciones(ENT_ESTADOS, item && item.estado ? item.estado : 'pendiente')}</select></div>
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
window.siguienteCodigoEntregable = siguienteCodigoEntregable;
window.esEntregableEntregado = esEntregableEntregado;
window.resumenEntregables = resumenEntregables;
window.renderizarEntregables = renderizarEntregables;
window.abrirModalEntregable = abrirModalEntregable;
window.guardarEntregable = guardarEntregable;
window.cambiarEstadoEntregable = cambiarEstadoEntregable;
window.eliminarEntregable = eliminarEntregable;
