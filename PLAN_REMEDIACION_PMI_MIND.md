# Plan de remediación PMI Mind (P0/P1/P2)

**Fecha:** 23/12/2026 · **Alcance:** F-01…F-18 (auditoría funcional) · **Estado:** P0 en ejecución
**Criterio:** no se avanza de fase sin validar la anterior (tests unitarios + QA de regresión + evidencia).

---

## 1. Plan priorizado

### P0 — Bloqueantes (0–30 días)

| # | Hallazgo | Trabajo | Est. | Depende de | Riesgo principal |
|---|---|---|---|---|---|
| 1 | F-02 / F-03 | Semántica de datos ausentes (EVM, salud, satisfacción, huella) y progreso sin hitos futuros | 4–5 d | — | Consumidores que asumen números (dashboard, informe, cierre) |
| 2 | F-06 | Hito completado solo con fecha real/evidencia y fecha prevista alcanzada | 1–2 d | F-03 | Datos históricos con hitos al 100 % sin fecha real |
| 3 | F-04 | Checklist de cierre con «Sin datos/No aplica», atestación y traza de cierre/reapertura | 3–4 d | F-02 | Bloquear el cierre de proyectos ya cerrados |
| 4 | F-05 | Pronóstico: sin BAC o sin AC/EV no hay probabilidad de éxito | 1–2 d | F-02 | Informe vacío en proyectos sin costes |
| 5 | F-07 | Separar backup (JSON, aviso y restauración) de informe (PDF/Excel/CSV con metadatos) | 2–3 d | F-05 | Confundir formatos; nombres de archivo |
| 6 | F-12 / F-14 | Validación común crear/editar y modales in-app en lugar de `confirm()` | 3–5 d | — | Muchos puntos de llamada a `confirm()` |
| 7 | F-01 | Navegación por fases con vistas propias (o menú de módulos) y deep links | 5–8 d | — | Reorganización amplia de UI; regresiones |
| 8 | F-08 / F-13 | Upsert por ID, deduplicación, limpieza de backups y QuotaExceeded con aviso; UUID v4 | 3–4 d | F-13 | Pérdida de datos locales al limpiar |
| 9 | F-09 | Seguridad de producción (RBAC servidor, cookies httpOnly, CSP, demo desactivada) | 5–10 d | Decisión «¿producción?» | Cambio de arquitectura de autenticación |

### P1 — Importante (30–90 días)

| # | Hallazgo | Trabajo | Est. |
|---|---|---|---|
| 10 | F-10 | Declarar marco (PMBOK 8: 12 principios / 8 dominios) o 6.ª/7.ª (49 procesos) y alinear catálogo y manual | 1–2 d |
| 11 | F-11 | Registro de decisiones, issue log, supuestos, dependencias, aceptación/handover y CCB con impacto | 8–12 d |
| 12 | F-15 | Tipos de cambio con fecha/origen o tasas manuales validadas; «No configurado» si faltan | 1–2 d |

### P2 — Robustez/escala (90–180 días)

| # | Hallazgo | Trabajo | Est. |
|---|---|---|---|
| 13 | F-16 / F-18 | Code splitting, quitar librerías del camino crítico, virtualización y WCAG 2.2 AA | 5–8 d |
| 14 | F-17 | i18n es/en/pt y formatos por locale | 4–6 d |
| 15 | — | Informes programables, portafolio, nivelación, Monte Carlo integrado, API/webhooks | 10+ d |

---

## 2. Backlog trazable

### F-02 · Indicadores sin datos mostrados como válidos
- [x] `calcularCPI`/`calcularSPI` devuelven `null` sin denominador (nunca `Infinity` ni `1`).
- [x] `calcularModeloEVM`: CPI/SPI ágil y clásico `null` sin datos; acotado solo si existen.
- [x] `calcularSaludGeneral`: pondera solo componentes medidos, normaliza por peso disponible y devuelve `null` sin CPI/SPI.
- [x] Panel de salud: CPI/SPI/EAC/TCPI/ROI/salud → «Sin datos»; satisfacción → «Sin encuestas»; huella → «Sin medición».
- [x] Informe de KPIs con los mismos criterios.
- [ ] Dashboard: tarjetas EVM con «Sin datos».

### F-03 · Progreso general desde un hito futuro
- [x] Regla única `hitoCompletado(h)` (100 % + fecha real + fecha prevista alcanzada).
- [x] `progresoProyecto` (portafolio) y `calcularProgresoGeneral` (salud) usan la regla.
- [x] El roll-up de la EDT no suma avance de hitos sin evidencia.
- [ ] Normalizar hitos históricos al abrir el proyecto (con traza).

### F-06 · Hito «Completado» sin fechas reales
- [x] Los hitos nuevos se crean al 0 % (antes 100 %).
- [x] No cuentan como completados sin fecha real y fecha prevista alcanzada.
- [x] El Gantt muestra el avance efectivo (un hito sin evidencia se ve pendiente), «Fecha real de cierre: No registrada» y bloquea 100 % sin fecha real (edición y avance real).
- Decisión: no se mutan hitos históricos en los datos; UI, EDT, cartera y salud los tratan como pendientes (la copia original se conserva).

### F-04 · Cierre por vacuidad
- [x] Checklist con estados «Con evidencia / Pendiente / Sin datos» (sin datos no es OK).
- [x] Atestación explícita del responsable/CCB para cerrar con evidencias sin datos.
- [x] Botón deshabilitado con motivos visibles; habilitado exige aprobación con aprobador y fecha.
- [x] Reapertura con traza (`cierre.reapertura`, `cierre.historial` y bitácora). Probado: proyecto vacío, con pendientes y todo cumplido.
- [ ] Sustituir `confirm()` por modal in-app (fase F-14).

### F-05 · Probabilidad de éxito con BAC = 0
- [x] Sin BAC, sin EAC o sin salud calculable → «Sin base de pronóstico» (no 70,9 %); CPI/SPI muestran «Sin datos».

### F-07 · Exportar = backup JSON
- [x] «Backup» separado (JSON con aviso) y «Restaurar» desde archivo, distinto de «Informe» (PDF imprimible y CSV con corte, fuentes y metadatos).
- [x] El informe ejecutivo incluye estado, avance, variación, pronóstico, riesgos, problemas, cambios, calidad y lecciones (o «Sin datos»).

### F-08 / F-13 · Almacenamiento e IDs
- [x] Deduplicación al cargar la cartera y remapeo de ids al sincronizar.
- [x] Upsert por ID (`normalizarProyectos`), un solo backup rotativo (antes 4 copias completas), limpieza de copias antiguas y QuotaExceeded con aviso + exportación.
- [x] UUID v4 (`generarUUID`) para riesgos y acciones de mitigación, con la UI y los filtros comparando por texto.
- [ ] UUID v4 para el resto de entidades (entregables, requisitos, cambios...) sin romper referencias.

### F-12 / F-14 · Validación y modales
- [x] Riesgos: `validarRiesgo()` común a crear y editar (nombre obligatorio, probabilidad/impacto 1-5, importe ≥ 0) con error inline y foco en el primer campo inválido.
- [x] `confirmarAccion()`: modal in-app con título, mensaje, consecuencia y botones; foco gestionado por `modal-a11y` y retorno al cerrar.
- [x] Convertidos a modal: cerrar/reabrir proyecto, restaurar backup, eliminar riesgo/acción y cerrar sesión (proyecto y dashboard).
- [x] Resto de `confirm()` nativos convertidos en gantt, EDT, agenda, logística, viajes, avales, garantía, equipo, servicios, stakeholders, hitos financieros, seguros, scrum, organigrama, materiales, requisitos, comunicaciones, cambios, beneficios y lecciones. Solo quedan los `confirm()` de respaldo dentro de `: (typeof confirmarAccion === 'function') ? … : confirm(…)`.

### F-01 · Navegación por fases
- [x] Mapa definitivo con cinco vistas distintas: Inicio → Acta, Planificación → Cronograma de planificación, Ejecución → Cronograma de ejecución (o Sprint Backlog si es ágil), Monitoreo y Control → Salud, Cierre → Cierre del proyecto.
- [x] Las dos vistas de cronograma tienen títulos distintos (Planificación / Ejecución).
- [x] Clic en pestaña escribe el hash y el deep link `#panelX` abre el panel correcto con el H1 visible (el ancla se retira antes del scroll nativo y se restaura la URL).

### F-09 · Seguridad
- [ ] Decidido: la app irá a producción con clientes reales, pero se aplaza la re-arquitectura de autenticación (decisión del usuario, 23/12/2026) mientras se siguen retocando funcionalidades.
- [ ] Pendiente cuando se retome: RBAC en servidor con políticas de Supabase, cookies httpOnly, demo desactivada en producción y CSP.
- Nota: requiere credenciales de Supabase para aplicar las migraciones 0005/0006/0007.

### F-15 · Monedas
- [x] Fuente y fecha de las tasas visibles («Sin configurar» si no hay), sin filas en blanco.
- [x] Tasas manuales validadas (> 0), aviso si el cambio supera el 20 % y bloque «sin tasa» para añadirlas.
- [x] Las conversiones ya no usan tasas fijas en silencio: las monedas sin tasa se registran (`tasasFaltantes()`).
- [ ] Formato por moneda con `Intl.NumberFormat` e histórico de tasas (siguiente paso).

### F-10 / F-11 … (P1)
- [ ] Ver tabla P1.

---

## 3. Estado de esta fase (P0.1)

**Hallazgos:** F-01, F-02, F-03, F-04, F-05, F-06, F-07, F-08, F-12, F-13, F-14 corregidos; F-09 aplazado.

**Archivos:** `js/core/evm.js`, `js/core/portafolio.js`, `js/panels/gantt.js`, `js/panels/panel-salud.js`, `test/tests.js`.

**Pruebas:**
- `npm run test:unit`: 150/150.
- `npm run test:qa`: OK (44 paneles, 0 violaciones axe claro/oscuro, teclado OK).
- Verificación con proyecto de prueba (sin costes reales, hito futuro al 100 %, sin encuestas ni mediciones):
  - CPI/SPI → «Sin datos» (antes 1,00 «En objetivo»).
  - Salud general → «Sin datos» (antes 52 % construido con ceros).
  - Satisfacción → «Sin encuestas»; huella → «Sin medición».
  - Progreso general → 0 % y EDT 0 % (el hito futuro no aporta).
  - EAC → «Sin base de pronóstico».
  - `hitoCompletado(hito futuro)` → `false`.

**Limitaciones:** F-06 sigue mostrando el 100 % almacenado en la fila del Gantt (no se mutan datos históricos); falta la UI de «No registrada» y la normalización con traza. El dashboard EVM aún puede mostrar valores antiguos hasta la siguiente fase.
