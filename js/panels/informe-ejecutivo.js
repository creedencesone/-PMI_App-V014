// ============================================================
// informe-ejecutivo.js — Backup y restauración vs. informe de estado
// El botón de backup descarga la copia completa del proyecto (JSON)
// para restaurar; el informe es un documento de gobierno (PDF/CSV)
// con fecha de corte, fuentes y metadatos.
// ============================================================

/** Descarga un texto como archivo (Blob + enlace temporal). */
function _descargarTexto(nombre, texto, mime) {
    const blob = new Blob([texto], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Nombre de archivo seguro a partir del nombre del proyecto. */
function _nombreArchivoProyecto(sufijo, extension) {
    const nombre = (typeof proyecto !== 'undefined' && proyecto && proyecto.nombre) ? proyecto.nombre : 'Proyecto';
    const limpio = String(nombre).replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'Proyecto';
    return `${limpio}_${sufijo}_${new Date().toISOString().slice(0, 10)}.${extension}`;
}

// ------------------------------------------------------------
// Backup y restauración
// ------------------------------------------------------------

/** Backup completo del proyecto en JSON (para restaurar, no es un informe). */
function exportarBackupProyecto() {
    if (typeof proyecto === 'undefined' || !proyecto) {
        mostrarToast('No hay proyecto abierto', 'error');
        return;
    }
    const datos = {
        version: '1.0',
        tipo: 'backup_proyecto',
        fechaExportacion: new Date().toISOString(),
        aviso: 'Copia completa para restaurar. No es un informe de estado.',
        proyecto
    };
    _descargarTexto(_nombreArchivoProyecto('backup', 'json'), JSON.stringify(datos, null, 2), 'application/json');
    mostrarToast('Backup descargado (JSON). Para recuperarlo usa «Restaurar».', 'success');
}

/** Restaura un backup JSON previamente descargado. */
function restaurarBackupProyecto(input) {
    const archivo = input && input.files && input.files[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = async () => {
        try {
            const crudo = JSON.parse(String(lector.result || ''));
            const restaurado = crudo && crudo.proyecto ? crudo.proyecto : (crudo && crudo.nombre ? crudo : null);
            if (!restaurado || typeof restaurado !== 'object' || !restaurado.nombre) {
                mostrarToast('El archivo no es un backup de proyecto válido', 'error');
                return;
            }
            const actual = (typeof proyecto !== 'undefined' && proyecto) ? proyecto : null;
            const destino = actual ? `«${actual.nombre}»` : 'la cartera';
            const confirmado = (typeof confirmarAccion === 'function')
                ? await confirmarAccion({
                    titulo: 'Restaurar backup',
                    mensaje: `Se restaurará “${restaurado.nombre}” sobre ${destino}.`,
                    detalle: 'Los cambios actuales del proyecto se reemplazarán por los del backup.',
                    textoConfirmar: 'Restaurar',
                    tono: 'peligro'
                })
                : confirm(`Se restaurará el backup «${restaurado.nombre}» sobre ${destino}. ¿Continuar?`);
            if (!confirmado) return;
            const todos = (typeof cargarProyectosStorage === 'function') ? cargarProyectosStorage() : [];
            const idx = todos.findIndex(p => String(p.id) === String(restaurado.id));
            if (idx >= 0) todos[idx] = restaurado; else todos.push(restaurado);
            if (typeof guardarProyectosStorage === 'function') guardarProyectosStorage(todos);
            localStorage.setItem('proyectoSeleccionado', String(restaurado.id));
            mostrarToast('Backup restaurado. Recargando…', 'success');
            setTimeout(() => window.location.reload(), 700);
        } catch (e) {
            mostrarToast('No se pudo leer el backup: ' + e.message, 'error');
        } finally {
            input.value = '';
        }
    };
    lector.readAsText(archivo);
}

// ------------------------------------------------------------
// Informe ejecutivo de estado
// ------------------------------------------------------------

const _INFO_ESTADOS = {
    cerrados: ['entregado', 'aceptado', 'entregado_indra', 'aprobado'],
    enCurso: ['en_curso', 'en_desarrollo', 'en_revision_interna', 'con_observaciones']
};

/** Reúne las secciones del informe a partir de los datos existentes. */
function datosInformeEjecutivo(p) {
    const proyecto = p || {};
    const m = (typeof calcularModeloEVM === 'function') ? calcularModeloEVM(proyecto) : {};
    const resumen = (typeof resumenEntregablesProyecto === 'function')
        ? resumenEntregablesProyecto(proyecto)
        : { total: 0, progreso: 0, completados: 0 };
    const entregables = (typeof entregablesDeProyecto === 'function') ? entregablesDeProyecto(proyecto) : [];
    const riesgos = Array.isArray(proyecto.riesgos) ? proyecto.riesgos : [];
    const nivelRiesgo = r => {
        const score = Number(r && r.score) || (Number(r && r.probabilidad) || 0) * (Number(r && r.impacto) || 0);
        return score >= 15 ? 'crítico' : (score >= 8 ? 'alto' : 'medio');
    };
    const riesgosAbiertos = riesgos.filter(r => !['cerrado', 'cerrada', 'mitigado', 'mitigada', 'aceptado', 'aceptada'].includes(String((r && r.estado) || 'abierto').toLowerCase()));
    const cambios = Array.isArray(proyecto.cambios) ? proyecto.cambios : [];
    const cambiosPendientes = cambios.filter(c => c && ['Pendiente', 'En análisis'].includes(c.estado));
    const requisitos = Array.isArray(proyecto.requisitos) ? proyecto.requisitos : [];
    const lecciones = Array.isArray(proyecto.lecciones) ? proyecto.lecciones : [];
    const estado = (typeof normalizarEstadoProyecto === 'function') ? normalizarEstadoProyecto(proyecto.estado) : (proyecto.estado || 'en_curso');
    const entregablesCerrados = entregables.filter(e => _INFO_ESTADOS.cerrados.includes(e.estado) || e.completado).length;
    const entregablesCurso = entregables.filter(e => _INFO_ESTADOS.enCurso.includes(e.estado)).length;

    return {
        metadatos: {
            proyecto: proyecto.nombre || 'Proyecto',
            id: proyecto.id ?? '—',
            estado,
            fechaCorte: new Date().toISOString().slice(0, 10),
            generado: new Date().toISOString(),
            moneda: proyecto.monedaBase || 'EUR',
            fuentes: ['Datos del proyecto (panel + cronograma)', 'Modelo EVM del proyecto', 'Panel de entregables']
        },
        resumen: {
            avanceEntregables: resumen.progreso,
            entregables: { total: resumen.total, cerrados: entregablesCerrados, enCurso: entregablesCurso, pendientes: Math.max(0, resumen.total - entregablesCerrados - entregablesCurso) },
            riesgos: { total: riesgos.length, abiertos: riesgosAbiertos.length, criticos: riesgosAbiertos.filter(r => nivelRiesgo(r) === 'crítico').length },
            cambios: { total: cambios.length, pendientes: cambiosPendientes.length },
            requisitos: requisitos.length,
            lecciones: lecciones.length,
            defectos: Number(proyecto.defectos) || 0
        },
        evm: {
            BAC: m.BAC ?? null, EV: m.EV ?? null, PV: m.PV ?? null, AC: m.AC ?? null,
            CPI: m.CPI ?? null, SPI: m.SPI ?? null, EAC: m.EAC ?? null,
            VAC: (m.BAC != null && m.EAC != null) ? m.BAC - m.EAC : null,
            CV: (m.EV != null && m.AC != null) ? m.EV - m.AC : null,
            SV: (m.EV != null && m.PV != null) ? m.EV - m.PV : null
        },
        riesgosAbiertos: riesgosAbiertos.map(r => ({ nombre: r.nombre || r.descripcion || 'Riesgo', nivel: nivelRiesgo(r), estado: r.estado || 'abierto' })),
        cambiosPendientes: cambiosPendientes.map(c => ({ descripcion: c.descripcion || c.nombre || 'Cambio', estado: c.estado })),
        leccionesLista: lecciones.map(l => l.titulo || l.nombre || 'Lección').slice(0, 20)
    };
}

const _fmtInforme = v => (v == null || !isFinite(Number(v)))
    ? 'Sin datos'
    : Number(v).toLocaleString('es-ES', { maximumFractionDigits: 2 });

/** Filas planas [sección, indicador, valor] para CSV y tablas. */
function filasInformeEjecutivo(d) {
    const filas = [];
    const add = (seccion, indicador, valor) => filas.push([seccion, indicador, valor]);
    add('Metadatos', 'Proyecto', d.metadatos.proyecto);
    add('Metadatos', 'ID', String(d.metadatos.id));
    add('Metadatos', 'Estado', d.metadatos.estado);
    add('Metadatos', 'Fecha de corte', d.metadatos.fechaCorte);
    add('Metadatos', 'Moneda', d.metadatos.moneda);
    add('Avance', 'Avance de entregables (%)', _fmtInforme(d.resumen.avanceEntregables));
    add('Entregables', 'Total', String(d.resumen.entregables.total));
    add('Entregables', 'Cerrados', String(d.resumen.entregables.cerrados));
    add('Entregables', 'En curso', String(d.resumen.entregables.enCurso));
    add('Entregables', 'Pendientes', String(d.resumen.entregables.pendientes));
    add('EVM', 'BAC', _fmtInforme(d.evm.BAC));
    add('EVM', 'EV', _fmtInforme(d.evm.EV));
    add('EVM', 'PV', _fmtInforme(d.evm.PV));
    add('EVM', 'AC', _fmtInforme(d.evm.AC));
    add('EVM', 'CPI', _fmtInforme(d.evm.CPI));
    add('EVM', 'SPI', _fmtInforme(d.evm.SPI));
    add('EVM', 'EAC (pronóstico)', _fmtInforme(d.evm.EAC));
    add('EVM', 'VAC (variación al cierre)', _fmtInforme(d.evm.VAC));
    add('EVM', 'CV (variación de coste)', _fmtInforme(d.evm.CV));
    add('EVM', 'SV (variación de plazo)', _fmtInforme(d.evm.SV));
    add('Riesgos', 'Total', String(d.resumen.riesgos.total));
    add('Riesgos', 'Abiertos', String(d.resumen.riesgos.abiertos));
    add('Riesgos', 'Críticos abiertos', String(d.resumen.riesgos.criticos));
    add('Cambios', 'Total', String(d.resumen.cambios.total));
    add('Cambios', 'Pendientes', String(d.resumen.cambios.pendientes));
    add('Calidad', 'Defectos', String(d.resumen.defectos));
    add('Lecciones', 'Registradas', String(d.resumen.lecciones));
    d.riesgosAbiertos.forEach(r => add('Riesgo abierto', r.nombre, `${r.nivel} · ${r.estado}`));
    d.cambiosPendientes.forEach(c => add('Cambio pendiente', c.descripcion, c.estado));
    d.leccionesLista.forEach(l => add('Lección', l, ''));
    return filas;
}

/**
 * Genera el informe ejecutivo.
 * @param {'pdf'|'csv'} formato 'pdf' abre la versión imprimible (Guardar como PDF).
 */
function exportarInformeProyecto(formato) {
    if (typeof proyecto === 'undefined' || !proyecto) {
        mostrarToast('No hay proyecto abierto', 'error');
        return;
    }
    const d = datosInformeEjecutivo(proyecto);
    const filas = filasInformeEjecutivo(d);

    if (formato === 'csv') {
        const escaparCsv = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const csv = '\uFEFF' + ['Sección,Indicador,Valor'].concat(filas.map(f => f.map(escaparCsv).join(','))).join('\n');
        _descargarTexto(_nombreArchivoProyecto('informe', 'csv'), csv, 'text/csv;charset=utf-8');
        mostrarToast('Informe CSV descargado', 'success');
        return;
    }

    const esc = typeof entEsc === 'function' ? entEsc : (v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const secciones = {};
    filas.forEach(([seccion, indicador, valor]) => { (secciones[seccion] = secciones[seccion] || []).push([indicador, valor]); });
    const tablas = Object.entries(secciones).map(([seccion, items]) => `
        <h2>${esc(seccion)}</h2>
        <table><thead><tr><th>Indicador</th><th>Valor</th></tr></thead><tbody>
        ${items.map(([i, v]) => `<tr><td>${esc(i)}</td><td>${esc(v)}</td></tr>`).join('')}
        </tbody></table>`).join('');
    const ventana = window.open('', '_blank');
    if (!ventana) { mostrarToast('El navegador bloqueó la ventana del informe', 'error'); return; }
    ventana.document.write(`<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Informe ejecutivo · ${esc(d.metadatos.proyecto)}</title>
<style>
    body { font-family: Arial, sans-serif; color: #1F2937; margin: 32px; }
    header { border-bottom: 2px solid #007AFF; padding-bottom: 12px; margin-bottom: 20px; }
    h1 { margin: 0; font-size: 22px; color: #007AFF; }
    .meta { margin-top: 6px; font-size: 12px; color: #475569; }
    h2 { font-size: 15px; color: #007AFF; margin: 20px 0 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #CBD5E1; padding: 6px 8px; text-align: left; }
    th { background: #EFF6FF; }
    footer { margin-top: 24px; font-size: 11px; color: #64748B; }
    @media print { body { margin: 12mm; } h2 { page-break-after: avoid; } table { page-break-inside: auto; } }
</style></head>
<body>
<header>
    <h1>Informe ejecutivo de proyecto</h1>
    <div class="meta">
        <strong>${esc(d.metadatos.proyecto)}</strong> · ${esc(d.metadatos.estado)} · ID ${esc(d.metadatos.id)}<br>
        Fecha de corte: ${esc(d.metadatos.fechaCorte)} · Generado: ${esc(d.metadatos.generado)} · Moneda: ${esc(d.metadatos.moneda)}<br>
        Fuentes: ${d.metadatos.fuentes.map(esc).join(' · ')}
    </div>
</header>
${tablas}
<footer>PMI Mind · Documento de estado generado automáticamente. Los valores «Sin datos» indican que no existe la medición, no un cero.</footer>
<script>window.onload = function () { setTimeout(function () { window.print(); }, 400); };<\/script>
</body></html>`);
    ventana.document.close();
    mostrarToast('Informe generado: guarda como PDF desde el diálogo de impresión', 'success');
}

window.datosInformeEjecutivo = datosInformeEjecutivo;
window.filasInformeEjecutivo = filasInformeEjecutivo;
window.exportarInformeProyecto = exportarInformeProyecto;
window.exportarBackupProyecto = exportarBackupProyecto;
window.restaurarBackupProyecto = restaurarBackupProyecto;
