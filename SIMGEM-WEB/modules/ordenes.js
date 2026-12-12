// =============================================
// MÓDULO DE ÓRDENES DE TRABAJO SIMGEM
// Con almacenamiento permanente
// =============================================

import {
    cargarDatos,
    guardarDatos
} from "./storage.js";

import {
    actualizarEstadoMantenimiento
} from "./mantenimiento.js";


// Recuperar órdenes guardadas

const ordenes = cargarDatos("simgem_ordenes");


// =============================================
// REGISTRAR UNA ORDEN
// =============================================

export function registrarOrden(
    mantenimiento,
    tecnico,
    actividad
) {

    if (!mantenimiento || !tecnico || !actividad.trim()) {

        return {
            correcto: false,
            mensaje: "Todos los campos son obligatorios."
        };

    }

    const siguienteNumero = ordenes.reduce(
        (mayor, orden) => {
            const numero = Number(
                orden.numero.replace("OT-", "")
            );

            return Math.max(mayor, numero);
        },
        0
    ) + 1;

    const nuevaOrden = {

        numero: "OT-" + String(siguienteNumero).padStart(3, "0"),

        codigoActivo: mantenimiento.codigoActivo,

        tipoMantenimiento: mantenimiento.tipo,

        fecha: mantenimiento.fecha,

        tecnicoDocumento: tecnico.documento,

        tecnicoNombre: tecnico.nombre,

        actividad: actividad.trim(),

        estado: "Pendiente"

    };

    ordenes.push(nuevaOrden);

    guardarDatos("simgem_ordenes", ordenes);

    return {
        correcto: true,
        mensaje: "Orden de trabajo creada correctamente."
    };

}


// =============================================
// CONSULTAR ÓRDENES
// =============================================

export function obtenerOrdenes() {

    return [...ordenes];

}


// =============================================
// ACTUALIZAR ESTADO DE UNA ORDEN
// =============================================

export function actualizarEstadoOrden(numero, nuevoEstado) {

    const estadosPermitidos = [
        "Pendiente",
        "En proceso",
        "Completada"
    ];

    if (!estadosPermitidos.includes(nuevoEstado)) {

        return {
            correcto: false,
            mensaje: "El estado seleccionado no es válido."
        };

    }

    const orden = ordenes.find(
        item => item.numero === numero
    );

    if (!orden) {

        return {
            correcto: false,
            mensaje: "No se encontró la orden de trabajo."
        };

    }

    // Actualizar estado de la orden

    orden.estado = nuevoEstado;

    // Actualizar también el mantenimiento asociado

    const nuevoEstadoMantenimiento =
        nuevoEstado === "Completada"
            ? "Completado"
            : "Pendiente";

    const mantenimientoActualizado =
        actualizarEstadoMantenimiento(
            orden.codigoActivo,
            orden.tipoMantenimiento,
            orden.fecha,
            nuevoEstadoMantenimiento
        );

    if (!mantenimientoActualizado) {

        return {
            correcto: false,
            mensaje: "No se encontró el mantenimiento asociado a la orden."
        };

    }

    // Guardar el cambio de estado de la orden

    guardarDatos("simgem_ordenes", ordenes);

    return {
        correcto: true,
        mensaje: "Orden y mantenimiento actualizados correctamente."
    };

}



