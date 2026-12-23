const CACHE = 'pmi-mind-v74';
const PRECACHE_URLS = [
    // BEGIN GENERATED PRECACHE
    '/',
    '/assets/icon-192-COQgdxum.png',
    '/assets/manifest-BAKpTY4j.json',
    '/assets/proyecto-NRwwUTEt.css',
    '/assets/tokens-DV33kgmC.css',
    '/assets/WIP_LOGO-DFlZgxkJ.png',
    '/auth.js?v=20261222d',
    '/dashboard.html',
    '/design-system/tokens.css?v=20261121l',
    '/favicon.svg',
    '/fonts/InterVariable.woff2',
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/index.html',
    '/js/config-global.js?v=20261121l',
    '/js/config.js?v=20261121l',
    '/js/core/agentes.js?v=20261221a',
    '/js/core/alertas.js?v=20261121l',
    '/js/core/audit.js?v=20261121l',
    '/js/core/calidad.js?v=20261121l',
    '/js/core/collections.js?v=20261121l',
    '/js/core/contrato-ia.js?v=20261219d',
    '/js/core/csv.js?v=20261121l',
    '/js/core/dates.js?v=20261121l',
    '/js/core/evm.js?v=20261223a',
    '/js/core/finance.js?v=20261121l',
    '/js/core/keyboard-a11y.js?v=20261121l',
    '/js/core/linea-base.js?v=20261121l',
    '/js/core/modal-a11y.js?v=20261121l',
    '/js/core/nivelacion.js?v=20261121l',
    '/js/core/permisos.js?v=20261121l',
    '/js/core/portafolio.js?v=20261223a',
    '/js/core/raci.js?v=20261121l',
    '/js/core/ui.js?v=20261121l',
    '/js/core/wbs.js?v=20261121l',
    '/js/core/whatif.js?v=20261121l',
    '/js/i18n.js?v=20261219d',
    '/js/motion.js?v=20261121l',
    '/js/panels/acta-roles.js?v=20261121l',
    '/js/panels/agenda.js?v=20261121l',
    '/js/panels/beneficios-cambios-lecciones.js?v=20261121l',
    '/js/panels/carga-trabajo.js?v=20261121l',
    '/js/panels/cierre.js?v=20261221a',
    '/js/panels/cierre.js?v=20261223b',
    '/js/panels/compartir.js?v=20261121l',
    '/js/panels/comunicaciones.js?v=20261121l',
    '/js/panels/edt-panel.js?v=20261121l',
    '/js/panels/entregables.js?v=20261222e',
    '/js/panels/equipo-servicios.js?v=20261121l',
    '/js/panels/financiero-monedas.js?v=20261121l',
    '/js/panels/gantt.js?v=20261223a',
    '/js/panels/garantia-viajes-avales.js?v=20261121l',
    '/js/panels/grafico-monedas.js?v=20261121l',
    '/js/panels/ia-analisis.js?v=20261121l',
    '/js/panels/import-export.js?v=20261121l',
    '/js/panels/importar-contrato-ia.js?v=20261219d',
    '/js/panels/informe-ejecutivo.js?v=20261223c',
    '/js/panels/logistica-3d.js?v=20261121l',
    '/js/panels/manual.js?v=20261121l',
    '/js/panels/materiales.js?v=20261121l',
    '/js/panels/montecarlo.js?v=20261121l',
    '/js/panels/navegacion-auth.js?v=20261222d',
    '/js/panels/organigrama.js?v=20261121l',
    '/js/panels/panel-agentes.js?v=20261121l',
    '/js/panels/panel-calidad.js?v=20261121l',
    '/js/panels/panel-informe.js?v=20261221a',
    '/js/panels/panel-salud.js?v=20261223a',
    '/js/panels/requisitos.js?v=20261221b',
    '/js/panels/resumen-procesos.js?v=20261121l',
    '/js/panels/riesgos.js?v=20261121l',
    '/js/panels/scrum.js?v=20261121l',
    '/js/panels/stakeholders.js?v=20261121l',
    '/js/panels/venta-cashflow.js?v=20261121l',
    '/js/services/DataService.js?v=20261222f',
    '/js/services/LocalAIService.js?v=20261121l',
    '/js/services/supabaseClient.bundle.js',
    '/js/utils.js?v=20261121l',
    '/js/vendor/chart-fallback.js?v=20261121l',
    '/js/vendor/chart.umd.min.js?v=20261121l',
    '/js/vendor/email.min.js?v=20261121l',
    '/js/vendor/feather.min.js?v=20261121l',
    '/js/vendor/html2canvas.min.js?v=20261121l',
    '/js/vendor/pbkdf2.js?v=20261121l',
    '/js/vendor/pdfjs/pdf.min.js?v=20261121l',
    '/js/vendor/three/DragControls.js?v=20261121l',
    '/js/vendor/three/OrbitControls.js?v=20261121l',
    '/js/vendor/three/three.min.js?v=20261121l',
    '/LogosWIP/WIP_LOGO_BLACK.png',
    '/LogosWIP/WIP_LOGO.png',
    '/manifest.json',
    '/proyecto.html',
    '/styles.css?v=20261222f',
    // END GENERATED PRECACHE
];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(async cache => {
        // Un recurso ausente no debe impedir instalar todo el service worker.
        const resultados = await Promise.allSettled(PRECACHE_URLS.map(url => cache.add(url)));
        const fallidos = resultados
            .map((resultado, indice) => resultado.status === 'rejected' ? PRECACHE_URLS[indice] : null)
            .filter(Boolean);
        if (fallidos.length) console.warn('[SW] recursos no precacheados:', fallidos);
    }));
    self.skipWaiting();
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys().then(keys => Promise.all(
            keys.filter(k => k !== CACHE).map(k => caches.delete(k))
        ))
    );
    self.clients.claim();
});

self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;
    const url = new URL(e.request.url);
    if (url.origin !== self.location.origin) return;
    e.respondWith(
        fetch(e.request).then(res => {
            if (res && res.ok) {
                const clone = res.clone();
                caches.open(CACHE).then(cache => cache.put(e.request, clone));
            }
            return res;
        }).catch(async () => {
            // Vite añade cabeceras Vary a los assets: la coincidencia estricta
            // falla sin red aunque el recurso esté en el precache.
            const opciones = { ignoreVary: true, ignoreSearch: true };
            const local = await caches.match(e.request, opciones);
            if (local) return local;
            for (const nombre of await caches.keys()) {
                const cache = await caches.open(nombre);
                const alternativa = await cache.match(e.request, opciones);
                if (alternativa) return alternativa;
            }
            return Response.error();
        })
    );
});
