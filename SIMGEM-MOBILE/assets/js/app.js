/* =============================================
   SIMGEM MÓVIL
   Conexión centralizada mediante API REST
   Base de datos: PostgreSQL
   ============================================= */

const API_URL = "http://localhost:3000/api";

// Datos consultados desde la API
let activos = [];
let mantenimientos = [];
let tecnicos = [];
let ordenes = [];
let mantenimientosReporte = [];


/* =============================================
   FUNCIONES GENERALES DE COMUNICACIÓN CON API
   ============================================= */

async function solicitarAPI(endpoint, opciones = {}) {
    try {
        const respuesta = await fetch(`${API_URL}${endpoint}`, {
            ...opciones,
            headers: {
                "Content-Type": "application/json",
                ...(opciones.headers || {})
            }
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
    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.className = correcto
        ? "text-success mt-3"
        : "text-danger mt-3";
}


/* =============================================
   1. ACTIVOS
   ============================================= */

async function cargarActivos() {
    activos = await solicitarAPI("/activos");
    mostrarActivos();
}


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

    document.getElementById("totalActivos").textContent =
        activos.length;
}


document.getElementById("formActivo")
    .addEventListener("submit", async function(event) {
        event.preventDefault();

        const formulario = this;

        const codigo = document.getElementById("codigo").value.trim();
        const nombre = document.getElementById("nombre").value.trim();
        const tipo = document.getElementById("tipo").value;

        const mensaje = document.getElementById("mensaje");

        try {
            const resultado = await solicitarAPI("/activos", {
                method: "POST",
                body: JSON.stringify({ codigo, nombre, tipo })
            });

            mostrarMensaje(
                mensaje,
                resultado.mensaje || "Activo registrado correctamente."
            );

            formulario.reset();
            await cargarActivos();

        } catch (error) {
            mostrarMensaje(mensaje, error.message, false);
        }
    });


/* =============================================
   2. MANTENIMIENTOS
   ============================================= */

async function cargarMantenimientos() {
    mantenimientos = await solicitarAPI("/mantenimientos");
    mostrarMantenimientos();
}


function mostrarMantenimientos() {
    const tabla = document.getElementById("tablaMantenimientos");
    tabla.innerHTML = "";

    mantenimientos.forEach(mantenimiento => {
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

    const pendientes = mantenimientos.filter(
        mantenimiento => mantenimiento.estado === "Pendiente"
    ).length;

    document.getElementById("totalMantenimientos").textContent =
        pendientes;
}


document.getElementById("formMantenimiento")
    .addEventListener("submit", async function(event) {
        event.preventDefault();

        const formulario = this;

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

        if (!activos.some(activo => activo.codigo === codigoActivo)) {
            mostrarMensaje(
                mensaje,
                "El código del activo no se encuentra registrado.",
                false
            );
            return;
        }

        try {
            const resultado = await solicitarAPI("/mantenimientos", {
                method: "POST",
                body: JSON.stringify({
                    codigoActivo,
                    tipo,
                    fecha,
                    descripcion
                })
            });

            mostrarMensaje(
                mensaje,
                resultado.mensaje || "Mantenimiento registrado correctamente."
            );

            formulario.reset();

            await cargarMantenimientos();
            actualizarOpcionesOrdenes();
            await mostrarReportes();

        } catch (error) {
            mostrarMensaje(mensaje, error.message, false);
        }
    });


/* =============================================
   3. TÉCNICOS
   ============================================= */

async function cargarTecnicos() {
    tecnicos = await solicitarAPI("/tecnicos");
    mostrarTecnicos();
}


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


document.getElementById("formTecnico")
    .addEventListener("submit", async function(event) {
        event.preventDefault();

        const formulario = this;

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
            const resultado = await solicitarAPI("/tecnicos", {
                method: "POST",
                body: JSON.stringify({
                    documento,
                    nombre,
                    especialidad,
                    telefono
                })
            });

            mostrarMensaje(
                mensaje,
                resultado.mensaje || "Técnico registrado correctamente."
            );

            formulario.reset();

            await cargarTecnicos();
            actualizarOpcionesOrdenes();

        } catch (error) {
            mostrarMensaje(mensaje, error.message, false);
        }
    });


/* =============================================
   4. LISTAS PARA CREAR ÓRDENES
   ============================================= */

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


/* =============================================
   5. ÓRDENES DE TRABAJO
   ============================================= */

async function cargarOrdenes() {
    ordenes = await solicitarAPI("/ordenes");
    mostrarOrdenes();
}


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


document.getElementById("formOrden")
    .addEventListener("submit", async function(event) {
        event.preventDefault();

        const formulario = this;

        const mantenimientoId =
            document.getElementById("seleccionMantenimiento").value;

        const tecnicoDocumento =
            document.getElementById("tecnicoAsignado").value;

        const actividad =
            document.getElementById("actividadOrden").value.trim();

        const mensaje =
            document.getElementById("mensajeOrden");

        if (!mantenimientoId || !tecnicoDocumento || !actividad) {
            mostrarMensaje(
                mensaje,
                "Complete todos los campos para crear la orden.",
                false
            );
            return;
        }

        try {
            const resultado = await solicitarAPI("/ordenes", {
                method: "POST",
                body: JSON.stringify({
                    mantenimientoId,
                    tecnicoDocumento,
                    actividad
                })
            });

            mostrarMensaje(
                mensaje,
                resultado.mensaje || "Orden de trabajo creada correctamente."
            );

            formulario.reset();

            await cargarOrdenes();
            await mostrarReportes();

        } catch (error) {
            mostrarMensaje(mensaje, error.message, false);
        }
    });


/* =============================================
   6. ACTUALIZAR ESTADO DE LAS ÓRDENES
   ============================================= */

document.getElementById("tablaOrdenes")
    .addEventListener("change", async function(event) {

        if (!event.target.matches("select[data-numero-orden]")) {
            return;
        }

        const selector = event.target;
        const numero = selector.dataset.numeroOrden;
        const nuevoEstado = selector.value;

        try {
            const resultado = await solicitarAPI(
                `/ordenes/${encodeURIComponent(numero)}/estado`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ estado: nuevoEstado })
                }
            );

            console.log(
                resultado.mensaje || "Estado actualizado correctamente."
            );

            await cargarOrdenes();
            await cargarMantenimientos();
            await mostrarReportes();

        } catch (error) {
            alert(error.message);
            await cargarOrdenes();
        }
    });


/* =============================================
   7. FILTROS DE REPORTES
   ============================================= */

function obtenerParametrosFiltros() {
    const parametros = new URLSearchParams();

    const codigoActivo =
        document.getElementById("filtroActivo").value.trim();

    const estado =
        document.getElementById("filtroEstado").value;

    const fechaDesde =
        document.getElementById("filtroFechaDesde").value;

    const fechaHasta =
        document.getElementById("filtroFechaHasta").value;

    if (codigoActivo) {
        parametros.set("codigoActivo", codigoActivo);
    }

    if (estado) {
        parametros.set("estado", estado);
    }

    if (fechaDesde) {
        parametros.set("fechaDesde", fechaDesde);
    }

    if (fechaHasta) {
        parametros.set("fechaHasta", fechaHasta);
    }

    return parametros.toString();
}


async function obtenerMantenimientosFiltrados() {
    const parametros = obtenerParametrosFiltros();

    const endpoint = parametros
        ? `/reportes/mantenimientos?${parametros}`
        : "/reportes/mantenimientos";

    const resultado = await solicitarAPI(endpoint);

    return resultado.mantenimientos || [];
}


/* =============================================
   8. MOSTRAR REPORTES
   ============================================= */

async function mostrarReportes() {
    try {
        const resumen = await solicitarAPI("/reportes/resumen");

        document.getElementById("reporteTotalMantenimientos").textContent =
            resumen.total_mantenimientos ?? 0;

        document.getElementById("reportePendientes").textContent =
            resumen.mantenimientos_pendientes ?? 0;

        document.getElementById("reporteCompletados").textContent =
            resumen.mantenimientos_completados ?? 0;

        document.getElementById("reporteEnProceso").textContent =
            resumen.ordenes_en_proceso ?? 0;

        mantenimientosReporte = await obtenerMantenimientosFiltrados();

        const tabla = document.getElementById("tablaReportes");
        const mensaje = document.getElementById("mensajeReportes");

        tabla.innerHTML = "";

        if (mantenimientosReporte.length === 0) {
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

        mantenimientosReporte.forEach(mantenimiento => {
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
            `Se encontraron ${mantenimientosReporte.length} mantenimiento(s).`;

        mensaje.className = "text-success mt-2";

    } catch (error) {
        console.error("Error al cargar reportes:", error);

        const mensaje = document.getElementById("mensajeReportes");

        mensaje.textContent =
            "No fue posible consultar los reportes.";

        mensaje.className = "text-danger mt-2";
    }
}


/* =============================================
   9. ACTIVAR FILTROS AUTOMÁTICOS
   ============================================= */

document.getElementById("filtroActivo")
    .addEventListener("input", mostrarReportes);

document.getElementById("filtroEstado")
    .addEventListener("change", mostrarReportes);

document.getElementById("filtroFechaDesde")
    .addEventListener("change", mostrarReportes);

document.getElementById("filtroFechaHasta")
    .addEventListener("change", mostrarReportes);


/* =============================================
   10. LIMPIAR FILTROS
   ============================================= */

document.getElementById("btnLimpiarFiltros")
    .addEventListener("click", function() {

        document.getElementById("filtroActivo").value = "";
        document.getElementById("filtroEstado").value = "";
        document.getElementById("filtroFechaDesde").value = "";
        document.getElementById("filtroFechaHasta").value = "";

        mostrarReportes();
    });


/* =============================================
   11. EXPORTAR REPORTES A CSV
   ============================================= */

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
            alert("No fue posible exportar el reporte: " + error.message);
        }
    });


/* =============================================
   12. INICIALIZACIÓN DEL SISTEMA
   ============================================= */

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

        console.log(
            "SIMGEM Móvil conectado correctamente con PostgreSQL mediante la API."
        );

    } catch (error) {
        console.error("No fue posible iniciar SIMGEM:", error);

        alert(
            "No fue posible conectar SIMGEM con el servidor. " +
            "Verifique que la API esté encendida en localhost:3000."
        );
    }
}

iniciarSIMGEM();
