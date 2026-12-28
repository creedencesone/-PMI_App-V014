// ============================================================
// PMI Mind - Tests Unitarios (QUnit)
// ============================================================

if (typeof window === "undefined") {
    global.window = global;
    global.document = { addEventListener: function() {} };
    // localStorage mínimo para módulos que leen configuración al cargarse.
    if (typeof global.localStorage === "undefined") {
        const almacen = new Map();
        global.localStorage = {
            getItem: k => almacen.has(k) ? almacen.get(k) : null,
            setItem: (k, v) => almacen.set(k, String(v)),
            removeItem: k => almacen.delete(k),
            clear: () => almacen.clear()
        };
    }
    const fs = process.getBuiltinModule("fs");
    const path = process.getBuiltinModule("path");
    const vm = process.getBuiltinModule("vm");
    const base = path.join(process.cwd(), "js");
    ["core/dates.js", "core/csv.js", "core/whatif.js", "core/evm.js", "core/finance.js", "core/wbs.js", "core/audit.js", "core/ui.js", "core/collections.js", "core/contrato-ia.js", "services/LocalAIService.js", "core/agentes.js", "panels/organigrama.js", "panels/gantt.js", "panels/carga-trabajo.js", "panels/panel-salud.js", "panels/panel-informe.js", "panels/financiero-monedas.js", "panels/montecarlo.js", "panels/riesgos.js", "panels/scrum.js", "core/linea-base.js", "core/raci.js", "panels/cierre.js", "core/permisos.js", "core/portafolio.js", "core/calidad.js", "core/alertas.js", "core/nivelacion.js", "panels/import-export.js", "panels/requisitos.js", "panels/beneficios-cambios-lecciones.js", "panels/entregables.js", "panels/informe-ejecutivo.js"].forEach(f => {
        vm.runInThisContext(fs.readFileSync(path.join(base, f), "utf8"), { filename: f });
    });
}

QUnit.module('Fechas');

QUnit.test('esFinDeSemana', assert => {
    // 2026-07-17 = viernes
    assert.false(esFinDeSemana(new Date(2026, 6, 17)), 'viernes no es fin de semana');
    // 2026-07-18 = sábado
    assert.true(esFinDeSemana(new Date(2026, 6, 18)), 'sábado es fin de semana');
    // 2026-07-19 = domingo
    assert.true(esFinDeSemana(new Date(2026, 6, 19)), 'domingo es fin de semana');
    // 2026-07-20 = lunes
    assert.false(esFinDeSemana(new Date(2026, 6, 20)), 'lunes no es fin de semana');
});

QUnit.test('parseLocalDate / formatLocalDate roundtrip', assert => {
    const str = '2026-07-17';
    const d = parseLocalDate(str);
    assert.notEqual(d, null, 'parseLocalDate devuelve Date');
    assert.equal(formatLocalDate(d), str, 'formatLocalDate restaura el string original');
});

QUnit.test('sumarDiasHabiles - suma días positivos', assert => {
    // viernes 2026-07-17 + 1 día hábil = lunes 2026-07-20
    assert.equal(sumarDiasHabiles('2026-07-17', 1), '2026-07-20', 'viernes+1→lunes');
    // viernes + 3 = miércoles
    assert.equal(sumarDiasHabiles('2026-07-17', 3), '2026-07-22', 'viernes+3→miércoles');
    // lunes + 5 = lunes siguiente
    assert.equal(sumarDiasHabiles('2026-07-20', 5), '2026-07-27', 'lunes+5→lunes');
});

QUnit.test('sumarDiasHabiles - resta días negativos', assert => {
    // lunes 2026-07-20 - 1 = viernes 2026-07-17
    assert.equal(sumarDiasHabiles('2026-07-20', -1), '2026-07-17', 'lunes-1→viernes');
    // lunes 2026-07-20 - 2 = viernes 2026-07-17 (mismo resultado, salta finde)
    assert.equal(sumarDiasHabiles('2026-07-20', -2), '2026-07-16', 'lunes-2→jueves');
});

QUnit.test('sumarDiasHabiles - fracciones < 1', assert => {
    assert.equal(sumarDiasHabiles('2026-07-17', 0.5), '2026-07-17', '0.5 día devuelve misma fecha');
    assert.equal(sumarDiasHabiles('2026-07-17', -0.5), '2026-07-17', '-0.5 día devuelve misma fecha');
});

QUnit.test('sumarDiasHabiles - string vacío / null', assert => {
    assert.equal(sumarDiasHabiles('', 1), '', 'string vacío devuelve vacío');
});

QUnit.test('sumarDiasHabiles - fracciones negativas (bug fix)', assert => {
    // -1.5 debe restar 2 días hábiles, no 1
    assert.equal(sumarDiasHabiles('2026-07-17', -1.5), '2026-07-15', '-1.5 desde viernes = miércoles');
    // -2.5 desde lunes = miércoles anterior (bajamos 3 días hábiles)
    assert.equal(sumarDiasHabiles('2026-07-20', -2.5), '2026-07-15', '-2.5 desde lunes = miércoles anterior');
});

QUnit.module('EVM');

QUnit.test('calcularCosteTotal', assert => {
    const convert = (val) => val;
    const gantt = [{ costeEstimado: 1000 }, { costeEstimado: 2000 }];
    const mats = [{ cantidad: 5, costeUnitario: 100, moneda: 'EUR' }];
    const serv = [{ cantidad: 2, costeUnitario: 300, moneda: 'EUR' }];
    const viajes = [{ costeVuelos: 500, costeHotel: 300, costeComidas: 100, costeTraslados: 100, moneda: 'EUR' }];
    assert.equal(calcularCosteTotal(gantt, mats, serv, viajes, convert), 5100, '1000+2000+500+600+1000');
});

QUnit.test('calcularCPI', assert => {
    assert.equal(calcularCPI(100, 80), 1.25, 'EV=100, AC=80 → CPI=1.25');
    assert.equal(calcularCPI(100, 100), 1, 'EV=100, AC=100 → CPI=1.0');
    assert.equal(calcularCPI(80, 100), 0.8, 'EV=80, AC=100 → CPI=0.8');
    assert.strictEqual(calcularCPI(100, 0), null, 'AC=0 → sin datos (null), nunca Infinity');
    assert.strictEqual(calcularCPI(0, 0), null, 'EV=0, AC=0 → sin datos');
});

QUnit.test('calcularSPI', assert => {
    assert.equal(calcularSPI(100, 100), 1, 'EV=100, PV=100 → SPI=1.0');
    assert.equal(calcularSPI(80, 100), 0.8, 'EV=80, PV=100 → SPI=0.8');
    assert.strictEqual(calcularSPI(100, 0), null, 'PV=0 → sin datos (null)');
});

QUnit.test('calcularEAC', assert => {
    assert.equal(calcularEAC(100000, 1.25), 80000, 'BAC=100k, CPI=1.25 → EAC=80k');
    assert.equal(calcularEAC(100000, 0.8), 125000, 'BAC=100k, CPI=0.8 → EAC=125k');
    assert.equal(calcularEAC(100000, 1), 100000, 'BAC=100k, CPI=1 → EAC=100k');
    assert.strictEqual(calcularEAC(100000, 0), null, 'CPI=0 → sin base de pronóstico');
});

QUnit.test('calcularVAC', assert => {
    assert.equal(calcularVAC(100000, 80000), 20000, 'BAC=100k, EAC=80k → VAC=20k');
});

QUnit.test('calcularEV', assert => {
    const elementos = [
        { costeEstimado: 1000, progreso: 100, tipo: 'tarea' },
        { costeEstimado: 2000, progreso: 50, tipo: 'tarea' },
        { costeEstimado: 500, progreso: 0, tipo: 'tarea' },
        { costeEstimado: 3000, progreso: 100, tipo: 'edt' } // debe excluirse
    ];
    assert.equal(calcularEV(elementos), 2000, '1000*1 + 2000*0.5 + 500*0 = 2000');
});

QUnit.module('ROI / VAN / Payback');

QUnit.test('calcularROI', assert => {
    assert.equal(calcularROI(150000, 100000), 50, 'precio=150k, coste=100k → 50%');
    assert.equal(calcularROI(100000, 100000), 0, 'precio=coste → 0%');
    assert.equal(calcularROI(80000, 100000), -20, 'precio=80k, coste=100k → -20%');
    assert.equal(calcularROI(50000, 0), 0, 'coste=0 → 0');
});

QUnit.test('calcularVAN', assert => {
    const flujos = [
        { mes: 12, valor: 50000 },
        { mes: 24, valor: 60000 }
    ];
    const van = calcularVAN(flujos, 0.1);
    assert.ok(van > 90000 && van < 100000, 'VAN aprox 95k con tasa 10%');
});

QUnit.test('calcularPayback', assert => {
    const meses = calcularPayback(120000, 60000);
    assert.equal(meses, 6, 'ingreso 10k/mes, coste 60k → 6 meses');
    assert.equal(calcularPayback(0, 60000, 60), 60, 'sin ingresos → max meses');
});

QUnit.module('Cashflow');

QUnit.test('distribuirCostePorMeses', assert => {
    const r = distribuirCostePorMeses(1000, 1, 4);
    assert.equal(Object.keys(r).length, 4, '4 meses');
    assert.equal(r[1], 250, 'mes 1 = 250');
    assert.equal(r[4], 250, 'mes 4 = 250');
    assert.equal(Object.values(r).reduce((a, b) => a + b, 0), 1000, 'suma total = 1000');
});

QUnit.test('distribuirCostePorMeses - duración 0', assert => {
    const r = distribuirCostePorMeses(500, 3, 0);
    assert.equal(r[3], 500, 'mes único');
});

QUnit.module('Ruta Crítica (CPM)');

QUnit.test('ejecutarCPM forward pass', assert => {
    const elements = [
        { id: 1, nombre: 'A', inicio: '2026-07-20', duracion: 3, predecesores: [], tipo: 'tarea' },
        { id: 2, nombre: 'B', inicio: '2026-07-20', duracion: 5, predecesores: [{ id: 1, tipo: 'FS' }], tipo: 'tarea' },
    ];
    const result = ejecutarCPM(elements);
    const a = result.find(e => e.id === 1);
    const b = result.find(e => e.id === 2);
    assert.equal(a._earlyFinish, 3, 'A termina en día 3 (offset)');
    assert.equal(b._earlyStart, a._earlyFinish, 'B (FS) empieza cuando A termina');
});

QUnit.module('Organigrama');

QUnit.test('organigramaCalcularNiveles - fixture de 2 niveles', assert => {
    const nodos = [
        { id: 1, stakeholderId: null, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: null },
        { id: 2, stakeholderId: null, nombre: 'Bruno', puesto: 'Sub', email: 'bruno@x.com', hijoDe: 1 },
        { id: 3, stakeholderId: null, nombre: 'Carla', puesto: 'Sub', email: 'carla@x.com', hijoDe: 1 },
    ];
    const niveles = organigramaCalcularNiveles(nodos);
    assert.equal(niveles[1], 0, 'raíz nivel 0');
    assert.equal(niveles[2], 1, 'hijo nivel 1');
    assert.equal(niveles[3], 1, 'hijo nivel 1');
});

QUnit.test('organigramaEsDescendiente', assert => {
    const nodos = [
        { id: 1, stakeholderId: null, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: null },
        { id: 2, stakeholderId: null, nombre: 'Bruno', puesto: 'Sub', email: 'bruno@x.com', hijoDe: 1 },
        { id: 3, stakeholderId: null, nombre: 'Carla', puesto: 'Sub', email: 'carla@x.com', hijoDe: 2 },
    ];
    assert.true(organigramaEsDescendiente(nodos, 1, 3), 'Carla es descendiente de Ana');
    assert.true(organigramaEsDescendiente(nodos, 2, 3), 'Carla es descendiente de Bruno');
    assert.false(organigramaEsDescendiente(nodos, 3, 1), 'Ana no es descendiente de Carla');
    assert.false(organigramaEsDescendiente(nodos, 1, 1), 'un nodo no es descendiente de sí mismo');
});

QUnit.test('organigramaValidarReparent - reparent válido', assert => {
    const nodos = [
        { id: 1, stakeholderId: null, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: null },
        { id: 2, stakeholderId: null, nombre: 'Bruno', puesto: 'Sub', email: 'bruno@x.com', hijoDe: null },
    ];
    assert.deepEqual(organigramaValidarReparent(nodos, 2, 1), { ok: true }, 'mover Bruno bajo Ana');
    assert.deepEqual(organigramaValidarReparent(nodos, 2, null), { ok: true }, 'mover a raíz');
});

QUnit.test('organigramaValidarReparent - self', assert => {
    const nodos = [
        { id: 1, stakeholderId: null, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: null },
    ];
    assert.deepEqual(organigramaValidarReparent(nodos, 1, 1), { ok: false, error: 'self' }, 'auto-padre rechazado');
});

QUnit.test('organigramaValidarReparent - ciclo A→B y B→A', assert => {
    const nodos = [
        { id: 1, stakeholderId: null, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: 2 },
        { id: 2, stakeholderId: null, nombre: 'Bruno', puesto: 'Sub', email: 'bruno@x.com', hijoDe: null },
    ];
    assert.deepEqual(organigramaValidarReparent(nodos, 2, 1), { ok: false, error: 'descendant' }, 'Bruno bajo Ana crearía ciclo');
});

QUnit.test('organigramaValidarReparent - notfound', assert => {
    const nodos = [
        { id: 1, stakeholderId: null, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: null },
    ];
    assert.deepEqual(organigramaValidarReparent(nodos, 99, 1), { ok: false, error: 'notfound' }, 'nodo inexistente rechazado');
});

QUnit.test('organigramaReparentarAlEliminar - elimina y reparenta hijos', assert => {
    const nodos = [
        { id: 1, stakeholderId: null, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: null },
        { id: 2, stakeholderId: null, nombre: 'Bruno', puesto: 'Sub', email: 'bruno@x.com', hijoDe: 1 },
        { id: 3, stakeholderId: null, nombre: 'Carla', puesto: 'Sub', email: 'carla@x.com', hijoDe: 1 },
        { id: 4, stakeholderId: null, nombre: 'David', puesto: 'Sub2', email: 'david@x.com', hijoDe: 2 },
    ];
    const resultado = organigramaReparentarAlEliminar(nodos, 2);
    assert.equal(resultado.length, 3, 'nodo eliminado');
    assert.false(resultado.some(n => n.id === 2), 'Bruno ya no existe');
    assert.equal(resultado.find(n => n.id === 4).hijoDe, 1, 'David reparentado bajo Ana');
    assert.equal(nodos.length, 4, 'input intacto');
    assert.equal(nodos.find(n => n.id === 4).hijoDe, 2, 'input sin mutar');
});

QUnit.test('organigramaLimpiarStakeholder - elimina vinculados y preserva el árbol', assert => {
    const nodos = [
        { id: 1, stakeholderId: 10, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: null },
        { id: 2, stakeholderId: 20, nombre: 'Bruno', puesto: 'Sub', email: 'bruno@x.com', hijoDe: 1 },
        { id: 3, stakeholderId: 10, nombre: 'Carla', puesto: 'Sub', email: 'carla@x.com', hijoDe: 2 },
        { id: 4, stakeholderId: 30, nombre: 'David', puesto: 'Sub2', email: 'david@x.com', hijoDe: 3 },
    ];
    const resultado = organigramaLimpiarStakeholder(nodos, 10);
    assert.equal(resultado.length, 2, 'dos nodos eliminados');
    assert.false(resultado.some(n => n.stakeholderId === 10), 'sin nodos con stakeholder 10');
    assert.equal(resultado.find(n => n.id === 2).hijoDe, null, 'Bruno reparentado a raíz');
    assert.equal(resultado.find(n => n.id === 4).hijoDe, 2, 'David reparentado bajo Bruno');
    assert.equal(nodos.length, 4, 'input intacto');
});

QUnit.test('organigramaRemapearStakeholder - intercambia ids', assert => {
    const nodos = [
        { id: 1, stakeholderId: 10, nombre: 'Ana', puesto: 'Jefa', email: 'ana@x.com', hijoDe: null },
        { id: 2, stakeholderId: 20, nombre: 'Bruno', puesto: 'Sub', email: 'bruno@x.com', hijoDe: 1 },
    ];
    const resultado = organigramaRemapearStakeholder(nodos, 10, 99);
    assert.equal(resultado.find(n => n.id === 1).stakeholderId, 99, 'stakeholder 10 remapeado a 99');
    assert.equal(resultado.find(n => n.id === 2).stakeholderId, 20, 'otros nodos intactos');
    assert.equal(nodos.find(n => n.id === 1).stakeholderId, 10, 'input intacto');
});

QUnit.module('G-B costes');

QUnit.test('filtrarElementosGantt filtra por nombre y tipo case-insensitive', assert => {
    const elementos = [{nombre:'Hito A'},{nombre:'Pruebas'},{tipo:'hito', nombre:'EDT'}];
    assert.equal(filtrarElementosGantt(elementos, 'hi').length, 2, 'Hito A (nombre) + EDT (tipo hito)');
    assert.equal(filtrarElementosGantt(elementos, 'prue').length, 1, 'Pruebas');
    assert.equal(filtrarElementosGantt(elementos, '').length, 3, 'query vacía devuelve todo');
});

QUnit.test('calcularCosteRecursosProyecto salta materiales sprint-asociados en ágil', assert => {
    const proyecto = {elementosGantt:[{costeEstimado:100}], materiales:[{cantidad:2,costeUnitario:50,moneda:'EUR',sprint:1}], servicios:[], viajes:[]};
    assert.equal(calcularCosteRecursosProyecto(proyecto, true), 100, 'ágil: salta material sprint:1');
    assert.equal(calcularCosteRecursosProyecto(proyecto, false), 200, 'no ágil: incluye material');
});

QUnit.test('calcularTasasFijas suma solo tasas fijas una vez', assert => {
    const proyecto = {tasasAduanerasFijas:[{tipo:'fijo',valor:150,moneda:'EUR'},{tipo:'porcentaje',valor:5}]};
    assert.equal(calcularTasasFijas(proyecto), 150, '1 fija de 150, ignora porcentaje');
});

QUnit.test('calcularCosteAgileTotalInforme suma historias con sprintId', assert => {
    const proyecto = {scrum:{historias:[{sprintId:'s1',costeEstimado:100},{sprintId:'s2',costeEstimado:50},{sprintId:null,costeEstimado:999}],sprints:[{id:'s1'},{id:'s2'}]},monedaBase:'EUR'};
    assert.equal(calcularCosteAgileTotalInforme(proyecto), 150, 'salta la sin sprintId');
});

// ============================================================
QUnit.module('Dedupe');

QUnit.test('dedupeDomainRows deduplicates by data.id, first wins', assert => {
    const rows = [
        { id: 'r1', organization_id: 'o1', project_id: 'p1', data: { id: 'h1', nombre: 'A' } },
        { id: 'r2', organization_id: 'o1', project_id: 'p1', data: { id: 'h1', nombre: 'A-dup' } },
        { id: 'r3', organization_id: 'o1', project_id: 'p1', data: { id: 'h2', nombre: 'B' } },
    ];
    const result = dedupeDomainRows(rows);
    assert.equal(result.length, 2, '2 unique data.id values → 2 rows');
    assert.equal(result[0].data.nombre, 'A', 'first occurrence kept');
    assert.equal(result[1].data.nombre, 'B', 'second unique kept');
});

QUnit.test('dedupeDomainRows preserves order = first occurrence', assert => {
    const rows = [
        { id: 'a', data: { id: 'x' } },
        { id: 'b', data: { id: 'y' } },
        { id: 'c', data: { id: 'x' } },
        { id: 'd', data: { id: 'y' } },
    ];
    const result = dedupeDomainRows(rows);
    assert.equal(result.length, 2, '2 unique ids');
    assert.equal(result[0].id, 'a', 'first x occurrence');
    assert.equal(result[1].id, 'b', 'first y occurrence');
});

QUnit.test('dedupeDomainRows preserves rows without data.id', assert => {
    const rows = [
        { id: 'a', data: null },
        { id: 'b', data: { id: 'h1' } },
        { id: 'c', data: undefined },
        { id: 'd', data: { id: 'h1' } },
    ];
    const result = dedupeDomainRows(rows);
    assert.equal(result.length, 3, 'null data + undefined data + 1 unique h1');
});

QUnit.test('dedupeDomainRows passthrough for non-array', assert => {
    assert.deepEqual(dedupeDomainRows(null), null, 'null passthrough');
    assert.deepEqual(dedupeDomainRows('foo'), 'foo', 'string passthrough');
});

QUnit.test('dedupeById deduplicates by top-level id, first wins', assert => {
    const items = [
        { id: '1', value: 'A' },
        { id: '1', value: 'A-dup' },
        { id: '2', value: 'B' },
    ];
    const result = dedupeById(items);
    assert.equal(result.length, 2, '2 unique ids');
    assert.equal(result[0].value, 'A', 'first occurrence kept');
    assert.equal(result[1].value, 'B', 'second unique kept');
});

QUnit.test('dedupeById preserves items without id', assert => {
    const items = [
        { id: 1 },
        { noId: true },
        { id: 1 },
    ];
    const result = dedupeById(items);
    assert.equal(result.length, 2, '1 unique id + 1 noId item');
    assert.equal(result[1].noId, true, 'noId item preserved');
});

QUnit.test('dedupeById passthrough for non-array', assert => {
    assert.deepEqual(dedupeById(undefined), undefined, 'undefined passthrough');
    assert.deepEqual(dedupeById(42), 42, 'number passthrough');
});

QUnit.module('Cache');

QUnit.test('seleccionarProyectosACachear keeps current + max most-recent', assert => {
    const now = Date.now();
    const projects = [
        { id: 'a', _serverUpdatedAt: now - 1000 },
        { id: 'b', _serverUpdatedAt: now - 2000 },
        { id: 'c', _serverUpdatedAt: now - 500 },
        { id: 'd', _serverUpdatedAt: now - 3000 },
    ];
    const result = seleccionarProyectosACachear(projects, 'b', 2);
    assert.equal(result.length, 3, '1 kept + 2 max = 3');
    assert.equal(result[0].id, 'b', 'kept project is first');
    assert.equal(result[1].id, 'c', 'most recent after kept');
    assert.equal(result[2].id, 'a', 'second most recent');
});

QUnit.test('seleccionarProyectosACachear ordering by _serverUpdatedAt', assert => {
    const projects = [
        { id: 'x', _serverUpdatedAt: '2026-01-01T00:00:00Z' },
        { id: 'y', _serverUpdatedAt: '2026-06-01T00:00:00Z' },
        { id: 'z', _serverUpdatedAt: '2026-03-01T00:00:00Z' },
    ];
    const result = seleccionarProyectosACachear(projects, 'x', 2);
    assert.equal(result.length, 3, 'kept + 2 = 3');
    assert.equal(result[0].id, 'x', 'kept first');
    assert.equal(result[1].id, 'y', 'most recent ISO string');
    assert.equal(result[2].id, 'z', 'second most recent ISO string');
});

QUnit.test('seleccionarProyectosACachear ordering by updated_at fallback', assert => {
    const projects = [
        { id: 'a', updated_at: 100 },
        { id: 'b', updated_at: 300 },
        { id: 'c', updated_at: 200 },
    ];
    const result = seleccionarProyectosACachear(projects, 'b', 1);
    assert.equal(result.length, 2, 'kept + 1 = 2');
    assert.equal(result[0].id, 'b', 'kept first');
    assert.equal(result[1].id, 'c', 'most recent by updated_at');
});

QUnit.test('seleccionarProyectosACachear keeps current even if oldest', assert => {
    const projects = [
        { id: 'old', updated_at: 1 },
        { id: 'mid', updated_at: 10 },
        { id: 'new', updated_at: 100 },
    ];
    const result = seleccionarProyectosACachear(projects, 'old', 1);
    assert.equal(result.length, 2, 'kept + 1 = 2');
    assert.equal(result[0].id, 'old', 'oldest is kept');
    assert.equal(result[1].id, 'new', 'most recent fills slot');
});

QUnit.test('seleccionarProyectosACachear non-array passthrough', assert => {
    assert.deepEqual(seleccionarProyectosACachear(undefined, 'a'), undefined);
    assert.deepEqual(seleccionarProyectosACachear(null, 'a'), null);
    assert.deepEqual(seleccionarProyectosACachear(42, 'a'), 42);
});

QUnit.test('seleccionarProyectosACachear default max = 5', assert => {
    const projects = Array.from({ length: 8 }, (_, i) => ({ id: String(i), updated_at: i }));
    const result = seleccionarProyectosACachear(projects, '0');
    assert.equal(result.length, 6, '1 kept + default 5 = 6');
    assert.equal(result[0].id, '0', 'kept first');
});

QUnit.test('seleccionarProyectosACachear result length cap with keepId absent', assert => {
    const projects = Array.from({ length: 10 }, (_, i) => ({ id: String(i), updated_at: i }));
    const result = seleccionarProyectosACachear(projects, 'nonexistent', 3);
    assert.equal(result.length, 3, 'no keep match → just max items');
});


// ============================================================
// Monte Carlo — red y makespan (Ciclo 2, ENG-03)
// ============================================================
QUnit.module('Monte Carlo');

QUnit.test('_ordenTopologico ordena dependencias FS', assert => {
    const tareas = [
        { id: 'c', predecesores: [{ id: 'b', tipo: 'FS' }] },
        { id: 'a', predecesores: [] },
        { id: 'b', predecesores: [{ id: 'a', tipo: 'FS' }] }
    ];
    const res = _ordenTopologico(tareas);
    assert.false(res.conCiclo, 'sin ciclo');
    assert.deepEqual(res.orden, ['a', 'b', 'c'], 'orden topológico');
});

QUnit.test('_makespanRed respeta FS y SS', assert => {
    const porId = {
        a: { id: 'a', predecesores: [] },
        b: { id: 'b', predecesores: [{ id: 'a', tipo: 'FS', retraso: 0 }] },
        c: { id: 'c', predecesores: [{ id: 'b', tipo: 'FS', retraso: 0 }] }
    };
    const dur = { a: 5, b: 5, c: 5 };
    const orden = ['a', 'b', 'c'];
    assert.strictEqual(_makespanRed(orden, porId, dur), 15, 'FS: 5+5+5');

    porId.b.predecesores = [{ id: 'a', tipo: 'SS', retraso: 0 }];
    porId.c.predecesores = [{ id: 'b', tipo: 'SS', retraso: 0 }];
    assert.strictEqual(_makespanRed(orden, porId, dur), 5, 'SS: paralelo');
});

QUnit.test('_makespanRed aplica retraso (lag)', assert => {
    const porId = {
        a: { id: 'a', predecesores: [] },
        b: { id: 'b', predecesores: [{ id: 'a', tipo: 'FS', retraso: 3 }] }
    };
    assert.strictEqual(_makespanRed(['a', 'b'], porId, { a: 5, b: 2 }), 10, '5 + 3 + 2');
});


// ============================================================
// Riesgos — EMV y normalización (Ciclo 2, ENG-04)
// ============================================================
QUnit.module('Riesgos');

QUnit.test('nivelRiesgo usa umbrales 20/12/6', assert => {
    assert.strictEqual(nivelRiesgo(20), 'Crítico');
    assert.strictEqual(nivelRiesgo(12), 'Alto');
    assert.strictEqual(nivelRiesgo(6), 'Medio');
    assert.strictEqual(nivelRiesgo(5), 'Bajo');
});

QUnit.test('normalizarEstadoRiesgo unifica vocabulario', assert => {
    assert.strictEqual(normalizarEstadoRiesgo('mitigado'), 'Cerrado');
    assert.strictEqual(normalizarEstadoRiesgo('CERRADO'), 'Cerrado');
    assert.strictEqual(normalizarEstadoRiesgo('activo'), 'Abierto');
});

QUnit.test('calcularEMV usa P/5 e impacto monetario', assert => {
    const riesgos = [
        { probabilidad: 3, impacto: 4, impactoMonetario: 0, estado: 'Abierto' },
        { probabilidad: 5, impacto: 5, impactoMonetario: 10000, estado: 'Abierto' },
        { probabilidad: 5, impacto: 5, impactoMonetario: 10000, estado: 'Cerrado' }
    ];
    // 0,6 * (450000*0,8) + 1 * 10000 = 216000 + 10000
    assert.strictEqual(calcularEMV(riesgos, 450000), 226000, 'EMV correcto y excluye cerrados');
});


// ============================================================
// EVM — coste real y pronóstico (Ciclo 2, ENG-02)
// ============================================================
QUnit.module('EVM coste real');

QUnit.test('calcularACReal respeta fecha de corte', assert => {
    const tareas = [
        { id: 1, tipo: 'actividad', costeReal: 2500, fechaGasto: '2026-01-10' },
        { id: 2, tipo: 'actividad', costeReal: 1000, fechaGasto: '2026-03-10' }
    ];
    assert.strictEqual(calcularACReal(tareas, '2026-02-01'), 2500, 'sólo gasto anterior al corte');
    assert.strictEqual(calcularACReal(tareas, '2026-04-01'), 3500, 'incluye todo el gasto');
});

QUnit.test('EV=2000 y AC real=2500 dan CPI=0,80 y EAC>BAC', assert => {
    const ac = calcularACReal([{ tipo: 'actividad', costeReal: 2500, fechaGasto: '2026-01-10' }], '2026-02-01');
    const cpi = calcularCPI(2000, ac);
    const eac = calcularEAC(2500, cpi);
    assert.strictEqual(ac, 2500);
    assert.strictEqual(cpi, 0.8);
    assert.true(eac > 2500, 'EAC=3125 supera BAC');
});

QUnit.test('sin coste real el AC es estimación etiquetada', assert => {
    const d = calcularDesgloseAC(1000, [{ id: 1, tipo: 'actividad', inicio: '2026-01-01', duracion: 10 }],
        new Date('2026-01-06'), '2026-01-01', { fechaCorte: new Date('2026-01-06') });
    assert.strictEqual(d.fuente, 'estimado');
    assert.strictEqual(d.real, 0);
    assert.true(d.estimado > 0);
});

QUnit.test('calcularCosteRecursosProyecto tolera viajes incompletos', assert => {
    const total = calcularCosteRecursosProyecto({ elementosGantt: [], viajes: [{ costeVuelos: 100 }] }, false);
    assert.strictEqual(total, 100, 'sin NaN');
});

QUnit.module('ENG-06 · WBS y línea base de alcance');

QUnit.test('generarCodigosWBS produce códigos únicos y aísla ciclos', assert => {
    const elementos = [
        { id: 1, tipo: 'edt', nombre: 'Fase 1' },
        { id: 2, tipo: 'edt', nombre: 'Fase 1.1', dependeDe: 1 },
        { id: 3, tipo: 'actividad', nombre: 'A', dependeDe: 1 },
        { id: 4, tipo: 'actividad', nombre: 'B', dependeDe: 1 },
        { id: 5, tipo: 'entregable', nombre: 'E', dependeDe: 2 },
        { id: 6, tipo: 'hito', nombre: 'H', dependeDe: 2 },
        { id: 7, tipo: 'edt', nombre: 'Ciclo A', dependeDe: 8 },
        { id: 8, tipo: 'edt', nombre: 'Ciclo B', dependeDe: 7 }
    ];
    const { codigos, ciclos } = generarCodigosWBS(elementos);
    const valores = elementos.map(e => codigos.get(e));
    assert.strictEqual(new Set(valores).size, valores.length, 'sin códigos duplicados');
    assert.deepEqual(ciclos.sort((a, b) => a - b), [7, 8], 'ciclo detectado');
    assert.strictEqual(codigos.get(1), '1');
    assert.strictEqual(codigos.get(2), '1.1');
    assert.strictEqual(codigos.get(5), '1.1.E1');
});

QUnit.test('creariaCicloWBS bloquea una dependencia circular', assert => {
    const elementos = [
        { id: 1, tipo: 'actividad', predecesores: [] },
        { id: 2, tipo: 'actividad', predecesores: [{ id: 1 }] },
        { id: 3, tipo: 'actividad', predecesores: [{ id: 2 }] }
    ];
    assert.true(creariaCicloWBS(elementos, 1, 3, 'predecesores'), '3 ya depende de 1');
    assert.false(creariaCicloWBS(elementos, 3, 1, 'predecesores'), '1 → 3 es válido');
});

QUnit.test('compararScopeBaseline detecta altas, bajas y cambios', assert => {
    aplicarCodigosWBS([{ id: 1, tipo: 'actividad', nombre: 'A' }, { id: 2, tipo: 'actividad', nombre: 'B' }]);
    const snapshot = crearScopeBaseline([{ id: 1, tipo: 'actividad', nombre: 'A' }, { id: 2, tipo: 'actividad', nombre: 'B' }], []);
    const diff = compararScopeBaseline([{ id: 1, codigo: 'A1', nombre: 'A modificado' }, { id: 3, codigo: 'A2', nombre: 'C' }], snapshot);
    assert.strictEqual(diff.bajas.length, 1);
    assert.strictEqual(diff.altas.length, 1);
    assert.strictEqual(diff.cambios.length, 1);
});

QUnit.module('ENG-07 · Multimoneda y modelos únicos');

QUnit.test('aBase aplica tipo de origen y tipo de base', assert => {
    global.tiposCambio = { EUR: 1, USD: 2, GBP: 0.5 };
    global.proyecto = { monedaBase: 'GBP' };
    assert.strictEqual(aBase(100, 'USD', 'GBP'), 25, '100 USD = 50 EUR = 25 GBP');
    assert.strictEqual(aBase(100, 'GBP', 'GBP'), 100);
    assert.strictEqual(convertirEntreMonedas(100, 'EUR', 'USD'), 200);
    delete global.proyecto;
});

QUnit.test('precioVentaEnBase usa monedaVenta y no la base por defecto', assert => {
    global.tiposCambio = { EUR: 1, USD: 2 };
    const p = { precioVenta: 200, monedaVenta: 'USD', monedaBase: 'EUR' };
    assert.strictEqual(precioVentaEnBase(p), 100);
});

QUnit.test('calcularEAC sin CPI fiable devuelve null', assert => {
    assert.strictEqual(calcularEAC(1000, 0), null);
    assert.strictEqual(calcularEAC(1000, Infinity), null);
    assert.strictEqual(calcularEAC(1000, 0.8), 1250);
});

QUnit.test('calcularSaludGeneral es el único modelo compartido', assert => {
    const valores = { CPI: 1, SPI: 1, ROI: 20, indiceDefectos: 0, velocidadEquipo: 30, satisfaccion: 5, huellaCarbono: 0, progresoGeneral: 1 };
    assert.strictEqual(calcularSaludGeneral(valores), 100);
    assert.strictEqual(calcularSaludGeneral({ ...valores, CPI: 0, SPI: 0, progresoGeneral: 0 }), 55);
    assert.strictEqual(calcularSaludGeneral({}), null, 'sin datos no hay salud');
    assert.strictEqual(calcularSaludGeneral({ progresoGeneral: 1 }), null, 'solo avance no es salud');
    assert.strictEqual(calcularSaludGeneral({ CPI: 1, SPI: 1 }), 100, 'se normaliza sobre lo disponible');
});

QUnit.test('hitoCompletado exige fecha real y fecha prevista alcanzada', assert => {
    const hoy = new Date().toISOString().slice(0, 10);
    assert.false(hitoCompletado({ tipo: 'hito', progreso: 100, inicio: hoy }), 'sin fecha real no está completado');
    assert.false(hitoCompletado({ tipo: 'hito', progreso: 100, inicio: '2999-01-01', finReal: hoy }), 'fecha prevista futura no cuenta');
    assert.false(hitoCompletado({ tipo: 'hito', progreso: 50, inicio: '2020-01-01', finReal: hoy }), 'sin 100 % no está completado');
    assert.true(hitoCompletado({ tipo: 'hito', progreso: 100, inicio: '2020-01-01', finReal: hoy }), 'con evidencia sí');
});

QUnit.test('calcularCosteTotal convierte coste de recurso en moneda distinta', assert => {
    global.tiposCambio = { EUR: 1, USD: 2 };
    global.proyecto = { monedaBase: 'EUR' };
    const total = calcularCosteTotal([
        { id: 1, costeEstimado: 200, recursoAsignado: { moneda: 'USD' } },
        { id: 2, costeEstimado: 50, moneda: 'EUR' }
    ], [], [], [], convertirMoneda, 'EUR');
    assert.strictEqual(total, 150);
    delete global.proyecto;
});

QUnit.module('Fase 1 · Presupuesto base y coste real aprobados');

QUnit.test('el presupuesto y coste real del acta gobiernan BAC y AC del EVM', assert => {
    global.tiposCambio = { EUR: 1, USD: 2 };
    const p = {
        monedaBase: 'EUR', fechaInicio: '2026-01-01',
        elementosGantt: [{ id: 1, tipo: 'actividad', inicio: '2026-01-01', duracion: 10, costeEstimado: 1000 }],
        acta: {
            presupuestoBase: 5000, monedaPresupuesto: 'USD',
            aprobadoPorPresupuesto: 'Sponsor', fechaAprobacionPresupuesto: '2026-01-02',
            costeReal: 1500, monedaCosteReal: 'USD', fechaCosteReal: '2026-02-01'
        }
    };
    const m = calcularModeloEVM(p);
    assert.strictEqual(m.BAC, 2500, 'BAC aprobado se convierte a la moneda base');
    assert.strictEqual(m.costeTotal, m.BAC, 'salud e informe comparten el mismo BAC');
    assert.strictEqual(m.origenBAC, 'aprobado');
    assert.strictEqual(m.AC, 750, 'AC aprobado se convierte a la moneda base');
    assert.strictEqual(m.origenAC, 'aprobado');
    delete global.tiposCambio;
});

QUnit.test('sin valores aprobados el EVM sigue calculando BAC y AC como antes', assert => {
    const p = {
        monedaBase: 'EUR', fechaInicio: '2026-01-01',
        elementosGantt: [{ id: 1, tipo: 'actividad', inicio: '2026-01-01', duracion: 10, costeEstimado: 1000 }],
        acta: { presupuestoBase: 0, costeReal: 0 }
    };
    const m = calcularModeloEVM(p);
    assert.strictEqual(m.BAC, 1000);
    assert.strictEqual(m.origenBAC, 'calculado');
    assert.notStrictEqual(m.origenAC, 'aprobado');
});

QUnit.test('el coste real aprobado prevalece sobre el registrado en tareas', assert => {
    const d = calcularDesgloseAC(1000, [{ id: 1, inicio: '2026-01-01', duracion: 1, costeReal: 900, fechaGasto: '2026-01-02' }],
        new Date('2026-03-01'), '2026-01-01', { costeRealAprobado: 200 });
    assert.strictEqual(d.total, 200);
    assert.strictEqual(d.fuente, 'real');
    assert.strictEqual(d.origen, 'aprobado');
});

QUnit.test('los estados heredados se normalizan al ciclo de vida del proyecto', assert => {
    assert.strictEqual(normalizarEstadoProyecto('activo'), 'en_curso');
    assert.strictEqual(normalizarEstadoProyecto('Finalizado'), 'cerrado');
    assert.strictEqual(normalizarEstadoProyecto('planificado'), 'planificado');
    assert.strictEqual(normalizarEstadoProyecto(undefined), 'en_curso');
});

QUnit.test('el checklist de cierre distingue pendiente de sin datos', assert => {
    const vacio = evaluarChecklistCierre({});
    assert.true(vacio.every(x => x.estado === 'sin_datos'), 'proyecto vacío: todo sin datos');
    assert.true(vacio.every(x => !x.ok), 'sin datos no cuenta como evidencia');
    const resumenVacio = resumirChecklistCierre({});
    assert.strictEqual(resumenVacio.pendientes.length, 0);
    assert.strictEqual(resumenVacio.sinDatos.length, vacio.length);
    const mixto = resumirChecklistCierre({ cambios: [{ estado: 'Pendiente' }], lecciones: [{ titulo: 'x' }] });
    assert.deepEqual(mixto.pendientes.map(x => x.clave), ['cambios']);
    assert.strictEqual(mixto.sinDatos.length, vacio.length - 2, 'el resto sigue sin datos');
    assert.deepEqual(mixto.conEvidencia.map(x => x.clave), ['lecciones']);
});

QUnit.test('el cierre solo se habilita con evidencia verificable', assert => {
    const base = {
        procesos: [{ id: 1, completado: true }],
        elementosGantt: [{ id: 1, tipo: 'entregable', progreso: 100 }],
        requisitos: [{ id: 'REQ-001', estado: 'aprobado' }],
        cambios: [{ id: 1, estado: 'Aprobado' }],
        riesgos: [{ id: 1, estado: 'mitigado' }],
        lecciones: [{ id: 1, titulo: 'Lección' }]
    };
    assert.true(evaluarChecklistCierre(base).every(x => x.ok), 'checklist completo');
    const incompleto = { ...base, cambios: [{ id: 1, estado: 'Pendiente' }], lecciones: [] };
    const fallos = evaluarChecklistCierre(incompleto).filter(x => !x.ok).map(x => x.clave);
    assert.deepEqual(fallos, ['cambios', 'lecciones']);
});

QUnit.module('Fase 2 · Gobierno, cartera y calidad');

QUnit.test('los paneles se mapean a módulos gobernados y degradan sin AuthSystem', assert => {
    assert.strictEqual(moduloDePanel('requisitos'), 'requisitos');
    assert.strictEqual(moduloDePanel('panelCargaTrabajo'), 'recursos');
    assert.strictEqual(moduloDePanel('sprintBacklog'), 'scrum');
    assert.strictEqual(moduloDePanel('inexistente'), null);
    assert.strictEqual(nivelAccesoPanel(1, 'requisitos'), 'edit', 'sin AuthSystem no se bloquean los helpers puros');
});

QUnit.test('la cartera convierte monedas y usa un solo cálculo de progreso', assert => {
    const tasas = { EUR: 1, USD: 2, GBP: 0.5 };
    assert.strictEqual(convertirEnCartera(100, 'USD', 'EUR', tasas), 50);
    assert.strictEqual(convertirEnCartera(100, 'EUR', 'USD', tasas), 200);
    const conTarea = { elementosGantt: [{ tipo: 'tarea', progreso: 50 }], procesos: [] };
    const conActividad = { elementosGantt: [{ tipo: 'actividad', progreso: 50 }], procesos: [] };
    assert.strictEqual(progresoProyecto(conTarea), progresoProyecto(conActividad));
    assert.strictEqual(progresoProyecto(conTarea), 20);
    const resumen = resumirCartera([
        { id: 1, nombre: 'A', monedaBase: 'EUR', precioVenta: 100, procesos: [], elementosGantt: [] },
        { id: 2, nombre: 'B', monedaBase: 'USD', monedaVenta: 'USD', precioVenta: 200, procesos: [], elementosGantt: [] }
    ], { moneda: 'EUR', tasas });
    assert.strictEqual(resumen.moneda, 'EUR');
    assert.strictEqual(resumen.valor, 200, '100 EUR + 200 USD (x2) = 200 EUR');
    assert.strictEqual(resumen.total, 2);
});

QUnit.test('la calidad convierte el contador heredado en evidencia verificable', assert => {
    const p = { defectos: 3, calidad: null, bitacora: [] };
    const calidad = migrarDefectosCalidad(p);
    assert.strictEqual(calidad.noConformidades.length, 1);
    assert.strictEqual(siguienteCodigoNoConformidad(p), 'NC-002');
    const nc = calidad.noConformidades[0];
    assert.false(puedeCerrarNoConformidad(nc, []), 'sin acción correctiva no se puede cerrar');
    assert.true(puedeCerrarNoConformidad(nc, [{ noConformidadId: nc.id, estado: 'Completada', evidencia: 'Revisión firmada' }]));
    const checklist = evaluarChecklistCalidad(p);
    assert.true(checklist.some(x => x.clave === 'noConformidades' && !x.ok));
    const nueva = registrarNoConformidad(p, { descripcion: 'Raíz no identificada', origen: 'auditoría' });
    assert.strictEqual(nueva.codigo, 'NC-002');
    assert.strictEqual(siguienteCodigoNoConformidad(p), 'NC-003');
    assert.true(verificarBitacora(p), 'el alta de NC queda firmada en la bitácora');
});

QUnit.test('las alertas son accionables, persistentes y auditables', assert => {
    const p = { id: 1, nombre: 'Demo', bitacora: [] };
    const detectada = { tipo: 'aval_vencido', proyectoId: 1, entidadId: 7, nivel: 'media' };
    const id = idAlerta(detectada);
    assert.strictEqual(id, 'aval_vencido|1|7');
    registrarAlerta(p, detectada);
    acknowledgedAlerta(p, id, { responsable: 'QA', fechaLimite: '2026-11-30' });
    escalarAlerta(p, id, { nivel: 'critica' });
    const fusionada = fusionarAlertas([detectada], p.alertas)[0];
    assert.strictEqual(fusionada.responsable, 'QA');
    assert.strictEqual(fusionada.nivel, 'critica');
    assert.strictEqual(resumenAlertas(p).criticas, 1);
    assert.true(verificarBitacora(p), 'la bitácora sigue íntegra con proyecto explícito');
});

QUnit.test('la nivelación respeta calendario por persona y no muta el proyecto', assert => {
    global.proyecto = {
        id: 1, nombre: 'Demo', bitacora: [],
        calendario: { diasNoLaborables: [0, 6], festivos: ['2026-11-20'] },
        equipo: [{ id: 1, nombre: 'Ana', horasMes: 160 }],
        elementosGantt: [
            { id: 1, tipo: 'actividad', inicio: '2026-11-19', duracion: 2, recursoAsignado: { id: 1, nombre: 'Ana' } },
            { id: 2, tipo: 'actividad', inicio: '2026-11-19', duracion: 2, recursoAsignado: { id: 1, nombre: 'Ana' } }
        ]
    };
    const antes = JSON.stringify(global.proyecto);
    const curva = curvaRecursos(global.proyecto);
    assert.true(curva.sobreasignaciones.length > 0, 'dos tareas solapadas sobrecargan a Ana');
    assert.false(curva.dias.includes('2026-11-20'), 'el festivo se descuenta');
    const escenarios = simularNivelacionRecursos(global.proyecto);
    assert.strictEqual(escenarios.length, 3);
    assert.true(escenarios[1].sobreasignaciones < escenarios[0].sobreasignaciones, 'la nivelación reduce el pico');
    assert.true(escenarios[1].proyecto.elementosGantt.some(e => e.inicio !== '2026-11-19'), 'el escenario expone las fechas reagendadas');
    assert.strictEqual(JSON.stringify(global.proyecto), antes, 'el proyecto original no se muta');
    delete global.proyecto;
});

QUnit.module('ENG-08 · Carga de trabajo');

QUnit.test('calcularCargaPorDia distribuye horas en días hábiles', assert => {
    const p = {
        equipo: [{ id: 1, nombre: 'Ana', horasDia: 8 }],
        elementosGantt: [{ tipo: 'actividad', inicio: '2026-01-05', duracion: 2, horasDia: 8, recursoAsignado: { id: 1, nombre: 'Ana' } }]
    };
    const r = calcularCargaPorDia(p);
    assert.strictEqual(r.dias.length, 2, 'lunes y martes');
    assert.strictEqual(r.carga['1'][r.dias[0]], 8);
    assert.strictEqual(r.sobreasignaciones.length, 0);
});

QUnit.test('calcularCargaPorDia detecta sobreasignación', assert => {
    const p = {
        equipo: [{ id: 1, nombre: 'Ana', horasDia: 8 }],
        elementosGantt: [{ tipo: 'actividad', inicio: '2026-01-05', duracion: 1, duracionHoras: 12, recursoAsignado: { id: 1 } }]
    };
    const r = calcularCargaPorDia(p);
    assert.strictEqual(r.sobreasignaciones.length, 1);
    assert.strictEqual(r.sobreasignaciones[0].exceso, 4);
});

QUnit.test('los fines de semana no generan carga', assert => {
    const p = {
        equipo: [{ id: 1, nombre: 'Ana' }],
        elementosGantt: [{ tipo: 'actividad', inicio: '2026-01-09', duracion: 3, horasDia: 8, recursoAsignado: { id: 1 } }]
    };
    const r = calcularCargaPorDia(p);
    assert.deepEqual(r.dias, ['2026-01-09', '2026-01-12', '2026-01-13']);
});

QUnit.module('ENG-09 · Modelo ágil único');

QUnit.test('normalizarDatosAgiles migra el modelo heredado sin duplicar', assert => {
    global.proyecto = {
        nombre: 'Demo',
        metricasAgiles: { sprints: [{ numero: 1, puntosCompletados: 12 }], velocidadPromedio: 12 },
        scrum: { sprints: [{ numero: 2, puntosCompletados: 8 }] }
    };
    normalizarDatosAgiles();
    assert.strictEqual(global.proyecto.metricasAgiles, undefined, 'modelo heredado eliminado');
    assert.strictEqual(global.proyecto.scrum.sprints.length, 2, 'sprints consolidados');
    assert.strictEqual(global.proyecto.velocidadEquipo, 10, 'velocidad única redondeada');
    assert.deepEqual(global.proyecto.scrum.daily, [], 'Daily disponible');
    delete global.proyecto;
});

QUnit.test('calcularVelocidadEquipo admite velocity y puntosCompletados', assert => {
    const p = { scrum: { sprints: [{ velocity: 14 }, { puntosCompletados: 10 }, { puntosCompletados: 0 }] } };
    assert.strictEqual(calcularVelocidadEquipo(p), 12);
    assert.strictEqual(calcularVelocidadEquipo({ scrum: { sprints: [] } }), 0);
});

QUnit.module('ENG-11 · Importaciones y aranceles');

QUnit.test('resolverArancelMaterial prioriza personalizado, HS y país', assert => {
    const config = [
        { pais: 'China', categoria: 'Electrónica', codigo: '8542', porcentaje: 15 },
        { pais: 'USA', categoria: 'General', codigo: 'G001', porcentaje: 5 }
    ];
    assert.strictEqual(resolverArancelMaterial({ paisOrigen: 'China', hsCode: '8542' }, config), 15, 'HS');
    assert.strictEqual(resolverArancelMaterial({ paisOrigen: 'USA', hsCode: '8542', arancelPersonalizado: 7.5 }, config), 7.5, 'personalizado');
    assert.strictEqual(resolverArancelMaterial({ paisOrigen: 'China', categoria: 'Textil' }, config), 0, 'categoría distinta no aplica');
});

// ============================================================
// Ciclo 2 · cierre de hallazgos 🔴 y cobertura de escenarios
// ============================================================
QUnit.module('Ciclo 2 · gobernanza y trazabilidad');

QUnit.test('escapeHtml cubre comillas simples y dobles', assert => {
    assert.strictEqual(escapeHtml(`"'<>&`), '&quot;&#39;&lt;&gt;&amp;');
});

QUnit.test('sanitizarProyectoImportado elimina markup y manejadores', assert => {
    const limpio = sanitizarProyectoImportado({
        nombre: '<img src=x onerror=alert(1)>Proyecto',
        onclick: 'alert(1)',
        datos: [{ nota: '<script>alert(1)</script>Texto' }]
    }, 0);
    assert.strictEqual(limpio.onclick, undefined, 'clave on* descartada');
    assert.false(String(limpio.nombre).includes('<'), 'sin apertura de etiqueta');
    assert.false(String(limpio.datos[0].nota).includes('>'), 'sin cierre de etiqueta');
});

QUnit.test('normalizarRiesgos completa tipo, owner y monitoreo', assert => {
    const guardar = global.guardarProyecto;
    global.guardarProyecto = () => {};
    global.proyecto = { riesgos: [{ id: 1, nombre: 'Retraso', probabilidad: 3, impacto: 4, estado: 'Abierto' }] };
    normalizarRiesgos();
    const r = proyecto.riesgos[0];
    assert.strictEqual(r.tipo, 'Amenaza');
    assert.strictEqual(r.frecuencia, 'Mensual');
    assert.strictEqual(r.owner, '');
    assert.strictEqual(r.score, 12);
    global.guardarProyecto = guardar;
    delete global.proyecto;
});

QUnit.test('calcularEMV descuenta oportunidades del colchón de contingencia', assert => {
    const riesgos = [
        { probabilidad: 5, impacto: 5, impactoMonetario: 1000, estado: 'Abierto', tipo: 'Amenaza' },
        { probabilidad: 5, impacto: 5, impactoMonetario: 400, estado: 'Abierto', tipo: 'Oportunidad' }
    ];
    assert.strictEqual(calcularEMV(riesgos, 0), 600);
});

QUnit.test('aprobar un cambio crea nueva línea base y conserva la anterior', assert => {
    const snapshot = { version: 1, codigos: [{ id: 1, codigo: '1', nombre: 'Raíz', tipo: 'edt' }] };
    global.proyecto = {
        id: 1, nombre: 'Demo', monedaBase: 'EUR', bitacora: [], cambios: [],
        elementosGantt: [
            { id: 1, tipo: 'edt', nombre: 'Raíz', costeEstimado: 0 },
            { id: 2, tipo: 'actividad', nombre: 'Tarea', dependeDe: 1, costeEstimado: 100 }
        ],
        lineasBase: [{ id: 10, nombre: 'LB inicial', fecha: '2026-01-01', scopeBaseline: snapshot }]
    };
    const copia = JSON.parse(JSON.stringify(snapshot));
    const nueva = propagarCambioALineaBase(proyecto.lineasBase[0], { id: 99 });
    assert.deepEqual(proyecto.lineasBase[0].scopeBaseline, copia, 'baseline anterior intacta');
    assert.strictEqual(proyecto.lineasBase.length, 2, 'se añade una nueva baseline');
    assert.ok(Array.isArray(nueva.diffAlcance.cambios), 'diff antes → después registrado');
    assert.ok(nueva.diffAlcance.total >= 1, 'el cambio de códigos WBS respecto a la baseline inicial se detecta');
    assert.strictEqual(nueva.predecesoraId, 10);
    assert.true(verificarBitacora(), 'bitácora íntegra');
    delete global.proyecto;
});

QUnit.test('solo el CCB puede aprobar un cambio', assert => {
    assert.deepEqual(normalizarEstadoCambio('Aprobado', false), { estado: 'En análisis', autorizado: false });
    assert.deepEqual(normalizarEstadoCambio('Implementado', false, 'Aprobado'), { estado: 'Aprobado', autorizado: false });
    assert.deepEqual(normalizarEstadoCambio('Aprobado', true), { estado: 'Aprobado', autorizado: true });
    assert.deepEqual(normalizarEstadoCambio('Pendiente', false), { estado: 'Pendiente', autorizado: true });
});

QUnit.test('la línea base tras aprobación conserva el impacto acordado por el CCB', assert => {
    const snapshot = { version: 1, codigos: [{ id: 1, codigo: '1', nombre: 'Raíz', tipo: 'edt' }] };
    global.proyecto = {
        id: 1, nombre: 'Demo', monedaBase: 'EUR', bitacora: [], cambios: [],
        elementosGantt: [{ id: 1, tipo: 'edt', nombre: 'Raíz', costeEstimado: 0 }],
        lineasBase: [{ id: 10, nombre: 'LB inicial', fecha: '2026-01-01', scopeBaseline: snapshot }]
    };
    const nueva = propagarCambioALineaBase(proyecto.lineasBase[0], {
        id: 99, descripcion: 'Ampliar alcance', impactoCosteNumerico: 5000,
        impactoPlazoDias: 10, impactoAlcance: 'Nuevo entregable',
        aprobadoPor: 'Sponsor', fechaAprobacion: '2026-02-01', estado: 'Aprobado'
    });
    assert.strictEqual(nueva.impactoCambio.coste, 5000);
    assert.strictEqual(nueva.impactoCambio.plazoDias, 10);
    assert.strictEqual(nueva.impactoCambio.aprobadoPor, 'Sponsor');
    assert.true(verificarBitacora());
    delete global.proyecto;
});

QUnit.module('Ciclo 2 · adquisiciones y cronograma');

QUnit.test('estadoRecepcionOrden detecta retrasos y cumplimiento SLA', assert => {
    assert.strictEqual(estadoRecepcionOrden({ fechaCompromiso: '2026-01-01' }, '2026-02-01'), 'Retrasada');
    assert.strictEqual(estadoRecepcionOrden({ fechaCompromiso: '2026-01-01', fechaRecepcion: '2025-12-28' }), 'En plazo');
    assert.strictEqual(estadoRecepcionOrden({ fechaCompromiso: '2026-01-01', fechaRecepcion: '2026-01-05' }), 'Fuera de plazo');
});

QUnit.test('calcularEscenariosEAC ofrece cuatro escenarios y TCPI-EAC', assert => {
    const r = calcularEscenariosEAC(1000, 200, 100, 100, 0.5, 0.5);
    assert.strictEqual(r.escenarios.length, 4);
    assert.strictEqual(r.escenarios[0].valor, 2000);
    assert.strictEqual(r.escenarios[1].valor, 1100);
    assert.strictEqual(r.escenarios[2].valor, 3800);
    assert.strictEqual(r.tcpiEac, 0.5);
    const sinCpi = calcularEscenariosEAC(1000, 200, 100, 100, 0, 1);
    assert.strictEqual(sinCpi.escenarios[0].valor, null);
    assert.ok(sinCpi.referencia > 0, 'referencia alternativa cuando CPI no es fiable');
});

QUnit.test('_makespanRed conserva leads negativos en FF/SF', assert => {
    const mk = (tipo, retraso) => {
        const tareas = [
            { id: 1, duracion: 5, predecesores: [] },
            { id: 2, duracion: 3, predecesores: [{ id: 1, tipo, retraso }] }
        ];
        return _makespanRed(tareas.map(t => t.id),
            Object.fromEntries(tareas.map(t => [t.id, t])),
            Object.fromEntries(tareas.map(t => [t.id, t.duracion])));
    };
    // El retraso se convierte de días hábiles a naturales en CPM y MC.
    assert.strictEqual(retrasoEnDiasNaturales(-6), -10);
    assert.strictEqual(mk('FF', -6), 13);
    assert.strictEqual(mk('SF', -3), 13);
});

QUnit.module('Ciclo 2 · gobernanza RACI y hitos');

QUnit.test('asignarRolRACI mantiene una sola A por actividad', assert => {
    const actividades = [{ key: 'elem:1', nombre: 'Entrega' }];
    global.proyecto = { raci: [] };
    asignarRolRACI(proyecto, 'elem:1', 'Entrega', 10, 'A');
    asignarRolRACI(proyecto, 'elem:1', 'Entrega', 20, 'A');
    assert.strictEqual(validarRACI(proyecto, actividades).length, 0, 'regla de responsable único cumplida');
    assert.strictEqual(proyecto.raci.find(r => r.stakeholderId === 10).rol, 'C', 'A anterior pasa a C');
    assert.strictEqual(proyecto.raci.find(r => r.stakeholderId === 20).rol, 'A');
    actividades.push({ key: 'elem:2', nombre: 'Sin responsable' });
    assert.strictEqual(validarRACI(proyecto, actividades).length, 1, 'detecta fila sin A');
    delete global.proyecto;
});

QUnit.module('Ciclo 2 · cierre de hallazgos 🔴');

QUnit.test('resolverArancelMaterial distingue el país de destino', assert => {
    const config = [
        { id: 1, pais: 'China', paisDestino: 'ES', codigo: '8542', porcentaje: 15 },
        { id: 2, pais: 'China', paisDestino: 'US', codigo: '8542', porcentaje: 3 }
    ];
    assert.strictEqual(resolverArancelMaterial({ paisOrigen: 'China', paisDestino: 'ES', hsCode: '8542' }, config), 15);
    assert.strictEqual(resolverArancelMaterial({ paisOrigen: 'China', paisDestino: 'US', hsCode: '8542' }, config), 3);
    assert.strictEqual(resolverArancelMaterial({ paisOrigen: 'China', paisDestino: 'MX', hsCode: '9999' }, config), 0, 'destino sin configuración no hereda otro arancel');
});

QUnit.test('calcularCosteTotal incluye el coste de envío del viaje', assert => {
    const viaje = { costeVuelos: 100, costeHotel: 50, costeComidas: 20, costeTraslados: 10, costeEnvio: 25, moneda: 'EUR' };
    assert.strictEqual(calcularCosteTotal([], [], [], [viaje], null, 'EUR'), 205);
});

QUnit.test('ejecutarCPM conserva leads FF/SF negativos sin recortarlos', assert => {
    const elementos = [
        { id: 1, nombre: 'A', tipo: 'tarea', inicio: '2024-01-01', duracion: 5, predecesores: [] },
        { id: 2, nombre: 'B', tipo: 'tarea', inicio: '2024-01-01', duracion: 3, predecesores: [{ id: 1, tipo: 'FF', retraso: -6 }] }
    ];
    const ref = { criticalPath: [], totalFloat: 0 };
    const resultado = ejecutarCPM(elementos, ref);
    const b = resultado.find(e => e.id === 2);
    assert.true(b._earlyStart < 0, 'el inicio adelantado no se recorta a 0');
    assert.ok(Array.isArray(ref.criticalPath), 'la ruta crítica se calcula sobre la red completa');
});

QUnit.test('generarCodigosWBS no repite códigos con IDs duplicados', assert => {
    const elementos = [
        { id: 1, tipo: 'edt', nombre: 'Fase A' },
        { id: 1, tipo: 'edt', nombre: 'Fase B' },
        { id: 2, tipo: 'actividad', nombre: 'Tarea', dependeDe: 1 }
    ];
    const { codigos } = generarCodigosWBS(elementos);
    const valores = elementos.map(e => codigos.get(e));
    assert.strictEqual(new Set(valores).size, valores.length, 'todos los códigos son únicos');
});

QUnit.test('crearScopeBaseline no muta el array de entrada', assert => {
    const elementos = [{ id: 1, tipo: 'actividad', nombre: 'A' }];
    crearScopeBaseline(elementos, []);
    assert.false(Object.prototype.hasOwnProperty.call(elementos[0], 'codigo'), 'el llamador conserva sus datos');
});

QUnit.test('calcularCargaPorDia usa horasMes como capacidad diaria', assert => {
    const proyectoCarga = {
        equipo: [{ id: 1, nombre: 'Consultor', horasMes: 120 }],
        elementosGantt: [{ id: 10, tipo: 'actividad', inicio: '2026-11-23', duracion: 1, recursoAsignado: { id: 1 } }]
    };
    const resultado = calcularCargaPorDia(proyectoCarga);
    assert.strictEqual(resultado.recursos[0].capacidad, 6, '120 h/mes → 6 h/día');
});

QUnit.test('sanitizarProyectoImportado neutraliza comillas, entidades e ids inyectables', assert => {
    const limpio = sanitizarProyectoImportado({
        nombre: 'a" onmouseover="alert(1)&#39;',
        onclick: 'x',
        id: '1);alert(1);//',
        __proto__: { polluted: true }
    });
    assert.strictEqual(limpio.nombre, 'a onmouseover=alert(1)', 'sin comillas ni entidades decodificables');
    assert.strictEqual(limpio.id, '1', 'id canónico para handlers inline');
    assert.false(Object.prototype.hasOwnProperty.call(limpio, 'onclick'), 'manejadores eliminados');
    assert.false(Object.prototype.hasOwnProperty.call(limpio, '__proto__'), 'prototipo no copiado');
    assert.notOk({}.polluted, 'sin contaminación de prototipos');
});


QUnit.test('propagarCambioALineaBase crea baseline inicial cuando no existe', assert => {
    global.proyecto = {
        id: 2, nombre: 'Sin LB', monedaBase: 'EUR', bitacora: [], cambios: [], lineasBase: [],
        elementosGantt: [{ id: 1, tipo: 'edt', nombre: 'Raíz', costeEstimado: 0 }]
    };
    const nueva = propagarCambioALineaBase(null, { id: 5, descripcion: 'Primer cambio' });
    assert.strictEqual(proyecto.lineasBase.length, 2, 'inicial + nueva');
    assert.strictEqual(nueva.predecesoraId, proyecto.lineasBase[0].id);
    assert.true(proyecto.lineasBase[0].superada, 'la inicial queda marcada como superada');
    assert.ok(Array.isArray(nueva.diffAlcance.cambios), 'diff calculado');
    delete global.proyecto;
});

QUnit.module('Ciclo 3 · verificación de hallazgos 🔴');

QUnit.test('normalizarEstadoRiesgo conserva «En seguimiento»', assert => {
    assert.strictEqual(normalizarEstadoRiesgo('En seguimiento'), 'En seguimiento');
    assert.strictEqual(normalizarEstadoRiesgo('seguimiento'), 'En seguimiento');
    assert.strictEqual(normalizarEstadoRiesgo('activo'), 'Abierto');
});

QUnit.test('calcularCargaPorDia carga horasMes aunque el recurso asignado no lo repita', assert => {
    global.proyecto = {
        equipo: [{ id: 1, nombre: 'Consultor', horasMes: 120 }],
        elementosGantt: [{ id: 10, tipo: 'actividad', inicio: '2026-11-23', duracion: 1, recursoAsignado: { id: 1, horasDia: 8 } }]
    };
    const r = calcularCargaPorDia(global.proyecto);
    assert.strictEqual(r.recursos[0].capacidad, 6, 'capacidad canónica 120/20');
    assert.strictEqual(Object.values(r.carga['1'] || {}).reduce((a, b) => a + b, 0), 6, 'la carga usa 6 h, no 8 h');
    assert.strictEqual(r.sobreasignaciones.length, 0, 'sin sobreasignación fantasma');
    delete global.proyecto;
});

QUnit.test('ejecutarCPM aplica leads negativos moderados y expone makespan', assert => {
    const elementos = [
        { id: 1, nombre: 'A', tipo: 'tarea', inicio: '2024-01-01', duracion: 10, predecesores: [] },
        { id: 2, nombre: 'B', tipo: 'tarea', inicio: '2024-01-15', duracion: 3, predecesores: [{ id: 1, tipo: 'FF', retraso: -2 }] }
    ];
    const ref = { criticalPath: [], totalFloat: 0, makespan: 0, conCiclo: false };
    const resultado = ejecutarCPM(elementos, ref);
    assert.true(resultado.find(e => e.id === 2)._earlyStart < 14, 'el lead adelanta B respecto a su fecha manual');
    assert.true(ref.makespan > 0, 'makespan calculado sobre la red');
    assert.false(ref.conCiclo, 'red acíclica');
});

QUnit.test('ejecutarCPM suspende métricas ante dependencias circulares', assert => {
    const elementos = [
        { id: 1, tipo: 'tarea', duracion: 2, predecesores: [{ id: 2, tipo: 'FS', retraso: 0 }] },
        { id: 2, tipo: 'tarea', duracion: 3, predecesores: [{ id: 1, tipo: 'FS', retraso: 0 }] }
    ];
    const ref = { criticalPath: [], totalFloat: 0, makespan: 0, conCiclo: false };
    const getById = global.document.getElementById;
    global.document.getElementById = () => null;
    ejecutarCPM(elementos, ref);
    global.document.getElementById = getById;
    assert.true(ref.conCiclo, 'ciclo detectado');
    assert.strictEqual(ref.criticalPath.length, 0, 'sin ruta crítica falsa');
    assert.strictEqual(ref.makespan, 0, 'sin makespan falso');
});

QUnit.test('calcularCosteTotal respeta monedaBase explícita con convertirFn', assert => {
    const viaje = { costeVuelos: 100, costeEnvio: 25, moneda: 'EUR' };
    global.proyecto = { monedaBase: 'USD' };
    const fn = (valor, origen, base) => base === 'EUR' ? valor : valor * 2;
    assert.strictEqual(calcularCosteTotal([], [], [], [viaje], fn, 'EUR'), 125);
    delete global.proyecto;
});

QUnit.test('calcularModeloEVM da entradas idénticas para salud e informe', assert => {
    global.proyecto = {
        monedaBase: 'EUR', metodologia: { tipo: 'agile' },
        fechaInicio: '2024-01-01', elementosGantt: [{ id: 1, tipo: 'actividad', inicio: '2024-01-01', duracion: 10, costeEstimado: 10000, progreso: 50 }],
        materiales: [{ cantidad: 1, costeUnitario: 5000, moneda: 'EUR', sprint: 1 }],
        servicios: [{ cantidad: 1, costeUnitario: 1000, impuesto: 21, moneda: 'EUR', sprint: 1 }],
        scrum: {
            sprints: [{ id: 1, estado: 'completado', puntosPlanificados: 20, puntosCompletados: 18,
                costes: { planificado: 30000, real: 25000 } }],
            historias: []
        }
    };
    const m = calcularModeloEVM(global.proyecto);
    assert.strictEqual(m.BAC, 35000, 'BAC = Gantt + coste real del sprint, sin duplicar sprint');
    assert.strictEqual(m.agileCPI, 1.2, 'CPI ágil = planificado / real');
    assert.strictEqual(m.agileSPI, 0.9, 'SPI ágil = puntos completados / planificados');
    assert.ok(Math.abs(m.agileEAC - (35000 / 1.2)) < 0.01, 'EAC ágil = BAC / CPI, no tautológico');
    assert.strictEqual(m.CPI, m.agileCPI, 'salud e informe comparten CPI');
    assert.strictEqual(m.SPI, m.agileSPI, 'salud e informe comparten SPI');
    assert.strictEqual(m.EAC, m.agileEAC, 'salud e informe comparten EAC');
    delete global.proyecto;
});

QUnit.module('Ciclo 3 · calendario, CSV y compresión');

QUnit.test('parsearCSV respeta BOM, comillas, saltos internos y delimitadores', assert => {
    const filas = parsearCSV('\uFEFF"nombre";"notas";"coste"\r\n"Tarea, A";"línea 1\nlínea 2";"1.200"');
    assert.deepEqual(filas[0], ['nombre', 'notas', 'coste']);
    assert.deepEqual(filas[1], ['Tarea, A', 'línea 1\nlínea 2', '1.200']);
    assert.strictEqual(parsearCSV('a;b\n1;2')[1][1], '2');
});

QUnit.test('el calendario laboral descuenta festivos configurados', assert => {
    global.proyecto = { calendario: { diasNoLaborables: [0, 6], festivos: ['2026-12-25'] } };
    assert.true(esDiaNoLaboral(new Date(2026, 11, 25)), '25/12 es festivo');
    assert.strictEqual(sumarDiasHabiles('2026-12-24', 1), '2026-12-28', 'salta festivo y fin de semana');
    assert.strictEqual(contarDiasHabiles('2026-12-24', '2026-12-29'), 2, '24 y 28 laborables');
    delete global.proyecto;
});

QUnit.test('simularEscenariosCompresion ofrece crashing y fast-tracking', assert => {
    global.proyecto = { elementosGantt: [
        { id: 1, nombre: 'A', tipo: 'actividad', duracion: 10, costeEstimado: 1000, predecesores: [] },
        { id: 2, nombre: 'B', tipo: 'actividad', duracion: 5, costeEstimado: 500, predecesores: [{ id: 1, tipo: 'FS', retraso: 0 }] }
    ] };
    const esc = simularEscenariosCompresion(global.proyecto);
    assert.strictEqual(esc.length, 3);
    assert.strictEqual(esc[0].duracion, 15);
    assert.true(esc[1].duracion < esc[0].duracion, 'crashing acorta la red');
    assert.true(esc[1].costeExtra > 0, 'crashing tiene coste adicional');
    assert.true(esc[2].duracion < esc[0].duracion, 'fast-tracking acorta la red');
    delete global.proyecto;
});

QUnit.module('Ciclo 4 · cierre final');

QUnit.test('EVM convierte costes de sprint importados y pronostica con el CPI mostrado', assert => {
    global.tiposCambio = { EUR: 1, USD: 2 };
    const proyectoAgil = {
        monedaBase: 'EUR', metodologia: { tipo: 'agile' }, fechaInicio: '2024-01-01',
        elementosGantt: [{ id: 1, tipo: 'actividad', inicio: '2024-01-01', duracion: 10, costeEstimado: 1000, progreso: 100 }],
        materiales: [], servicios: [], viajes: [],
        scrum: { sprints: [{ id: 1, estado: 'completado', fechaFin: '2024-01-31',
            puntosPlanificados: 10, puntosCompletados: 10, moneda: 'USD',
            costes: { planificado: 4000, real: 2000 } }] }
    };
    const m = calcularModeloEVM(proyectoAgil);
    assert.strictEqual(m.BAC, 2000, 'BAC = 1000 EUR + 2000 USD convertidos');
    assert.ok(Math.abs(m.EAC - 1000) < 0.01, 'EAC = BAC / CPI ya limitado');

    const proyectoCPI = Object.assign({}, proyectoAgil, {
        elementosGantt: [],
        scrum: { sprints: [{ id: 1, estado: 'completado', fechaFin: '2024-01-31',
            puntosPlanificados: 10, puntosCompletados: 10,
            costes: { planificado: 300, real: 100 } }] }
    });
    const mc = calcularModeloEVM(proyectoCPI);
    assert.strictEqual(mc.CPI, 2, 'el CPI mostrado está limitado a 2');
    assert.ok(Math.abs(mc.EAC - 50) < 0.01, 'el pronóstico usa el mismo CPI limitado');
});

QUnit.test('bitácora importada se recalcula también en el formato directo', assert => {
    global.proyecto = { id: 1, bitacora: [] };
    registrarBitacora('proyecto', 1, 'crear', null, { nombre: 'Antes' });
    const limpio = sanitizarProyectoImportado(global.proyecto, 0);
    global.proyecto = limpio;
    assert.false(verificarBitacora(), 'sanitizar canóniza ids y rompe el hash');
    recalcularBitacoraImportada(limpio);
    assert.true(verificarBitacora(), 'el recálculo restaura la cadena');
    delete global.proyecto;
});

QUnit.test('el remapeo de organigrama tolera ids importados como texto', assert => {
    const nodos = [{ id: 'n1', stakeholderId: '2' }, { id: 'n2', stakeholderId: 3 }];
    const remapeados = organigramaRemapearStakeholder(nodos, 2, 1);
    assert.strictEqual(remapeados[0].stakeholderId, 1, 'stakeholder "2" pasa al canónico 1');
    assert.strictEqual(remapeados[1].stakeholderId, 3, 'los demás no se tocan');
});


QUnit.test('compararSnapshotsScope acepta snapshots completos sin TypeError', assert => {
    const anterior = crearScopeBaseline([{ id: 1, nombre: 'Diseño', tipo: 'actividad' }], []);
    const actual = crearScopeBaseline([
        { id: 1, nombre: 'Diseño final', tipo: 'actividad' },
        { id: 2, nombre: 'Implantación', tipo: 'actividad' }
    ], []);
    const diff = compararSnapshotsScope(actual, anterior);
    assert.strictEqual(diff.total, 2, 'un cambio de nombre y una alta');
    assert.strictEqual(diff.altas.length, 1, 'alta detectada');
    assert.strictEqual(diff.cambios.length, 1, 'cambio detectado');
});

QUnit.test('la bitácora conserva la instantánea aunque se mute el objeto original', assert => {
    global.proyecto = { bitacora: [] };
    const elem = { id: 1, nombre: 'Diseño', progreso: 10 };
    const antes = clonarParaBitacora(elem);
    elem.progreso = 90;
    registrarBitacora('elemento', 1, 'editar', antes, clonarParaBitacora(elem));
    assert.true(verificarBitacora(), 'cadena válida al registrar');
    elem.progreso = 100; // simula la mutación del render CPM
    assert.true(verificarBitacora(), 'la entrada conserva su copia y el hash sigue siendo válido');
    delete global.proyecto;
});

// ============================================================
// IA local — adaptador modelo-agnóstico
// ============================================================
QUnit.module('IA local');

QUnit.test('normaliza modelos de Ollama y de API compatible con OpenAI', assert => {
    const ollama = LocalAIService._normalizarModelos({
        models: [{ name: 'qwen2.5:7b-instruct', size: 4700000000 }, { name: 'llama3.2:3b', size: 2000000000 }]
    });
    const openai = LocalAIService._normalizarModelos({ data: [{ id: 'mistral-nemo' }] });

    assert.deepEqual(ollama.map(m => m.id), ['qwen2.5:7b-instruct', 'llama3.2:3b'], 'lee /api/tags');
    assert.strictEqual(ollama[0].gb, 4.7, 'convierte bytes a GB');
    assert.deepEqual(openai.map(m => m.id), ['mistral-nemo'], 'lee /v1/models');
    assert.deepEqual(LocalAIService._normalizarModelos({ otro: [] }), [], 'payload desconocido -> vacío');
});

QUnit.test('guarda el entorno y el modelo elegido sin secretos', assert => {
    localStorage.removeItem(LocalAIService.STORAGE_KEY);
    LocalAIService.limpiarCredencialesLegacy();
    LocalAIService.configurar({ perfil: 'lan', modelos: { lan: 'qwen2.5:14b-instruct' } });

    assert.strictEqual(LocalAIService.leerConfig().perfil, 'lan', 'persiste el entorno');
    assert.strictEqual(LocalAIService.modeloActivo('lan'), 'qwen2.5:14b-instruct', 'persiste el modelo');
    assert.strictEqual(localStorage.getItem('openai_api_key'), null, 'no queda API key legacy');

    LocalAIService.configurar({ modelos: { local: 'llama3.2:3b' } });
    assert.strictEqual(LocalAIService.modeloActivo('lan'), 'qwen2.5:14b-instruct', 'cambiar un perfil no borra otro');
});

QUnit.test('ask sin modelo lanza error tipado antes de llamar a la red', async assert => {
    localStorage.removeItem(LocalAIService.STORAGE_KEY);
    const fetchOriginal = global.fetch;
    global.fetch = () => { throw new Error('no debería llamarse'); };
    let codigo = null;
    try {
        await LocalAIService.ask([{ role: 'user', content: 'hola' }]);
    } catch (e) {
        codigo = e.codigo;
    } finally {
        global.fetch = fetchOriginal;
    }
    assert.strictEqual(codigo, 'sin_modelo', 'error tipado sin red');
});

QUnit.test('ask envía el modelo activo al endpoint del proveedor', async assert => {
    localStorage.removeItem(LocalAIService.STORAGE_KEY);
    LocalAIService.configurar({ perfil: 'local', modelos: { local: 'qwen2.5:7b-instruct' } });
    const fetchOriginal = global.fetch;
    let peticion = null;
    global.fetch = async (url, opts) => {
        peticion = { url, body: JSON.parse(opts.body) };
        return {
            ok: true,
            json: async () => ({ choices: [{ message: { content: ' Respuesta de prueba ' } }] })
        };
    };
    try {
        const texto = await LocalAIService.ask([{ role: 'user', content: 'hola' }]);
        assert.strictEqual(texto, 'Respuesta de prueba', 'recorta whitespace');
        assert.strictEqual(peticion.url, 'http://127.0.0.1:11434/v1/chat/completions', 'endpoint OpenAI-compatible de Ollama');
        assert.strictEqual(peticion.body.model, 'qwen2.5:7b-instruct', 'usa el modelo configurado, no uno hardcodeado');
        assert.false(peticion.body.stream, 'respuesta no streaming');
    } finally {
        global.fetch = fetchOriginal;
    }
});

QUnit.module('Requisitos y trazabilidad');

QUnit.test('el correlativo REQ-001 ignora códigos mal formados', assert => {
    assert.strictEqual(siguienteCodigoRequisito([]), 'REQ-001');
    assert.strictEqual(siguienteCodigoRequisito([{ codigo: 'REQ-007' }, { codigo: 'borrador' }, { codigo: 'req-12' }]), 'REQ-013');
});

QUnit.test('la aprobación exige estado explícito y es compatible con proyectos legacy', assert => {
    assert.true(esRequisitoAprobado({ estado: 'aprobado' }));
    assert.true(esRequisitoAprobado({ estado: 'validado' }));
    assert.true(esRequisitoAprobado({ aprobado: true }));
    assert.false(esRequisitoAprobado({ estado: 'propuesto' }));
    assert.false(esRequisitoAprobado(null));
});

QUnit.test('la cobertura funciona en ambos sentidos (Gantt y entregableId)', assert => {
    const elementos = [
        { id: 10, codigo: '1.1', nombre: 'Diseño', requisitosIds: ['a', 7] },
        { id: 20, codigo: 'E-1', nombre: 'Prototipo', requisitosIds: [] }
    ];
    assert.deepEqual(elementosQueCubren({ id: 'a' }, elementos).map(e => e.id), [10], 'id como texto');
    assert.deepEqual(elementosQueCubren({ id: 7 }, elementos).map(e => e.id), [10], 'id numérico');
    assert.deepEqual(elementosQueCubren({ id: 'b', entregableId: 20 }, elementos).map(e => e.id), [20], 'vinculación inversa');
    assert.strictEqual(elementosQueCubren({ id: 'sin-cubrir' }, elementos).length, 0);
});

QUnit.test('el resumen distingue aprobados, sin cubrir y Must pendientes', assert => {
    const elementos = [{ id: 10, requisitosIds: ['r1'] }];
    const lista = [
        { id: 'r1', estado: 'aprobado', prioridad: 'must' },
        { id: 'r2', estado: 'propuesto', prioridad: 'must' },
        { id: 'r3', estado: 'validado', prioridad: 'could' }
    ];
    assert.deepEqual(resumenRequisitos(lista, elementos), { total: 3, aprobados: 2, sinCubrir: 2, criticosPendientes: 1 });
    assert.deepEqual(resumenRequisitos([], elementos), { total: 0, aprobados: 0, sinCubrir: 0, criticosPendientes: 0 });
});

QUnit.module('Equipo de agentes');

function proyectoAgenteFixture() {
    return {
        nombre: '<script>Proyecto & QA</script>',
        estado: 'en_curso', monedaBase: 'EUR', precioVenta: 1000,
        elementosGantt: [
            { id: 1, tipo: 'actividad', progreso: 40 },
            { id: 2, tipo: 'actividad', progreso: 60 },
            { id: 3, tipo: 'entregable', progreso: 100 }
        ],
        riesgos: [{ nombre: 'R', nivel: 'critico', estado: 'activo' }],
        equipo: [{}, {}], stakeholders: [], cambios: [],
        calidad: { noConformidades: [{ estado: 'abierta' }] },
        alertas: [{ estado: 'abierta' }], fechaFinPlan: '2026-12-31'
    };
}

QUnit.test('el registro tiene cinco especialistas con ids únicos', assert => {
    const ids = AGENTES_PMI.map(a => a.id);
    assert.strictEqual(ids.length, 5);
    assert.strictEqual(new Set(ids).size, 5);
    assert.true(AGENTES_PMI.every(a => a.nombre && a.rol && a.system && typeof a.heuristica === 'function'));
});

QUnit.test('el contexto es una instantánea plana, saneada e inmutable', assert => {
    const proyecto = proyectoAgenteFixture();
    const antes = JSON.stringify(proyecto);
    const ctx = construirContextoAgente(proyecto, { spi: 0.8, cpi: 1.1, costeTotal: 900, ingresoTotal: 1000, beneficio: 100, roi: 11 });
    assert.strictEqual(JSON.stringify(proyecto), antes, 'el proyecto no se muta');
    assert.false(ctx.nombre.includes('<'), 'el nombre se sanea');
    assert.strictEqual(ctx.avance, 50);
    assert.strictEqual(ctx.entregables, 1);
    assert.strictEqual(ctx.riesgosCriticos, 1);
    assert.strictEqual(ctx.spi, 0.8);
    assert.true(Object.isFrozen(ctx));
});

QUnit.test('la respuesta del modelo se normaliza y sanea antes de la UI', assert => {
    const bueno = normalizarRespuestaAgente('```json\n{"resumen":"Todo correcto","senales":[{"nivel":"alta","texto":"Revisar costes"}],"acciones":["Conciliar"]}\n```');
    assert.deepEqual(bueno, { resumen: 'Todo correcto', senales: [{ nivel: 'alta', texto: 'Revisar costes' }], acciones: ['Conciliar'] });
    assert.strictEqual(normalizarRespuestaAgente('texto sin json'), null);
    assert.strictEqual(normalizarRespuestaAgente('{"senales":[]}'), null, 'sin resumen no es válido');
    const sucio = normalizarRespuestaAgente('{"resumen":"<img src=x>hola","senales":[{"nivel":"xx","texto":"<b>t</b>"}],"acciones":[]}');
    assert.false(sucio.resumen.includes('<img'));
    assert.strictEqual(sucio.senales[0].nivel, 'media', 'nivel desconocido degrada a media');
    assert.false(sucio.senales[0].texto.includes('<b>'));
});

QUnit.test('sin modelo, los cinco agentes responden con la heurística', async assert => {
    const original = LocalAIService.ask;
    LocalAIService.ask = async () => { throw new Error('sin modelo'); };
    try {
        const resultado = await ejecutarEquipoAgentes(proyectoAgenteFixture(), {});
        assert.strictEqual(resultado.resultados.length, 5);
        assert.true(resultado.resultados.every(r => r.modo === 'heuristico' && r.modelo === ''));
        assert.strictEqual(resultado.metadata.modo, 'heuristico');
        assert.true(resultado.resultados.every(r => r.resumen && Array.isArray(r.senales) && Array.isArray(r.acciones)));
    } finally {
        LocalAIService.ask = original;
    }
});

QUnit.test('con modelo, el resultado conserva la procedencia IA', async assert => {
    const original = LocalAIService.ask;
    LocalAIService.configurar({ perfil: 'local', modelos: { local: 'modelo-qa' } });
    LocalAIService.ask = async () => JSON.stringify({ resumen: 'Todo correcto', senales: [{ nivel: 'baja', texto: 'OK' }], acciones: ['Seguir'] });
    try {
        const resultado = await ejecutarEquipoAgentes(proyectoAgenteFixture(), { agentes: ['planificador'] });
        assert.strictEqual(resultado.resultados.length, 1);
        assert.strictEqual(resultado.resultados[0].modo, 'ia');
        assert.strictEqual(resultado.resultados[0].modelo, 'modelo-qa');
        assert.strictEqual(resultado.metadata.modo, 'mixto');
    } finally {
        LocalAIService.ask = original;
    }
});

QUnit.test('un agente desconocido se ignora y una respuesta inválida cae al fallback', async assert => {
    const original = LocalAIService.ask;
    LocalAIService.ask = async () => 'respuesta sin json';
    try {
        const resultado = await ejecutarEquipoAgentes(proyectoAgenteFixture(), { agentes: ['no-existe', 'riesgos'] });
        assert.strictEqual(resultado.resultados.length, 1);
        assert.strictEqual(resultado.resultados[0].agente, 'riesgos');
        assert.strictEqual(resultado.resultados[0].error, 'respuesta_invalida');
        assert.strictEqual(resultado.resultados[0].modo, 'heuristico');
        assert.strictEqual(resultado.metadata.agentes, 1);
    } finally {
        LocalAIService.ask = original;
    }
});

QUnit.module('Importador de contrato con IA');

QUnit.test('el texto del contrato se sanea antes de fragmentarse', assert => {
    const sucio = '  Contrato\u0007\r\n<b>de obra</b>\n\n\nfin  ';
    const limpio = ContratoIA.sanitizarTextoContrato(sucio);
    assert.false(limpio.includes('\u0007'));
    assert.false(limpio.includes('<b>'));
    assert.strictEqual(limpio, 'Contrato\nde obra\n\nfin');
    assert.strictEqual(ContratoIA.sanitizarTextoContrato(''), '');
});

QUnit.test('la salida del modelo se normaliza y nunca conserva HTML', assert => {
    const respuesta = '```json\n{' +
        '"identificacion":{"nombreProyecto":"<img src=x>Obra <b>nueva</b>","criteriosExito":["Entregar","Entregar"]},' +
        '"fechas":{"fechaInicio":"01/03/2026"},' +
        '"economia":{"precioVenta":"1.250,50","monedaVenta":"€"},' +
        '"requisitos":[{"necesidad":"Certificar obra","prioridad":"alta"},{"necesidad":""}]' +
        '}\n```';
    const datos = ContratoIA.normalizarExtraccion(respuesta);
    assert.ok(datos, 'se acepta JSON con cercas de código');
    assert.strictEqual(datos.identificacion.nombreProyecto, 'Obra nueva');
    assert.deepEqual(datos.identificacion.criteriosExito, ['Entregar']);
    assert.strictEqual(datos.fechas.fechaInicio, '2026-03-01', 'fecha española día/mes/año');
    assert.strictEqual(datos.economia.precioVenta, 1250.5);
    assert.strictEqual(datos.economia.monedaVenta, 'EUR');
    assert.strictEqual(datos.requisitos.length, 1, 'se descartan elementos vacíos');
    assert.strictEqual(ContratoIA.normalizarExtraccion('texto sin json'), null);
});

QUnit.test('los contratos largos se fragmentan con solape y límite', assert => {
    const texto = 'Resumen\n' + ('Cláusula de prueba con datos del contrato. '.repeat(1200)) + '\nAnexo final';
    const fragmentos = ContratoIA.segmentarContrato(texto, { maxChars: 4000, solape: 200, maxChunks: 6 });
    assert.true(fragmentos.length > 1);
    assert.true(fragmentos.length <= 6);
    assert.true(fragmentos.every(f => f.texto.length <= 4000));
    assert.strictEqual(fragmentos[0].indice, 1);
    assert.strictEqual(fragmentos[0].caracteres, fragmentos[0].texto.length);
    const prompt = ContratoIA.construirPromptExtraccion(fragmentos[0].texto, { indice: 1, total: fragmentos.length });
    assert.strictEqual(prompt.length, 2);
    assert.true(prompt[0].content.includes('hitosFinancieros'));
    assert.true(prompt[0].content.includes('fragmento 1 de ' + fragmentos.length));
});

QUnit.test('la fusión consolida fragmentos sin duplicar listas', assert => {
    const uno = ContratoIA.normalizarExtraccion(JSON.stringify({
        identificacion: { nombreProyecto: 'Obra', alcance: 'Corto' },
        requisitos: [{ codigo: 'REQ-1', necesidad: 'Uno' }]
    }));
    const dos = ContratoIA.normalizarExtraccion(JSON.stringify({
        identificacion: { alcance: 'Alcance mucho más detallado del contrato firmado' },
        requisitos: [{ codigo: 'REQ-1', necesidad: 'Uno' }, { codigo: 'REQ-2', necesidad: 'Dos' }]
    }));
    const fusion = ContratoIA.fusionarExtracciones([{ datos: uno }, { datos: dos }]);
    assert.strictEqual(fusion.identificacion.nombreProyecto, 'Obra');
    assert.strictEqual(fusion.identificacion.alcance, 'Alcance mucho más detallado del contrato firmado');
    assert.deepEqual(fusion.requisitos.map(r => r.codigo), ['REQ-1', 'REQ-2']);
});

QUnit.test('sin modelo, la heurística extrae identificador, importe y fechas', assert => {
    const texto = 'Contrato de suministro de equipos\n' +
        'Expediente: EXP-2026-04\n' +
        'Importe: 45.000,00 EUR\n' +
        'Fecha de inicio: 01/02/2026\n' +
        'Fecha de fin: 31/12/2026\n' +
        'Condiciones de pago: 60 días desde factura\n' +
        'Entregable: lote 1 de equipos\n';
    const datos = ContratoIA.extraerHeuristico(texto);
    assert.true(datos.identificacion.nombreProyecto.includes('suministro de equipos'));
    assert.strictEqual(datos.identificacion.codigo, 'EXP-2026-04');
    assert.strictEqual(datos.economia.precioVenta, 45000);
    assert.strictEqual(datos.fechas.fechaInicio, '2026-02-01');
    assert.strictEqual(datos.fechas.fechaFinPlan, '2026-12-31');
    assert.true(datos.economia.condicionesPago.includes('60 días'));
    assert.strictEqual(datos.identificacion.entregablesClave.length, 1);
});

QUnit.test('TXT y DOCX se leen como texto y se sanea el resultado', async assert => {
    const txt = await ContratoIA.extraerTextoArchivo({
        name: 'contrato.txt',
        type: 'text/plain',
        text: async () => '  Contrato\r\n<b>de prueba</b>  '
    });
    assert.strictEqual(txt.formato, 'txt');
    assert.strictEqual(txt.texto, 'Contrato\nde prueba');

    function crc32(buf) {
        let c = ~0;
        for (const byte of buf) {
            c ^= byte;
            for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
        }
        return ~c >>> 0;
    }
    function zipStored(archivos) {
        const locales = [];
        const centrales = [];
        let offset = 0;
        for (const [nombre, contenido] of Object.entries(archivos)) {
            const nb = Buffer.from(nombre, 'utf8');
            const datos = Buffer.from(contenido, 'utf8');
            const crc = crc32(datos);
            const local = Buffer.alloc(30 + nb.length + datos.length);
            local.writeUInt32LE(0x04034b50, 0);
            local.writeUInt16LE(20, 4);
            local.writeUInt16LE(0, 6);
            local.writeUInt16LE(0, 8);
            local.writeUInt32LE(crc, 14);
            local.writeUInt32LE(datos.length, 18);
            local.writeUInt32LE(datos.length, 22);
            local.writeUInt16LE(nb.length, 26);
            nb.copy(local, 30);
            datos.copy(local, 30 + nb.length);
            locales.push(local);

            const central = Buffer.alloc(46 + nb.length);
            central.writeUInt32LE(0x02014b50, 0);
            central.writeUInt16LE(20, 4);
            central.writeUInt16LE(20, 6);
            central.writeUInt32LE(crc, 16);
            central.writeUInt32LE(datos.length, 20);
            central.writeUInt32LE(datos.length, 24);
            central.writeUInt16LE(nb.length, 28);
            central.writeUInt32LE(offset, 42);
            nb.copy(central, 46);
            centrales.push(central);
            offset += local.length;
        }
        const tamanoCentral = centrales.reduce((suma, b) => suma + b.length, 0);
        const eocd = Buffer.alloc(22);
        eocd.writeUInt32LE(0x06054b50, 0);
        eocd.writeUInt16LE(centrales.length, 8);
        eocd.writeUInt16LE(centrales.length, 10);
        eocd.writeUInt32LE(tamanoCentral, 12);
        eocd.writeUInt32LE(offset, 16);
        return Buffer.concat([...locales, ...centrales, eocd]);
    }
    const zip = zipStored({
        'word/document.xml': '<w:document><w:body><w:p><w:t>Contrato de prueba</w:t></w:p></w:body></w:document>'
    });
    const docx = await ContratoIA.extraerTextoArchivo({
        name: 'contrato.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        arrayBuffer: async () => zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength)
    });
    assert.strictEqual(docx.formato, 'docx');
    assert.strictEqual(docx.texto, 'Contrato de prueba');
});

QUnit.test('sólo se aplican los campos marcados y queda bitácora', assert => {
    const extraccion = ContratoIA.normalizarExtraccion(JSON.stringify({
        identificacion: { nombreProyecto: 'Obra desde contrato', alcance: 'Alcance firmado' },
        fechas: { fechaInicio: '2026-03-01' },
        hitosFinancieros: [{ nombre: 'Anticipo', mes: 1, porcentaje: 30 }]
    }));
    const propuesta = ContratoIA.proponerCambios({ id: 7, nombre: 'Viejo' }, extraccion, {
        modo: 'ia', avisos: [], archivo: 'contrato.pdf'
    });
    assert.deepEqual(propuesta.propuestas.map(p => p.ruta), [
        'acta.nombreProyecto', 'acta.alcance', 'fechaInicio', 'hitosFinancieros'
    ]);
    assert.deepEqual(propuesta.propuestas[0].reflejos, ['nombre']);

    const proyecto = { id: 7, nombre: 'Viejo', acta: {} };
    const llamadas = [];
    const originales = {
        bitacora: global.registrarBitacora,
        sincronizar: global.sincronizarActaConProyecto,
        guardar: global.guardarProyecto
    };
    global.registrarBitacora = (...args) => llamadas.push(args);
    global.sincronizarActaConProyecto = () => llamadas.push(['sync']);
    global.guardarProyecto = () => llamadas.push(['save']);
    try {
        const resultado = ContratoIA.aplicarPropuestas(proyecto, ['acta.nombreProyecto', 'hitosFinancieros'], {
            propuestas: propuesta.propuestas,
            metadata: propuesta.metadata
        });
        assert.strictEqual(resultado.aplicadas, 2);
        assert.strictEqual(proyecto.nombre, 'Obra desde contrato');
        assert.strictEqual(proyecto.acta.nombreProyecto, 'Obra desde contrato');
        assert.strictEqual(proyecto.fechaInicio, undefined, 'un campo no marcado no se aplica');
        assert.strictEqual(proyecto.hitosFinancieros.length, 1);
        assert.strictEqual(proyecto.hitosFinancieros[0].porcentaje, 30);
        assert.true(llamadas.some(l => l[0] === 'contrato_ia'));
        assert.true(llamadas.some(l => l[0] === 'sync'));
        assert.true(llamadas.some(l => l[0] === 'save'));
    } finally {
        global.registrarBitacora = originales.bitacora;
        global.sincronizarActaConProyecto = originales.sincronizar;
        global.guardarProyecto = originales.guardar;
    }
});

QUnit.test('la extracción conserva listas largas de entregables y sus datos de planificación', assert => {
    const entregables = Array.from({ length: 151 }, (_, i) => ({
        codigo: 'D-' + String(i + 1).padStart(3, '0'),
        nombre: 'Documento contractual ' + (i + 1),
        sitio: 'Sitio ' + ((i % 18) + 1),
        hito: 'H' + String((i % 6) + 1).padStart(2, '0')
    }));
    const datos = ContratoIA.normalizarExtraccion(JSON.stringify({ entregables }));
    assert.strictEqual(datos.entregables.length, 151, 'no trunca el contrato al límite genérico de listas');
    assert.strictEqual(datos.entregables[0].sitio, 'Sitio 1');
    assert.strictEqual(datos.entregables[0].hito, 'H01');
});

QUnit.test('aplicar entregables del contrato añade sin reemplazar ni duplicar los existentes', assert => {
    const proyecto = { id: 8, entregables: [
        { id: 'manual-1', codigo: 'D-001', nombre: 'Nombre revisado por usuario', estado: 'en_curso' },
        { id: 'manual-2', codigo: 'MAN-002', nombre: 'Entregable manual' }
    ] };
    const propuestas = [{ id: 'entregables', ruta: 'entregables', valorPropuesto: [
        { id: 100, codigo: 'D-001', nombre: 'Nombre del contrato' },
        { id: 101, codigo: 'D-002', nombre: 'Nuevo del contrato' }
    ], reflejos: [] }];
    ContratoIA.aplicarPropuestas(proyecto, ['entregables'], { propuestas, guardar: false });
    assert.strictEqual(proyecto.entregables.length, 3);
    assert.strictEqual(proyecto.entregables[0].nombre, 'Nombre revisado por usuario', 'conserva la fila existente');
    assert.strictEqual(proyecto.entregables[2].codigo, 'D-002');
});

QUnit.test('entregables importados sin código reciben un correlativo libre', assert => {
    const datos = ContratoIA.normalizarExtraccion(JSON.stringify({ entregables: [{ nombre: 'Sin código' }] }));
    const propuesta = ContratoIA.proponerCambios({ entregables: [] }, datos);
    const proyecto = { entregables: [{ id: 'manual', codigo: 'ENT-001', nombre: 'Manual' }] };
    ContratoIA.aplicarPropuestas(proyecto, ['entregables'], {
        propuestas: propuesta.propuestas, guardar: false
    });
    assert.strictEqual(proyecto.entregables.length, 2);
    assert.strictEqual(proyecto.entregables[1].codigo, 'ENT-002');
});

QUnit.test('la fusión no pierde filas cuando un código explícito coincide con un correlativo generado', assert => {
    const propuestas = [{ id: 'entregables', ruta: 'entregables', valorPropuesto: [
        { nombre: 'Sin código' },
        { codigo: 'ENT-001', nombre: 'Explícito' }
    ], reflejos: [] }];
    const proyecto = { entregables: [] };
    ContratoIA.aplicarPropuestas(proyecto, ['entregables'], { propuestas, guardar: false });
    assert.strictEqual(proyecto.entregables.length, 2, 'conserva ambas filas');
    const explicita = proyecto.entregables.find(e => e.codigo === 'ENT-001');
    const generada = proyecto.entregables.find(e => e.codigo === 'ENT-002');
    assert.ok(explicita, 'la fila con código explícito se conserva');
    assert.strictEqual(explicita.nombre, 'Explícito');
    assert.ok(generada, 'la fila sin código recibe un correlativo libre');
    assert.strictEqual(generada.nombre, 'Sin código');
});

QUnit.module('Entregables');

QUnit.test('resumenEntregables agrupa estados y distingue aceptados', assert => {
    const lista = [
        { estado: 'pendiente' },
        { estado: 'no_comenzado' },
        { estado: 'en_curso' },
        { estado: 'con_observaciones' },
        { estado: 'entregado' },
        { estado: 'aprobado' },
        { estado: 'no_aplica' },
        {}
    ];
    const r = resumenEntregables(lista);
    assert.strictEqual(r.total, 8);
    assert.strictEqual(r.pendientes, 3, 'pendiente + no_comenzado + sin estado');
    assert.strictEqual(r.enCurso, 2, 'en_curso + con_observaciones');
    assert.strictEqual(r.entregados, 2, 'entregado + aprobado');
    assert.strictEqual(r.aceptados, 1, 'solo aceptado/aprobado');
});

QUnit.test('siguienteCodigoEntregable ignora códigos ajenos y calcula el siguiente ENT', assert => {
    assert.strictEqual(siguienteCodigoEntregable([]), 'ENT-001');
    assert.strictEqual(siguienteCodigoEntregable([{ codigo: 'MAN-009' }, { codigo: 'ent-007' }, { codigo: '' }]), 'ENT-008');
});

QUnit.test('entClaveHito unifica id, código y nombre del hito del cronograma', assert => {
    const anteriorProyecto = window.proyecto;
    try {
        window.proyecto = {
            entregables: [],
            elementosGantt: [
                { id: 11, tipo: 'hito', codigo: 'H1', nombre: 'Anticipo', dependeDe: 10 },
                { id: 12, tipo: 'hito', codigo: 'H2', nombre: 'SDD', dependeDe: 10 }
            ]
        };
        assert.strictEqual(entClaveHito('11'), '11');
        assert.strictEqual(entClaveHito(11), '11');
        assert.strictEqual(entClaveHito('H1'), '11');
        assert.strictEqual(entClaveHito('Anticipo'), '11');
        assert.strictEqual(entClaveHito('H2'), '12');
        assert.strictEqual(entClaveHito('hito ajeno'), 'hito ajeno');
        assert.strictEqual(entClaveHito(''), '');
    } finally {
        if (anteriorProyecto === undefined) delete window.proyecto; else window.proyecto = anteriorProyecto;
    }
});

QUnit.test('el modal de entregable permite escribir hito y sitio nuevos', assert => {
    const anteriorGet = document.getElementById;
    const anteriorProyecto = window.proyecto;
    const contenedor = { innerHTML: '' };
    document.getElementById = id => (id === 'modalContainer' ? contenedor : null);
    try {
        window.proyecto = {
            entregables: [{ id: 1, codigo: 'ENT-001', nombre: 'Existente', hito: 'H1', sitio: 'Madrid', estado: 'pendiente' }],
            elementosGantt: [{ id: 9, tipo: 'hito', codigo: '2.1', nombre: 'Aprobación del Acta' }]
        };
        abrirModalEntregable(null);
        assert.true(contenedor.innerHTML.includes('<input type="text" id="entHito"'), 'hito es texto libre');
        assert.true(contenedor.innerHTML.includes('<input type="text" id="entSitio"'), 'sitio es texto libre');
        assert.true(contenedor.innerHTML.includes('list="entHitosLista"'), 'sugerencias de hito');
        assert.true(contenedor.innerHTML.includes('value="2.1"'), 'sugiere hitos del cronograma');
        assert.true(contenedor.innerHTML.includes('value="Madrid"'), 'sugiere sitios existentes');
        assert.false(contenedor.innerHTML.includes('<select id="entHito"'), 'ya no limita a opciones existentes');
        assert.true(contenedor.innerHTML.includes('data-id=""'), 'el formulario nuevo no depende de un id inline');
    } finally {
        document.getElementById = anteriorGet;
        if (anteriorProyecto === undefined) delete window.proyecto; else window.proyecto = anteriorProyecto;
    }
});

QUnit.test('entActividadesEjecucion lista solo actividades del cronograma en ejecución', assert => {
    const anteriorProyecto = window.proyecto;
    try {
        window.proyecto = {
            elementosGantt: [{ id: 1, tipo: 'actividad', codigo: '1.1', nombre: 'Planificación' }],
            elementosGanttEjecucion: [
                { id: 10, tipo: 'edt', codigo: '1', nombre: 'Fase' },
                { id: 11, tipo: 'actividad', codigo: '1.1', nombre: 'Ejecución de obra' },
                { id: 12, tipo: 'hito', codigo: '1.2', nombre: 'Acta' },
                { id: 13, tipo: 'actividad', nombre: 'Pruebas FAT' }
            ]
        };
        const lista = entActividadesEjecucion();
        assert.deepEqual(lista.map(a => a.id), ['11', '13'], 'solo actividades de ejecución, en su orden');
        assert.strictEqual(lista[0].etiqueta, '1.1 · Ejecución de obra');
        assert.strictEqual(lista[1].etiqueta, 'Pruebas FAT');
        assert.strictEqual(entActividadEjecucionLabel(11), '1.1 · Ejecución de obra');
        assert.strictEqual(entActividadEjecucionLabel('99'), 'Actividad no disponible (99)');
        assert.strictEqual(window.proyecto.entregables, undefined, 'no muta el proyecto');

        delete window.proyecto.elementosGanttEjecucion;
        assert.deepEqual(entActividadesEjecucion().map(a => a.id), ['1'], 'sin cronograma en ejecución usa la copia de planificación');
    } finally {
        if (anteriorProyecto === undefined) delete window.proyecto; else window.proyecto = anteriorProyecto;
    }
});

QUnit.test('el modal de entregable permite asignarlo a una actividad del cronograma en ejecución', assert => {
    const anteriorGet = document.getElementById;
    const anteriorProyecto = window.proyecto;
    const contenedor = { innerHTML: '' };
    document.getElementById = id => (id === 'modalContainer' ? contenedor : null);
    try {
        window.proyecto = {
            entregables: [{ id: 1, codigo: 'ENT-001', nombre: 'Existente', estado: 'pendiente', actividadEjecucionId: '11' }],
            elementosGanttEjecucion: [
                { id: 11, tipo: 'actividad', codigo: '2.1', nombre: 'Instalación' },
                { id: 12, tipo: 'hito', codigo: '2.2', nombre: 'Fin de fase' }
            ]
        };
        abrirModalEntregable('1');
        assert.true(contenedor.innerHTML.includes('<select id="entActividadEjecucionId"'), 'incluye el selector de actividad');
        assert.true(contenedor.innerHTML.includes('value="11" selected'), 'preselecciona la actividad asignada');
        assert.true(contenedor.innerHTML.includes('2.1 · Instalación'), 'muestra código y nombre de la actividad');
        assert.false(contenedor.innerHTML.includes('value="12"'), 'no ofrece hitos como actividad');

        abrirModalEntregable(null);
        assert.true(contenedor.innerHTML.includes('<label for="entActividadEjecucionId">Actividad del cronograma en ejecución</label>'), 'etiqueta clara');
        assert.true(contenedor.innerHTML.includes('<option value="">— Sin asignar —</option>'), 'permite dejarlo sin asignar');
    } finally {
        document.getElementById = anteriorGet;
        if (anteriorProyecto === undefined) delete window.proyecto; else window.proyecto = anteriorProyecto;
    }
});

QUnit.test('guardarEntregable persiste y permite limpiar la actividad del cronograma en ejecución', assert => {
    const anteriorGet = document.getElementById;
    const anteriorProyecto = window.proyecto;
    const stubs = ['guardarProyecto', 'cerrarModalGeneric', 'mostrarToast', 'registrarBitacora', 'renderizarEntregables'];
    const previos = {};
    const valores = {
        entCodigo: 'ENT-001', entNombre: 'Manual de operación', entDescripcion: '',
        entHito: '', entSitio: '', entActividadEjecucionId: '11', entEstado: 'pendiente',
        entFechaEntrega: '', entResponsable: '', entCriterios: '', entFecha: '2026-01-10'
    };
    document.getElementById = id => ({ value: valores[id] != null ? valores[id] : '' });
    stubs.forEach(nombre => { previos[nombre] = window[nombre]; window[nombre] = () => {}; });
    try {
        window.proyecto = { entregables: [{ id: 1, codigo: 'ENT-001', nombre: 'Manual de operación' }] };
        guardarEntregable('1');
        assert.strictEqual(window.proyecto.entregables[0].actividadEjecucionId, '11', 'guarda la actividad elegida');

        valores.entActividadEjecucionId = '';
        guardarEntregable('1');
        assert.strictEqual(window.proyecto.entregables[0].actividadEjecucionId, null, 'permite desasignarla');
    } finally {
        document.getElementById = anteriorGet;
        if (anteriorProyecto === undefined) delete window.proyecto; else window.proyecto = anteriorProyecto;
        stubs.forEach(nombre => {
            if (previos[nombre] === undefined) delete window[nombre]; else window[nombre] = previos[nombre];
        });
    }
});

QUnit.test('las métricas unificadas usan el panel y caen al Gantt solo si está vacío', assert => {
    const conPanel = {
        entregables: [{ estado: 'entregado' }, { estado: 'en_curso' }, { estado: 'pendiente' }],
        elementosGantt: [{ tipo: 'entregable', progreso: 100 }]
    };
    const r = resumenEntregablesProyecto(conPanel);
    assert.strictEqual(r.total, 3, 'prioriza el panel Entregables');
    assert.strictEqual(r.progreso, 50, '(100+50+0)/3 redondeado');
    assert.strictEqual(r.completados, 1);
    assert.strictEqual(valorEntregado(conPanel), 50, 'la cartera usa el mismo cálculo');
    assert.strictEqual(progresoProyecto({ entregables: [{ estado: 'entregado' }], elementosGantt: [], procesos: [] }), 30, 'aporta el 30% de la ponderación');

    const soloGantt = { entregables: [], elementosGantt: [{ tipo: 'entregable', progreso: 100 }, { tipo: 'entregable', progreso: 40 }] };
    const g = resumenEntregablesProyecto(soloGantt);
    assert.strictEqual(g.total, 2, 'fallback al cronograma');
    assert.strictEqual(g.progreso, 70);
    assert.strictEqual(g.completados, 1);
    assert.strictEqual(progresoDeEntregableEstado('aprobado'), 100);
    assert.strictEqual(progresoDeEntregableEstado('rechazado'), 0);
    assert.strictEqual(resumirCartera([{ id: 1, entregables: [{ estado: 'aprobado' }], elementosGantt: [] }]).entregablesAceptados, 1);
    const cierre = evaluarChecklistCierre({
        procesos: [{ id: 1, completado: true }],
        entregables: [{ estado: 'aprobado' }],
        elementosGantt: [],
        requisitos: [], cambios: [], riesgos: [], lecciones: []
    }).find(x => x.clave === 'entregables');
    assert.true(cierre.ok, 'el cierre reconoce entregables aceptados del panel');
});

// ============================================================
// Autenticación
// ============================================================

QUnit.test('una sesión de UI caducada conserva el token para restaurarla desde Supabase', assert => {
    // auth.js se inicializa al cargarse, así que se aísla en su propio contexto.
    const fs = process.getBuiltinModule('fs');
    const path = process.getBuiltinModule('path');
    const vm = process.getBuiltinModule('vm');
    const almacen = new Map([
        ['pmi_api_token', 'token-supabase-vivo'],
        ['pmi_sesion_v3', JSON.stringify({ userId: 'demo_admin_pmi_app', timestamp: Date.now() - 9 * 60 * 60 * 1000 })]
    ]);
    const contexto = {
        console: { log() {}, warn() {} },
        localStorage: {
            getItem: k => almacen.has(k) ? almacen.get(k) : null,
            setItem: (k, v) => almacen.set(k, String(v)),
            removeItem: k => almacen.delete(k)
        }
    };
    contexto.window = contexto;
    vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), 'auth.js'), 'utf8'), contexto, { filename: 'auth.js' });
    assert.false(almacen.has('pmi_sesion_v3'), 'la sesión de la UI caduca a las 8 h');
    assert.strictEqual(almacen.get('pmi_api_token'), 'token-supabase-vivo', 'el token se conserva para que el login restaure la sesión');
});

// ============================================================
// Sincronización de proyectos (sin duplicados)
// ============================================================

function contextoDataService() {
    const fs = process.getBuiltinModule('fs');
    const path = process.getBuiltinModule('path');
    const vm = process.getBuiltinModule('vm');
    const almacen = new Map();
    const contexto = {
        console: { log() {}, warn() {}, error() {} },
        localStorage: {
            getItem: k => almacen.has(k) ? almacen.get(k) : null,
            setItem: (k, v) => almacen.set(k, String(v)),
            removeItem: k => almacen.delete(k)
        },
        setTimeout: () => 0
    };
    contexto.window = contexto;
    const ctx = vm.createContext(contexto);
    vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'js/services/DataService.js'), 'utf8'), ctx, { filename: 'DataService.js' });
    return { vm, ctx, almacen };
}

QUnit.test('deduplicarProyectos colapsa copias con ids distintos y conserva la más completa', assert => {
    const { vm, ctx } = contextoDataService();
    const r = JSON.parse(vm.runInContext(`(() => {
        const base = { nombre: 'Obra X', fechaInicio: '2026-01-01', precioVenta: 100, cliente: { nombre: 'ACME' } };
        const lista = [
            { ...base, id: 'a', entregables: [] },
            { ...base, id: 'b', entregables: [{}, {}, {}] },
            { nombre: 'Obra Y', id: 'c' }
        ];
        const dedup = DataService.deduplicarProyectos(lista);
        return JSON.stringify({
            total: dedup.length,
            ids: dedup.map(p => p.id),
            claveIgual: DataService._claveIdentidadProyecto({ ...base, id: 'x' }) === DataService._claveIdentidadProyecto(lista[0]),
            claveDistinta: DataService._claveIdentidadProyecto({ ...base, precioVenta: 200 }) !== DataService._claveIdentidadProyecto(lista[0])
        });
    })()`, ctx));
    assert.strictEqual(r.total, 2, 'colapsa las copias del mismo proyecto');
    assert.deepEqual(r.ids, ['b', 'c'], 'conserva la copia más completa');
    assert.true(r.claveIgual, 'la identidad ignora el id');
    assert.true(r.claveDistinta, 'un precio distinto es otro proyecto');
});

QUnit.test('syncAllProjects remapea al proyecto existente en vez de crear otro', assert => {
    const { vm, ctx } = contextoDataService();
    const promesa = vm.runInContext(`(async () => {
        const servidor = { nombre: 'Obra X', fechaInicio: '2026-01-01', precioVenta: 100, cliente: { nombre: 'ACME' } };
        let creados = 0;
        let actualizados = 0;
        DataService.getToken = () => 'token';
        DataService.listProjects = async () => ({ projects: [{ id: 'srv-1', name: 'Obra X', data: servidor }] });
        DataService.updateProject = async () => { actualizados++; throw new Error('404 Project not found'); };
        DataService.createProject = async () => { creados++; return { project: { id: 'nuevo' } }; };
        const local = { id: 'local-1', ...servidor };
        localStorage.setItem('pmi_proyectos', JSON.stringify([local]));
        return DataService.syncAllProjects([local]).then(results => JSON.stringify({
            creados, actualizados, idLocal: local.id,
            estado: results[0] && results[0].status,
            guardado: JSON.parse(localStorage.getItem('pmi_proyectos'))[0].id
        }));
    })()`, ctx);
    return Promise.resolve(promesa).then(texto => {
        const r = JSON.parse(texto);
        assert.strictEqual(r.creados, 0, 'no crea una fila nueva');
        assert.strictEqual(r.actualizados, 0, 'no sobrescribe la copia del servidor');
        assert.strictEqual(r.idLocal, 'srv-1', 'remapea el id local al del servidor');
        assert.strictEqual(r.estado, 'remapped');
        assert.strictEqual(r.guardado, 'srv-1', 'persiste el id remapeado');
    });
});

QUnit.test('el informe ejecutivo declara «Sin datos» en vez de ceros', assert => {
    const vacio = datosInformeEjecutivo({ nombre: 'Vacío', monedaBase: 'EUR', elementosGantt: [] });
    assert.strictEqual(vacio.evm.CPI, null, 'sin coste no hay CPI');
    assert.strictEqual(vacio.evm.EAC, null, 'sin CPI no hay pronóstico');
    assert.strictEqual(vacio.metadatos.fechaCorte.length, 10, 'fecha de corte YYYY-MM-DD');
    const filas = filasInformeEjecutivo(vacio);
    assert.strictEqual(filas.find(f => f[1] === 'CPI')[2], 'Sin datos');
    assert.strictEqual(filas.find(f => f[1] === 'EAC (pronóstico)')[2], 'Sin datos');
    assert.true(filas.some(f => f[0] === 'Metadatos' && f[1] === 'Fecha de corte'), 'metadatos en el informe');

    const conDatos = datosInformeEjecutivo({
        nombre: 'Con datos', monedaBase: 'EUR',
        riesgos: [{ nombre: 'R1', probabilidad: 5, impacto: 4, estado: 'abierto' }],
        cambios: [{ estado: 'Pendiente', descripcion: 'C1' }],
        lecciones: [{ titulo: 'L1' }]
    });
    assert.strictEqual(conDatos.resumen.riesgos.criticos, 1, 'riesgo 5×4 = crítico');
    assert.strictEqual(conDatos.resumen.cambios.pendientes, 1);
    assert.true(conDatos.leccionesLista.includes('L1'));
});

QUnit.module('Riesgos');

QUnit.test('los riesgos se validan igual al crear y al editar', assert => {
    assert.deepEqual(Object.keys(validarRiesgo({ nombre: '', probabilidad: 3, impacto: 3 })), ['riesgoNombre'], 'nombre obligatorio');
    assert.deepEqual(Object.keys(validarRiesgo({ nombre: 'R', probabilidad: 0, impacto: 7 })), ['riesgoProb', 'riesgoImp'], 'rangos 1-5');
    assert.deepEqual(validarRiesgo({ nombre: 'R', probabilidad: 3, impacto: 3, impactoMonetario: -1 }), { riesgoImpactoMonetario: 'El impacto no puede ser negativo' });
    assert.deepEqual(validarRiesgo({ nombre: 'R', probabilidad: 5, impacto: 5 }), {}, 'válido');
});

QUnit.module('Almacenamiento');

QUnit.test('el almacenamiento local deduplica por id, genera UUID y avisa de la cuota', assert => {
    const fs = process.getBuiltinModule('fs');
    const path = process.getBuiltinModule('path');
    const vm = process.getBuiltinModule('vm');
    const almacen = new Map();
    let avisos = 0;
    const contexto = {
        console: { log() {}, warn() {} },
        localStorage: {
            getItem: k => almacen.has(k) ? almacen.get(k) : null,
            setItem: (k, v) => {
                if (String(v).includes('DEMASIADO')) { const e = new Error('lleno'); e.name = 'QuotaExceededError'; throw e; }
                almacen.set(k, String(v));
            },
            removeItem: k => almacen.delete(k)
        },
        mostrarToast: () => { avisos++; },
        setTimeout: () => 0
    };
    contexto.window = contexto;
    const ctx = vm.createContext(contexto);
    vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'js/config.js'), 'utf8'), ctx, { filename: 'config.js' });
    const r = JSON.parse(vm.runInContext(`(() => {
        const lista = [
            { id: 1, nombre: 'A', entregables: [] },
            { id: 1, nombre: 'A', entregables: [{}, {}] },
            { id: 2, nombre: 'B' },
            { id: 2, nombre: 'B', elementosGantt: [1, 2, 3] }
        ];
        const norm = normalizarProyectos(lista);
        const uuid = generarUUID();
        const ok = guardarProyectosStorage(norm);
        const guardado = JSON.parse(localStorage.getItem('pmi_proyectos'));
        const cargado = cargarProyectosStorage();
        const sinEspacio = guardarProyectosStorage([{ id: 3, nombre: 'DEMASIADO' }]);
        return JSON.stringify({
            norm: norm.length, ids: norm.map(p => p.id),
            masCompleto: (norm.find(p => String(p.id) === '1') || {}).entregables.length,
            uuid,
            uuidValido: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uuid),
            ok, guardado: guardado.length, cargado: cargado.length, sinEspacio
        });
    })()`, ctx));
    assert.strictEqual(r.norm, 2, 'un proyecto por id');
    assert.deepEqual(r.ids, [1, 2]);
    assert.strictEqual(r.masCompleto, 2, 'conserva la copia más completa');
    assert.true(r.uuidValido, 'UUID v4 válido: ' + r.uuid);
    assert.true(r.ok, 'guarda correctamente');
    assert.strictEqual(r.guardado, 2);
    assert.strictEqual(r.cargado, 2);
    assert.false(r.sinEspacio, 'la cuota agotada no pasa en silencio');
    assert.strictEqual(avisos, 1, 'avisa al usuario');
});

QUnit.module('Monedas');

QUnit.test('sin tasa no se inventa ni se escribe en la configuración', assert => {
    aBase(100, 'XYZ', 'EUR');
    assert.true(tasasFaltantes().includes('XYZ'), 'registra la moneda sin tasa');
    aBase(100, 'USD', 'EUR');
    assert.false(tasasFaltantes().includes('USD'), 'una moneda con tasa no se registra');
});

QUnit.test('totalCompraMaterial suma cantidad, envío, seguro y aduana en moneda base', assert => {
    global.tiposCambio = { EUR: 1, USD: 2 };
    global.proyecto = { monedaBase: 'EUR' };
    const total = totalCompraMaterial({
        cantidad: 2, costeUnitario: 100, moneda: 'USD',
        costeEnvio: 40, monedaEnvio: 'USD',
        seguroPorcentaje: 10, gastosAduana: 10, monedaAduana: 'EUR'
    });
    // 2 × 50 € + envío 20 € + seguro 10 % de 100 € + aduana 10 € = 140 €
    assert.strictEqual(total, 140);
    assert.strictEqual(totalCompraMaterial(null), 0);
    delete global.proyecto;
    delete global.tiposCambio;
});

QUnit.module('Informe financiero');

QUnit.test('los hitos de cobro del informe se ordenan por mes', assert => {
    const fs = process.getBuiltinModule('fs');
    const path = process.getBuiltinModule('path');
    const vm = process.getBuiltinModule('vm');
    const contexto = {
        console: { log() {}, warn() {}, error() {} },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        formatearMoneda: (v, m) => `${v} ${m || ''}`,
        convertirEntreMonedas: v => v,
        proyecto: {
            monedaBase: 'EUR', monedaVenta: 'EUR', precioVenta: 100000,
            hitosFinancieros: [
                { nombre: 'Entrega', mes: 12, porcentaje: 70, metodoPago: 'lc' },
                { nombre: 'Anticipo', mes: 1, porcentaje: 30 }
            ]
        }
    };
    contexto.window = contexto;
    const ctx = vm.createContext(contexto);
    vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'js/panels/venta-cashflow.js'), 'utf8'), ctx, { filename: 'venta-cashflow.js' });
    const hitos = JSON.parse(vm.runInContext('JSON.stringify(_hitosCobroInforme())', ctx));
    assert.strictEqual(hitos[0].nombre, 'Anticipo', 'primero el mes 1');
    assert.strictEqual(hitos[1].metodo, 'Carta de crédito');
    assert.strictEqual(vm.runInContext('_fechaInforme("")', ctx), 'No registrada');
});

QUnit.test('el registro de informes asigna códigos correlativos por año', assert => {
    const fs = process.getBuiltinModule('fs');
    const path = process.getBuiltinModule('path');
    const vm = process.getBuiltinModule('vm');
    const contexto = {
        console: { log() {}, warn() {}, error() {} },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        formatearMoneda: (v, m) => `${v} ${m || ''}`,
        convertirEntreMonedas: v => v,
        proyecto: { id: 'p1', monedaBase: 'EUR', monedaVenta: 'EUR', precioVenta: 100, hitosFinancieros: [] }
    };
    contexto.window = contexto;
    const ctx = vm.createContext(contexto);
    vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'js/panels/venta-cashflow.js'), 'utf8'), ctx, { filename: 'venta-cashflow.js' });
    const r = JSON.parse(vm.runInContext(`(() => {
        const a = _registrarInformeFinanciero({ fechaInforme: '2026-12-24', destinatario: 'X' });
        const b = _registrarInformeFinanciero({ fechaInforme: '2026-12-24', destinatario: 'Y' });
        const c = _registrarInformeFinanciero({ fechaInforme: '2027-01-05', destinatario: 'Z' });
        return JSON.stringify({
            codigos: [a.codigo, b.codigo, c.codigo],
            total: _informesFinancieros().length,
            guardado: proyecto.informesFinancieros[1].datos.total === undefined
        });
    })()`, ctx));
    assert.deepEqual(r.codigos, ['INF-2026-001', 'INF-2026-002', 'INF-2027-001']);
    assert.strictEqual(r.total, 3, 'los tres quedan registrados en el proyecto');
});

QUnit.test('el informe financiero aplica el modelo elegido (Standard por defecto)', assert => {
    const fs = process.getBuiltinModule('fs');
    const path = process.getBuiltinModule('path');
    const vm = process.getBuiltinModule('vm');
    const contexto = {
        console: { log() {}, warn() {}, error() {} },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        formatearMoneda: (v, m) => `${v} ${m || ''}`,
        convertirEntreMonedas: v => v,
        proyecto: { id: 'p1', monedaBase: 'EUR', hitosFinancieros: [] }
    };
    contexto.window = contexto;
    const ctx = vm.createContext(contexto);
    vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'js/panels/venta-cashflow.js'), 'utf8'), ctx, { filename: 'venta-cashflow.js' });
    const base = { nombreProyecto: 'P', totales: {}, filas: [], hitosCobro: [] };
    const premium = vm.runInContext(`_htmlInformeFinanciero(${JSON.stringify({ ...base, modelo: 'premium' })})`, ctx);
    const elegante = vm.runInContext(`_htmlInformeFinanciero(${JSON.stringify({ ...base, modelo: 'elegante' })})`, ctx);
    const porDefecto = vm.runInContext(`_htmlInformeFinanciero(${JSON.stringify(base)})`, ctx);
    assert.true(premium.includes('modelo-premium'), 'Premium usa su plantilla');
    assert.true(elegante.includes('modelo-elegante'), 'Elegante usa su plantilla');
    assert.true(porDefecto.includes('modelo-standard'), 'sin modelo explícito es Standard');
    assert.true(premium.includes('Histórico de revisiones'), 'histórico de revisiones tras la portada');
    assert.true(premium.includes('Documento confidencial'), 'aviso de confidencialidad');
    assert.true(premium.includes('Control de firmas'), 'control de firmas');
    assert.true(premium.includes('id="indice"'), 'índice del informe');
    assert.true(premium.includes('class="indice-pagina"'), 'el índice muestra la página de cada apartado');
    assert.true(premium.includes('>3<'), 'el resumen empieza en la página 3 (tras el índice)');
    assert.true(premium.includes('1. Resumen financiero'), 'el primer apartado del índice es el resumen');
    assert.false(premium.includes('>1. Histórico de revisiones<'), 'el histórico no va al índice');
    assert.false(premium.includes('>2. Control de firmas<'), 'las firmas no van al índice');
    assert.true(premium.includes('#indice { page-break-before: always; }'), 'el índice empieza en página nueva');
    assert.true(premium.includes('.indice { page-break-after: always; }'), 'salto de página tras el índice');
    assert.true(premium.includes('@bottom-center'), 'fecha del documento en el pie centrado');
    assert.true(premium.includes('@bottom-right'), 'número de página a la derecha');
    assert.true(premium.includes('@page :first'), 'la portada no lleva número de página');
});
