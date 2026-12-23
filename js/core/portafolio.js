// ============================================================
// core/portafolio.js — Agregación de cartera con una sola moneda y un solo progreso
// ============================================================

/** Tasas base en EUR por unidad de moneda; se pueden sobreescribir al llamar. */
const TASAS_CARTERA_BASE = Object.freeze({
    EUR: 1, USD: 1.1603, GBP: 0.858, JPY: 178.482, CHF: 0.9465,
    BRL: 5.9218, MXN: 19.683, COP: 3608.9243, ARS: 1751.9618, CLP: 1089.0409,
    DZD: 154.7319, CDF: 2683.3008, MZN: 74.3037, ZAR: 18.7189,
    NGN: 1582.1055, KES: 150.4795, EGP: 59.5726, MAD: 10.9132,
    PEN: 3.9008, BOB: 14.6552, UYU: 46.8129, PYG: 6862.2429
});

/** Tasas configuradas por el usuario, sin depender de finance.js ni de window.proyecto. */
function tasasCartera(tasasExtra) {
    const base = Object.assign({}, TASAS_CARTERA_BASE);
    try {
        const cache = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem('tiposCambioCache')) || '{}');
        if (cache && typeof cache === 'object') Object.assign(base, cache);
    } catch { /* cache corrupto: se usan las tasas base */ }
    if (tasasExtra && typeof tasasExtra === 'object') Object.assign(base, tasasExtra);
    return base;
}

/** Convierte `valor` de `origen` a `destino`: valor / tasa[origen] * tasa[destino]. */
function convertirEnCartera(valor, origen, destino, tasasExtra) {
    const numero = Number(valor);
    if (!isFinite(numero)) return 0;
    const tasaDestino = destino || 'EUR';
    const tasaOrigen = origen || tasaDestino;
    if (tasaOrigen === tasaDestino) return numero;
    const tasas = tasasCartera(tasasExtra);
    const a = tasas[tasaOrigen];
    const b = tasas[tasaDestino];
    if (!a || !b || !isFinite(a) || !isFinite(b)) return numero;
    return numero / a * b;
}

/** Moneda de salida de la cartera: la mayoritaria, con EUR como desempate. */
function monedaCartera(proyectos, preferida) {
    if (preferida) return preferida;
    const conteo = new Map();
    (proyectos || []).forEach(p => {
        const moneda = (p && p.monedaBase) || 'EUR';
        conteo.set(moneda, (conteo.get(moneda) || 0) + 1);
    });
    let mejor = 'EUR';
    let max = 0;
    conteo.forEach((n, moneda) => {
        if (n > max || (n === max && moneda === 'EUR')) { mejor = moneda; max = n; }
    });
    return mejor;
}

/** Progreso equivalente (0-100) de un entregable del panel según su estado. */
function progresoDeEntregableEstado(estado) {
    const clave = String(estado || 'pendiente').toLowerCase().trim();
    if (['entregado', 'aceptado', 'entregado_indra', 'aprobado'].includes(clave)) return 100;
    if (['en_curso', 'en_desarrollo', 'en_revision_interna', 'con_observaciones'].includes(clave)) return 50;
    return 0;
}

/**
 * Lista canónica de entregables del proyecto. Si el panel Entregables tiene
 * datos es la fuente de verdad; si no, se usan los entregables del Gantt.
 */
function entregablesDeProyecto(p) {
    if (!p) return [];
    const panel = Array.isArray(p.entregables) ? p.entregables.filter(e => e && typeof e === 'object') : [];
    if (panel.length) {
        return panel.map(e => {
            const progreso = progresoDeEntregableEstado(e.estado);
            return Object.assign({}, e, { progreso, completado: progreso >= 100 });
        });
    }
    const elementos = Array.isArray(p.elementosGantt) ? p.elementosGantt : [];
    return elementos
        .filter(e => e && e.tipo === 'entregable')
        .map(e => {
            const progreso = Number(e.progreso) || 0;
            return Object.assign({}, e, { progreso, completado: progreso >= 100 });
        });
}

/** Métricas unificadas: total, avance medio (0-100) y completados. */
function resumenEntregablesProyecto(p) {
    const lista = entregablesDeProyecto(p);
    const total = lista.length;
    const progreso = total
        ? Math.round(lista.reduce((s, e) => s + (Number(e.progreso) || 0), 0) / total)
        : 0;
    return { total, progreso, completados: lista.filter(e => e.completado).length, lista };
}

/**
 * Un hito solo cuenta como completado con evidencia: 100 % declarado, fecha
 * real de cierre registrada y fecha prevista ya alcanzada. Si falta algo, se
 * trata como pendiente (un hito futuro no puede cerrar el proyecto).
 */
function hitoCompletado(h) {
    if (!h || h.tipo !== 'hito') return false;
    if ((Number(h.progreso) || 0) < 100) return false;
    const fechaReal = h.finReal || h.fechaReal || h.fechaCierreReal;
    if (!fechaReal) return false;
    const prevista = String(h.inicio || '').slice(0, 10);
    if (prevista) {
        if (String(fechaReal).slice(0, 10) < prevista) return false;
        const hoy = new Date().toISOString().slice(0, 10);
        if (hoy < prevista) return false;
    }
    return true;
}

/** Progreso único: activities y tareas por igual, con la misma ponderación. */
function progresoProyecto(p) {
    if (!p) return 0;
    const elementos = p.elementosGantt || [];
    const tipos = new Set(['actividad', 'tarea']);
    const actividades = elementos.filter(e => e && tipos.has(e.tipo));
    const entregablesResumen = resumenEntregablesProyecto(p);
    const hitos = elementos.filter(e => e && e.tipo === 'hito');
    const procesos = p.procesos || [];
    const media = (lista, campo) => lista.length
        ? lista.reduce((s, e) => s + (Number(campo ? e[campo] : e) || 0), 0) / lista.length / 100
        : 0;
    const procesosOk = procesos.length ? procesos.filter(x => x && x.completado).length / procesos.length : 0;
    const hitosOk = hitos.length ? hitos.filter(h => hitoCompletado(h)).length / hitos.length : 0;
    const entregablesOk = entregablesResumen.total ? entregablesResumen.progreso / 100 : 0;
    const progreso = media(actividades, 'progreso') * 0.4
        + entregablesOk * 0.3
        + procesosOk * 0.2
        + hitosOk * 0.1;
    return Math.min(100, Math.max(0, Math.round(progreso * 100)));
}

/** Avance de entregables, usado por el informe y las tarjetas. */
function valorEntregado(p) {
    return resumenEntregablesProyecto(p).progreso;
}

function nivelRiesgoCartera(r) {
    const nivel = String((r && r.nivel) || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (['critico', 'alto', 'high'].includes(nivel)) return 'critico';
    const probabilidad = Number(r && r.probabilidad) || 0;
    const impacto = Number(r && r.impacto) || 0;
    if (probabilidad * impacto >= 20 || (Number(r && r.score) || 0) >= 20) return 'critico';
    return 'normal';
}

/** Beneficio real en la moneda de salida, priorizando beneficios.real del panel. */
function beneficioProyectoEnCartera(p, destino, tasasExtra) {
    if (!p) return 0;
    const moneda = p.monedaBase || 'EUR';
    let beneficio = null;
    if (p.beneficios && p.beneficios.real != null) beneficio = Number(p.beneficios.real);
    else if (p.beneficioReal != null) beneficio = Number(p.beneficioReal);
    else if (p.beneficio != null) beneficio = Number(p.beneficio);

    if (beneficio == null || !isFinite(beneficio)) {
        const costes = ['materiales', 'servicios', 'equipo', 'viajes'].reduce((total, clave) => {
            return total + (p[clave] || []).reduce((suma, item) => {
                let coste = 0;
                if (clave === 'equipo') coste = (Number(item.costeHora) || 0) * (Number(item.horasMes) || 0);
                else if (clave === 'viajes') coste = ['costeVuelos', 'costeHotel', 'costeComidas', 'costeTraslados']
                    .reduce((s, k) => s + (Number(item[k]) || 0), 0);
                else coste = (Number(item.cantidad) || 0) * (Number(item.costeUnitario) || 0);
                return suma + convertirEnCartera(coste, item.moneda || moneda, moneda, tasasExtra);
            }, 0);
        }, 0);
        beneficio = convertirEnCartera(Number(p.precioVenta) || 0, p.monedaVenta || moneda, moneda, tasasExtra) - costes;
    }
    return convertirEnCartera(beneficio, moneda, destino, tasasExtra);
}

/** Semáforo de cartera: estado civil, ejecución y riesgo con una sola regla. */
function clasificarEstadoCartera(p) {
    const civil = typeof normalizarEstadoProyecto === 'function'
        ? normalizarEstadoProyecto(p && p.estado) : 'en_curso';
    if (civil === 'cerrado') return { clave: 'cerrado', texto: '🔒 Cerrado', clase: 'status-cerrado' };
    if (civil === 'planificado') return { clave: 'planificado', texto: '📋 Planificado', clase: 'status-planificado' };
    if (progresoProyecto(p) >= 100) return { clave: 'finalizado', texto: ' Finalizado', clase: 'status-finalizado' };
    const criticos = (p && p.riesgos || []).filter(nivelRiesgoCartera).length;
    if (criticos > 0) return { clave: 'critico', texto: ' Crítico', clase: 'status-critico' };
    if ((p && p.riesgos || []).length > 2) return { clave: 'atencion', texto: '🟡 Atención', clase: 'status-atencion' };
    return { clave: 'en_curso', texto: '🟢 En curso', clase: 'status-en-curso' };
}

/** Resumen agregado: una sola moneda, un solo progreso y estados coherentes. */
function resumirCartera(proyectos, opciones) {
    const opts = opciones || {};
    const lista = proyectos || [];
    const moneda = monedaCartera(lista, opts.moneda);
    const porEstado = { cerrado: 0, planificado: 0, finalizado: 0, critico: 0, atencion: 0, en_curso: 0 };
    const resultado = {
        moneda,
        total: lista.length,
        activos: 0,
        finalizados: 0,
        valor: 0,
        beneficio: 0,
        riesgos: 0,
        entregablesAceptados: 0,
        porEstado,
        proyectos: []
    };
    lista.forEach(p => {
        const estado = clasificarEstadoCartera(p);
        porEstado[estado.clave]++;
        if (estado.clave === 'cerrado' || estado.clave === 'finalizado') resultado.finalizados++;
        else resultado.activos++;
        resultado.valor += convertirEnCartera(Number(p && p.precioVenta) || 0, (p && p.monedaVenta) || (p && p.monedaBase) || moneda, moneda, opts.tasas);
        resultado.beneficio += beneficioProyectoEnCartera(p, moneda, opts.tasas);
        resultado.riesgos += (p && p.riesgos || []).length;
        resultado.entregablesAceptados += resumenEntregablesProyecto(p).completados;
        resultado.proyectos.push({
            id: p && p.id,
            nombre: (p && p.nombre) || 'Sin nombre',
            moneda: (p && p.monedaBase) || moneda,
            progreso: progresoProyecto(p),
            valorEntregado: valorEntregado(p),
            valor: convertirEnCartera(Number(p && p.precioVenta) || 0, (p && p.monedaVenta) || (p && p.monedaBase) || moneda, moneda, opts.tasas),
            beneficio: beneficioProyectoEnCartera(p, moneda, opts.tasas),
            estado
        });
    });
    return resultado;
}

function escaparCSV(valor) {
    return '"' + String(valor == null ? '' : valor).replace(/"/g, '""') + '"';
}

if (typeof window !== 'undefined') {
    window.TASAS_CARTERA_BASE = TASAS_CARTERA_BASE;
    window.tasasCartera = tasasCartera;
    window.convertirEnCartera = convertirEnCartera;
    window.monedaCartera = monedaCartera;
    window.progresoDeEntregableEstado = progresoDeEntregableEstado;
    window.entregablesDeProyecto = entregablesDeProyecto;
    window.resumenEntregablesProyecto = resumenEntregablesProyecto;
    window.progresoProyecto = progresoProyecto;
    window.valorEntregado = valorEntregado;
    window.nivelRiesgoCartera = nivelRiesgoCartera;
    window.beneficioProyectoEnCartera = beneficioProyectoEnCartera;
    window.clasificarEstadoCartera = clasificarEstadoCartera;
    window.resumirCartera = resumirCartera;
    window.escaparCSV = escaparCSV;
}
