/**
 * PMI Mind — Panel «Importar contrato con IA»
 * ------------------------------------------------------------
 * Sube un contrato (PDF/DOCX/TXT), extrae datos con el modelo local/LAN y
 * muestra una propuesta revisable. Nada se guarda hasta que el usuario marca
 * los campos a aplicar. La salida del modelo se renderiza siempre con
 * textContent: nunca se inserta como HTML.
 */
(function (global) {
    'use strict';

    let controlador = null;
    let propuestaActual = null;

    function t(clave, respaldo) {
        if (typeof tApp === 'function') {
            const valor = tApp(clave);
            if (valor && valor !== clave) return valor;
        }
        return respaldo;
    }

    function texto(id) {
        return document.getElementById(id);
    }

    function estado(mensaje) {
        const elemento = texto('contratoEstado');
        if (elemento) elemento.textContent = mensaje || '';
    }

    function progreso(valor, maximo) {
        const elemento = texto('contratoProgreso');
        if (!elemento) return;
        elemento.max = maximo || 100;
        elemento.value = Math.max(0, Math.min(maximo || 100, valor || 0));
    }

    function puedeAplicar() {
        if (typeof puedeEditarPanel !== 'function') return true;
        const id = (typeof localStorage !== 'undefined' && localStorage.getItem('proyectoSeleccionado')) || '';
        try { return puedeEditarPanel(id, 'importarContrato'); }
        catch (_) { return false; }
    }

    function inicializarPanelImportarContrato() {
        const botonAnalizar = texto('btnAnalizarContrato');
        const botonCancelar = texto('btnCancelarContrato');
        const archivo = texto('contratoArchivo');
        const vacio = texto('contratoVacio');
        if (!archivo) return;

        if (botonAnalizar) botonAnalizar.textContent = t('importarContrato_analizar', 'Analizar contrato');
        if (botonCancelar) botonCancelar.textContent = t('importarContrato_cancelar', 'Cancelar');
        archivo.setAttribute('aria-label', t('importarContrato_archivo', 'Documento del contrato (PDF, DOCX o TXT)'));
        const etiquetaArchivo = texto('contratoArchivoLabel');
        if (etiquetaArchivo) etiquetaArchivo.textContent = t('importarContrato_archivo', 'Documento del contrato (PDF, DOCX o TXT)');
        const barra = texto('contratoProgreso');
        if (barra) barra.setAttribute('aria-label', t('importarContrato_progreso', 'Progreso del análisis'));
        const titulo = texto('importarContratoTituloTexto');
        if (titulo) titulo.textContent = t('importarContrato_titulo', 'Importar contrato con IA');

        if (propuestaActual) {
            renderizarPropuesta(propuestaActual);
        } else if (vacio) {
            vacio.textContent = t('importarContrato_vacio',
                'Sube un contrato en PDF, DOCX o TXT. La IA detectará posibles entregables y otros datos; podrás corregir cada entregable, seleccionar cuáles incorporar a Planificación > Entregables y revisar el resultado.');
            vacio.hidden = Boolean(controlador);
        }
        if (!controlador) {
            if (botonCancelar) botonCancelar.disabled = true;
            if (botonAnalizar) botonAnalizar.disabled = false;
            if (!propuestaActual) progreso(0, 100);
        }
    }

    function resumenValor(item) {
        const valor = item && item.valorPropuesto;
        if (Array.isArray(valor)) {
            const nombres = valor.map(function (v) {
                return v.nombre || v.proveedor || v.codigo || v.necesidad || '';
            }).filter(Boolean).slice(0, 3);
            return valor.length + (nombres.length ? ' · ' + nombres.join(', ') : '');
        }
        if (valor && typeof valor === 'object') {
            return Object.keys(valor).filter(function (k) { return valor[k]; })
                .map(function (k) { return k + ': ' + String(valor[k]).slice(0, 40); })
                .join(' · ').slice(0, 160);
        }
        return String(valor == null ? '—' : valor).slice(0, 160);
    }

    function campoEditableEntregable(clave, nombre, valor, opciones) {
        const config = opciones || {};
        const etiqueta = document.createElement('label');
        etiqueta.className = 'importar-contrato-input';
        const textoEtiqueta = document.createElement('span');
        textoEtiqueta.textContent = nombre;
        const campo = document.createElement(config.multilinea ? 'textarea' : 'input');
        if (!config.multilinea) campo.type = config.tipo || 'text';
        campo.value = String(valor == null ? '' : valor);
        campo.dataset.entregableCampo = clave;
        campo.setAttribute('aria-label', nombre);
        etiqueta.append(textoEtiqueta, campo);
        return etiqueta;
    }

    function renderizarEntregablesRevision(item) {
        const entregables = Array.isArray(item && item.valorPropuesto) ? item.valorPropuesto : [];
        if (!entregables.length) return null;
        const fieldset = document.createElement('fieldset');
        fieldset.className = 'importar-contrato-lista-entregables';
        const leyenda = document.createElement('legend');
        leyenda.textContent = 'Entregables detectados (' + entregables.length + ') · revisa y marca los que incorporarás';
        fieldset.appendChild(leyenda);

        const campos = [
            ['codigo', 'Código'], ['nombre', 'Nombre'],
            ['descripcion', 'Descripción', { multilinea: true }],
            ['hito', 'Hito'], ['sitio', 'Sitio'],
            ['fechaEntrega', 'Fecha de entrega', { tipo: 'date' }],
            ['responsable', 'Responsable'],
            ['criteriosAceptacion', 'Criterios de aceptación', { multilinea: true }]
        ];
        entregables.forEach(function (entregable, indice) {
            const tarjeta = document.createElement('fieldset');
            tarjeta.className = 'importar-contrato-entregable';
            tarjeta.dataset.entregableIndex = String(indice);
            const titulo = document.createElement('legend');
            titulo.textContent = entregable.codigo || entregable.nombre || ('Entregable ' + (indice + 1));
            tarjeta.appendChild(titulo);

            const incluir = document.createElement('label');
            incluir.className = 'importar-contrato-incluir';
            const casilla = document.createElement('input');
            casilla.type = 'checkbox';
            casilla.checked = true;
            casilla.dataset.ruta = 'entregables';
            incluir.append(casilla, document.createTextNode(' Incluir en Planificación · Entregables'));
            tarjeta.appendChild(incluir);

            const camposGrid = document.createElement('div');
            camposGrid.className = 'importar-contrato-entregable-campos';
            campos.forEach(function (definicion) {
                camposGrid.appendChild(campoEditableEntregable(
                    definicion[0], definicion[1], entregable[definicion[0]], definicion[2]
                ));
            });
            tarjeta.appendChild(camposGrid);
            fieldset.appendChild(tarjeta);
        });
        return fieldset;
    }

    function renderizarPropuesta(propuesta) {
        const contenedor = texto('contratoPropuesta');
        if (!contenedor) return;
        contenedor.textContent = '';

        const lista = (propuesta && propuesta.propuestas) || [];
        if (!lista.length) {
            const aviso = document.createElement('p');
            aviso.className = 'text-secondary';
            aviso.textContent = t('importarContrato_sinDatos',
                'No se encontraron datos del contrato que puedan rellenarse automáticamente.');
            contenedor.appendChild(aviso);
            return;
        }

        const campo = document.createElement('fieldset');
        const leyenda = document.createElement('legend');
        leyenda.textContent = t('importarContrato_revisar', 'Revisa los campos extraídos');
        campo.appendChild(leyenda);

        let tieneCampos = false;
        for (const item of lista) {
            if (item.ruta === 'entregables') continue;
            tieneCampos = true;
            const etiqueta = document.createElement('label');
            etiqueta.className = 'importar-contrato-opcion';
            const casilla = document.createElement('input');
            casilla.type = 'checkbox';
            casilla.checked = true;
            casilla.dataset.ruta = item.ruta;
            etiqueta.appendChild(casilla);
            etiqueta.appendChild(document.createTextNode(' ' + item.etiqueta));

            const detalle = document.createElement('p');
            detalle.className = 'text-secondary';
            const actual = (item.valorActual == null || item.valorActual === '')
                ? '—' : resumenValor({ valorPropuesto: item.valorActual });
            detalle.textContent = actual + ' → ' + resumenValor(item);

            const bloque = document.createElement('div');
            bloque.className = 'importar-contrato-campo';
            bloque.appendChild(etiqueta);
            bloque.appendChild(detalle);
            campo.appendChild(bloque);
        }
        if (tieneCampos) contenedor.appendChild(campo);
        const propuestaEntregables = lista.find(function (item) { return item.ruta === 'entregables'; });
        const revisionEntregables = renderizarEntregablesRevision(propuestaEntregables);
        if (revisionEntregables) contenedor.appendChild(revisionEntregables);

        if (puedeAplicar()) {
            const aplicar = document.createElement('button');
            aplicar.type = 'button';
            aplicar.className = 'btn btn-primary btn-small';
            aplicar.id = 'btnAplicarContrato';
            aplicar.textContent = t('importarContrato_aplicar', 'Aplicar campos seleccionados');
            aplicar.addEventListener('click', aplicarExtraccionContratoDesdeUI);
            contenedor.appendChild(aplicar);
        }

        const avisos = (propuesta.metadata && propuesta.metadata.avisos) || [];
        if (avisos.length) {
            const nota = document.createElement('p');
            nota.className = 'text-secondary';
            nota.textContent = t('importarContrato_avisos', 'Fragmentos sin respuesta válida') + ': ' + avisos.join(', ');
            contenedor.appendChild(nota);
        }
    }

    function proyectoActivo() {
        if (typeof proyecto !== 'undefined' && proyecto) return proyecto;
        if (global.proyecto) return global.proyecto;
        return null;
    }

    async function analizarContratoIA() {
        if (controlador) return;
        if (typeof ContratoIA === 'undefined' || typeof LocalAIService === 'undefined') {
            estado(t('importarContrato_sinIA', 'El módulo de IA no está disponible. Recarga la página.'));
            return;
        }
        const entrada = texto('contratoArchivo');
        const archivo = entrada && entrada.files && entrada.files[0];
        if (!archivo) {
            estado(t('importarContrato_sinArchivo', 'Selecciona primero un archivo de contrato.'));
            return;
        }
        if (archivo.size > 25 * 1024 * 1024) {
            estado(t('importarContrato_demasiadoGrande', 'El archivo supera el límite de 25 MB.'));
            return;
        }

        controlador = new AbortController();
        const botonAnalizar = texto('btnAnalizarContrato');
        const botonCancelar = texto('btnCancelarContrato');
        if (botonAnalizar) botonAnalizar.disabled = true;
        if (botonCancelar) botonCancelar.disabled = false;
        propuestaActual = null;
        const contenedor = texto('contratoPropuesta');
        if (contenedor) contenedor.textContent = '';
        const vacio = texto('contratoVacio');
        if (vacio) vacio.hidden = true;

        try {
            estado(t('importarContrato_leyendo', 'Leyendo el documento…'));
            progreso(5, 100);
            const documento = await ContratoIA.extraerTextoArchivo(archivo);
            estado(t('importarContrato_textoExtraido', 'Texto extraído') + ': ' +
                documento.caracteres + ' ' + t('importarContrato_caracteres', 'caracteres') +
                (documento.paginas ? ' · ' + documento.paginas + ' ' + t('importarContrato_paginas', 'páginas') : ''));

            const fragmentos = ContratoIA.segmentarContrato(documento.texto);
            if (!fragmentos.length) throw new Error('texto_vacio');

            const resultados = [];
            const avisos = [];
            for (let i = 0; i < fragmentos.length; i++) {
                estado(t('importarContrato_analizando', 'Analizando fragmento') + ' ' +
                    (i + 1) + ' / ' + fragmentos.length);
                try {
                    const mensajes = ContratoIA.construirPromptExtraccion(fragmentos[i].texto, {
                        indice: i + 1,
                        total: fragmentos.length
                    });
                    const respuesta = await LocalAIService.ask(mensajes, { signal: controlador.signal });
                    const normalizado = ContratoIA.normalizarExtraccion(respuesta);
                    if (normalizado) resultados.push({ datos: normalizado, fragmento: i + 1 });
                    else avisos.push(String(i + 1));
                } catch (error) {
                    if (error && error.name === 'AbortError') throw error;
                    avisos.push(String(i + 1) + (error && (error.codigo || error.message)
                        ? ' (' + error.codigo + ')' : ''));
                } finally {
                    progreso(5 + Math.round(((i + 1) / fragmentos.length) * 80), 100);
                }
            }

            let datos;
            let modo = 'ia';
            if (resultados.length) {
                datos = ContratoIA.fusionarExtracciones(resultados);
            } else {
                datos = ContratoIA.extraerHeuristico(documento.texto);
                modo = 'heuristico';
            }

            propuestaActual = ContratoIA.proponerCambios(proyectoActivo(), datos, {
                modo: modo,
                avisos: avisos,
                archivo: archivo.name
            });
            renderizarPropuesta(propuestaActual);
            progreso(100, 100);
            estado(t('importarContrato_listo', 'Propuesta lista') + ': ' +
                propuestaActual.propuestas.length + ' ' + t('importarContrato_campos', 'campos') +
                (modo === 'heuristico' ? ' · ' + t('importarContrato_modoHeuristico', 'análisis integrado') : ''));
        } catch (error) {
            if (error && error.name === 'AbortError') {
                estado(t('importarContrato_cancelado', 'Análisis cancelado.'));
            } else {
                estado(t('importarContrato_error', 'No se pudo analizar el contrato') + ': ' +
                    ((error && (error.message || error.codigo)) || 'error'));
            }
        } finally {
            controlador = null;
            if (botonAnalizar) botonAnalizar.disabled = false;
            if (botonCancelar) botonCancelar.disabled = true;
        }
    }

    function cancelarAnalisisContrato() {
        if (controlador) controlador.abort();
    }

    async function aplicarExtraccionContratoDesdeUI() {
        if (!propuestaActual || !puedeAplicar()) return;
        const contenedor = texto('contratoPropuesta');
        const seleccionSet = new Set(contenedor
            ? Array.from(contenedor.querySelectorAll('input[type="checkbox"]:checked'))
                .map(function (casilla) { return casilla.dataset.ruta; })
                .filter(Boolean)
            : []);
        const propuestaEntregables = propuestaActual.propuestas.find(function (item) { return item.ruta === 'entregables'; });
        let entregablesRevisados = [];
        if (propuestaEntregables && contenedor) {
            entregablesRevisados = Array.from(contenedor.querySelectorAll('.importar-contrato-entregable'))
                .filter(function (tarjeta) {
                    const casilla = tarjeta.querySelector('input[type="checkbox"][data-ruta="entregables"]');
                    return casilla && casilla.checked;
                })
                .map(function (tarjeta) {
                    const indice = Number(tarjeta.dataset.entregableIndex);
                    const item = Object.assign({}, propuestaEntregables.valorPropuesto[indice] || {});
                    tarjeta.querySelectorAll('[data-entregable-campo]').forEach(function (campo) {
                        item[campo.dataset.entregableCampo] = campo.value.trim();
                    });
                    return item;
                });
            if (entregablesRevisados.some(function (item) { return !item.nombre; })) {
                const campoNombre = contenedor.querySelector('.importar-contrato-entregable [data-entregable-campo="nombre"]');
                if (campoNombre) campoNombre.focus();
                estado('Completa el nombre de cada entregable marcado o desmarca esa fila.');
                return;
            }
            if (entregablesRevisados.length) seleccionSet.add('entregables');
            else seleccionSet.delete('entregables');
        }
        const seleccion = Array.from(seleccionSet);
        if (!seleccion.length) {
            estado(t('importarContrato_selecciona', 'Marca al menos un campo o entregable para aplicar.'));
            return;
        }
        const tieneEntregablesSeleccionados = seleccionSet.has('entregables') && entregablesRevisados.length > 0;
        const propuestas = propuestaActual.propuestas.map(function (item) {
            return item.ruta === 'entregables'
                ? Object.assign({}, item, { valorPropuesto: entregablesRevisados })
                : item;
        });
        const resultado = ContratoIA.aplicarPropuestas(proyectoActivo(), seleccion, {
            propuestas: propuestas,
            metadata: propuestaActual.metadata
        });
        propuestaActual = null;
        if (contenedor) contenedor.textContent = '';
        progreso(0, 100);
        estado(t('importarContrato_aplicado', 'Campos aplicados') + ': ' + resultado.aplicadas);
        if (typeof mostrarToast === 'function') {
            mostrarToast(t('importarContrato_aplicado', 'Campos aplicados') + ': ' + resultado.aplicadas, 'success');
        }
        if (typeof cargarProyecto === 'function') {
            try {
                await cargarProyecto();
                if (typeof mostrarPanel === 'function') {
                    mostrarPanel(tieneEntregablesSeleccionados ? 'Entregables' : 'ImportarContrato', { url: false });
                }
            } catch (_) { /* la propuesta ya quedó guardada */ }
        }
    }

    global.inicializarPanelImportarContrato = inicializarPanelImportarContrato;
    global.analizarContratoIA = analizarContratoIA;
    global.cancelarAnalisisContrato = cancelarAnalisisContrato;
    global.aplicarExtraccionContratoDesdeUI = aplicarExtraccionContratoDesdeUI;
})(typeof window !== 'undefined' ? window : globalThis);
