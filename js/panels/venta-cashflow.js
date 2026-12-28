        function actualizarVenta() {
            const precioInput = document.getElementById('precioVenta');
            const monedaSelect = document.getElementById('monedaVenta');
            const condicionesText = document.getElementById('condicionesPago');
            if (precioInput) proyecto.precioVenta = parseFloat(precioInput.value) || 0;
            if (monedaSelect) proyecto.monedaVenta = monedaSelect.value;
            if (condicionesText) proyecto.condicionesPago = condicionesText.value;
            document.getElementById('precioVenta2').value = proyecto.precioVenta;
            document.getElementById('monedaVenta2').value = proyecto.monedaVenta;
            document.getElementById('condicionesPago2').value = proyecto.condicionesPago;
            guardarProyecto(); calcularCashflow(); renderizarHitosFinancieros(); renderizarActa();
            mostrarToast(tApp('toast_venta_actualizada'), 'success');
        }

        function actualizarVenta2() {
            document.getElementById('precioVenta').value = document.getElementById('precioVenta2').value;
            document.getElementById('monedaVenta').value = document.getElementById('monedaVenta2').value;
            document.getElementById('condicionesPago').value = document.getElementById('condicionesPago2').value;
            actualizarVenta();
        }

        // Reemplaza TODA la función renderizarHitosFinancieros con esta versión CORREGIDA
    function renderizarHitosFinancieros() {
        const container = document.getElementById('hitosList2') || document.getElementById('hitosFinancierosList');
        if (!container) return;

        if (!proyecto.hitosFinancieros || proyecto.hitosFinancieros.length === 0) {
            const _isEmptyTextColor = document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.5)'; container.innerHTML = '<div style="padding:20px;text-align:center;color:'+_isEmptyTextColor+';">No hay hitos de cobro</div>';
            return;
        }

        container.innerHTML = proyecto.hitosFinancieros.map(h => {
            let importe = 0;
            const monedaVenta = proyecto.monedaVenta || proyecto.monedaBase || 'EUR';
            const monedaHito = h.moneda || monedaVenta;
            let monedaSimbolo = {EUR:"€",USD:"$",GBP:"£",JPY:"¥",CHF:"₣",BRL:"R$",MXN:"Mex$",COP:"COL$",ARS:"ARS$",CLP:"CLP$",DZD:"دج",CDF:"FC",MZN:"MT",ZAR:"R",NGN:"₦",KES:"KSh",EGP:"E£",MAD:"د.م."}[monedaHito] || monedaHito;

            if (h.importeFijo && h.importeFijo > 0) {
                importe = h.importeFijo;
            } else {
                importe = convertirEntreMonedas((proyecto.precioVenta * h.porcentaje) / 100, monedaVenta, monedaHito);
            }

            let metodoPago = h.metodoPago || 'transferencia';
            let metodoIcono = metodoPago === 'lc' ? ' LC' : ' Transferencia';
            let plazoInfo = '';
            if (metodoPago === 'lc' && h.plazoLC && h.plazoLC > 0) {
                plazoInfo = `<br><span style="font-size:10px; color:#FF8C00;"> Cobro a ${h.plazoLC} días</span>`;
            }
            let retencionInfo = '';
            if (h.retencionPorcentaje && h.retencionPorcentaje > 0) {
                retencionInfo = `<br><span style="font-size:10px; color:#FF6B6B;"> Retención ${h.retencionPorcentaje}% (libera mes ${h.retencionMes || '?'})</span>`;
            }

            return `<div class="item-card"><div>
                <strong>${escapeHtml(h.nombre)}</strong> <span class="u-fs-10">(${metodoIcono})</span><br>
                 Mes ${h.mes} · ${h.porcentaje}% ·  ${importe.toLocaleString('es-ES', {minimumFractionDigits:2})} ${monedaSimbolo}
                ${h.moneda !== (proyecto.monedaVenta || proyecto.monedaBase) ? `<br><span class="u-fs-10"> Moneda: ${h.moneda}</span>` : ''}
                ${h.condiciones ? `<br><span class="u-fs-10"> ${escapeHtml(h.condiciones)}</span>` : ''}
                ${plazoInfo}
                ${retencionInfo}
            </div>
            <div><span class="edit-btn" onclick="editarHitoFinanciero(${h.id})"></span><span class="delete-btn" onclick="eliminarHitoFinanciero(${h.id})"></span></div></div>`;
        }).join('');

        renderizarActa();
    }

        // Reemplaza la función abrirModalHitoFinanciero
function abrirModalHitoFinanciero() {
    const monedaPorDefecto = proyecto.monedaVenta || proyecto.monedaBase || 'EUR';
    const modalHtml = `<div class="modal-content modal-md"><div class="modal-header"><h3> Nuevo Hito de Pago</h3><span class="close-modal" onclick="cerrarModalGeneric()">&times;</span></div>
        <div class="form-group"><label>Nombre del hito</label><input type="text" id="hfNombre" placeholder="Ej: Anticipo, Hito 1, Entrega final"></div>
        <div class="form-row">
            <div class="form-group"><label>Mes de cobro (según plan)</label><input type="number" id="hfMes" value="1" min="1" max="36"></div>
            <div class="form-group"><label>Porcentaje (%)</label><input type="number" id="hfPorcentaje" value="30" step="5" min="0" max="100"></div>
        </div>
        <div class="form-row">
            <div class="form-group"><label> Moneda de pago</label>
                <select id="hfMoneda">
                    ${Object.keys(MONEDAS).map(m => `<option value="${m}" ${m === monedaPorDefecto ? 'selected' : ''}>${m} - ${MONEDAS[m]}</option>`).join('')}
                </select>
            </div>
            <div class="form-group"><label> Importe fijo (opcional)</label>
                <input type="number" id="hfImporteFijo" value="0" placeholder="Dejar 0 para usar porcentaje">
            </div>
        </div>
        <div class="form-group"><label> Condiciones / Observaciones</label>
            <textarea rows="2" id="hfCondiciones" placeholder="Ej: Pago contra factura, 30 días fecha factura..."></textarea>
        </div>

        <!-- NUEVOS CAMPOS PARA CARTA DE CRÉDITO -->
        <hr class="u-hr">
        <h4 class="u-fs-13"> MÉTODO DE PAGO Y FINANCIACIÓN</h4>
        <div class="form-row">
            <div class="form-group">
                <label>Método de pago</label>
                <select id="hfMetodoPago" onchange="toggleCamposLC()">
                    <option value="transferencia">Transferencia bancaria</option>
                    <option value="lc">Carta de Crédito (LC)</option>
                </select>
            </div>
            <div class="form-group u-hidden" id="plazoLCGroup">
                <label>Plazo de cobro LC (días)</label>
                <input type="number" id="hfPlazoLC" value="30" step="30" placeholder="30, 60, 90...">
                <small class="u-fs-10">Días después del hito</small>
            </div>
        </div>

        <div id="costesLCGroup" style="display:none; margin-top:12px;">
            <h5 class="u-fs-12"> Costes de la Carta de Crédito</h5>
            <div class="form-row">
                <div class="form-group"><label>Comisión de emisión (%)</label><input type="number" id="hfComisionEmision" value="0.2" step="0.1"></div>
                <div class="form-group"><label>Comisión de confirmación (%)</label><input type="number" id="hfComisionConfirmacion" value="0.3" step="0.1"></div>
                <div class="form-group"><label>Gastos de courier (fijo)</label><input type="number" id="hfGastosCourier" value="150" step="10"></div>
            </div>
            <div class="info-card-modal" style="padding: 8px; margin-top: 8px;">
                <small> Los costes de LC se calcularán como un porcentaje del importe del hito + gastos fijos, y se reflejarán como gasto en el mes del hito.</small>
            </div>
        </div>

        <!-- RETENCIÓN -->
        <hr class="u-hr">
        <h4 class="u-fs-13"> RETENCIÓN</h4>
        <div class="info-card-modal" style="padding:8px;margin-bottom:12px;">
            <small> Si el contrato estipula una retención, indica el porcentaje retenido y el mes en que se libera.</small>
        </div>
        <div class="form-row">
            <div class="form-group"><label>% Retención</label><input type="number" id="hfRetencionPorcentaje" value="0" min="0" max="100" step="1" placeholder="0 = sin retención"></div>
            <div class="form-group"><label>Mes de liberación</label><input type="number" id="hfRetencionMes" value="1" min="1" max="60" placeholder="Mes en que se cobra la retención"></div>
        </div>

        <button class="btn btn-primary" onclick="guardarHitoFinanciero()">Guardar Hito</button>
    </div>`;
    document.getElementById('modalContainer').innerHTML = `<div class="modal u-flex" id="genericModal">${modalHtml}</div>`;
    document.getElementById('genericModal').onclick = (e) => { if (e.target === e.currentTarget) cerrarModalGeneric(); };
}

function toggleCamposLC() {
    const metodoSelect = document.getElementById('hfMetodoPago');
    if (!metodoSelect) return;

    const metodo = metodoSelect.value;
    const plazoGroup = document.getElementById('plazoLCGroup');
    const costesGroup = document.getElementById('costesLCGroup');

    if (metodo === 'lc') {
        if (plazoGroup) plazoGroup.style.display = 'block';
        if (costesGroup) costesGroup.style.display = 'block';
    } else {
        if (plazoGroup) plazoGroup.style.display = 'none';
        if (costesGroup) costesGroup.style.display = 'none';
    }
}

// También necesitas la versión de edición
function editarHitoFinanciero(id) {
    let h = proyecto.hitosFinancieros.find(h => h.id === id);
    if(!h) return;

    const metodoPago = h.metodoPago || 'transferencia';
    const mostrarLC = metodoPago === 'lc';

    const modalHtml = `
        <div class="modal-content modal-md">
            <div class="modal-header">
                <h3> Editar Hito: ${escapeHtml(h.nombre)}</h3>
                <span class="close-modal" onclick="cerrarModalGeneric()">&times;</span>
            </div>

            <div class="form-group">
                <label>Nombre del hito</label>
                <input type="text" id="hfNombre" class="form-control" value="${escapeHtml(h.nombre)}">
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label>Mes de cobro (según plan)</label>
                    <input type="number" id="hfMes" value="${h.mes}" min="1" max="36">
                </div>
                <div class="form-group">
                    <label>Porcentaje (%)</label>
                    <input type="number" id="hfPorcentaje" value="${h.porcentaje}" step="5" min="0" max="100">
                </div>
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label> Moneda de pago</label>
                    <select id="hfMoneda">
                        ${Object.keys(MONEDAS).map(m => `<option value="${m}" ${h.moneda === m ? 'selected' : ''}>${m} - ${MONEDAS[m]}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label> Importe fijo (opcional)</label>
                    <input type="number" id="hfImporteFijo" value="${h.importeFijo || 0}" placeholder="Dejar 0 para usar porcentaje">
                </div>
            </div>

            <div class="form-group">
                <label> Condiciones / Observaciones</label>
                <textarea rows="2" id="hfCondiciones" placeholder="Ej: Pago contra factura, 30 días fecha factura...">${escapeHtml(h.condiciones || '')}</textarea>
            </div>

            <!-- NUEVOS CAMPOS PARA CARTA DE CRÉDITO -->
            <hr class="u-hr">
            <h4 class="u-fs-13"> MÉTODO DE PAGO Y FINANCIACIÓN</h4>

            <div class="form-row">
                <div class="form-group">
                    <label>Método de pago</label>
                    <select id="hfMetodoPago" onchange="toggleCamposLCEdit()">
                        <option value="transferencia" ${metodoPago === 'transferencia' ? 'selected' : ''}>Transferencia bancaria</option>
                        <option value="lc" ${metodoPago === 'lc' ? 'selected' : ''}>Carta de Crédito (LC)</option>
                    </select>
                </div>
                <div class="form-group" id="plazoLCGroupEdit" style="display: ${mostrarLC ? 'block' : 'none'};">
                    <label>Plazo de cobro LC (días)</label>
                    <input type="number" id="hfPlazoLC" value="${h.plazoLC || 30}" step="30" placeholder="30, 60, 90...">
                    <small class="u-fs-10">Días después del hito</small>
                </div>
            </div>

            <div id="costesLCGroupEdit" style="display: ${mostrarLC ? 'block' : 'none'}; margin-top:12px;">
                <h5 class="u-fs-12"> Costes de la Carta de Crédito</h5>
                <div class="form-row">
                    <div class="form-group">
                        <label>Comisión de emisión (%)</label>
                        <input type="number" id="hfComisionEmision" value="${h.comisionEmision || 0.2}" step="0.1">
                    </div>
                    <div class="form-group">
                        <label>Comisión de confirmación (%)</label>
                        <input type="number" id="hfComisionConfirmacion" value="${h.comisionConfirmacion || 0.3}" step="0.1">
                    </div>
                    <div class="form-group">
                        <label>Gastos de courier (fijo)</label>
                        <input type="number" id="hfGastosCourier" value="${h.gastosCourier || 150}" step="10">
                    </div>
                </div>
                <div class="info-card-modal" style="padding: 8px; margin-top: 8px;">
                    <small> Los costes de LC se calcularán como un porcentaje del importe del hito + gastos fijos, y se reflejarán como gasto en el mes del hito.</small>
                </div>
            </div>

            <!-- RETENCIÓN -->
            <hr class="u-hr">
            <h4 class="u-fs-13"> RETENCIÓN</h4>
            <div class="info-card-modal" style="padding:8px;margin-bottom:12px;">
                <small> Si el contrato estipula una retención, indica el porcentaje retenido y el mes en que se libera.</small>
            </div>
            <div class="form-row">
                <div class="form-group"><label>% Retención</label><input type="number" id="hfRetencionPorcentaje" value="${h.retencionPorcentaje || 0}" min="0" max="100" step="1" placeholder="0 = sin retención"></div>
                <div class="form-group"><label>Mes de liberación</label><input type="number" id="hfRetencionMes" value="${h.retencionMes || 1}" min="1" max="60" placeholder="Mes en que se cobra la retención"></div>
            </div>

            <div class="u-flex-gap-12 u-mt-20">
                <button class="btn btn-secondary u-flex-1" onclick="document.getElementById('editHitoModal')?.remove()">Cancelar</button>
                <button class="btn btn-primary u-flex-1" onclick="guardarHitoFinanciero(${h.id})">Guardar Cambios</button>
            </div>
        </div>
    `;

    // Crear el modal
    const modalDiv = document.createElement('div');
    modalDiv.id = 'editHitoModal';
    modalDiv.className = 'modal';
    modalDiv.style.display = 'flex';
    modalDiv.innerHTML = modalHtml;
    document.body.appendChild(modalDiv);

    // Cerrar al hacer clic fuera del contenido
    modalDiv.onclick = (e) => {
        if (e.target === modalDiv) {
            modalDiv.remove();
        }
    };
}

function toggleCamposLCEdit() {
    const metodoSelect = document.getElementById('hfMetodoPago');
    if (!metodoSelect) return;

    const metodo = metodoSelect.value;
    const plazoGroup = document.getElementById('plazoLCGroupEdit');
    const costesGroup = document.getElementById('costesLCGroupEdit');

    if (metodo === 'lc') {
        if (plazoGroup) plazoGroup.style.display = 'block';
        if (costesGroup) costesGroup.style.display = 'block';
    } else {
        if (plazoGroup) plazoGroup.style.display = 'none';
        if (costesGroup) costesGroup.style.display = 'none';
    }
}

        function abrirModalHitoFinanciero2() { abrirModalHitoFinanciero(); }


// ============================================
// GUARDAR HITO FINANCIERO - FUNCIÓN FALTANTE
// ============================================

// Reemplaza la función guardarHitoFinanciero
function guardarHitoFinanciero(idHito) {
    let nombre = document.getElementById('hfNombre').value.trim();
    if (!nombre) {
        mostrarToast(tApp('toast_nombre_obligatorio'), 'error');
        return;
    }

    // "Añadir" no pasa idHito => SIEMPRE crea (push). "Editar" pasa el id => actualiza.
    // Nunca se lee #hfId del DOM global (evita el stale que sobrescribía hitos).
    let id = (typeof idHito !== 'undefined' && idHito !== null && idHito !== '') ? parseInt(idHito) : null;
    let mes = parseInt(document.getElementById('hfMes').value);
    let porcentaje = parseFloat(document.getElementById('hfPorcentaje').value);
    let metodoPago = document.getElementById('hfMetodoPago').value;

    if (isNaN(mes) || mes < 1) {
        mostrarToast(" El mes debe ser un número positivo (mínimo 1)", 'error');
        return;
    }

    if (isNaN(porcentaje) || porcentaje < 0 || porcentaje > 100) {
        mostrarToast(" El porcentaje debe estar entre 0 y 100", 'error');
        return;
    }

    let nuevoHito = {
        id: id || Date.now(),
        nombre: nombre,
        mes: mes,
        porcentaje: porcentaje,
        moneda: document.getElementById('hfMoneda').value,
        importeFijo: parseFloat(document.getElementById('hfImporteFijo').value) || 0,
        condiciones: document.getElementById('hfCondiciones').value || '',
        metodoPago: metodoPago,
        plazoLC: metodoPago === 'lc' ? parseInt(document.getElementById('hfPlazoLC').value) : 0,
        comisionEmision: metodoPago === 'lc' ? parseFloat(document.getElementById('hfComisionEmision').value) : 0,
        comisionConfirmacion: metodoPago === 'lc' ? parseFloat(document.getElementById('hfComisionConfirmacion').value) : 0,
        gastosCourier: metodoPago === 'lc' ? parseFloat(document.getElementById('hfGastosCourier').value) : 0,
        retencionPorcentaje: parseFloat(document.getElementById('hfRetencionPorcentaje').value) || 0,
        retencionMes: parseInt(document.getElementById('hfRetencionMes').value) || 0
    };

    if (!proyecto.hitosFinancieros) proyecto.hitosFinancieros = [];

    if (id !== null) {
        const idx = proyecto.hitosFinancieros.findIndex(h => h.id === id);
        if (idx >= 0) proyecto.hitosFinancieros[idx] = nuevoHito;
        else proyecto.hitosFinancieros.push(nuevoHito); // defensivo: nunca perder el dato silenciosamente
    } else {
        proyecto.hitosFinancieros.push(nuevoHito);
    }

    guardarProyecto();
    renderizarHitosFinancieros();
    calcularCashflow();
    cerrarModalGeneric();
    const editModal = document.getElementById('editHitoModal');
    if (editModal) editModal.remove();
    mostrarToast(` Hito "${nombre}" guardado`, 'success');
}





async function eliminarHitoFinanciero(id) {
            if ((await confirmarAccion({ mensaje: tApp('confirmar_eliminar'), textoConfirmar: 'Eliminar', tono: 'peligro' }))) { proyecto.hitosFinancieros = proyecto.hitosFinancieros.filter(h => h.id !== id); guardarProyecto(); renderizarHitosFinancieros(); calcularCashflow(); renderizarActa(); mostrarToast(tApp('toast_eliminado'), 'success'); }
        }
// ============================================
// FUNCIÓN CALCULAR CASHFLOW
// ============================================

// Reemplaza la función calcularCashflow completa
function calcularCashflow() {
    // ============================================
    // 1. CALCULAR DURACIÓN REAL DEL PROYECTO
    // ============================================
    let maxMes = 12;
    let meses = [];

    // Hitos financieros
    (proyecto.hitosFinancieros || []).forEach(h => {
        if (h.mes) meses.push(h.mes);
        if (h.metodoPago === 'lc' && h.plazoLC) {
            const mesCobroReal = h.mes + Math.ceil(h.plazoLC / 30);
            meses.push(mesCobroReal);
        }
    });

    // Materiales
    (proyecto.materiales || []).forEach(m => {
        const mesCompraMaterial = Number(m.mes) || 1;
        if (m.mes) meses.push(mesCompraMaterial);
        if (m.mesRecepcion) meses.push(m.mesRecepcion);
        // También considerar meses de pagos diferidos de materiales
        if (m.condicionesPago) {
            const cp = m.condicionesPago;
            const mesBaseMat = (cp.plazoReferencia === 'recepcion' && m.mesRecepcion) ? m.mesRecepcion : mesCompraMaterial;
            if (cp.tipo === 'contra_recepcion') {
                meses.push(Number(m.mesRecepcion) || mesCompraMaterial);
            } else if (cp.tipo === 'porcentajes' && cp.tramos) {
                cp.tramos.forEach(t => {
                    if (t.mes) meses.push(Number(t.mes));
                    else meses.push(t.momento === 'recepcion' ? (Number(m.mesRecepcion) || mesCompraMaterial) : mesCompraMaterial);
                });
            } else if (cp.tipo === 'plazo') {
                const mesesPlazo = Math.ceil((Number(cp.plazoDias) || 0) / 30);
                meses.push(mesBaseMat + mesesPlazo);
            } else if (cp.tipo === 'mixto') {
                const mesesPlazo = Math.ceil((Number(cp.plazoResto) || 0) / 30);
                meses.push(mesCompraMaterial + mesesPlazo);
            }
        }
    });

    (proyecto.servicios || []).forEach(s => { if (s.mes) meses.push(s.mes); });
    (proyecto.viajes || []).forEach(v => { if (v.mes) meses.push(v.mes); });

    if (meses.length > 0) {
        const mesMaximo = Math.max(...meses);
        maxMes = Math.max(12, mesMaximo);
    }

    if (proyecto.garantia && proyecto.garantia.afectaHitoFinal && proyecto.garantia.hitoFinalId) {
        const hitoGarantia = (proyecto.hitosFinancieros || []).find(h => h.id === proyecto.garantia.hitoFinalId);
        if (hitoGarantia && hitoGarantia.mes && hitoGarantia.mes > maxMes) {
            maxMes = hitoGarantia.mes;
        }
    }

    maxMes = Math.min(maxMes, 60);

    let gastos = new Array(maxMes).fill(0);
    let ingresos = new Array(maxMes).fill(0);
    let gastosLC = new Array(maxMes).fill(0);

    // ============================================
    // GASTOS DE RECURSOS (desde tareas del Gantt)
    // Distribuye el coste entre los meses que abarca la tarea
    // ============================================
    function _monthIndex(date, refDate) {
        return (date.getFullYear() - refDate.getFullYear()) * 12 + date.getMonth() - refDate.getMonth();
    }
    // Referencia global: proyecto.fechaInicio o la fecha más temprana entre las tareas
    let _projRef = null;
    if (proyecto.fechaInicio) {
        _projRef = new Date(proyecto.fechaInicio);
    } else {
        (proyecto.elementosGantt || []).forEach(t => {
            if (t.inicio) {
                const d = new Date(t.inicio);
                if (!_projRef || d < _projRef) _projRef = d;
            }
        });
    }
    const _handled = new Set();
    (proyecto.elementosGantt || []).forEach(tarea => {
        if (tarea.inicio && tarea.duracion > 0 && tarea.tipo !== 'hito') {
            _handled.add(tarea);
            let costeTarea = tarea.costeReal > 0 ? tarea.costeReal : (tarea.costeEstimado || 0);
            if (costeTarea > 0) {
                const startDate = new Date(tarea.inicio);
                const endStr = typeof sumarDiasHabiles === 'function' ? sumarDiasHabiles(tarea.inicio, tarea.duracion) : tarea.inicio;
                const endDate = new Date(endStr);
                const moneda = tarea.recursoAsignado?.moneda || proyecto.monedaBase;
                const costeBase = convertirMoneda(costeTarea, moneda);
                if (!_projRef) _projRef = new Date(startDate);
                const mesInicio = _monthIndex(startDate, _projRef);
                const mesFin = _monthIndex(endDate, _projRef);
                const numMeses = Math.max(1, mesFin - mesInicio + 1);
                const costePorMes = costeBase / numMeses;
                for (let m = mesInicio; m <= mesFin; m++) {
                    const idx = Math.min(maxMes - 1, Math.max(0, m));
                    if (idx >= 0 && idx < maxMes) gastos[idx] += costePorMes;
                }
            }
        } else if (tarea.inicio && tarea.tipo === 'hito') {
            _handled.add(tarea);
            // Hitos: coste en el mes de su fecha
            let costeTarea = tarea.costeReal > 0 ? tarea.costeReal : (tarea.costeEstimado || 0);
            if (costeTarea > 0) {
                const moneda = tarea.recursoAsignado?.moneda || proyecto.monedaBase;
                const costeBase = convertirMoneda(costeTarea, moneda);
                const d = new Date(tarea.inicio);
                if (!_projRef) _projRef = new Date(d);
                const idx = _monthIndex(d, _projRef);
                if (idx >= 0 && idx < maxMes) gastos[idx] += costeBase;
            }
        }
    });
    // Incluir costes de elementos sin fecha ni recurso que no pasaron los filtros
    let costeNoDistribuido = (proyecto.elementosGantt || []).reduce((sum, e) => {
        if (_handled.has(e)) return sum;
        return sum + (e.costeEstimado || 0);
    }, 0);
    if (costeNoDistribuido > 0) gastos[0] = (gastos[0] || 0) + convertirMoneda(costeNoDistribuido, proyecto.monedaBase);

    // ============================================
    // GASTOS DE MATERIALES CON CONDICIONES DE PAGO
    // ============================================
    (proyecto.materiales || []).forEach(m => {
        // Total de compra en moneda base: cantidad × unitario + envío + seguro + aduana
        const costeTotalMaterial = (typeof totalCompraMaterial === 'function')
            ? totalCompraMaterial(m)
            : convertirMoneda((Number(m.cantidad) || 0) * (Number(m.costeUnitario) || 0) + (Number(m.costeEnvio) || 0), m.moneda);
        if (!(costeTotalMaterial > 0)) return;
        const condiciones = m.condicionesPago;
        const mesCompra = Number(m.mes) || 1;
        const mesRecepcion = Number(m.mesRecepcion) || mesCompra;

        if (!condiciones || condiciones.tipo === 'contado') {
            // Pago de contado en el mes del material
            let mes = mesCompra - 1;
            if (mes >= 0 && mes < maxMes) gastos[mes] += costeTotalMaterial;
        }
        else if (condiciones.tipo === 'contra_recepcion') {
            // Pago contra recepción: gasto en el mes de recepción del material
            let mes = mesRecepcion - 1;
            if (mes >= 0 && mes < maxMes) {
                gastos[mes] += costeTotalMaterial;
                console.log(` Material "${m.nombre}": pago contra recepción ${formatearMoneda(costeTotalMaterial)} en mes ${mes + 1}`);
            } else if (mes >= maxMes) {
                for (let i = maxMes; i <= mes; i++) {
                    if (gastos[i] === undefined) gastos[i] = 0;
                }
                maxMes = mes + 1;
                gastos[mes] = (gastos[mes] || 0) + costeTotalMaterial;
            }
        }
        else if (condiciones.tipo === 'porcentajes' && condiciones.tramos) {
            // Distribuir por porcentajes
            let sumaPorcentajes = 0;
            condiciones.tramos.forEach(tramo => {
                const porcentaje = Number(tramo.porcentaje) || 0;
                sumaPorcentajes += porcentaje;
                let importe = costeTotalMaterial * (porcentaje / 100);
                const mesTramo = tramo.mes != null
                    ? (Number(tramo.mes) || 1)
                    : (tramo.momento === 'recepcion' ? mesRecepcion : mesCompra);
                let mes = mesTramo - 1;
                if (mes >= 0 && mes < maxMes) {
                    gastos[mes] += importe;
                    console.log(` Material "${m.nombre}": ${porcentaje}% (${formatearMoneda(importe)}) en mes ${mesTramo}`);
                } else if (mes >= maxMes) {
                    for (let i = maxMes; i <= mes; i++) {
                        if (gastos[i] === undefined) gastos[i] = 0;
                    }
                    maxMes = mes + 1;
                    gastos[mes] = (gastos[mes] || 0) + importe;
                }
            });
            if (Math.abs(sumaPorcentajes - 100) > 0.1) {
                console.warn(` Material "${m.nombre}": La suma de porcentajes es ${sumaPorcentajes}% (debe ser 100%)`);
            }
        }
        else if (condiciones.tipo === 'plazo') {
            // Pago a plazo después de la compra/recepción
            let mesBaseRef = condiciones.plazoReferencia === 'recepcion' ? mesRecepcion : mesCompra;
            let mesBase = mesBaseRef - 1;
            let mesesPlazo = Math.ceil((Number(condiciones.plazoDias) || 0) / 30);
            let mesPago = mesBase + mesesPlazo;

            if (mesPago >= 0 && mesPago < maxMes) {
                gastos[mesPago] += costeTotalMaterial;
                console.log(` Material "${m.nombre}": Pago total ${formatearMoneda(costeTotalMaterial)} en mes ${mesPago + 1} (plazo ${condiciones.plazoDias} días)`);
            } else if (mesPago >= maxMes) {
                // Extender el array si es necesario
                for (let i = maxMes; i <= mesPago; i++) {
                    if (gastos[i] === undefined) gastos[i] = 0;
                }
                maxMes = mesPago + 1;
                gastos[mesPago] = (gastos[mesPago] || 0) + costeTotalMaterial;
            }
        }
        else if (condiciones.tipo === 'mixto') {
            // Porcentaje inicial ahora, resto a plazo
            let importeInicial = costeTotalMaterial * ((Number(condiciones.porcentajeInicial) || 0) / 100);
            let importeResto = costeTotalMaterial - importeInicial;
            let mesBase = mesCompra - 1;
            let mesesPlazo = Math.ceil((Number(condiciones.plazoResto) || 0) / 30);

            // Pago inicial
            if (mesBase >= 0 && mesBase < maxMes) {
                gastos[mesBase] += importeInicial;
                console.log(` Material "${m.nombre}": ${condiciones.porcentajeInicial}% inicial (${formatearMoneda(importeInicial)}) en mes ${mesCompra}`);
            }

            // Pago del resto
            let mesResto = mesBase + mesesPlazo;
            if (mesResto >= 0 && mesResto < maxMes) {
                gastos[mesResto] += importeResto;
                console.log(` Material "${m.nombre}": Resto ${100 - condiciones.porcentajeInicial}% (${formatearMoneda(importeResto)}) en mes ${mesResto + 1}`);
            } else if (mesResto >= maxMes) {
                for (let i = maxMes; i <= mesResto; i++) {
                    if (gastos[i] === undefined) gastos[i] = 0;
                }
                maxMes = mesResto + 1;
                gastos[mesResto] = (gastos[mesResto] || 0) + importeResto;
            }
        }
    });

    // ============================================
    // GASTOS DE SERVICIOS
    // ============================================
    (proyecto.servicios || []).forEach(s => {
        let total = s.cantidad * s.costeUnitario * (1 + (s.impuesto || 0) / 100);
        total = convertirMoneda(total, s.moneda);
        let mes = (s.mes || 1) - 1;
        if (mes >= 0 && mes < maxMes) gastos[mes] += total;
    });

    // ============================================
    // GASTOS DE VIAJES
    // ============================================
    (proyecto.viajes || []).forEach(v => {
        let totalViaje = convertirMoneda((v.costeVuelos || 0) + (v.costeHotel || 0) + (v.costeComidas || 0) + (v.costeTraslados || 0), v.moneda);
        let mes = (v.mes || 1) - 1;
        if (mes >= 0 && mes < maxMes) gastos[mes] += totalViaje;
    });

    // ============================================
    // GASTOS DE SPRINTS (MODO ÁGIL)
    // ============================================
    const metodologia = proyecto?.metodologia?.tipo || 'cascada';
    const esAgile = (metodologia === 'agile' || metodologia === 'mixto');

    if (esAgile && proyecto.scrum && proyecto.scrum.sprints) {
        console.log(" Procesando costes de sprints para Cashflow...");

        let fechaInicioProyecto = proyecto.fechaInicio ? new Date(proyecto.fechaInicio) : new Date();

        proyecto.scrum.sprints.forEach(sprint => {
            let mesSprint = 1;
            if (sprint.fechaInicio) {
                const fechaInicioSprint = new Date(sprint.fechaInicio);
                const diffMeses = (fechaInicioSprint.getFullYear() - fechaInicioProyecto.getFullYear()) * 12 +
                                  (fechaInicioSprint.getMonth() - fechaInicioProyecto.getMonth());
                mesSprint = Math.max(1, diffMeses + 1);
            }

            const idx = mesSprint - 1;

            let costeSprint = 0;
            // Solo contar coste de equipo desde historias (materiales y servicios ya se
            // contabilizan en sus secciones individuales para evitar doble conteo)
            const historiasSprint = (proyecto.scrum.historias || []).filter(h => h.sprintId === sprint.id);
            historiasSprint.forEach(historia => {
                if (historia.estado === 'done' && historia.recursoAsignado) {
                    const dias = historia.diasReales || historia.diasEstimados || 5;
                    const horasPorDia = historia.horasPorDia || 8;
                    const horasTotales = dias * horasPorDia;
                    costeSprint += horasTotales * historia.recursoAsignado.costeHora;
                }
            });
            costeSprint = convertirMoneda(costeSprint, proyecto.monedaBase);

            if (idx >= 0 && idx < maxMes && costeSprint > 0) {
                gastos[idx] += costeSprint;
            }
        });
    }

    // ============================================
    // GASTOS DE AVALES Y GARANTÍAS
    // ============================================
    (proyecto.avales || []).forEach((aval) => {
        const estadoIgnorar = ['Cancelado', 'Vencido'];
        if (estadoIgnorar.includes(aval.estado)) return;

        let costes = aval.costesCalculados || { apertura: 0, riesgoTotal: 0, notaria: 0, otros: 0 };

        let mesEmision = 1;
        if (aval.fechaEmision && proyecto.fechaInicio) {
            try {
                const fechaInicioProyecto = new Date(proyecto.fechaInicio);
                const fechaEmision = new Date(aval.fechaEmision);
                if (!isNaN(fechaInicioProyecto.getTime()) && !isNaN(fechaEmision.getTime())) {
                    const diffMeses = (fechaEmision.getFullYear() - fechaInicioProyecto.getFullYear()) * 12 +
                                      (fechaEmision.getMonth() - fechaInicioProyecto.getMonth());
                    mesEmision = Math.max(1, diffMeses + 1);
                }
            } catch(e) {}
        }

        const idxEmision = mesEmision - 1;
        const costesUnicos = (costes.apertura || 0) + (costes.notaria || 0) + (costes.otros || 0);

        if (idxEmision >= 0 && idxEmision < maxMes && costesUnicos > 0) {
            gastos[idxEmision] += costesUnicos;
        }

        if (costes.riesgoTotal > 0) {
            let mesesVigencia = aval.mesesVigencia || 12;
            if (aval.fechaEmision && aval.fechaVencimiento) {
                try {
                    const fechaEmision = new Date(aval.fechaEmision);
                    const fechaVencimiento = new Date(aval.fechaVencimiento);
                    if (!isNaN(fechaEmision.getTime()) && !isNaN(fechaVencimiento.getTime())) {
                        const diffDias = (fechaVencimiento - fechaEmision) / (1000 * 60 * 60 * 24);
                        mesesVigencia = Math.max(1, Math.ceil(diffDias / 30.44));
                    }
                } catch(e) {}
            }

            const trimestres = Math.ceil(mesesVigencia / 3);
            const costePorTrimestre = costes.riesgoTotal / trimestres;

            for (let t = 0; t < trimestres; t++) {
                const mesTrimestre = mesEmision + (t * 3);
                const idxTrimestre = mesTrimestre - 1;
                if (idxTrimestre >= 0 && idxTrimestre < maxMes) {
                    gastos[idxTrimestre] += costePorTrimestre;
                }
            }
        }
    });

    // ============================================
    // GASTOS DE SEGUROS
    // ============================================
    (proyecto.seguros || []).forEach((seguro) => {
        const mesSeguro = seguro.mes || 1;
        const idxSeguro = mesSeguro - 1;
        let coste = seguro.coste || 0;
        if (seguro.moneda && seguro.moneda !== proyecto.monedaBase) {
            coste = convertirMoneda(coste, seguro.moneda);
        }
        if (idxSeguro >= 0 && idxSeguro < maxMes) {
            gastos[idxSeguro] += coste;
        }
    });

    // ============================================
    // PROCESAR INGRESOS Y GASTOS DE CARTA DE CRÉDITO
    // ============================================
    (proyecto.hitosFinancieros || []).forEach(h => {
        const monedaImporte = proyecto.monedaVenta || proyecto.monedaBase || 'EUR';
        let importeEnMonedaBase = 0;
        if (h.importeFijo && h.importeFijo > 0) {
            const monedaHito = h.moneda || monedaImporte;
            importeEnMonedaBase = (typeof aBase === 'function')
                ? aBase(h.importeFijo, monedaHito, proyecto.monedaBase || 'EUR')
                : convertirMoneda(h.importeFijo, monedaHito);
        } else {
            const precioBase = (typeof precioVentaEnBase === 'function')
                ? precioVentaEnBase(proyecto)
                : convertirMoneda(proyecto.precioVenta || 0, monedaImporte);
            importeEnMonedaBase = precioBase * (Number(h.porcentaje) || 0) / 100;
        }

        if (proyecto.garantia && proyecto.garantia.afectaHitoFinal && proyecto.garantia.hitoFinalId === h.id) {
            let idx = maxMes - 1;
            ingresos[idx] += importeEnMonedaBase;
            return;
        }

        let mesHito = (h.mes || 1) - 1;
        let mesCobro = mesHito;

        if (h.metodoPago === 'lc') {
            const comisionEmision = importeEnMonedaBase * ((h.comisionEmision || 0) / 100);
            const comisionConfirmacion = importeEnMonedaBase * ((h.comisionConfirmacion || 0) / 100);
            const gastosCourierConv = convertirMoneda(h.gastosCourier || 0, proyecto.monedaBase);
            const costesLCTotal = comisionEmision + comisionConfirmacion + gastosCourierConv;

            if (mesHito >= 0 && mesHito < maxMes && costesLCTotal > 0) {
                gastos[mesHito] += costesLCTotal;
                gastosLC[mesHito] = costesLCTotal;
            }

            if (h.plazoLC && h.plazoLC > 0) {
                const mesesPlazo = Math.ceil(h.plazoLC / 30);
                mesCobro = mesHito + mesesPlazo;

                if (mesCobro >= maxMes) {
                    maxMes = mesCobro + 1;
                    gastos.length = maxMes;
                    ingresos.length = maxMes;
                    gastosLC.length = maxMes;
                    for (let i = 0; i < maxMes; i++) {
                        if (gastos[i] === undefined) gastos[i] = 0;
                        if (ingresos[i] === undefined) ingresos[i] = 0;
                        if (gastosLC[i] === undefined) gastosLC[i] = 0;
                    }
                }
            }
        }

        if (h.retencionPorcentaje && h.retencionPorcentaje > 0 && h.retencionMes && h.retencionMes > 0) {
            const importeNeto = importeEnMonedaBase * (1 - h.retencionPorcentaje / 100);
            const importeRetenido = importeEnMonedaBase * (h.retencionPorcentaje / 100);
            const mesRetencion = h.retencionMes - 1;

            if (mesCobro >= 0 && mesCobro < maxMes) {
                ingresos[mesCobro] += importeNeto;
            }

            if (mesRetencion >= maxMes) {
                maxMes = mesRetencion + 1;
                gastos.length = maxMes;
                ingresos.length = maxMes;
                gastosLC.length = maxMes;
                for (let i = 0; i < maxMes; i++) {
                    if (gastos[i] === undefined) gastos[i] = 0;
                    if (ingresos[i] === undefined) ingresos[i] = 0;
                    if (gastosLC[i] === undefined) gastosLC[i] = 0;
                }
            }
            if (mesRetencion >= 0 && mesRetencion < maxMes) {
                ingresos[mesRetencion] += importeRetenido;
            }
        } else {
            if (mesCobro >= 0 && mesCobro < maxMes) {
                ingresos[mesCobro] += importeEnMonedaBase;
            }
        }
    });

    // Si no hay hitos financieros, usar precioVenta como ingreso en el mes 0
    const tieneHitos = (proyecto.hitosFinancieros || []).length > 0;
    if (!tieneHitos && (proyecto.precioVenta || 0) > 0) {
        const ingTotal = (typeof precioVentaEnBase === 'function')
            ? precioVentaEnBase(proyecto)
            : convertirMoneda(proyecto.precioVenta || 0, proyecto.monedaVenta || proyecto.monedaBase);
        let mesesConGasto = gastos.filter(g => g > 0).length;
        if (mesesConGasto > 0) {
            const ingPorMes = ingTotal / mesesConGasto;
            for (let i = 0; i < maxMes; i++) {
                if ((gastos[i] || 0) > 0) ingresos[i] = (ingresos[i] || 0) + ingPorMes;
            }
        } else {
            ingresos[0] = (ingresos[0] || 0) + ingTotal;
        }
    }

    // ============================================
    // 3. GENERAR HTML DEL CASHFLOW Y GRÁFICOS
    // ============================================
    let html = '', totalIng = 0, totalGas = 0, saldo = 0, minSaldo = 0;
    let labels = [], ingData = [], gasData = [], salData = [];

    for (let i = 0; i < maxMes; i++) {
        let ing = ingresos[i] || 0, gas = gastos[i] || 0, neto = ing - gas;
        saldo += neto;
        totalIng += ing;
        totalGas += gas;
        if (saldo < minSaldo) minSaldo = saldo;

        let year = Math.floor(i / 12);
        let month = (i % 12) + 1;
        let label = year === 0 ? `Mes ${month}` : `Año ${year+1} - Mes ${month}`;

        let tooltipLC = '';
        if (gastosLC[i] > 0) {
            tooltipLC = `<span style="font-size:10px; color:#FF8C00;"> (incluye ${formatearMoneda(gastosLC[i])} de costes LC)</span>`;
        }

        html += `<tr>
            <td class="bold">${label}${tooltipLC}</td>
            <td>${formatearMoneda(ing)}</td>
            <td>${formatearMoneda(gas)}</td>
            <td class="${neto >= 0 ? 'cashflow-positive' : 'cashflow-negative'}">${formatearMoneda(neto)}</td>
            <td class="${saldo >= 0 ? 'cashflow-positive' : 'cashflow-negative'}">${formatearMoneda(saldo)}</td>
        </tr>`;

        labels.push(label);
        ingData.push(ing);
        gasData.push(gas);
        salData.push(saldo);
    }

    document.getElementById('cashflowBody').innerHTML = html;
    document.getElementById('totalIngresosFoot').innerHTML = formatearMoneda(totalIng);
    document.getElementById('totalGastosFoot').innerHTML = formatearMoneda(totalGas);
    document.getElementById('totalNetoFoot').innerHTML = formatearMoneda(totalIng - totalGas);
    const cTotal = document.getElementById('totalCoste');
    if (cTotal) cTotal.innerHTML = formatearMoneda(totalGas);
    const cIngreso = document.getElementById('totalIngreso');
    if (cIngreso) cIngreso.innerHTML = formatearMoneda(totalIng);
    const cBeneficio = document.getElementById('totalBeneficio');
    if (cBeneficio) cBeneficio.innerHTML = formatearMoneda(totalIng - totalGas);
    const cFinan = document.getElementById('necesidadFinanciacion');
    if (cFinan) cFinan.innerHTML = formatearMoneda(minSaldo < 0 ? Math.abs(minSaldo) : 0);

    const duracionSpan = document.getElementById('duracionProyectoMeses');
    if (duracionSpan) duracionSpan.value = maxMes;

    // GRÁFICOS - CON DETECCIÓN DE TEMA CLARO/OSCURO
    const ctx = document.getElementById('cashflowChart')?.getContext('2d');
    if (ctx) {
        if(cashflowChart) cashflowChart.destroy();

        // Detectar tema actual
        const isDarkTheme = document.documentElement.getAttribute('data-theme') !== 'light';
        const textColor = isDarkTheme ? 'white' : '#1a1a2e';
        const gridColor = isDarkTheme ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';

        const c = ctx;
        const gradIng = c.createLinearGradient(0, 0, 0, ctx.canvas ? ctx.canvas.height : 400);
        gradIng.addColorStop(0, 'rgba(0,168,89,0.35)');
        gradIng.addColorStop(1, 'rgba(0,168,89,0.01)');
        const gradGas = c.createLinearGradient(0, 0, 0, ctx.canvas ? ctx.canvas.height : 400);
        gradGas.addColorStop(0, 'rgba(255,95,87,0.35)');
        gradGas.addColorStop(1, 'rgba(255,95,87,0.01)');

        cashflowChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [
                    { label: tApp('chart_ingresos'), data: ingData, borderColor: '#00A859', backgroundColor: gradIng, fill: true, tension: 0.4, borderWidth: 3, pointBackgroundColor: '#00A859', pointBorderColor: '#fff', pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 7 },
                    { label: tApp('chart_gastos'), data: gasData, borderColor: '#FF5F57', backgroundColor: gradGas, fill: true, tension: 0.4, borderWidth: 3, pointBackgroundColor: '#FF5F57', pointBorderColor: '#fff', pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 7 },
                    { label: tApp('chart_saldo_acumulado'), data: salData, borderColor: '#007AFF', borderDash: [6,4], tension: 0.4, yAxisID: 'y', fill: false, borderWidth: 2, pointBackgroundColor: '#007AFF', pointBorderColor: '#fff', pointBorderWidth: 2, pointRadius: 3, pointHoverRadius: 6 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        cornerRadius: 8,
                        padding: 10,
                        callbacks: {
                            label: (context) => `${context.dataset.label}: ${formatearMoneda(context.raw)}`
                        }
                    },
                    legend: {
                        labels: { color: textColor, usePointStyle: true, padding: 12, font: { size: 12, family: 'system-ui', weight: '500' } }
                    }
                },
                scales: {
                    y: {
                        ticks: { color: textColor, font: { size: 11 }, callback: (v) => formatearMoneda(v) },
                        title: { display: true, text: tApp('chart_importe'), color: textColor, font: { size: 12, weight: '500' } },
                        grid: { color: gridColor }
                    },
                    x: {
                        ticks: { color: textColor, maxRotation: 45, minRotation: 45, font: { size: 11, weight: '500' } },
                        title: { display: true, text: tApp('chart_periodo'), color: textColor, font: { size: 12, weight: '500' } },
                        grid: { color: gridColor }
                    }
                }
            }
        });
    }

    const dashCtx = document.getElementById('dashboardChart')?.getContext('2d');
    if (dashCtx) {
        if(dashboardChart) dashboardChart.destroy();

        // Detectar tema actual
        const isDarkTheme = document.documentElement.getAttribute('data-theme') !== 'light';
        const textColor = isDarkTheme ? 'white' : '#1a1a2e';
        const gridColor = isDarkTheme ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';

        const c2 = dashCtx;
        const gradIng2 = c2.createLinearGradient(0, 0, 0, dashCtx.canvas ? dashCtx.canvas.height : 300);
        gradIng2.addColorStop(0, 'rgba(0,168,89,0.85)');
        gradIng2.addColorStop(1, 'rgba(0,168,89,0.2)');
        const gradGas2 = c2.createLinearGradient(0, 0, 0, dashCtx.canvas ? dashCtx.canvas.height : 300);
        gradGas2.addColorStop(0, 'rgba(255,95,87,0.85)');
        gradGas2.addColorStop(1, 'rgba(255,95,87,0.2)');

        dashboardChart = new Chart(dashCtx, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    { label: tApp('chart_ingresos'), data: ingData, backgroundColor: gradIng2, borderRadius: 6, borderSkipped: false },
                    { label: tApp('chart_gastos'), data: gasData, backgroundColor: gradGas2, borderRadius: 6, borderSkipped: false }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    tooltip: {
                        backgroundColor: 'rgba(0,0,0,0.8)',
                        cornerRadius: 8,
                        padding: 10,
                        callbacks: {
                            label: (context) => `${context.dataset.label}: ${formatearMoneda(context.raw)}`
                        }
                    },
                    legend: {
                        labels: { color: textColor, usePointStyle: true, pointStyle: 'rectRounded', padding: 12, font: { size: 12, family: 'system-ui', weight: '500' } }
                    }
                },
                scales: {
                    y: {
                        ticks: { color: textColor, font: { size: 11 }, callback: (v) => formatearMoneda(v) },
                        title: { display: true, text: tApp('chart_importe'), color: textColor, font: { size: 12, weight: '500' } },
                        grid: { color: gridColor }
                    },
                    x: {
                        ticks: { color: textColor, maxRotation: 45, minRotation: 45, font: { size: 11, weight: '500' } },
                        title: { display: true, text: tApp('chart_periodo'), color: textColor, font: { size: 12, weight: '500' } },
                        grid: { display: false }
                    }
                }
            }
        });
    }

    const _dashStats = document.getElementById('dashboardStats');
    if (_dashStats) _dashStats.innerHTML = `
        <tr><th>Stakeholders</th><td>${proyecto.stakeholders?.length || 0}</td></tr>
        <tr><th>Procesos</th><td>${(typeof contarProcesosCompletados === 'function' ? contarProcesosCompletados(proyecto) : (proyecto.procesos || []).filter(p => p.completado).length)}/${typeof PROCESOS_PMBOK !== 'undefined' ? PROCESOS_PMBOK.length : 40}</td></tr>
        <tr><th>Equipo</th><td>${proyecto.equipo?.length || 0}</td></tr>
        <tr><th>Materiales</th><td>${proyecto.materiales?.length || 0}</td></tr>
        <tr><th>Riesgos</th><td>${proyecto.riesgos?.length || 0}</td></tr>
        <tr><th>Hitos Financieros</th><td>${proyecto.hitosFinancieros?.length || 0}</td></tr>
        <tr><th>Duración (meses)</th><td>${maxMes}</td></tr>
    `;
    // Guardar costes totales para que el dashboard los use
proyecto.costeTotalCashflow = totalGas;
proyecto.ingresoTotalCashflow = totalIng;
proyecto.beneficioTotalCashflow = totalIng - totalGas;

// También guardar en resumenFinanciero
if (!proyecto.resumenFinanciero) proyecto.resumenFinanciero = {};
proyecto.resumenFinanciero.costeTotal = totalGas;
proyecto.resumenFinanciero.ingresoTotal = totalIng;
proyecto.resumenFinanciero.beneficioTotal = totalIng - totalGas;
proyecto.resumenFinanciero.fechaActualizacion = new Date().toISOString();

guardarProyecto(); // Asegurar que se guarda
}



// ============================================
// SEGUROS Y RC
// ============================================
function renderizarSeguros() {
    const container = document.getElementById('segurosContent');
    if (!container) return;
    const seguros = proyecto.seguros || [];
    if (seguros.length === 0) {
        container.innerHTML = '<div class="info-card"><small>No hay seguros registrados. Añade el primero.</small></div>';
        return;
    }
    container.innerHTML = seguros.map((s, i) => {
        const tipo = s.tipo || 'Seguro';
        const coste = s.coste || 0;
        const moneda = s.moneda || proyecto.monedaBase || 'EUR';
        const proveedor = s.proveedor || '—';
        const mes = s.mes || 1;
        const descripcion = s.descripcion || '';
        const icono = tipo === 'RC' ? '' : tipo === 'Transporte' ? '' : tipo === 'Obra' ? '' : '';
        return `<div class="info-card" style="margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div style="flex:1">
                    <strong>${icono} ${s.nombre || 'Seguro'}</strong>
                    <small style="opacity:0.7"> — ${tipo}</small>
                    <div style="font-size:12px;opacity:0.8;margin-top:2px">
                         ${formatearMoneda(coste)} ${moneda} ·  Mes ${mes} ·  ${proveedor}${descripcion ? ' · ' + descripcion : ''}
                    </div>
                </div>
                <div style="display:flex;gap:4px;flex-shrink:0">
                    <button class="btn btn-secondary btn-small" onclick="editarSeguro(${i})"></button>
                    <button class="btn btn-danger btn-small" onclick="eliminarSeguro(${i})"></button>
                </div>
            </div>
        </div>`;
    }).join('');
}

function abrirModalSeguro(editIndex) {
    const seguro = (editIndex !== undefined && proyecto.seguros && proyecto.seguros[editIndex]) ? proyecto.seguros[editIndex] : null;
    const title = seguro ? 'Editar Seguro' : ' Nuevo Seguro';
    const showCoste = seguro ? seguro.coste || 0 : 0;
    const showNombre = seguro ? seguro.nombre || '' : '';
    const showTipo = seguro ? seguro.tipo || 'Seguro' : 'Seguro';
    const showMoneda = seguro ? seguro.moneda || proyecto.monedaBase || 'EUR' : proyecto.monedaBase || 'EUR';
    const showMes = seguro ? seguro.mes || 1 : 1;
    const showProveedor = seguro ? seguro.proveedor || '' : '';
    const showDescripcion = seguro ? seguro.descripcion || '' : '';

    const ctx = document.getElementById('modalContainer');
    if (!ctx) return;
    ctx.innerHTML = `<div class="modal u-flex" id="genericModal" style="display:flex">
        <div class="modal-content" style="max-width:500px">
            <div class="modal-header"><span>${title}</span><span class="close-modal" onclick="cerrarModalSeguro()"></span></div>
                <label>Nombre *</label>
                <input class="input-seguro input-field" id="seguroNombre" value="${showNombre}" placeholder="Ej: Seguro de Transporte Marítimo">
                <label>Tipo</label>
                <select class="input-seguro input-field" id="seguroTipo">
                    <option value="Seguro" ${showTipo === 'Seguro' ? 'selected' : ''}> Seguro</option>
                    <option value="RC" ${showTipo === 'RC' ? 'selected' : ''}> Responsabilidad Civil</option>
                    <option value="Transporte" ${showTipo === 'Transporte' ? 'selected' : ''}> Transporte</option>
                    <option value="Obra" ${showTipo === 'Obra' ? 'selected' : ''}> Obra / Construcción</option>
                    <option value="Vida" ${showTipo === 'Vida' ? 'selected' : ''}> Vida / Accidentes</option>
                    <option value="Otro" ${showTipo === 'Otro' ? 'selected' : ''}> Otro</option>
                </select>
                <label>Coste *</label>
                <input class="input-seguro input-field" id="seguroCoste" type="number" step="0.01" min="0" value="${showCoste}">
                <label>Moneda</label>
                <select class="input-seguro input-field" id="seguroMoneda">
                    ${(proyecto.monedasPersonalizadas || []).map(m => `<option value="${m.codigo}" ${showMoneda === m.codigo ? 'selected' : ''}>${m.codigo} ${m.simbolo || ''}</option>`).join('')}
                    <option value="EUR" ${showMoneda === 'EUR' ? 'selected' : ''}>EUR €</option>
                    <option value="USD" ${showMoneda === 'USD' ? 'selected' : ''}>USD $</option>
                </select>
                <label>Mes de pago</label>
                <input class="input-seguro input-field" id="seguroMes" type="number" min="1" value="${showMes}">
                <label>Proveedor / Aseguradora</label>
                <input class="input-seguro input-field" id="seguroProveedor" value="${showProveedor}" placeholder="Ej: Mapfre, AXA, Allianz">
                <label>Descripción / Notas</label>
                <textarea class="input-seguro input-field" id="seguroDescripcion" rows="2" placeholder="Detalles adicionales...">${showDescripcion}</textarea>
                <div style="display:flex;gap:8px;margin-top:12px">
                    <button class="btn btn-primary" onclick="guardarSeguro(${editIndex !== undefined ? editIndex : ''})"> Guardar</button>
                    <button class="btn btn-secondary" onclick="cerrarModalSeguro()">Cancelar</button>
                </div>
        </div>
    </div>`;
}

function cerrarModalSeguro() {
    document.getElementById('modalContainer').innerHTML = '';
}

function guardarSeguro(editIndex) {
    const nombre = document.getElementById('seguroNombre')?.value?.trim();
    if (!nombre) { alert('El nombre es obligatorio'); return; }
    const tipo = document.getElementById('seguroTipo')?.value || 'Seguro';
    const coste = parseFloat(document.getElementById('seguroCoste')?.value) || 0;
    const moneda = document.getElementById('seguroMoneda')?.value || proyecto.monedaBase || 'EUR';
    const mes = parseInt(document.getElementById('seguroMes')?.value) || 1;
    const proveedor = document.getElementById('seguroProveedor')?.value?.trim() || '';
    const descripcion = document.getElementById('seguroDescripcion')?.value?.trim() || '';

    if (!proyecto.seguros) proyecto.seguros = [];

    const data = { nombre, tipo, coste, moneda, mes, proveedor, descripcion };

    if (editIndex !== undefined && editIndex !== '') {
        proyecto.seguros[editIndex] = data;
    } else {
        proyecto.seguros.push(data);
    }

    cerrarModalSeguro();
    renderizarSeguros();
    guardarProyecto();
    calcularCashflow();
}

function editarSeguro(index) {
    abrirModalSeguro(index);
}

async function eliminarSeguro(index) {
    if (!(await confirmarAccion({ mensaje: '¿Eliminar este seguro?', textoConfirmar: 'Eliminar', tono: 'peligro' }))) return;
    proyecto.seguros.splice(index, 1);
    renderizarSeguros();
    guardarProyecto();
    calcularCashflow();
}

        // ============================================
        // STAKEHOLDERS
        // ============================================
// ============================================================
// Informe financiero del proyecto — portada ejecutiva + cashflow
// ============================================================

let _logoInformeActual = '';
let _logoInformeUsarWip = true;

function _claveInformeFinanciero() {
    const id = (typeof proyecto !== 'undefined' && proyecto && proyecto.id != null) ? proyecto.id : 'global';
    return `pmi_informe_financiero_${id}`;
}

function _cargarInformeFinanciero() {
    try {
        const cfg = JSON.parse(localStorage.getItem(_claveInformeFinanciero()) || 'null');
        if (cfg && typeof cfg === 'object') {
            _logoInformeActual = typeof cfg.logoDataUrl === 'string' ? cfg.logoDataUrl : '';
            _logoInformeUsarWip = cfg.usarWip !== false;
            return cfg;
        }
    } catch { /* configuración anterior no válida */ }
    _logoInformeActual = '';
    _logoInformeUsarWip = true;
    return {};
}

function _guardarInformeFinanciero(cfg) {
    try {
        localStorage.setItem(_claveInformeFinanciero(), JSON.stringify({
            destinatario: cfg.destinatario || '',
            notas: cfg.notas || '',
            modelo: ['standard', 'elegante', 'premium'].includes(cfg.modelo) ? cfg.modelo : 'standard',
            fuente: ['sans', 'serif', 'mono'].includes(cfg.fuente) ? cfg.fuente : 'sans',
            generadoPor: cfg.generadoPor || '',
            versionDocumento: cfg.versionDocumento || '1.0',
            descripcionRevision: cfg.descripcionRevision || '',
            elaboradoPor: cfg.elaboradoPor || '',
            revisadoPor: cfg.revisadoPor || '',
            aprobadoPor: cfg.aprobadoPor || '',
            logoDataUrl: _logoInformeActual || '',
            usarWip: _logoInformeUsarWip !== false
        }));
    } catch { /* logo demasiado grande o sin espacio: vale para este informe */ }
}

function _escInforme(v) {
    return typeof escapeHtml === 'function'
        ? escapeHtml(v == null ? '' : String(v))
        : String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function _fechaInforme(fecha) {
    if (!fecha) return 'No registrada';
    return typeof formatearFechaEspa === 'function' ? formatearFechaEspa(fecha) : fecha;
}

function _destinatarioPorDefecto() {
    const p = (typeof proyecto !== 'undefined' && proyecto) ? proyecto : {};
    const cliente = (p.cliente && typeof p.cliente === 'object') ? (p.cliente.nombre || '') : (p.cliente || '');
    return cliente || '';
}

function _filasCashflowInforme() {
    const cuerpo = document.getElementById('cashflowBody');
    if (!cuerpo) return [];
    return [...cuerpo.querySelectorAll('tr')].map(tr => {
        const celdas = [...tr.children].map(td => (td.textContent || '').trim().replace(/\s+/g, ' '));
        return { periodo: celdas[0] || '', ingresos: celdas[1] || '', gastos: celdas[2] || '', neto: celdas[3] || '', acumulado: celdas[4] || '' };
    });
}

/**
 * Captura el gráfico de Cashflow como imagen (JPEG reducido) para incrustarlo
 * en el informe y conservarlo en el registro. Devuelve '' si no hay gráfico.
 */
function _capturarGraficoCashflow() {
    // Termina la animación del gráfico para que la captura no salga en blanco.
    try {
        if (typeof cashflowChart !== 'undefined' && cashflowChart) {
            if (typeof cashflowChart.update === 'function') cashflowChart.update('none');
            if (typeof cashflowChart.draw === 'function') cashflowChart.draw();
        }
    } catch { /* sin gráfico */ }
    const canvas = document.getElementById('cashflowChart');
    if (!canvas || !canvas.width || !canvas.height) return '';
    try {
        const esOscuro = document.documentElement.getAttribute('data-theme') !== 'light';
        const destino = document.createElement('canvas');
        const escala = Math.min(1, 1200 / canvas.width);
        destino.width = Math.max(1, Math.round(canvas.width * escala));
        destino.height = Math.max(1, Math.round(canvas.height * escala));
        const ctx = destino.getContext('2d');
        // El gráfico usa texto claro en tema oscuro: fondo acorde para que se lea.
        ctx.fillStyle = esOscuro ? '#1F2937' : '#FFFFFF';
        ctx.fillRect(0, 0, destino.width, destino.height);
        ctx.drawImage(canvas, 0, 0, destino.width, destino.height);
        return destino.toDataURL('image/jpeg', 0.85);
    } catch {
        return '';
    }
}

function _totalesCashflowInforme() {
    const txt = id => { const el = document.getElementById(id); return el ? (el.textContent || '').trim() : ''; };
    return {
        costeTotal: txt('totalCoste'),
        ingresoTotal: txt('totalIngreso'),
        beneficio: txt('totalBeneficio'),
        necesidadFinanciacion: txt('necesidadFinanciacion'),
        totalIngresos: txt('totalIngresosFoot') || txt('totalIngreso'),
        totalGastos: txt('totalGastosFoot') || txt('totalCoste'),
        totalNeto: txt('totalNetoFoot') || txt('totalBeneficio')
    };
}

function _hitosCobroInforme() {
    const p = (typeof proyecto !== 'undefined' && proyecto) ? proyecto : {};
    const monedaVenta = p.monedaVenta || p.monedaBase || 'EUR';
    return (Array.isArray(p.hitosFinancieros) ? p.hitosFinancieros : [])
        .slice().sort((a, b) => (Number(a && a.mes) || 0) - (Number(b && b.mes) || 0))
        .map(h => {
            let importe = '';
            try {
                let valor = Number(h && h.importeFijo) > 0
                    ? Number(h.importeFijo)
                    : (Number(p.precioVenta) || 0) * (Number(h && h.porcentaje) || 0) / 100;
                const monedaHito = (h && h.moneda) || monedaVenta;
                if (monedaHito !== monedaVenta && typeof convertirEntreMonedas === 'function') {
                    valor = convertirEntreMonedas(valor, monedaVenta, monedaHito);
                }
                importe = typeof formatearMoneda === 'function' ? formatearMoneda(valor, monedaHito) : String(valor);
            } catch { importe = ''; }
            return {
                nombre: (h && (h.nombre || h.descripcion)) || 'Hito de cobro',
                mes: (h && h.mes != null) ? `Mes ${h.mes}` : '—',
                porcentaje: (h && h.porcentaje != null) ? `${h.porcentaje}%` : '—',
                importe,
                metodo: (h && h.metodoPago === 'lc') ? 'Carta de crédito' : 'Transferencia'
            };
        });
}

function _srcLogoInforme() {
    if (_logoInformeActual) return _logoInformeActual;
    return _logoInformeUsarWip ? 'LogosWIP/WIP_LOGO_BLACK.png' : '';
}

function _pintarVistaLogoInforme() {
    const img = document.getElementById('infFinLogoPreview');
    const aviso = document.getElementById('infFinLogoAviso');
    if (!img) return;
    const src = _srcLogoInforme();
    img.src = src || '';
    img.style.display = src ? 'block' : 'none';
    if (aviso) aviso.textContent = src
        ? (_logoInformeActual ? 'Logo del destinatario cargado' : 'Logo WIP')
        : 'Sin logo en portada';
}

function previsualizarLogoInforme(input) {
    const archivo = input && input.files && input.files[0];
    if (!archivo) return;
    if (!/^image\//.test(archivo.type || '')) {
        mostrarToast('Selecciona un archivo de imagen para el logo', 'error');
        return;
    }
    const url = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
        try {
            const maxAncho = 640, maxAlto = 220;
            const escala = Math.min(1, maxAncho / img.naturalWidth, maxAlto / img.naturalHeight);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.naturalWidth * escala));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * escala));
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            _logoInformeActual = canvas.toDataURL('image/png');
            _logoInformeUsarWip = false;
        } catch {
            _logoInformeActual = url;
            _logoInformeUsarWip = false;
        }
        _pintarVistaLogoInforme();
        actualizarVistaPreviaInforme();
    };
    img.onerror = () => mostrarToast('No se pudo leer la imagen del logo', 'error');
    img.src = url;
}

function usarLogoWipInforme() {
    _logoInformeActual = '';
    _logoInformeUsarWip = true;
    _pintarVistaLogoInforme();
    actualizarVistaPreviaInforme();
}

function quitarLogoInforme() {
    _logoInformeActual = '';
    _logoInformeUsarWip = false;
    _pintarVistaLogoInforme();
    actualizarVistaPreviaInforme();
}

function actualizarVistaModeloInforme() {
    const elegido = document.querySelector('input[name="infFinModelo"]:checked');
    document.querySelectorAll('.informe-modelo-card').forEach(card => {
        const input = card.closest('.informe-modelo')?.querySelector('input[name="infFinModelo"]');
        card.classList.toggle('selected', !!input && !!elegido && input.value === elegido.value);
    });
}

function _usuarioActualInforme() {
    try {
        const u = (typeof AuthSystem !== 'undefined' && AuthSystem && typeof AuthSystem.getCurrentUser === 'function') ? AuthSystem.getCurrentUser() : null;
        return (u && (u.nombre || u.email)) || '';
    } catch {
        return '';
    }
}

function abrirInformeFinanciero() {
    if (typeof proyecto === 'undefined' || !proyecto) {
        mostrarToast('No hay proyecto abierto', 'error');
        return;
    }
    // Datos financieros al día antes de capturar la tabla.
    if (typeof calcularCashflow === 'function') calcularCashflow();
    const cfg = _cargarInformeFinanciero();
    const hoy = new Date().toISOString().slice(0, 10);
    const destinatario = cfg.destinatario || _destinatarioPorDefecto();
    const html = `<div class="modal-content modal-600">
        <div class="modal-header">
            <h3 id="infFinTitulo">Informe financiero del proyecto</h3>
            <span class="close-modal" onclick="cerrarModalGeneric()" aria-label="Cerrar diálogo">&times;</span>
        </div>
        <div class="form-group">
            <span class="form-label" id="infFinModeloLabel">Modelo de informe</span>
            <div class="informe-modelos" role="radiogroup" aria-labelledby="infFinModeloLabel">
                <label class="informe-modelo">
                    <input type="radio" name="infFinModelo" value="standard" ${(!cfg.modelo || cfg.modelo === 'standard') ? 'checked' : ''} onchange="actualizarVistaModeloInforme()">
                    <span class="informe-modelo-card mock-standard">
                        <i class="mock-logo"></i><b>Informe financiero</b>
                        <i class="mock-line"></i><i class="mock-line corto"></i>
                        <small>Limpio y directo</small>
                    </span>
                </label>
                <label class="informe-modelo">
                    <input type="radio" name="infFinModelo" value="elegante" ${cfg.modelo === 'elegante' ? 'checked' : ''} onchange="actualizarVistaModeloInforme()">
                    <span class="informe-modelo-card mock-elegante">
                        <i class="mock-logo"></i><b>Informe financiero</b>
                        <i class="mock-line"></i><i class="mock-line corto"></i>
                        <small>Clásico, serif y dorado</small>
                    </span>
                </label>
                <label class="informe-modelo">
                    <input type="radio" name="infFinModelo" value="premium" ${cfg.modelo === 'premium' ? 'checked' : ''} onchange="actualizarVistaModeloInforme()">
                    <span class="informe-modelo-card mock-premium">
                        <i class="mock-logo"></i><b>Informe financiero</b>
                        <i class="mock-line"></i><i class="mock-line corto"></i>
                        <small>Oscuro y ejecutivo</small>
                    </span>
                </label>
            </div>
        </div>
        <div class="form-group">
            <span class="form-label" id="infFinFuenteLabel">Tipografía</span>
            <div class="informe-modelos informe-fuentes" role="radiogroup" aria-labelledby="infFinFuenteLabel">
                <label class="informe-modelo">
                    <input type="radio" name="infFinFuente" value="sans" ${(!cfg.fuente || cfg.fuente === 'sans') ? 'checked' : ''} onchange="actualizarVistaPreviaInforme()">
                    <span class="informe-modelo-card"><span class="fuente-muestra fuente-sans">Aa</span><b>Sans</b><small>Moderna</small></span>
                </label>
                <label class="informe-modelo">
                    <input type="radio" name="infFinFuente" value="serif" ${cfg.fuente === 'serif' ? 'checked' : ''} onchange="actualizarVistaPreviaInforme()">
                    <span class="informe-modelo-card"><span class="fuente-muestra fuente-serif">Aa</span><b>Serif</b><small>Cl&aacute;sica</small></span>
                </label>
                <label class="informe-modelo">
                    <input type="radio" name="infFinFuente" value="mono" ${cfg.fuente === 'mono' ? 'checked' : ''} onchange="actualizarVistaPreviaInforme()">
                    <span class="informe-modelo-card"><span class="fuente-muestra fuente-mono">Aa</span><b>Mono</b><small>T&eacute;cnica</small></span>
                </label>
            </div>
        </div>
        <div class="form-group">
            <span class="form-label">Vista previa</span>
            <iframe id="infFinVistaPrevia" class="informe-preview" title="Vista previa del informe" sandbox="allow-same-origin"></iframe>
            <small class="form-text">Así quedará la portada y el contenido. Cambia modelo, tipografía, logo o fechas y la vista se actualiza.</small>
        </div>
        <div class="form-row">
            <div class="form-group"><label for="infFinGeneradoPor">Generado por</label><input type="text" id="infFinGeneradoPor" value="${_escInforme(cfg.generadoPor || cfg.elaboradoPor || _usuarioActualInforme())}" maxlength="120" placeholder="Responsable del documento"></div>
            <div class="form-group"><label for="infFinVersion">Versión del documento</label><input type="text" id="infFinVersion" value="${_escInforme(cfg.versionDocumento || '1.0')}" maxlength="20"></div>
        </div>
        <div class="form-group">
            <label for="infFinDescripcionRevision">Descripción de la revisión</label>
            <input type="text" id="infFinDescripcionRevision" value="${_escInforme(cfg.descripcionRevision || 'Emisión inicial del informe')}" maxlength="240">
        </div>
        <div class="form-group">
            <label for="infFinDestinatario">Empresa destinataria</label>
            <input type="text" id="infFinDestinatario" value="${_escInforme(destinatario)}" maxlength="120" placeholder="Nombre de la empresa/cliente">
        </div>
        <div class="form-group">
            <label>Logo de la empresa destinataria</label>
            <div class="informe-logo-preview"><img id="infFinLogoPreview" alt="Logo de la empresa destinataria"><span id="infFinLogoAviso"></span></div>
            <div class="u-flex" style="gap:8px;flex-wrap:wrap;align-items:center">
                <input type="file" id="infFinLogoArchivo" accept="image/*" class="u-hidden" onchange="previsualizarLogoInforme(this)">
                <button type="button" class="btn btn-secondary btn-small" onclick="document.getElementById('infFinLogoArchivo').click()">Subir logo</button>
                <button type="button" class="btn btn-secondary btn-small" onclick="usarLogoWipInforme()">Usar logo WIP</button>
                <button type="button" class="btn btn-secondary btn-small" onclick="quitarLogoInforme()">Sin logo</button>
            </div>
        </div>
        <div class="form-row">
            <div class="form-group"><label for="infFinFechaInicio">Fecha de inicio del proyecto</label><input type="date" id="infFinFechaInicio" value="${_escInforme(proyecto.fechaInicio || '')}"></div>
            <div class="form-group"><label for="infFinFechaFin">Fecha planificada de terminación</label><input type="date" id="infFinFechaFin" value="${_escInforme(proyecto.fechaFinPlan || '')}"></div>
        </div>
        <div class="form-group">
            <label for="infFinFechaInforme">Fecha de ejecución del informe</label>
            <input type="date" id="infFinFechaInforme" value="${hoy}">
        </div>
        <div class="form-group">
            <label for="infFinNotas">Notas financieras (opcional)</label>
            <textarea id="infFinNotas" rows="3" maxlength="2000" placeholder="Condiciones, hitos de cobro, riesgos financieros…">${_escInforme(cfg.notas || '')}</textarea>
        </div>
        <div class="form-row">
            <div class="form-group"><label for="infFinElaboradoPor">Elaborado por</label><input type="text" id="infFinElaboradoPor" value="${_escInforme(cfg.elaboradoPor || cfg.generadoPor || _usuarioActualInforme())}" maxlength="120" placeholder="Quien lo hace"></div>
            <div class="form-group"><label for="infFinRevisadoPor">Revisado por</label><input type="text" id="infFinRevisadoPor" value="${_escInforme(cfg.revisadoPor || '')}" maxlength="120" placeholder="Quien lo revisa"></div>
            <div class="form-group"><label for="infFinAprobadoPor">Aprobado por</label><input type="text" id="infFinAprobadoPor" value="${_escInforme(cfg.aprobadoPor || '')}" maxlength="120" placeholder="Quien lo aprueba"></div>
        </div>
        <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" onclick="cerrarModalGeneric()">Cancelar</button>
            <button type="button" class="btn btn-primary" onclick="generarInformeFinanciero()">Generar informe</button>
        </div>
    </div>`;
    const contenedor = document.getElementById('modalContainer');
    if (!contenedor) return;
    contenedor.innerHTML = `<div class="modal u-flex" id="genericModal" aria-labelledby="infFinTitulo">${html}</div>`;
    const modal = document.getElementById('genericModal');
    if (modal && typeof window.abrirModalAccesible === 'function') window.abrirModalAccesible(modal);
    _pintarVistaLogoInforme();
    actualizarVistaModeloInforme();
    modal.querySelectorAll('input:not([type="file"]), textarea, select').forEach(el => {
        el.addEventListener('input', actualizarVistaPreviaInforme);
        el.addEventListener('change', actualizarVistaPreviaInforme);
    });
    actualizarVistaPreviaInforme();
    const dest = document.getElementById('infFinDestinatario');
    if (dest) dest.focus();
}

function _htmlInformeFinanciero(d) {
    const { codigo, nombreProyecto, destinatario, fechaInicio, fechaFinPlan: fechaFin, fechaInforme, notas, estadoTexto, moneda, condicionesPago, precioVentaTexto, logoSrc, totales, filas, hitosCobro, graficoDataUrl, generadoPor, versionDocumento, descripcionRevision, elaboradoPor, revisadoPor, aprobadoPor } = d || {};
    const modelo = ['standard', 'elegante', 'premium'].includes(d && d.modelo) ? d.modelo : 'standard';
    const fuente = ['sans', 'serif', 'mono'].includes(d && d.fuente) ? d.fuente : 'sans';
    const esc = _escInforme;
    // La ventana del informe no hereda la ruta de la app: el logo por defecto va absoluto.
    let logoSrcAbs = logoSrc || '';
    if (logoSrcAbs && !/^(data:|https?:|\/)/.test(logoSrcAbs)) {
        try { logoSrcAbs = new URL(logoSrcAbs, document.baseURI).href; } catch { /* se deja tal cual */ }
    }
    // El histórico y las firmas son páginas previas: no se numeran ni van al índice.
    const sesionesInforme = [
        { id: 'resumen', titulo: 'Resumen financiero' },
        ...(graficoDataUrl ? [{ id: 'grafico', titulo: 'Gráfico de flujo de caja' }] : []),
        ...(hitosCobro && hitosCobro.length ? [{ id: 'hitos', titulo: 'Hitos de cobro' }] : []),
        { id: 'flujo', titulo: 'Flujo de caja mensual' },
        ...(notas ? [{ id: 'notas', titulo: 'Notas financieras' }] : [])
    ].map((sesion, i) => ({ ...sesion, numero: i + 1 }));
    const numSesion = id => (sesionesInforme.find(x => x.id === id) || {}).numero || '';
    // Página de cada apartado: si el informe se midió antes de imprimir, esas
    // son las reales; si no, se estima el flujo continuo (34 filas/página).
    const paginasInforme = (d && d.paginas && typeof d.paginas === 'object')
        ? d.paginas
        : (() => {
            const paginas = { historico: 1, firmas: 1, resumen: 3, grafico: 3, hitos: 3, flujo: 3 };
            paginas.notas = 3 + Math.max(0, Math.ceil((filas ? filas.length : 0) / 34) - 1);
            return paginas;
        })();
    const paginaSesion = id => paginasInforme[id] || '';
    const logoHtml = logoSrcAbs
        ? `<img class="logo-destinatario" src="${esc(logoSrcAbs)}" alt="Logo de ${esc(destinatario || '')}">`
        : '';
    return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Informe financiero ${codigo ? esc(codigo) + ' · ' : ''}${esc(nombreProyecto)}</title>
<style>
    @page {
        size: A4;
        margin: 16mm 14mm 13mm 14mm;
        @bottom-center { content: "${esc(_fechaInforme(fechaInforme))}"; font-size: 9px; color: #64748B; vertical-align: bottom; padding-bottom: 5mm; }
        @bottom-right { content: "Página " counter(page); font-size: 9px; color: #64748B; vertical-align: bottom; padding-bottom: 5mm; }
    }
    /* La portada no lleva pie ni número: la primera página numerada es la siguiente. */
    @page :first {
        counter-reset: page 0;
        @bottom-center { content: none; }
        @bottom-right { content: none; }
    }
    .fecha-documento { string-set: docdate content(text); }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #1F2937; margin: 0; }
    .portada { min-height: 240mm; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; page-break-after: always; }
    .logo-destinatario { max-width: 240px; max-height: 90px; object-fit: contain; margin-bottom: 28px; }
    .eyebrow { letter-spacing: .35em; font-size: 11px; color: #007AFF; font-weight: 700; text-transform: uppercase; }
    .portada h1 { font-size: 34px; margin: 14px 0 8px; color: #0F172A; }
    .portada .proyecto { font-size: 19px; color: #334155; max-width: 150mm; line-height: 1.35; }
    .portada .destinatario { margin-top: 22px; font-size: 15px; color: #475569; }
    .portada .destinatario strong { color: #0F172A; }
    .fechas { margin-top: 44px; border-top: 3px solid #007AFF; border-bottom: 3px solid #007AFF; padding: 18px 10px; width: 100%; max-width: 150mm; }
    .fechas table { margin: 0 auto; border-collapse: collapse; }
    .fechas td { padding: 5px 14px; text-align: left; font-size: 13px; }
    .fechas td:first-child { color: #64748B; font-weight: 700; text-align: right; }
    .portada .empresa-emisora { margin-top: 36px; font-size: 12px; color: #64748B; }
    h2 { font-size: 17px; color: #007AFF; margin: 22px 0 8px; page-break-after: avoid; }
    table.datos { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
    table.datos th, table.datos td { border: 1px solid #CBD5E1; padding: 7px 9px; text-align: left; }
    table.datos th { background: #EFF6FF; }
    table.datos td.num { text-align: right; font-variant-numeric: tabular-nums; }
    table.datos tfoot td { font-weight: 700; background: #F8FAFC; }
    .kpis { display: table; width: 100%; border-spacing: 10px 0; margin: 0 -10px 8px; }
    .kpi { display: table-cell; border: 1px solid #CBD5E1; border-radius: 10px; padding: 12px; text-align: center; vertical-align: top; }
    .kpi .label { font-size: 10px; text-transform: uppercase; letter-spacing: .08em; color: #64748B; }
    .kpi .valor { font-size: 18px; font-weight: 700; color: #0F172A; margin-top: 4px; }
    .grafico-cashflow { width: 100%; height: auto; border: 1px solid #E2E8F0; border-radius: 10px; page-break-inside: avoid; }
    .negativo { color: #DC2626 !important; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

    /* --- Modelo Elegante: serif clásica, marco dorado --- */
    body.modelo-elegante { font-family: Georgia, 'Times New Roman', serif; }
    body.modelo-elegante .portada { border: 4px double #B9975B; padding: 28px 18px; }
    body.modelo-elegante .eyebrow { color: #8A6D3B; letter-spacing: .45em; }
    body.modelo-elegante .portada h1 { font-family: Georgia, 'Times New Roman', serif; font-weight: 400; color: #1C1917; }
    body.modelo-elegante .portada .proyecto { font-style: italic; color: #44403C; }
    body.modelo-elegante .fechas { border-top: 1px solid #B9975B; border-bottom: 1px solid #B9975B; }
    body.modelo-elegante .fechas td:first-child { color: #8A6D3B; font-weight: 400; }
    body.modelo-elegante h2 { font-family: Georgia, 'Times New Roman', serif; color: #8A6D3B; font-weight: 400; letter-spacing: .06em; }
    body.modelo-elegante table.datos th { background: #FAF6EC; }
    body.modelo-elegante .kpi .valor { font-family: Georgia, 'Times New Roman', serif; }

    /* --- Modelo Premium: portada oscura ejecutiva --- */
    body.modelo-premium { font-family: 'Segoe UI', Arial, Helvetica, sans-serif; }
    body.modelo-premium .portada { background: linear-gradient(160deg, #0B1220 0%, #14213D 60%, #1D3557 100%); color: #E2E8F0; padding: 30px 22px; }
    body.modelo-premium .logo-destinatario { background: #FFFFFF; padding: 14px 20px; border-radius: 14px; }
    body.modelo-premium .eyebrow { color: #38BDF8; }
    body.modelo-premium .portada h1 { color: #FFFFFF; font-size: 42px; font-weight: 800; letter-spacing: -.01em; }
    body.modelo-premium .portada .proyecto { color: #CBD5E1; }
    body.modelo-premium .portada .destinatario { color: #94A3B8; }
    body.modelo-premium .portada .destinatario strong { color: #FFFFFF; }
    body.modelo-premium .fechas { border-top: 3px solid #38BDF8; border-bottom: 3px solid #38BDF8; }
    body.modelo-premium .fechas td { color: #F1F5F9; }
    body.modelo-premium .fechas td:first-child { color: #94A3B8; }
    body.modelo-premium .portada .empresa-emisora { color: #94A3B8; }
    body.modelo-premium h2 { color: #0F2A44; }
    body.modelo-premium table.datos th { background: #0F2A44; color: #FFFFFF; }
    body.modelo-premium .kpi .valor { color: #0F2A44; }

    /* --- Tipografía elegida (se aplica sobre el modelo) --- */
    body.fuente-sans { font-family: 'Segoe UI', Arial, Helvetica, sans-serif; }
    body.fuente-serif { font-family: Georgia, 'Times New Roman', serif; }
    body.fuente-mono { font-family: 'Courier New', Courier, monospace; }
    body.fuente-sans .portada h1, body.fuente-sans h2 { font-family: 'Segoe UI', Arial, Helvetica, sans-serif; }
    body.fuente-serif .portada h1, body.fuente-serif h2 { font-family: Georgia, 'Times New Roman', serif; }
    body.fuente-mono .portada h1, body.fuente-mono h2 { font-family: 'Courier New', Courier, monospace; }

    .confidencialidad { border-left: 4px solid #DC2626; background: #FEF2F2; padding: 12px 14px; font-size: 12px; line-height: 1.55; margin: 4px 0 18px; page-break-inside: avoid; }
    body.modelo-premium .confidencialidad { background: #FFF7ED; }
    .indice { list-style: none; padding: 0; margin: 0 0 18px; font-size: 13px; }
    .indice li { padding: 6px 2px; border-bottom: 1px dotted #CBD5E1; }
    .indice a { color: inherit; text-decoration: none; }
    .indice a { display: flex; justify-content: space-between; gap: 16px; }
    .indice-pagina { color: #64748B; font-weight: 700; }
    #historico, #firmas, #resumen, #grafico, #hitos, #flujo, #notas { page-break-inside: avoid; }
    #indice { page-break-before: always; }
    .indice { page-break-after: always; }
    #resumen { page-break-before: always; }
    td.firma { min-width: 180px; }
    .positivo { color: #047857 !important; }
    .nota { white-space: pre-wrap; font-size: 12px; line-height: 1.5; }
    .meta { font-size: 11px; color: #64748B; margin-bottom: 8px; }
    footer { margin-top: 20px; font-size: 10px; color: #94A3B8; border-top: 1px solid #E2E8F0; padding-top: 8px; }
</style></head>
<body class="modelo-${modelo} fuente-${fuente}">
<section class="portada">
    ${logoHtml}
    <div class="eyebrow">PMI Mind · Gestión financiera</div>
    <h1>Informe financiero</h1>
    <div class="proyecto">${esc(nombreProyecto)}</div>
    ${codigo ? `<div class="meta">Ref. ${esc(codigo)}</div>` : ''}
    ${destinatario ? `<div class="destinatario">Preparado para <strong>${esc(destinatario)}</strong></div>` : ''}
    <div class="fechas">
        <table>
            <tr><td>Inicio del proyecto</td><td>${esc(_fechaInforme(fechaInicio))}</td></tr>
            <tr><td>Terminación planificada</td><td>${esc(_fechaInforme(fechaFin))}</td></tr>
            <tr><td>Ejecución del informe</td><td class="fecha-documento">${esc(_fechaInforme(fechaInforme))}</td></tr>
        </table>
    </div>
    <div class="empresa-emisora">Estado: ${esc(estadoTexto)} · Moneda base: ${esc(moneda)}</div>
</section>

<h2 id="historico">Histórico de revisiones</h2>
<table class="datos">
    <thead><tr><th>Versión del documento</th><th>Fecha</th><th>Descripción</th><th>Responsable(s)</th></tr></thead>
    <tbody><tr>
        <td>${esc(versionDocumento || '1.0')}</td>
        <td>${esc(_fechaInforme(fechaInforme))}</td>
        <td>${esc(descripcionRevision || 'Emisión inicial del informe')}</td>
        <td>${esc(generadoPor || elaboradoPor || '—')}</td>
    </tr></tbody>
</table>

<div class="confidencialidad">
    <strong>Documento confidencial.</strong>
    Este documento es confidencial y propiedad de ${esc(generadoPor || elaboradoPor || 'su autor')}.
    Queda prohibida su reproducción, distribución o comunicación a terceros sin autorización expresa del propietario,
    salvo para la finalidad para la que fue emitido.
</div>

<h2 id="firmas">Control de firmas</h2>
<table class="datos">
    <thead><tr><th>Rol</th><th>Nombre</th><th>Firma</th><th>Fecha</th></tr></thead>
    <tbody>
        <tr><td>Elaborado por</td><td>${esc(elaboradoPor || generadoPor || 'Pendiente')}</td><td class="firma">&nbsp;</td><td>${esc((elaboradoPor || generadoPor) ? _fechaInforme(fechaInforme) : '')}</td></tr>
        <tr><td>Revisado por</td><td>${esc(revisadoPor || 'Pendiente')}</td><td class="firma">&nbsp;</td><td></td></tr>
        <tr><td>Aprobado por</td><td>${esc(aprobadoPor || 'Pendiente')}</td><td class="firma">&nbsp;</td><td></td></tr>
    </tbody>
</table>

<h2 id="indice">Índice</h2>
<ol class="indice">
    ${sesionesInforme.map(ses => `<li><a href="#${ses.id}"><span>${ses.numero}. ${esc(ses.titulo)}</span><span class="indice-pagina">${paginaSesion(ses.id)}</span></a></li>`).join('')}
</ol>

<h2 id="resumen">${numSesion('resumen')}. Resumen financiero</h2>
<div class="meta">Fecha de corte: ${esc(_fechaInforme(fechaInforme))} · Moneda: ${esc(moneda)} · Proyecto: ${esc(nombreProyecto)}</div>
<div class="kpis">
    <div class="kpi"><div class="label">Coste total</div><div class="valor">${esc(totales.costeTotal || 'Sin datos')}</div></div>
    <div class="kpi"><div class="label">Ingreso total</div><div class="valor">${esc(totales.ingresoTotal || 'Sin datos')}</div></div>
    <div class="kpi"><div class="label">Beneficio</div><div class="valor">${esc(totales.beneficio || 'Sin datos')}</div></div>
    <div class="kpi"><div class="label">Necesidad de financiación</div><div class="valor">${esc(totales.necesidadFinanciacion || 'Sin datos')}</div></div>
</div>
<table class="datos">
    <tr><th>Concepto</th><th class="num">Importe</th></tr>
    <tr><td>Precio de venta (${esc(proyecto.monedaVenta || moneda)})</td><td class="num">${esc(precioVentaTexto)}</td></tr>
    <tr><td>Coste total</td><td class="num">${esc(totales.costeTotal || 'Sin datos')}</td></tr>
    <tr><td>Ingreso total</td><td class="num">${esc(totales.ingresoTotal || 'Sin datos')}</td></tr>
    <tr><td>Beneficio</td><td class="num">${esc(totales.beneficio || 'Sin datos')}</td></tr>
    <tr><td>Necesidad de financiación (saldo mínimo negativo)</td><td class="num">${esc(totales.necesidadFinanciacion || 'Sin datos')}</td></tr>
    ${condicionesPago ? `<tr><td>Condiciones de pago</td><td>${esc(condicionesPago)}</td></tr>` : ''}
</table>

${graficoDataUrl ? `<h2 id="grafico">${numSesion('grafico')}. Gráfico de flujo de caja</h2>
<img class="grafico-cashflow" src="${esc(graficoDataUrl)}" alt="Gráfico de flujo de caja del proyecto">` : ''}

${hitosCobro.length ? `<h2 id="hitos">${numSesion('hitos')}. Hitos de cobro</h2>
<table class="datos">
    <tr><th>Hito</th><th>Periodo</th><th>%</th><th class="num">Importe</th><th>Método</th></tr>
    ${hitosCobro.map(h => `<tr><td>${esc(h.nombre)}</td><td>${esc(h.mes)}</td><td>${esc(h.porcentaje)}</td><td class="num">${esc(h.importe)}</td><td>${esc(h.metodo)}</td></tr>`).join('')}
</table>` : ''}

<h2 id="flujo">${numSesion('flujo')}. Flujo de caja mensual</h2>
${filas.length ? `<table class="datos">
    <thead><tr><th>Periodo</th><th class="num">Ingresos</th><th class="num">Gastos</th><th class="num">Neto</th><th class="num">Acumulado</th></tr></thead>
    <tbody>${filas.map(f => `<tr><td>${esc(f.periodo)}</td><td class="num">${esc(f.ingresos)}</td><td class="num">${esc(f.gastos)}</td><td class="num">${esc(f.neto)}</td><td class="num">${esc(f.acumulado)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td>TOTAL</td><td class="num">${esc(totales.totalIngresos)}</td><td class="num">${esc(totales.totalGastos)}</td><td class="num">${esc(totales.totalNeto)}</td><td></td></tr></tfoot>
</table>` : '<p class="meta">Sin movimientos de cashflow registrados.</p>'}

${notas ? `<h2 id="notas">${numSesion('notas')}. Notas financieras</h2><p class="nota">${esc(notas)}</p>` : ''}

<footer>PMI Mind · Informe financiero generado el ${esc(_fechaInforme(fechaInforme))}. Los importes proceden del cashflow del proyecto a la fecha de corte indicada.</footer>
<script>window.onload = function () { setTimeout(function () { window.print(); }, 500); };<\/script>
</body></html>`;
}

async function _logoInformeComoDataUrl(src) {
    if (!src || src.startsWith('data:')) return src || '';
    try {
        const r = await fetch(src);
        if (!r.ok) return src;
        const blob = await r.blob();
        return await new Promise((resolve, rechazar) => {
            const lector = new FileReader();
            lector.onload = () => resolve(String(lector.result || src));
            lector.onerror = () => rechazar(new Error('logo'));
            lector.readAsDataURL(blob);
        });
    } catch {
        return src;
    }
}

/** Lee la configuración actual del modal y compone los datos del informe. */
function _leerDatosInformeFinanciero() {
    const valor = id => { const el = document.getElementById(id); return el ? (el.value || '').trim() : ''; };
    const modeloEl = document.querySelector('input[name="infFinModelo"]:checked');
    const fuenteEl = document.querySelector('input[name="infFinFuente"]:checked');
    const estado = (typeof normalizarEstadoProyecto === 'function')
        ? normalizarEstadoProyecto(proyecto.estado)
        : (proyecto.estado || 'en_curso');
    const moneda = proyecto.monedaBase || 'EUR';
    const generadoPor = valor('infFinGeneradoPor') || _usuarioActualInforme();
    return {
        codigo: '',
        modelo: (modeloEl && ['standard', 'elegante', 'premium'].includes(modeloEl.value)) ? modeloEl.value : 'standard',
        fuente: (fuenteEl && ['sans', 'serif', 'mono'].includes(fuenteEl.value)) ? fuenteEl.value : 'sans',
        nombreProyecto: proyecto.nombre || 'Proyecto',
        destinatario: valor('infFinDestinatario'),
        fechaInicio: valor('infFinFechaInicio'),
        fechaFinPlan: valor('infFinFechaFin'),
        fechaInforme: valor('infFinFechaInforme') || new Date().toISOString().slice(0, 10),
        notas: valor('infFinNotas'),
        generadoPor,
        versionDocumento: valor('infFinVersion') || '1.0',
        descripcionRevision: valor('infFinDescripcionRevision') || 'Emisión inicial del informe',
        elaboradoPor: valor('infFinElaboradoPor') || generadoPor,
        revisadoPor: valor('infFinRevisadoPor'),
        aprobadoPor: valor('infFinAprobadoPor'),
        estadoTexto: estado === 'cerrado' ? 'Cerrado' : (estado === 'planificado' ? 'Planificado' : 'En curso'),
        moneda,
        monedaVenta: proyecto.monedaVenta || moneda,
        condicionesPago: proyecto.condicionesPago || '',
        precioVentaTexto: (typeof formatearMoneda === 'function') ? formatearMoneda(Number(proyecto.precioVenta) || 0, proyecto.monedaVenta || moneda) : '',
        logoSrc: _srcLogoInforme(),
        totales: _totalesCashflowInforme(),
        filas: _filasCashflowInforme(),
        hitosCobro: _hitosCobroInforme(),
        graficoDataUrl: _capturarGraficoCashflow()
    };
}

let _previaTimer = null;
/** Actualiza la vista previa del modal con los valores actuales (con debounce). */
function actualizarVistaPreviaInforme() {
    const iframe = document.getElementById('infFinVistaPrevia');
    if (!iframe) return;
    clearTimeout(_previaTimer);
    _previaTimer = setTimeout(() => {
        try {
            const datos = _leerDatosInformeFinanciero();
            const html = _htmlInformeFinanciero(datos).replace(/<script>[\s\S]*?<\/script>/g, '');
            iframe.srcdoc = html;
        } catch (e) {
            console.warn('[Informe financiero] Vista previa no disponible:', e);
        }
    }, 250);
}

/**
 * Mide en un iframe oculto (ancho útil A4) en qué página cae cada apartado,
 * para que el índice sea exacto aunque las secciones vayan seguidas.
 */
function _medirPaginasInforme(html) {
    return new Promise(resolve => {
        const iframe = document.createElement('iframe');
        iframe.title = 'Medición de páginas del informe';
        iframe.style.cssText = 'position:fixed;left:-99999px;top:0;width:688px;height:1123px;visibility:hidden';
        iframe.setAttribute('sandbox', 'allow-same-origin');
        let terminado = false;
        const terminar = (paginas) => {
            if (terminado) return;
            terminado = true;
            iframe.remove();
            resolve(paginas);
        };
        iframe.onload = () => {
            try {
                const doc = iframe.contentDocument;
                const win = iframe.contentWindow;
                const orden = ['historico', 'firmas', 'indice', 'resumen', 'grafico', 'hitos', 'flujo', 'notas'];
                const tops = {};
                orden.forEach(id => {
                    const el = doc.getElementById(id);
                    if (el) tops[id] = el.getBoundingClientRect().top + (win.scrollY || 0);
                });
                const altoPagina = 268 * 96 / 25.4; // 268 mm útiles a 96 dpi
                const paginas = {};
                let pagina = 1;
                let cursor = 0;
                let anterior = null;
                orden.forEach(id => {
                    if (tops[id] == null) return;
                    if (anterior == null) { anterior = tops[id]; paginas[id] = pagina; return; }
                    cursor += tops[id] - anterior;
                    anterior = tops[id];
                    if (id === 'indice' || id === 'resumen') { pagina++; cursor = 0; }
                    else {
                        while (cursor >= altoPagina) { pagina++; cursor -= altoPagina; }
                    }
                    paginas[id] = pagina;
                });
                terminar(paginas);
            } catch {
                terminar(null);
            }
        };
        iframe.srcdoc = html;
        document.body.appendChild(iframe);
        setTimeout(() => terminar(null), 4000);
    });
}

async function generarInformeFinanciero() {
    if (typeof proyecto === 'undefined' || !proyecto) {
        mostrarToast('No hay proyecto abierto', 'error');
        return;
    }
    const datosInforme = _leerDatosInformeFinanciero();
    if (!datosInforme.destinatario) {
        mostrarToast('Indica la empresa destinataria del informe', 'error');
        const campo = document.getElementById('infFinDestinatario');
        if (campo) campo.focus();
        return;
    }
    const { notas, modelo, fuente, generadoPor, versionDocumento, descripcionRevision, elaboradoPor, revisadoPor, aprobadoPor } = datosInforme;
    // El logo por defecto se incrusta como imagen: la ventana del informe no hereda la ruta.
    const logoResuelto = await _logoInformeComoDataUrl(datosInforme.logoSrc);
    if (logoResuelto.startsWith('data:')) { _logoInformeActual = logoResuelto; _logoInformeUsarWip = false; datosInforme.logoSrc = logoResuelto; }
    _guardarInformeFinanciero({ destinatario: datosInforme.destinatario, notas, modelo, fuente, generadoPor, versionDocumento, descripcionRevision, elaboradoPor, revisadoPor, aprobadoPor });

    // Medir la paginación real (sin el script de impresión) y fijarla en el registro.
    const htmlMedicion = _htmlInformeFinanciero(datosInforme).replace(/<script>[\s\S]*?<\/script>/g, '');
    const paginasMedidas = await _medirPaginasInforme(htmlMedicion);
    if (paginasMedidas) datosInforme.paginas = paginasMedidas;
    const registro = _registrarInformeFinanciero(datosInforme);
    const ventana = window.open('', '_blank');
    if (!ventana) {
        mostrarToast(`El navegador bloqueó la ventana del informe (registrado como ${registro.codigo})`, 'error');
        return;
    }
    ventana.document.write(_htmlInformeFinanciero(registro.datos));
    ventana.document.close();
    if (typeof cerrarModalGeneric === 'function') cerrarModalGeneric();
    mostrarToast(`Informe ${registro.codigo} generado y guardado en el registro`, 'success');
}

// ------------------------------------------------------------
// Registro de informes financieros generados (persistente en el proyecto)
// ------------------------------------------------------------

function _informesFinancieros() {
    if (typeof proyecto === 'undefined' || !proyecto) return [];
    if (!Array.isArray(proyecto.informesFinancieros)) proyecto.informesFinancieros = [];
    return proyecto.informesFinancieros;
}

/** Código correlativo por año de ejecución: INF-2026-001, INF-2026-002… */
function _siguienteCodigoInforme(fechaInforme) {
    const anio = /^\d{4}/.test(String(fechaInforme || '')) ? String(fechaInforme).slice(0, 4) : String(new Date().getFullYear());
    let maximo = 0;
    _informesFinancieros().forEach(r => {
        const m = /^INF-(\d{4})-(\d+)$/.exec(String((r && r.codigo) || ''));
        if (m && m[1] === anio) maximo = Math.max(maximo, parseInt(m[2], 10) || 0);
    });
    return `INF-${anio}-${String(maximo + 1).padStart(3, '0')}`;
}

/** Guarda una copia del informe en el proyecto (con su código) y lo devuelve. */
function _registrarInformeFinanciero(datos) {
    const codigo = _siguienteCodigoInforme(datos && datos.fechaInforme);
    const registro = {
        id: (typeof generarUUID === 'function') ? generarUUID() : `inf-${Date.now()}`,
        codigo,
        creadoEn: new Date().toISOString(),
        datos: { ...(datos || {}), codigo }
    };
    _informesFinancieros().push(registro);
    if (typeof guardarProyecto === 'function') guardarProyecto();
    if (typeof registrarBitacora === 'function') {
        registrarBitacora('informe_financiero', registro.id, 'generar', null, {
            codigo, destinatario: registro.datos.destinatario || '', fechaInforme: registro.datos.fechaInforme || null
        });
    }
    return registro;
}

/** Abre un informe ya registrado, tal como se generó. */
function abrirInformeFinancieroRegistrado(id) {
    const registro = _informesFinancieros().find(r => String(r.id) === String(id));
    if (!registro) {
        mostrarToast('Ese informe ya no está en el registro', 'error');
        return;
    }
    const ventana = window.open('', '_blank');
    if (!ventana) {
        mostrarToast('El navegador bloqueó la ventana del informe', 'error');
        return;
    }
    ventana.document.write(_htmlInformeFinanciero(registro.datos));
    ventana.document.close();
}

/** Lista los informes guardados del proyecto (el más reciente primero). */
function abrirRegistroInformesFinancieros() {
    if (typeof proyecto === 'undefined' || !proyecto) {
        mostrarToast('No hay proyecto abierto', 'error');
        return;
    }
    const lista = _informesFinancieros().slice().reverse();
    const filas = lista.map(r => {
        const d = r.datos || {};
        const idSeguro = _escInforme(String(r.id));
        return `<tr>
            <td><button type="button" class="ent-codigo-btn" data-id="${idSeguro}" onclick="abrirInformeFinancieroRegistrado(this.dataset.id)" title="Ver informe ${escCodigo(r.codigo)}">${_escInforme(r.codigo || '—')}</button></td>
            <td>${_escInforme(_fechaInforme(d.fechaInforme))}</td>
            <td>${_escInforme(d.destinatario || '—')}</td>
            <td>${_escInforme((d.totales && d.totales.ingresoTotal) || 'Sin datos')}</td>
            <td>${_escInforme((d.totales && d.totales.beneficio) || 'Sin datos')}</td>
            <td><button type="button" class="btn btn-secondary btn-small" data-id="${idSeguro}" onclick="abrirInformeFinancieroRegistrado(this.dataset.id)" aria-label="Ver informe ${escCodigo(r.codigo)}">Ver</button>
            <button type="button" class="btn btn-danger btn-small" data-id="${idSeguro}" onclick="eliminarInformeFinanciero(this.dataset.id)" aria-label="Eliminar informe ${escCodigo(r.codigo)}">Eliminar</button></td>
        </tr>`;
    }).join('');
    function escCodigo(c) { return _escInforme(c || ''); }
    const html = `<div class="modal-content modal-600">
        <div class="modal-header">
            <h3 id="registroInfFinTitulo">Informes financieros generados</h3>
            <span class="close-modal" onclick="cerrarModalGeneric()" aria-label="Cerrar diálogo">&times;</span>
        </div>
        ${lista.length ? `<table class="data-table"><thead><tr><th scope="col">Código</th><th scope="col">Fecha del informe</th><th scope="col">Destinatario</th><th scope="col">Ingreso total</th><th scope="col">Beneficio</th><th scope="col">Acciones</th></tr></thead><tbody>${filas}</tbody></table>`
            : '<p class="u-text-muted">Todavía no hay informes financieros guardados para este proyecto. Genera el primero con el botón de informe.</p>'}
        <div class="modal-footer-actions">
            <button type="button" class="btn btn-secondary" onclick="cerrarModalGeneric()">Cerrar</button>
            <button type="button" class="btn btn-primary" onclick="cerrarModalGeneric(); abrirInformeFinanciero()">Nuevo informe</button>
        </div>
    </div>`;
    const contenedor = document.getElementById('modalContainer');
    if (!contenedor) return;
    contenedor.innerHTML = `<div class="modal u-flex" id="genericModal" aria-labelledby="registroInfFinTitulo">${html}</div>`;
    const modal = document.getElementById('genericModal');
    if (modal && typeof window.abrirModalAccesible === 'function') window.abrirModalAccesible(modal);
}

async function eliminarInformeFinanciero(id) {
    const registro = _informesFinancieros().find(r => String(r.id) === String(id));
    if (!registro) return;
    const confirmado = (typeof confirmarAccion === 'function')
        ? await confirmarAccion({
            titulo: 'Eliminar informe',
            mensaje: `Se eliminará el informe ${_escInforme(registro.codigo || '')} del registro.`,
            detalle: 'El documento ya descargado como PDF no se ve afectado.',
            textoConfirmar: 'Eliminar',
            tono: 'peligro'
        })
        : confirm(`Se eliminará el informe ${registro.codigo || ''} del registro. ¿Continuar?`);
    if (!confirmado) return;
    proyecto.informesFinancieros = _informesFinancieros().filter(r => String(r.id) !== String(id));
    if (typeof guardarProyecto === 'function') guardarProyecto();
    if (typeof registrarBitacora === 'function') registrarBitacora('informe_financiero', id, 'eliminar', { codigo: registro.codigo }, null);
    mostrarToast(`Informe ${registro.codigo || ''} eliminado del registro`, 'success');
    abrirRegistroInformesFinancieros();
}

window.abrirInformeFinanciero = abrirInformeFinanciero;
window.actualizarVistaModeloInforme = actualizarVistaModeloInforme;
window.actualizarVistaPreviaInforme = actualizarVistaPreviaInforme;
window.abrirRegistroInformesFinancieros = abrirRegistroInformesFinancieros;
window.abrirInformeFinancieroRegistrado = abrirInformeFinancieroRegistrado;
window.eliminarInformeFinanciero = eliminarInformeFinanciero;
window.generarInformeFinanciero = generarInformeFinanciero;
window.previsualizarLogoInforme = previsualizarLogoInforme;
window.usarLogoWipInforme = usarLogoWipInforme;
window.quitarLogoInforme = quitarLogoInforme;
