
// =============================================
// SIMGEM - APLICACIÓN WEB
// Conexión con API central y PostgreSQL
// =============================================

const API_URL = "http://localhost:3000/api";

// =============================================
// FUNCIONES GENERALES DE CONEXIÓN
// =============================================

async function consultarAPI(ruta, opciones = {}) {
    try {
        const respuesta = await fetch(`${API_URL}${ruta}`, {
            headers: {
                "Content-Type": "application/json"
            },
            ...opciones
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || "Error en la solicitud.");
        }

        return datos;

    } catch (error) {
        console.error("Error de comunicación con la API:", error);
        throw error;
    }
}

function mostrarMensaje(elemento, mensaje, correcto = true) {
    elemento.textContent = mensaje;
    elemento.className = correcto
        ? "text-success mt-3"
        : "text-danger mt-3";
}

function manejarError(error, elemento) {
    console.error(error);

    if (elemento) {
        mostrarMensaje(
            elemento,
            error.message || "No fue posible conectar con el servidor.",
            false
        );
    } else {
        alert(error.message || "No fue posible conectar con el servidor.");
    }
}

// =============================================
// 1. ACTIVOS
// =============================================

const formularioActivo = document.getElementById("formActivo");

formularioActivo.addEventListener("submit", async function(event) {
    event.preventDefault();

    const codigo = document.getElementById("codigo").value.trim();
    const nombre = document.getElementById("nombre").value.trim();
    const tipo = document.getElementById("tipo").value;
    const mensaje = document.getElementById("mensaje");

    try {
        const resultado = await consultarAPI("/activos", {
            method: "POST",
            body: JSON.stringify({ codigo, nombre, tipo })
        });

        mostrarMensaje(mensaje, resultado.mensaje);

        formularioActivo.reset();

        await mostrarActivos();

    } catch (error) {
        manejarError(error, mensaje);
    }
});

async function mostrarActivos() {
    const tabla = document.getElementById("tablaActivos");
    const registros = await consultarAPI("/activos");

    tabla.innerHTML = "";

    registros.forEach(activo => {
        const fila = document.createElement("tr");

        [
            activo.codigo,
            activo.nombre,
            activo.tipo,
            activo.estado
        ].forEach(valor => {
            const celda = document.createElement("td");
            celda.textContent = valor;
            fila.appendChild(celda);
        });

        tabla.appendChild(fila);
    });

    document.getElementById("totalActivos").textContent =
        registros.length;
}

// =============================================
// 2. MANTENIMIENTOS
// =============================================

const formularioMantenimiento =
    document.getElementById("formMantenimiento");

formularioMantenimiento.addEventListener("submit", async function(event) {
    event.preventDefault();

    const codigoActivo =
        document.getElementById("codigoActivo").value.trim();

    const tipo =
        document.getElementById("tipoMantenimiento").value;

    const fecha =
        document.getElementById("fechaMantenimiento").value;

    const descripcion =
        document.getElementById("descripcionMantenimiento").value.trim();

    const mensaje =
        document.getElementById("mensajeMantenimiento");

    try {
        const resultado = await consultarAPI("/mantenimientos", {
            method: "POST",
            body: JSON.stringify({
                codigoActivo,
                tipo,
                fecha,
                descripcion
            })
        });

        mostrarMensaje(mensaje, resultado.mensaje);

        formularioMantenimiento.reset();

        await mostrarMantenimientos();
        await actualizarOpcionesOrdenes();
        await mostrarReportes();

    } catch (error) {
        manejarError(error, mensaje);
    }
});

async function mostrarMantenimientos() {
    const tabla = document.getElementById("tablaMantenimientos");
    const registros = await consultarAPI("/mantenimientos");

    tabla.innerHTML = "";

    registros.forEach(mantenimiento => {
        const fila = document.createElement("tr");

        const fecha = String(mantenimiento.fecha).substring(0, 10);

        [
            mantenimiento.codigoActivo,
            mantenimiento.tipo,
            fecha,
            mantenimiento.descripcion,
            mantenimiento.estado
        ].forEach(valor => {
            const celda = document.createElement("td");
            celda.textContent = valor ?? "";
            fila.appendChild(celda);
        });

        tabla.appendChild(fila);
    });

    const pendientes = registros.filter(
        mantenimiento => mantenimiento.estado === "Pendiente"
    ).length;

    document.getElementById("totalMantenimientos").textContent =
        pendientes;
}

// =============================================
// 3. TÉCNICOS
// =============================================

const formularioTecnico =
    document.getElementById("formTecnico");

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

    const mensaje =
        document.getElementById("mensajeTecnico");

    try {
        const resultado = await consultarAPI("/tecnicos", {
            method: "POST",
            body: JSON.stringify({
                documento,
                nombre,
                especialidad,
                telefono
            })
        });

        mostrarMensaje(mensaje, resultado.mensaje);

        formularioTecnico.reset();

        await mostrarTecnicos();
        await actualizarOpcionesOrdenes();

    } catch (error) {
        manejarError(error, mensaje);
    }
});

async function mostrarTecnicos() {
    const tabla = document.getElementById("tablaTecnicos");
    const registros = await consultarAPI("/tecnicos");

    tabla.innerHTML = "";

    registros.forEach(tecnico => {
        const fila = document.createElement("tr");

        [
            tecnico.documento,
            tecnico.nombre,
            tecnico.especialidad,
            tecnico.telefono || "",
            tecnico.estado
        ].forEach(valor => {
            const celda = document.createElement("td");
            celda.textContent = valor;
            fila.appendChild(celda);
        });

        tabla.appendChild(fila);
    });
}

// =============================================
// 4. LISTAS PARA ÓRDENES
// =============================================

async function actualizarOpcionesOrdenes() {
    const seleccionMantenimiento =
        document.getElementById("seleccionMantenimiento");

    const tecnicoAsignado =
        document.getElementById("tecnicoAsignado");

    const mantenimientos =
        await consultarAPI("/mantenimientos");

    const tecnicos =
        await consultarAPI("/tecnicos");

    seleccionMantenimiento.innerHTML =
        '<option value="">Seleccione un mantenimiento</option>';

    tecnicoAsignado.innerHTML =
        '<option value="">Seleccione un técnico</option>';

    mantenimientos.forEach(mantenimiento => {
        const opcion = document.createElement("option");

        opcion.value = mantenimiento.id;

        opcion.textContent =
            `${mantenimiento.codigoActivo} - ${mantenimiento.tipo} - ${String(mantenimiento.fecha).substring(0, 10)}`;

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
// 5. CREACIÓN DE ÓRDENES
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

    try {
        const resultado = await consultarAPI("/ordenes", {
            method: "POST",
            body: JSON.stringify({
                mantenimientoId: Number(mantenimientoId),
                tecnicoDocumento,
                actividad
            })
        });

        mostrarMensaje(mensaje, resultado.mensaje);

        formularioOrden.reset();

        await mostrarOrdenes();
        await mostrarReportes();

    } catch (error) {
        manejarError(error, mensaje);
    }
});

// =============================================
// 6. CONSULTA DE ÓRDENES
// =============================================

async function mostrarOrdenes() {
    const tabla = document.getElementById("tablaOrdenes");
    const ordenes = await consultarAPI("/ordenes");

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

        [
            "Pendiente",
            "En proceso",
            "Completada"
        ].forEach(estado => {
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
// 7. ACTUALIZAR ESTADO DE LAS ÓRDENES
// =============================================

document.getElementById("tablaOrdenes")
    .addEventListener("change", async function(event) {

        if (!event.target.matches("select[data-numero-orden]")) {
            return;
        }

        const selector = event.target;
        const numero = selector.dataset.numeroOrden;
        const nuevoEstado = selector.value;

        try {
            const resultado = await consultarAPI(
                `/ordenes/${encodeURIComponent(numero)}/estado`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ estado: nuevoEstado })
                }
            );

            console.log(resultado.mensaje);

            await mostrarOrdenes();
            await mostrarMantenimientos();
            await mostrarReportes();

        } catch (error) {
            manejarError(error);
            await mostrarOrdenes();
        }
    });

// =============================================
// 8. REPORTES
// =============================================

async function obtenerMantenimientosFiltrados() {
    const codigoActivo = document
        .getElementById("filtroActivo").value.trim();

    const estado = document
        .getElementById("filtroEstado").value;

    const fechaDesde = document
        .getElementById("filtroFechaDesde").value;

    const fechaHasta = document
        .getElementById("filtroFechaHasta").value;

    const parametros = new URLSearchParams();

    if (codigoActivo) parametros.set("codigoActivo", codigoActivo);
    if (estado) parametros.set("estado", estado);
    if (fechaDesde) parametros.set("desde", fechaDesde);
    if (fechaHasta) parametros.set("hasta", fechaHasta);

    const consulta = parametros.toString();

    const ruta = consulta
        ? `/reportes/mantenimientos?${consulta}`
        : "/reportes/mantenimientos";

    const resultado = await consultarAPI(ruta);

    return resultado.mantenimientos;
}

async function mostrarReportes() {
    const mensaje = document.getElementById("mensajeReportes");

    try {
        const resumen = await consultarAPI("/reportes/resumen");

        document.getElementById("reporteTotalMantenimientos").textContent =
            resumen.total_mantenimientos;

        document.getElementById("reportePendientes").textContent =
            resumen.mantenimientos_pendientes;

        document.getElementById("reporteCompletados").textContent =
            resumen.mantenimientos_completados;

        document.getElementById("reporteEnProceso").textContent =
            resumen.ordenes_en_proceso;

        const resultados = await obtenerMantenimientosFiltrados();

        const tabla = document.getElementById("tablaReportes");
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
                String(mantenimiento.fecha).substring(0, 10),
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
        manejarError(error, mensaje);
    }
}

// =============================================
// 9. FILTROS AUTOMÁTICOS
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
// 10. LIMPIAR FILTROS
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
// 11. EXPORTAR REPORTES A CSV
// =============================================

document.getElementById("btnExportarReporte")
    .addEventListener("click", async function() {

        try {
            const resultados =
                await obtenerMantenimientosFiltrados();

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
                String(mantenimiento.fecha).substring(0, 10),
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
            manejarError(error);
        }
    });

// =============================================
// 12. INICIALIZACIÓN DEL SISTEMA
// =============================================

async function iniciarSIMGEM() {
    try {
        await mostrarActivos();
        await mostrarMantenimientos();
        await mostrarTecnicos();
        await actualizarOpcionesOrdenes();
        await mostrarOrdenes();
        await mostrarReportes();

        console.log("SIMGEM conectado correctamente con la API central.");

    } catch (error) {
        console.error("No fue posible iniciar SIMGEM:", error);

        alert(
            "No fue posible conectar SIMGEM con la API. " +
            "Verifique que el servidor esté ejecutándose."
        );
    }
}

iniciarSIMGEM();
