// ============================================================
// cierre.js — Estados del proyecto y cierre con evidencia
// ============================================================

const ESTADOS_PROYECTO = ['planificado', 'en_curso', 'cerrado'];

/** Normaliza estados heredados ('activo', 'finalizado', etc.) al ciclo de vida canónico. */
function normalizarEstadoProyecto(estado) {
    const valor = String(estado || '').toLowerCase().trim().replace(/[\s-]+/g, '_');
    if (valor === 'activo' || valor === 'active' || valor === 'en_curso' || valor === 'en_curso') return 'en_curso';
    if (valor === 'finalizado' || valor === 'completado' || valor === 'completed' || valor === 'cerrado') return 'cerrado';
    if (valor === 'planificado' || valor === 'planned') return 'planificado';
    return 'en_curso';
}

/**
 * Checklist objetivo del cierre. Cada evidencia tiene un estado:
 *  - ok:        hay registros y están completos
 *  - pendiente: hay registros sin completar
 *  - sin_datos: no hay registros (NO cuenta como evidencia)
 * `ok` se conserva por compatibilidad y solo es true en 'ok'.
 */
function evaluarChecklistCierre(p) {
    const proyecto = p || {};
    const procesos = proyecto.procesos || [];
    const procesosCompletados = procesos.filter(x => x && x.completado).length;
    const entregables = typeof entregablesDeProyecto === 'function'
        ? entregablesDeProyecto(p)
        : (proyecto.elementosGantt || []).filter(e => e && e.tipo === 'entregable');
    const entregablesAceptados = entregables.filter(e => e.completado || (Number(e.progreso) || 0) >= 100).length;
    const riesgos = proyecto.riesgos || [];
    const riesgosAbiertos = riesgos.filter(r => {
        const estado = String((r && r.estado) || 'abierto').toLowerCase();
        return !['cerrado', 'cerrada', 'mitigado', 'mitigada', 'aceptado', 'aceptada'].includes(estado);
    });
    const cambios = proyecto.cambios || [];
    const cambiosPendientes = cambios.filter(c =>
        c && ['Pendiente', 'En análisis'].includes(c.estado));
    const requisitos = proyecto.requisitos || [];
    const aprobado = typeof esRequisitoAprobado === 'function'
        ? esRequisitoAprobado
        : (r => !!r && (r.estado === 'aprobado' || r.estado === 'validado' || r.aprobado === true));
    const requisitosPendientes = requisitos.filter(r => !aprobado(r));
    const lecciones = proyecto.lecciones || [];

    const item = (clave, etiqueta, estado, detalle) => ({ clave, etiqueta, estado, ok: estado === 'ok', detalle });

    return [
        item('procesos', 'Procesos PMBOK completados',
            procesos.length === 0 ? 'sin_datos' : (procesosCompletados === procesos.length ? 'ok' : 'pendiente'),
            procesos.length ? `${procesosCompletados} de ${procesos.length}` : 'Sin procesos registrados'),
        item('entregables', 'Entregables aceptados',
            entregables.length === 0 ? 'sin_datos' : (entregablesAceptados === entregables.length ? 'ok' : 'pendiente'),
            entregables.length ? `${entregablesAceptados} de ${entregables.length}` : 'Sin entregables registrados'),
        item('requisitos', 'Requisitos aprobados',
            requisitos.length === 0 ? 'sin_datos' : (requisitosPendientes.length ? 'pendiente' : 'ok'),
            requisitos.length ? `${requisitos.length - requisitosPendientes.length} de ${requisitos.length}` : 'Sin requisitos registrados'),
        item('cambios', 'Solicitudes de cambio resueltas',
            cambios.length === 0 ? 'sin_datos' : (cambiosPendientes.length ? 'pendiente' : 'ok'),
            cambios.length ? (cambiosPendientes.length ? `${cambiosPendientes.length} pendiente(s)` : 'Todas resueltas') : 'Sin cambios registrados'),
        item('riesgos', 'Riesgos cerrados, mitigados o aceptados',
            riesgos.length === 0 ? 'sin_datos' : (riesgosAbiertos.length ? 'pendiente' : 'ok'),
            riesgos.length ? (riesgosAbiertos.length ? `${riesgosAbiertos.length} abierto(s)` : 'Sin riesgos abiertos') : 'Sin riesgos registrados'),
        item('lecciones', 'Lecciones aprendidas registradas',
            lecciones.length ? 'ok' : 'sin_datos',
            `${lecciones.length} registrada(s)`)
    ];
}

/** Resumen del checklist: pendientes reales y evidencias sin datos. */
function resumirChecklistCierre(p) {
    const checklist = evaluarChecklistCierre(p);
    return {
        checklist,
        pendientes: checklist.filter(x => x.estado === 'pendiente'),
        sinDatos: checklist.filter(x => x.estado === 'sin_datos'),
        conEvidencia: checklist.filter(x => x.estado === 'ok')
    };
}

function puedeGestionarCierre() {
    if (typeof AuthSystem === 'undefined' || !AuthSystem || typeof AuthSystem.tieneAccion !== 'function') return false;
    if (!AuthSystem.tieneAccion('aprobar')) return false;
    if (typeof AuthSystem.esAdmin === 'function' && AuthSystem.esAdmin()) return true;
    if (typeof proyecto !== 'undefined' && proyecto && proyecto.id && typeof AuthSystem.getNivelAccesoModulo === 'function') {
        return AuthSystem.getNivelAccesoModulo(proyecto.id, 'cierre') === 'edit';
    }
    return true;
}

function inicializarCierre() {
    if (typeof proyecto === 'undefined' || !proyecto) return;
    if (!proyecto.estado) proyecto.estado = 'en_curso';
    const normalizado = normalizarEstadoProyecto(proyecto.estado);
    if (normalizado !== proyecto.estado) proyecto.estado = normalizado;
    if (!proyecto.cierre || typeof proyecto.cierre !== 'object') proyecto.cierre = null;
    renderizarCierre();
}

function renderizarCierre() {
    const estadoEl = document.getElementById('cierreEstado');
    const listaEl = document.getElementById('checklistCierre');
    if (!estadoEl || !listaEl || typeof proyecto === 'undefined' || !proyecto) return;

    const estado = normalizarEstadoProyecto(proyecto.estado);
    const { checklist, pendientes, sinDatos, conEvidencia } = resumirChecklistCierre(proyecto);
    const btnCerrar = document.getElementById('btnCerrarProyecto');
    const btnReabrir = document.getElementById('btnReabrirProyecto');
    const autorizado = puedeGestionarCierre();
    const atestacionEl = document.getElementById('cierreAtestacion');
    const atestado = !!(atestacionEl && atestacionEl.checked);
    const requiereAtestacion = sinDatos.length > 0;
    if (atestacionEl) {
        atestacionEl.closest('.cierre-atestacion')?.toggleAttribute('hidden', !requiereAtestacion);
        atestacionEl.disabled = !requiereAtestacion || estado === 'cerrado';
        if (!requiereAtestacion) atestacionEl.checked = false;
    }

    const ETIQUETA = { ok: 'Con evidencia', pendiente: 'Pendiente', sin_datos: 'Sin datos' };
    const TONO = { ok: 'cubierto', pendiente: 'prioridad', sin_datos: 'neutral' };
    estadoEl.innerHTML = `<span class="req-badge req-badge--estado">${estado === 'cerrado' ? 'Cerrado' : (estado === 'planificado' ? 'Planificado' : 'En curso')}</span>
        <span class="u-text-muted">${conEvidencia.length} con evidencia · ${pendientes.length} pendiente(s) · ${sinDatos.length} sin datos</span>`;
    listaEl.innerHTML = checklist.map(item => `
        <li class="cierre-checklist__item">
            <span class="req-badge req-badge--${TONO[item.estado] || 'neutral'}" aria-hidden="true">${ETIQUETA[item.estado] || item.estado}</span>
            <span><strong>${item.etiqueta}</strong><span class="u-fs-11 u-text-muted">${item.detalle}</span></span>
        </li>`).join('');

    // Motivos visibles por los que el cierre está bloqueado.
    const motivos = [];
    if (!autorizado) motivos.push('requiere permiso de aprobación (CCB)');
    if (estado === 'cerrado') motivos.push('el proyecto ya está cerrado');
    if (pendientes.length) motivos.push(`${pendientes.length} evidencia(s) pendiente(s): ${pendientes.map(x => x.etiqueta).join(', ')}`);
    if (requiereAtestacion && !atestado) motivos.push('falta la atestación del responsable para las evidencias sin datos');
    const motivoEl = document.getElementById('cierreMotivos');
    if (motivoEl) {
        motivoEl.textContent = estado === 'cerrado'
            ? 'Proyecto cerrado. La reapertura requiere permiso del CCB y queda registrada.'
            : (motivos.length ? `Cierre bloqueado: ${motivos.join(' · ')}.` : 'Listo para cerrar: todas las evidencias están cubiertas o atestadas.');
        motivoEl.dataset.tone = motivos.length ? 'warn' : 'ok';
    }

    if (btnCerrar) {
        btnCerrar.disabled = motivos.length > 0;
        btnCerrar.title = motivos.length ? `Cierre bloqueado: ${motivos.join(' · ')}` : 'Cerrar proyecto';
    }
    if (btnReabrir) {
        btnReabrir.disabled = !autorizado || estado !== 'cerrado';
        btnReabrir.title = !autorizado ? 'Requiere permiso de aprobación (CCB)' : 'Reabrir proyecto';
    }
}

async function cerrarProyecto() {
    if (typeof proyecto === 'undefined' || !proyecto) return;
    if (!puedeGestionarCierre()) {
        mostrarToast('Solo el CCB puede cerrar el proyecto', 'error');
        return;
    }
    const { pendientes, sinDatos } = resumirChecklistCierre(proyecto);
    if (pendientes.length) {
        mostrarToast(`Faltan ${pendientes.length} evidencia(s): ${pendientes.map(x => x.etiqueta).join(', ')}`, 'error');
        return;
    }
    const atestacionEl = document.getElementById('cierreAtestacion');
    const atestado = !!(atestacionEl && atestacionEl.checked);
    if (sinDatos.length && !atestado) {
        mostrarToast('Atestigua las evidencias sin datos antes de cerrar', 'error');
        if (atestacionEl) atestacionEl.focus();
        return;
    }
    const aprobadoInput = document.getElementById('cierreAprobadoPor');
    const usuario = (typeof AuthSystem !== 'undefined' && AuthSystem && typeof AuthSystem.getCurrentUser === 'function')
        ? AuthSystem.getCurrentUser() : null;
    const aprobadoPor = (aprobadoInput && aprobadoInput.value.trim()) || (usuario && (usuario.nombre || usuario.email)) || '';
    if (!aprobadoPor) {
        mostrarToast('Indica quién aprueba el cierre', 'error');
        if (aprobadoInput) aprobadoInput.focus();
        return;
    }
    const confirmado = (typeof confirmarAccion === 'function')
        ? await confirmarAccion({
            titulo: 'Cerrar proyecto',
            mensaje: `Se cerrará “${proyecto.nombre}”.`,
            detalle: 'La bitácora conservará el checklist, la aprobación y la atestación. Podrás reabrirlo con permiso del CCB.',
            textoConfirmar: 'Cerrar proyecto',
            tono: 'peligro'
        })
        : confirm(`Se cerrará "${proyecto.nombre}". ¿Continuar?`);
    if (!confirmado) return;

    const antes = { estado: normalizarEstadoProyecto(proyecto.estado), fechaCierre: proyecto.fechaCierre || null };
    const checklist = evaluarChecklistCierre(proyecto);
    const fecha = new Date().toISOString().slice(0, 10);
    const cierre = {
        fecha,
        aprobadoPor,
        observaciones: (document.getElementById('cierreObservaciones') || {}).value?.trim() || '',
        checklist,
        atestacion: sinDatos.length
            ? { responsable: aprobadoPor, fecha, evidencias: sinDatos.map(x => x.clave) }
            : null
    };
    proyecto.estado = 'cerrado';
    proyecto.fechaCierre = cierre.fecha;
    proyecto.cierre = cierre;
    if (typeof registrarBitacora === 'function') registrarBitacora('proyecto', proyecto.id, 'cerrar', antes, { estado: 'cerrado', cierre });
    guardarProyecto();
    renderizarCierre();
    mostrarToast('Proyecto cerrado con evidencia', 'success');
}

async function reabrirProyecto() {
    if (typeof proyecto === 'undefined' || !proyecto) return;
    if (!puedeGestionarCierre()) {
        mostrarToast('Solo el CCB puede reabrir el proyecto', 'error');
        return;
    }
    const confirmado = (typeof confirmarAccion === 'function')
        ? await confirmarAccion({
            titulo: 'Reabrir proyecto',
            mensaje: `Se reabrirá “${proyecto.nombre}” para continuar el trabajo.`,
            detalle: 'La reapertura queda registrada en el proyecto y en la bitácora.',
            textoConfirmar: 'Reabrir'
        })
        : confirm(`Se reabrirá "${proyecto.nombre}" para continuar el trabajo. ¿Continuar?`);
    if (!confirmado) return;
    const antes = { estado: normalizarEstadoProyecto(proyecto.estado) };
    const usuario = (typeof AuthSystem !== 'undefined' && AuthSystem && typeof AuthSystem.getCurrentUser === 'function')
        ? AuthSystem.getCurrentUser() : null;
    const reabiertoPor = (usuario && (usuario.nombre || usuario.email)) || 'No indicado';
    const fecha = new Date().toISOString().slice(0, 10);
    proyecto.estado = 'en_curso';
    if (proyecto.cierre && typeof proyecto.cierre === 'object') {
        proyecto.cierre.reapertura = { fecha, por: reabiertoPor };
        proyecto.cierre.historial = Array.isArray(proyecto.cierre.historial) ? proyecto.cierre.historial : [];
        proyecto.cierre.historial.push({ accion: 'reapertura', fecha, por: reabiertoPor });
    }
    if (typeof registrarBitacora === 'function') registrarBitacora('proyecto', proyecto.id, 'reabrir', antes, { estado: 'en_curso', reabiertoPor });
    guardarProyecto();
    renderizarCierre();
    mostrarToast('Proyecto reabierto', 'success');
}

window.normalizarEstadoProyecto = normalizarEstadoProyecto;
window.evaluarChecklistCierre = evaluarChecklistCierre;
window.resumirChecklistCierre = resumirChecklistCierre;
window.inicializarCierre = inicializarCierre;
window.renderizarCierre = renderizarCierre;
window.cerrarProyecto = cerrarProyecto;
window.reabrirProyecto = reabrirProyecto;
