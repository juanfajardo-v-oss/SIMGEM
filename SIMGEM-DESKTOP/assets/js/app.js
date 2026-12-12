
// =============================================
// APLICACIÓN PRINCIPAL SIMGEM - DESKTOP
// Sistema de Gestión de Mantenimiento
// Conexión centralizada mediante API y PostgreSQL
// =============================================

// =============================================
// 1. CONFIGURACIÓN Y COMUNICACIÓN CON LA API
// =============================================

const API = window.simgemDesktop;

let activos = [];
let mantenimientos = [];
let tecnicos = [];
let ordenes = [];

function extraerLista(respuesta, propiedad) {
    if (Array.isArray(respuesta)) return respuesta;
    if (Array.isArray(respuesta?.[propiedad])) return respuesta[propiedad];
    return [];
}

function mostrarError(error, elemento) {
    console.error("Error SIMGEM:", error);

    if (elemento) {
        elemento.textContent =
            error.message || "No fue posible completar la operación.";
        elemento.className = "text-danger mt-3";
    }
}

async function consultar(endpoint) {
    if (!API) {
        throw new Error("No está disponible la conexión con SIMGEM Desktop.");
    }
    return API.consultar(endpoint);
}

async function registrar(endpoint, datos) {
    return API.registrar(endpoint, datos);
}

async function actualizar(endpoint, datos) {
    return API.actualizar(endpoint, datos);
}

// =============================================
// 2. NORMALIZACIÓN DE DATOS
// =============================================

function normalizarActivo(a) {
    return {
        codigo: a.codigo ?? a.codigo_activo ?? "",
        nombre: a.nombre ?? "",
        tipo: a.tipo ?? "",
        estado: a.estado ?? "Activo"
    };
}

function normalizarMantenimiento(m) {
    return {
        id: m.id ?? m.mantenimiento_id ?? m.mantenimientoId ?? null,
        codigoActivo: m.codigoActivo ?? m.codigo_activo ?? "",
        tipo: m.tipo ?? m.tipo_mantenimiento ?? "",
        fecha: m.fecha ?? "",
        descripcion: m.descripcion ?? "",
        estado: m.estado ?? "Pendiente"
    };
}

function normalizarTecnico(t) {
    return {
        documento: String(t.documento ?? t.tecnico_documento ?? ""),
        nombre: t.nombre ?? "",
        especialidad: t.especialidad ?? "",
        telefono: t.telefono ?? "",
        estado: t.estado ?? "Activo"
    };
}

function normalizarOrden(o) {
    return {
        numero: o.numero ?? o.numero_orden ?? "",
        codigoActivo: o.codigoActivo ?? o.codigo_activo ?? "",
        tipoMantenimiento: o.tipoMantenimiento ?? o.tipo_mantenimiento ?? "",
        tecnicoNombre: o.tecnicoNombre ?? o.tecnico_nombre ?? "",
        actividad: o.actividad ?? "",
        estado: o.estado ?? "Pendiente"
    };
}

// =============================================
// 3. CARGA DE INFORMACIÓN DESDE POSTGRESQL
// =============================================

async function cargarActivos() {
    const respuesta = await consultar("/activos");
    activos = extraerLista(respuesta, "activos").map(normalizarActivo);
    mostrarActivos();
}

async function cargarMantenimientos() {
    const respuesta = await consultar("/mantenimientos");
    mantenimientos = extraerLista(respuesta, "mantenimientos")
        .map(normalizarMantenimiento);
    mostrarMantenimientos();
}

async function cargarTecnicos() {
    const respuesta = await consultar("/tecnicos");
    tecnicos = extraerLista(respuesta, "tecnicos").map(normalizarTecnico);
    mostrarTecnicos();
}

async function cargarOrdenes() {
    const respuesta = await consultar("/ordenes");
    ordenes = extraerLista(respuesta, "ordenes").map(normalizarOrden);
    mostrarOrdenes();
}

// =============================================
// 4. REGISTRO Y CONSULTA DE ACTIVOS
// =============================================

const formulario = document.getElementById("formActivo");

formulario.addEventListener("submit", async function(event) {
    event.preventDefault();

    const codigo = document.getElementById("codigo").value.trim();
    const nombre = document.getElementById("nombre").value.trim();
    const tipo = document.getElementById("tipo").value;
    const mensaje = document.getElementById("mensaje");

    try {
        await registrar("/activos", { codigo, nombre, tipo });

        mensaje.textContent = "Activo registrado correctamente.";
        mensaje.className = "text-success mt-3";

        formulario.reset();
        await cargarActivos();

    } catch (error) {
        mostrarError(error, mensaje);
    }
});

function mostrarActivos() {
    const tabla = document.getElementById("tablaActivos");
    tabla.innerHTML = "";

    activos.forEach(activo => {
        const fila = document.createElement("tr");

        [
            activo.codigo,
            activo.nombre,
            activo.tipo,
            activo.estado
        ].forEach(valor => {
            const celda = document.createElement("td");
            celda.textContent = valor ?? "";
            fila.appendChild(celda);
        });

        tabla.appendChild(fila);
    });

    document.getElementById("totalActivos").textContent = activos.length;
}

// =============================================
// 5. REGISTRO Y CONSULTA DE MANTENIMIENTOS
// =============================================

const formularioMantenimiento =
    document.getElementById("formMantenimiento");

formularioMantenimiento.addEventListener("submit", async function(event) {
    event.preventDefault();

    const codigo = document.getElementById("codigoActivo").value.trim();
    const tipo = document.getElementById("tipoMantenimiento").value;
    const fecha = document.getElementById("fechaMantenimiento").value;
    const descripcion =
        document.getElementById("descripcionMantenimiento").value.trim();

    const mensaje = document.getElementById("mensajeMantenimiento");

    const activoExiste = activos.some(a => a.codigo === codigo);

    if (!activoExiste) {
        mensaje.textContent =
            "El código del activo no se encuentra registrado.";
        mensaje.className = "text-danger mt-3";
        return;
    }

    try {
        await registrar("/mantenimientos", {
            codigoActivo: codigo,
            tipo,
            fecha,
            descripcion
        });

        mensaje.textContent = "Mantenimiento registrado correctamente.";
        mensaje.className = "text-success mt-3";

        formularioMantenimiento.reset();

        await cargarMantenimientos();
        actualizarOpcionesOrdenes();
        await mostrarReportes();

    } catch (error) {
        mostrarError(error, mensaje);
    }
});

function mostrarMantenimientos() {
    const tabla = document.getElementById("tablaMantenimientos");
    tabla.innerHTML = "";

    mantenimientos.forEach(mantenimiento => {
        const fila = document.createElement("tr");

        [
            mantenimiento.codigoActivo,
            mantenimiento.tipo,
            mantenimiento.fecha,
            mantenimiento.descripcion,
            mantenimiento.estado
        ].forEach(valor => {
            const celda = document.createElement("td");
            celda.textContent = valor ?? "";
            fila.appendChild(celda);
        });

        tabla.appendChild(fila);
    });

    const pendientes = mantenimientos.filter(
        m => m.estado === "Pendiente"
    ).length;

    document.getElementById("totalMantenimientos").textContent = pendientes;
}

// =============================================
// 6. REGISTRO Y CONSULTA DE TÉCNICOS
// =============================================

const formularioTecnico = document.getElementById("formTecnico");

formularioTecnico.addEventListener("submit", async function(event) {
    event.preventDefault();

    const documento =
        document.getElementById("documentoTecnico").value.trim();

    const nombre =
        document.getElementById("nombreTecnico").value.trim();

    const especialidad =
        document.getElementById("especialidadTecnico").value;

    const telefono =
        document.getElementById("telefonoTecnico").value.trim();

    const mensaje = document.getElementById("mensajeTecnico");

    try {
        await registrar("/tecnicos", {
            documento,
            nombre,
            especialidad,
            telefono
        });

        mensaje.textContent = "Técnico registrado correctamente.";
        mensaje.className = "text-success mt-3";

        formularioTecnico.reset();

        await cargarTecnicos();
        actualizarOpcionesOrdenes();

    } catch (error) {
        mostrarError(error, mensaje);
    }
});

function mostrarTecnicos() {
    const tabla = document.getElementById("tablaTecnicos");
    tabla.innerHTML = "";

    tecnicos.forEach(tecnico => {
        const fila = document.createElement("tr");

        [
            tecnico.documento,
            tecnico.nombre,
            tecnico.especialidad,
            tecnico.telefono,
            tecnico.estado
        ].forEach(valor => {
            const celda = document.createElement("td");
            celda.textContent = valor ?? "";
            fila.appendChild(celda);
        });

        tabla.appendChild(fila);
    });
}

// =============================================
// 7. ACTUALIZAR LISTAS PARA ÓRDENES
// =============================================

function actualizarOpcionesOrdenes() {
    const seleccionMantenimiento =
        document.getElementById("seleccionMantenimiento");

    const tecnicoAsignado =
        document.getElementById("tecnicoAsignado");

    seleccionMantenimiento.innerHTML =
        '<option value="">Seleccione un mantenimiento</option>';

    tecnicoAsignado.innerHTML =
        '<option value="">Seleccione un técnico</option>';

    mantenimientos.forEach(mantenimiento => {
        const opcion = document.createElement("option");

        // Se utiliza el ID real de PostgreSQL.
        opcion.value = mantenimiento.id ?? "";

        opcion.textContent =
            `${mantenimiento.codigoActivo} - ${mantenimiento.tipo} - ${mantenimiento.fecha}`;

        opcion.disabled = mantenimiento.id == null;

        seleccionMantenimiento.appendChild(opcion);
    });

    tecnicos.forEach(tecnico => {
        const opcion = document.createElement("option");

        opcion.value = tecnico.documento;
        opcion.textContent =
            `${tecnico.nombre} - ${tecnico.especialidad}`;

        tecnicoAsignado.appendChild(opcion);
    });
}

// =============================================
// 8. CREACIÓN DE ÓRDENES DE TRABAJO
// =============================================

const formularioOrden = document.getElementById("formOrden");

formularioOrden.addEventListener("submit", async function(event) {
    event.preventDefault();

    const mantenimientoId =
        document.getElementById("seleccionMantenimiento").value;

    const tecnicoDocumento =
        document.getElementById("tecnicoAsignado").value;

    const actividad =
        document.getElementById("actividadOrden").value.trim();

    const mensaje = document.getElementById("mensajeOrden");

    if (!mantenimientoId) {
        mensaje.textContent = "Seleccione un mantenimiento.";
        mensaje.className = "text-danger mt-3";
        return;
    }

    if (!tecnicoDocumento) {
        mensaje.textContent = "Seleccione un técnico.";
        mensaje.className = "text-danger mt-3";
        return;
    }

    try {
        await registrar("/ordenes", {
            mantenimientoId: Number(mantenimientoId),
            tecnicoDocumento,
            actividad
        });

        mensaje.textContent = "Orden de trabajo registrada correctamente.";
        mensaje.className = "text-success mt-3";

        formularioOrden.reset();

        await cargarOrdenes();
        await mostrarReportes();

    } catch (error) {
        mostrarError(error, mensaje);
    }
});

// =============================================
// 9. CONSULTAR Y MOSTRAR ÓRDENES
// =============================================

function mostrarOrdenes() {
    const tabla = document.getElementById("tablaOrdenes");
    tabla.innerHTML = "";

    ordenes.forEach(orden => {
        const fila = document.createElement("tr");

        [
            orden.numero,
            orden.codigoActivo,
            orden.tipoMantenimiento,
            orden.tecnicoNombre,
            orden.actividad,
            orden.estado
        ].forEach(valor => {
            const celda = document.createElement("td");
            celda.textContent = valor ?? "";
            fila.appendChild(celda);
        });

        const celdaAcciones = document.createElement("td");
        const selector = document.createElement("select");

        selector.className = "form-select";
        selector.dataset.numeroOrden = orden.numero;

        ["Pendiente", "En proceso", "Completada"].forEach(estado => {
            const opcion = document.createElement("option");
            opcion.value = estado;
            opcion.textContent = estado;
            opcion.selected = estado === orden.estado;
            selector.appendChild(opcion);
        });

        celdaAcciones.appendChild(selector);
        fila.appendChild(celdaAcciones);
        tabla.appendChild(fila);
    });
}

// =============================================
// 10. ACTUALIZAR ESTADO DE LAS ÓRDENES
// =============================================

const tablaOrdenes = document.getElementById("tablaOrdenes");

tablaOrdenes.addEventListener("change", async function(event) {
    if (!event.target.matches("select[data-numero-orden]")) return;

    const selector = event.target;
    const numero = selector.dataset.numeroOrden;
    const nuevoEstado = selector.value;

    try {
        await actualizar(
            `/ordenes/${encodeURIComponent(numero)}/estado`,
            { estado: nuevoEstado }
        );

        await cargarOrdenes();
        await cargarMantenimientos();
        await mostrarReportes();

    } catch (error) {
        alert(error.message || "No fue posible actualizar la orden.");
        await cargarOrdenes();
    }
});

// =============================================
// 11. FILTROS DE REPORTES
// =============================================

function obtenerParametrosFiltros() {
    const parametros = new URLSearchParams();

    const codigoActivo =
        document.getElementById("filtroActivo").value.trim();

    const estado =
        document.getElementById("filtroEstado").value;

    const desde =
        document.getElementById("filtroFechaDesde").value;

    const hasta =
        document.getElementById("filtroFechaHasta").value;

    if (codigoActivo) parametros.set("codigoActivo", codigoActivo);
    if (estado) parametros.set("estado", estado);
    if (desde) parametros.set("desde", desde);
    if (hasta) parametros.set("hasta", hasta);

    return parametros.toString();
}

async function obtenerMantenimientosFiltrados() {
    const parametros = obtenerParametrosFiltros();
    const endpoint = "/reportes/mantenimientos" +
        (parametros ? `?${parametros}` : "");

    const respuesta = await consultar(endpoint);

    return extraerLista(respuesta, "mantenimientos")
        .map(normalizarMantenimiento);
}

// =============================================
// 12. INDICADORES Y TABLA DE REPORTES
// =============================================

async function mostrarReportes() {
    const tabla = document.getElementById("tablaReportes");
    const mensaje = document.getElementById("mensajeReportes");

    try {
        const [resumen, resultados] = await Promise.all([
            consultar("/reportes/resumen"),
            obtenerMantenimientosFiltrados()
        ]);

        document.getElementById("reporteTotalMantenimientos").textContent =
            resumen.total_mantenimientos ?? 0;

        document.getElementById("reportePendientes").textContent =
            resumen.mantenimientos_pendientes ?? 0;

        document.getElementById("reporteCompletados").textContent =
            resumen.mantenimientos_completados ?? 0;

        document.getElementById("reporteEnProceso").textContent =
            resumen.ordenes_en_proceso ?? 0;

        tabla.innerHTML = "";

        if (resultados.length === 0) {
            const fila = document.createElement("tr");
            const celda = document.createElement("td");

            celda.colSpan = 5;
            celda.textContent =
                "No se encontraron mantenimientos con los filtros seleccionados.";
            celda.className = "text-center text-muted";

            fila.appendChild(celda);
            tabla.appendChild(fila);

            mensaje.textContent = "No hay resultados para mostrar.";
            mensaje.className = "text-muted mt-2";
            return;
        }

        resultados.forEach(mantenimiento => {
            const fila = document.createElement("tr");

            [
                mantenimiento.codigoActivo,
                mantenimiento.tipo,
                mantenimiento.fecha,
                mantenimiento.descripcion,
                mantenimiento.estado
            ].forEach(valor => {
                const celda = document.createElement("td");
                celda.textContent = valor ?? "";
                fila.appendChild(celda);
            });

            tabla.appendChild(fila);
        });

        mensaje.textContent =
            `Se encontraron ${resultados.length} mantenimiento(s).`;

        mensaje.className = "text-success mt-2";

    } catch (error) {
        mostrarError(error, mensaje);
    }
}

// =============================================
// 13. ACTIVAR FILTROS AUTOMÁTICOS
// =============================================

document.getElementById("filtroActivo")
    .addEventListener("input", mostrarReportes);

document.getElementById("filtroEstado")
    .addEventListener("change", mostrarReportes);

document.getElementById("filtroFechaDesde")
    .addEventListener("change", mostrarReportes);

document.getElementById("filtroFechaHasta")
    .addEventListener("change", mostrarReportes);

// =============================================
// 14. LIMPIAR FILTROS
// =============================================

document.getElementById("btnLimpiarFiltros")
    .addEventListener("click", function() {
        document.getElementById("filtroActivo").value = "";
        document.getElementById("filtroEstado").value = "";
        document.getElementById("filtroFechaDesde").value = "";
        document.getElementById("filtroFechaHasta").value = "";

        mostrarReportes();
    });

// =============================================
// 15. EXPORTAR REPORTES A CSV
// =============================================

document.getElementById("btnExportarReporte")
    .addEventListener("click", async function() {
        try {
            const resultados = await obtenerMantenimientosFiltrados();

            if (resultados.length === 0) {
                alert("No hay registros para exportar.");
                return;
            }

            const encabezados = [
                "Activo",
                "Tipo de mantenimiento",
                "Fecha",
                "Descripción",
                "Estado"
            ];

            const filas = resultados.map(mantenimiento => [
                mantenimiento.codigoActivo,
                mantenimiento.tipo,
                mantenimiento.fecha,
                mantenimiento.descripcion,
                mantenimiento.estado
            ]);

            const contenido = [encabezados, ...filas]
                .map(fila =>
                    fila.map(valor =>
                        `"${String(valor ?? "").replace(/"/g, '""')}"`
                    ).join(";")
                )
                .join("\r\n");

            const archivo = new Blob(
                ["\uFEFF" + contenido],
                { type: "text/csv;charset=utf-8;" }
            );

            const enlace = document.createElement("a");
            const url = URL.createObjectURL(archivo);

            enlace.href = url;
            enlace.download = "Reporte_SIMGEM.csv";

            document.body.appendChild(enlace);
            enlace.click();
            document.body.removeChild(enlace);

            URL.revokeObjectURL(url);

        } catch (error) {
            alert(error.message || "No fue posible exportar el reporte.");
        }
    });

// =============================================
// 16. INICIALIZACIÓN DEL SISTEMA
// =============================================

async function iniciarSIMGEM() {
    try {
        await Promise.all([
            cargarActivos(),
            cargarMantenimientos(),
            cargarTecnicos(),
            cargarOrdenes()
        ]);

        actualizarOpcionesOrdenes();
        await mostrarReportes();

        console.log("SIMGEM Desktop conectado correctamente con la API.");

    } catch (error) {
        console.error("Error al iniciar SIMGEM:", error);

        alert(
            "No fue posible conectar SIMGEM Desktop con el servidor. " +
            "Verifique que la API esté ejecutándose en el puerto 3000."
        );
    }
}

iniciarSIMGEM();
