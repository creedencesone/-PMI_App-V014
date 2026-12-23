// ============================================
// CONFIGURACIÓN GLOBAL
// ============================================

// Monedas soportadas (internacional)
const MONEDAS = {
    // Europa
    EUR: { nombre: "Euro", simbolo: "€", pais: "Eurozona" },
    GBP: { nombre: "Libra Esterlina", simbolo: "£", pais: "Reino Unido" },
    CHF: { nombre: "Franco Suizo", simbolo: "₣", pais: "Suiza" },
    // América
    USD: { nombre: "Dólar USA", simbolo: "$", pais: "Estados Unidos" },
    BRL: { nombre: "Real Brasileño", simbolo: "R$", pais: "Brasil" },
    MXN: { nombre: "Peso Mexicano", simbolo: "Mex$", pais: "México" },
    COP: { nombre: "Peso Colombiano", simbolo: "COL$", pais: "Colombia" },
    ARS: { nombre: "Peso Argentino", simbolo: "ARS$", pais: "Argentina" },
    CLP: { nombre: "Peso Chileno", simbolo: "CLP$", pais: "Chile" },
    PEN: { nombre: "Sol Peruano", simbolo: "S/", pais: "Perú" },
    BOB: { nombre: "Boliviano", simbolo: "Bs", pais: "Bolivia" },
    UYU: { nombre: "Peso Uruguayo", simbolo: "$U", pais: "Uruguay" },
    PYG: { nombre: "Guaraní", simbolo: "₲", pais: "Paraguay" },
    // África
    DZD: { nombre: "Dinar Argelino", simbolo: "دج", pais: "Argelia" },
    CDF: { nombre: "Franco Congoleño", simbolo: "FC", pais: "R.D. Congo" },
    MZN: { nombre: "Metical", simbolo: "MT", pais: "Mozambique" },
    ZAR: { nombre: "Rand Sudafricano", simbolo: "R", pais: "Sudáfrica" },
    NGN: { nombre: "Naira", simbolo: "₦", pais: "Nigeria" },
    KES: { nombre: "Chelín Keniata", simbolo: "KSh", pais: "Kenia" },
    EGP: { nombre: "Libra Egipcia", simbolo: "E£", pais: "Egipto" },
    MAD: { nombre: "Dirham Marroquí", simbolo: "د.م.", pais: "Marruecos" },
    GHS: { nombre: "Cedi Ghanés", simbolo: "GH₵", pais: "Ghana" },
    TND: { nombre: "Dinar Tunecino", simbolo: "د.ت", pais: "Túnez" },
    ETB: { nombre: "Birr Etíope", simbolo: "Br", pais: "Etiopía" },
    TZS: { nombre: "Chelín Tanzano", simbolo: "TSh", pais: "Tanzania" },
    UGX: { nombre: "Chelín Ugandés", simbolo: "USh", pais: "Uganda" },
    RWF: { nombre: "Franco Ruandés", simbolo: "FRw", pais: "Ruanda" },
    AOA: { nombre: "Kwanza Angoleño", simbolo: "Kz", pais: "Angola" },
    XOF: { nombre: "Franco CFA (BCEAO)", simbolo: "CFA", pais: "África Occidental" },
    XAF: { nombre: "Franco CFA (BEAC)", simbolo: "FCFA", pais: "África Central" },
    ZMW: { nombre: "Kwacha Zambiano", simbolo: "ZK", pais: "Zambia" },
    BWP: { nombre: "Pula Botsuana", simbolo: "P", pais: "Botsuana" },
    MUR: { nombre: "Rupia Mauriciana", simbolo: "₨", pais: "Mauricio" },
    // Asia
    JPY: { nombre: "Yen Japonés", simbolo: "¥", pais: "Japón" }
};

// Tipos de cambio base (1 EUR = X)
const TIPOS_CAMBIO_BASE = {
    EUR: 1.0000, USD: 1.1603, GBP: 0.8580, JPY: 178.4820, CHF: 0.9465,
    BRL: 5.9218, MXN: 19.6830, COP: 3608.9243, ARS: 1751.9618, CLP: 1089.0409,
    PEN: 3.9008, BOB: 14.6552, UYU: 46.8129, PYG: 6862.2429,
    DZD: 154.7319, CDF: 2683.3008, MZN: 74.3037, ZAR: 18.7189, NGN: 1582.1055,
    KES: 150.4795, EGP: 59.5726, MAD: 10.9132,
    GHS: 13.2637, TND: 3.3782, ETB: 188.6609, TZS: 3069.14, UGX: 4362.6583,
    RWF: 1714.9784, AOA: 1104.1025, XOF: 655.957, XAF: 655.957, ZMW: 22.2952,
    BWP: 16.3762, MUR: 54.3755
};

// Incoterms 2024
const INCOTERMS = [
    { codigo: "EXW", nombre: "Ex Works", descripcion: "En fábrica del vendedor" },
    { codigo: "FCA", nombre: "Free Carrier", descripcion: "En el transportista" },
    { codigo: "FAS", nombre: "Free Alongside Ship", descripcion: "Al costado del barco" },
    { codigo: "FOB", nombre: "Free On Board", descripcion: "A bordo del barco" },
    { codigo: "CFR", nombre: "Cost and Freight", descripcion: "Coste y flete" },
    { codigo: "CIF", nombre: "Cost Insurance Freight", descripcion: "Coste seguro y flete" },
    { codigo: "CPT", nombre: "Carriage Paid To", descripcion: "Transporte pagado hasta" },
    { codigo: "CIP", nombre: "Carriage Insurance Paid", descripcion: "Transporte y seguro pagado" },
    { codigo: "DAP", nombre: "Delivered at Place", descripcion: "Entregado en lugar" },
    { codigo: "DPU", nombre: "Delivered at Place Unloaded", descripcion: "Entregado y descargado" },
    { codigo: "DDP", nombre: "Delivered Duty Paid", descripcion: "Entregado derechos pagados" }
];

// Procesos PMBOK (40 procesos, 7 dominios)
const PROCESOS_PMBOK = [
    // Inicio
    {id:1, grupo:"Inicio", dominio:"Dirección", codigo:"A.1", nombre:"Inicio del proyecto (Acta)", completado:false},
    {id:2, grupo:"Inicio", dominio:"Interesados", codigo:"E.1", nombre:"Interesados del Proyecto", completado:false},
    // Planificación
    {id:3, grupo:"Planificación", dominio:"Dirección", codigo:"A.2", nombre:"Integrar y alinear los planes del proyecto", completado:false},
    {id:4, grupo:"Planificación", dominio:"Dirección", codigo:"A.3", nombre:"Definir estrategia de suministros", completado:false},
    {id:5, grupo:"Planificación", dominio:"Alcance", codigo:"B.1", nombre:"Definir la gestión del alcance", completado:false},
    {id:6, grupo:"Planificación", dominio:"Alcance", codigo:"B.2", nombre:"Recopilar y analizar requisitos", completado:false},
    {id:7, grupo:"Planificación", dominio:"Alcance", codigo:"B.3", nombre:"Definir el alcance", completado:false},
    {id:8, grupo:"Planificación", dominio:"Alcance", codigo:"B.4", nombre:"Desarrollar la estructura del alcance", completado:false},
    {id:9, grupo:"Planificación", dominio:"Cronograma", codigo:"C.1", nombre:"Planificar la gestión del cronograma", completado:false},
    {id:10, grupo:"Planificación", dominio:"Cronograma", codigo:"C.2", nombre:"Desarrollar el cronograma", completado:false},
    {id:11, grupo:"Planificación", dominio:"Finanzas", codigo:"D.1", nombre:"Planificar la gestión financiera", completado:false},
    {id:12, grupo:"Planificación", dominio:"Finanzas", codigo:"D.2", nombre:"Estimar los costes", completado:false},
    {id:13, grupo:"Planificación", dominio:"Finanzas", codigo:"D.3", nombre:"Desarrollar el presupuesto", completado:false},
    {id:14, grupo:"Planificación", dominio:"Interesados", codigo:"E.2", nombre:"Planificar la participación de los interesados", completado:false},
    {id:15, grupo:"Planificación", dominio:"Interesados", codigo:"E.3", nombre:"Planificar la gestión de las comunicaciones", completado:false},
    {id:16, grupo:"Planificación", dominio:"Recursos", codigo:"F.1", nombre:"Planificar la gestión de los recursos", completado:false},
    {id:17, grupo:"Planificación", dominio:"Recursos", codigo:"F.2", nombre:"Estimar los recursos", completado:false},
    {id:18, grupo:"Planificación", dominio:"Riesgos", codigo:"G.1", nombre:"Planificar la gestión de riesgos", completado:false},
    {id:19, grupo:"Planificación", dominio:"Riesgos", codigo:"G.2", nombre:"Identificar los riesgos", completado:false},
    {id:20, grupo:"Planificación", dominio:"Riesgos", codigo:"G.3", nombre:"Realizar el análisis de riesgos", completado:false},
    {id:21, grupo:"Planificación", dominio:"Riesgos", codigo:"G.4", nombre:"Planificar las respuestas a los riesgos", completado:false},
    // Ejecución
    {id:22, grupo:"Ejecución", dominio:"Dirección", codigo:"A.4", nombre:"Gestionar la ejecución del proyecto", completado:false},
    {id:23, grupo:"Ejecución", dominio:"Dirección", codigo:"A.5", nombre:"Gestionar el aseguramiento de la calidad", completado:false},
    {id:24, grupo:"Ejecución", dominio:"Dirección", codigo:"A.6", nombre:"Gestionar el conocimiento del proyecto", completado:false},
    {id:25, grupo:"Ejecución", dominio:"Interesados", codigo:"E.4", nombre:"Gestionar la participación de los interesados", completado:false},
    {id:26, grupo:"Ejecución", dominio:"Interesados", codigo:"E.5", nombre:"Gestionar las comunicaciones", completado:false},
    {id:27, grupo:"Ejecución", dominio:"Recursos", codigo:"F.3", nombre:"Adquirir los recursos", completado:false},
    {id:28, grupo:"Ejecución", dominio:"Recursos", codigo:"F.4", nombre:"Liderar el equipo", completado:false},
    {id:29, grupo:"Ejecución", dominio:"Riesgos", codigo:"G.5", nombre:"Implementar las respuestas a los riesgos", completado:false},
    // Monitoreo y Control
    {id:30, grupo:"Monitoreo y Control", dominio:"Dirección", codigo:"A.7", nombre:"Seguimiento y control del desarrollo del proyecto", completado:false},
    {id:31, grupo:"Monitoreo y Control", dominio:"Dirección", codigo:"A.8", nombre:"Evaluar e implementar cambios", completado:false},
    {id:32, grupo:"Monitoreo y Control", dominio:"Alcance", codigo:"B.5", nombre:"Seguimiento y Control del alcance", completado:false},
    {id:33, grupo:"Monitoreo y Control", dominio:"Alcance", codigo:"B.6", nombre:"Validar el alcance", completado:false},
    {id:34, grupo:"Monitoreo y Control", dominio:"Cronograma", codigo:"C.3", nombre:"Seguimiento y Control del cronograma", completado:false},
    {id:35, grupo:"Monitoreo y Control", dominio:"Finanzas", codigo:"D.4", nombre:"Seguimiento y Control de las finanzas", completado:false},
    {id:36, grupo:"Monitoreo y Control", dominio:"Interesados", codigo:"E.6", nombre:"Seguimiento de la participación de los interesados", completado:false},
    {id:37, grupo:"Monitoreo y Control", dominio:"Interesados", codigo:"E.7", nombre:"Seguimiento de las comunicaciones", completado:false},
    {id:38, grupo:"Monitoreo y Control", dominio:"Recursos", codigo:"F.5", nombre:"Seguimiento y Control de la asignación de recursos", completado:false},
    {id:39, grupo:"Monitoreo y Control", dominio:"Riesgos", codigo:"G.6", nombre:"Seguimiento de los riesgos", completado:false},
    // Cierre
    {id:40, grupo:"Cierre", dominio:"Dirección", codigo:"A.9", nombre:"Cierre de proyecto", completado:false}
];

const PROCESOS_RESUMIDOS = PROCESOS_PMBOK;

const FASE_COLORS = {
    "Inicio": "#E54D42",
    "Planificación": "#F59E0B",
    "Ejecución": "#EAB308",
    "Monitoreo y Control": "#10B981",
    "Cierre": "#065F46"
};

// ============================================
// ALMACENAMIENTO UNIFICADO
// ============================================

const STORAGE_PROYECTOS_KEY = 'pmi_proyectos';
const STORAGE_OLD_KEYS = ['pmi_proyectos_v11', 'pmi_proyectos_v6'];
const STORAGE_BACKUP_KEYS = ['pmi_proyectos_bkp1', 'pmi_proyectos_bkp2'];
const STORAGE_RECOVERY_KEY = 'pmi_recovery';

/**
 * Un proyecto por id: si la lista trae copias del mismo id se conserva la más
 * completa (nunca se renombran ids en silencio).
 */
function normalizarProyectos(proyectos) {
    if (!Array.isArray(proyectos)) return [];
    const riqueza = p => (typeof DataService !== 'undefined' && typeof DataService.puntuacionProyecto === 'function')
        ? DataService.puntuacionProyecto(p)
        : JSON.stringify(p || {}).length;
    const mejores = new Map();
    proyectos.forEach(p => {
        if (!p || p.id == null) return;
        const clave = String(p.id);
        const anterior = mejores.get(clave);
        if (!anterior || riqueza(p) > riqueza(anterior)) mejores.set(clave, p);
    });
    return [...mejores.values()];
}

/** true si el error es de cuota de almacenamiento agotada. */
function _esErrorCuota(e) {
    return !!e && (e.name === 'QuotaExceededError' || e.code === 22 || e.code === 1014 || e.name === 'NS_ERROR_DOM_QUOTA_REACHED');
}

/** Avisa de la falta de espacio y ofrece exportar antes de perder datos. */
function _avisarCuota() {
    console.warn('[Storage] Sin espacio en localStorage');
    if (typeof mostrarToast === 'function') mostrarToast('Sin espacio en el navegador: exporta un backup y libera datos', 'error');
    if (typeof exportarBackupProyecto === 'function') { try { exportarBackupProyecto(); } catch { /* sin proyecto */ } }
}

/** UUID v4 para entidades nuevas (ids únicos y estables). */
function generarUUID() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        try { return crypto.randomUUID(); } catch { /* contexto no seguro */ }
    }
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') crypto.getRandomValues(bytes);
    else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

function _cargarProyectosStorageCrudo() {
    let data;
    data = localStorage.getItem(STORAGE_PROYECTOS_KEY);
    if (data) {
        try { return JSON.parse(data); } catch {}
    }
    for (const bkpKey of STORAGE_BACKUP_KEYS) {
        data = localStorage.getItem(bkpKey);
        if (data) {
            try {
                const proyectos = JSON.parse(data);
                localStorage.setItem(STORAGE_PROYECTOS_KEY, data);
                return proyectos;
            } catch { continue; }
        }
    }
    data = localStorage.getItem(STORAGE_RECOVERY_KEY);
    if (data) {
        try {
            const recovery = JSON.parse(data);
            if (recovery.data && Array.isArray(recovery.data)) {
                const json = JSON.stringify(recovery.data);
                localStorage.setItem(STORAGE_PROYECTOS_KEY, json);
                return recovery.data;
            }
        } catch {}
    }
    for (const oldKey of STORAGE_OLD_KEYS) {
        data = localStorage.getItem(oldKey);
        if (data) {
            try {
                const proyectos = JSON.parse(data);
                localStorage.setItem(STORAGE_PROYECTOS_KEY, data);
                localStorage.removeItem(oldKey);
                return proyectos;
            } catch { continue; }
        }
    }
    return [];
}

function cargarProyectosStorage() {
    const proyectos = normalizarProyectos(_cargarProyectosStorageCrudo());
    // Con la copia principal sana, las copias completas antiguas solo ocupan cuota.
    if (proyectos.length) STORAGE_BACKUP_KEYS.forEach(k => { try { localStorage.removeItem(k); } catch { /* noop */ } });
    return proyectos;
}

function guardarProyectosStorage(proyectos) {
    const lista = normalizarProyectos(proyectos);
    const json = JSON.stringify(lista);
    const previo = localStorage.getItem(STORAGE_PROYECTOS_KEY);
    try {
        localStorage.setItem(STORAGE_PROYECTOS_KEY, json);
    } catch (e) {
        if (!_esErrorCuota(e)) throw e;
        // Sin espacio: se liberan copias antiguas y se reintenta.
        [...STORAGE_BACKUP_KEYS, STORAGE_RECOVERY_KEY].forEach(k => { try { localStorage.removeItem(k); } catch { /* noop */ } });
        try {
            localStorage.setItem(STORAGE_PROYECTOS_KEY, json);
        } catch (e2) {
            _avisarCuota();
            return false;
        }
    }
    // Un único backup rotativo con la versión ANTERIOR (no se triplica el tamaño).
    STORAGE_BACKUP_KEYS.forEach(k => { try { localStorage.removeItem(k); } catch { /* noop */ } });
    if (previo && previo !== json) {
        try {
            localStorage.setItem(STORAGE_RECOVERY_KEY, JSON.stringify({ timestamp: Date.now(), data: JSON.parse(previo) }));
        } catch { /* copia opcional */ }
    }
    return true;
}



function seedProyectosDemo() {
    const demos = [
        {
            id: Date.now() + 1,
            nombre: 'Proyecto Demo - ERP Cloud',
            descripcion: 'Implementación de ERP en la nube para empresa retail con módulos de finanzas, inventario y CRM.',
            fechaInicio: new Date().toISOString().split('T')[0],
            fechaFinPlan: new Date(Date.now() + 180*86400000).toISOString().split('T')[0],
            monedaBase: 'EUR',
            pais: 'España',
            metodologia: { tipo: 'mixto' },
            precioVenta: 450000,
            estado: 'activo',
            elementosGantt: [
                { id: 1, nombre: 'Análisis de requisitos', inicio: new Date().toISOString().split('T')[0], fin: new Date(Date.now() + 30*86400000).toISOString().split('T')[0], progreso: 100, tipo: 'tarea', responsable: 'PM', estado: 'completada' },
                { id: 2, nombre: 'MVP Funcional', inicio: new Date(Date.now() + 15*86400000).toISOString().split('T')[0], fin: new Date(Date.now() + 75*86400000).toISOString().split('T')[0], progreso: 60, tipo: 'hito', responsable: 'Tech Lead', estado: 'en_curso' },
                { id: 3, nombre: 'Manual de usuario', inicio: new Date(Date.now() + 60*86400000).toISOString().split('T')[0], fin: new Date(Date.now() + 120*86400000).toISOString().split('T')[0], progreso: 20, tipo: 'entregable', responsable: 'Documentación', estado: 'en_curso' }
            ],
            hitosFinancieros: [
                { id: 1, nombre: 'Anticipo 30%', mes: 1, porcentaje: 30, moneda: 'EUR', importeFijo: 135000, metodoPago: 'transferencia' },
                { id: 2, nombre: 'Hito intermedio 40%', mes: 4, porcentaje: 40, moneda: 'EUR', importeFijo: 180000, metodoPago: 'transferencia' },
                { id: 3, nombre: 'Entrega final 30%', mes: 7, porcentaje: 30, moneda: 'EUR', importeFijo: 135000, metodoPago: 'transferencia' }
            ],
            equipo: [
                { id: 1, nombre: 'Project Manager', costeHora: 50, horasMes: 160, tipo: 'interno' },
                { id: 2, nombre: 'Desarrollador Senior', costeHora: 40, horasMes: 160, tipo: 'interno' },
                { id: 3, nombre: 'Consultor Funcional', costeHora: 45, horasMes: 120, tipo: 'externo' }
            ],
            riesgos: [
                { id: 1, nombre: 'Retraso en entregas', probabilidad: 3, impacto: 4, categoria: 'cronograma', estado: 'activo', planRespuesta: 'Asignar recursos extra' },
                { id: 2, nombre: 'Cambio de requisitos', probabilidad: 4, impacto: 3, categoria: 'alcance', estado: 'activo', planRespuesta: 'Proceso formal de cambios' }
            ],
            stakeholders: [
                { id: 1, nombre: 'Director General', poder: 5, interes: 5, rol: 'sponsor' },
                { id: 2, nombre: 'Director TI', poder: 4, interes: 5, rol: 'key_user' }
            ]
        },
        {
            id: Date.now() + 2,
            nombre: 'Proyecto Demo - App Móvil',
            descripcion: 'Aplicación móvil cross-platform para banca digital con autenticación biométrica.',
            fechaInicio: new Date().toISOString().split('T')[0],
            fechaFinPlan: new Date(Date.now() + 120*86400000).toISOString().split('T')[0],
            monedaBase: 'USD',
            pais: 'Estados Unidos',
            metodologia: { tipo: 'agile' },
            precioVenta: 280000,
            estado: 'activo',
            elementosGantt: [
                { id: 1, nombre: 'Sprint 1 - Auth', inicio: new Date().toISOString().split('T')[0], fin: new Date(Date.now() + 14*86400000).toISOString().split('T')[0], progreso: 100, tipo: 'tarea', estado: 'completada' },
                { id: 2, nombre: 'Sprint 2 - Dashboard', inicio: new Date(Date.now() + 14*86400000).toISOString().split('T')[0], fin: new Date(Date.now() + 28*86400000).toISOString().split('T')[0], progreso: 70, tipo: 'tarea', estado: 'en_curso' }
            ],
            hitosFinancieros: [
                { id: 1, nombre: 'Anticipo 50%', mes: 1, porcentaje: 50, moneda: 'USD', importeFijo: 140000, metodoPago: 'transferencia' },
                { id: 2, nombre: 'Entrega 50%', mes: 5, porcentaje: 50, moneda: 'USD', importeFijo: 140000, metodoPago: 'transferencia' }
            ],
            equipo: [
                { id: 1, nombre: 'Scrum Master', costeHora: 55, horasMes: 160, tipo: 'interno' },
                { id: 2, nombre: 'Desarrollador Mobile', costeHora: 45, horasMes: 160, tipo: 'interno' },
                { id: 3, nombre: 'Diseñador UX', costeHora: 35, horasMes: 80, tipo: 'externo' }
            ],
            riesgos: [
                { id: 1, nombre: 'Fragilidad en API', probabilidad: 3, impacto: 3, categoria: 'tecnico', estado: 'activo' }
            ],
            stakeholders: [
                { id: 1, nombre: 'CTO', poder: 5, interes: 4, rol: 'sponsor' },
                { id: 2, nombre: 'Product Owner', poder: 4, interes: 5, rol: 'key_user' }
            ]
        }
    ];
    return demos;
}

// Función para obtener símbolo de moneda
function getMonedaSimbolo(moneda) {
    return MONEDAS[moneda]?.simbolo || moneda;
}

// Función para formatear moneda
function formatearMoneda(valor, monedaBase) {
    let simbolo = getMonedaSimbolo(monedaBase);
    return valor.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " " + simbolo;
}