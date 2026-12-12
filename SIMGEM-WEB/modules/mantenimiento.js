
// =============================================
// MÓDULO DE GESTIÓN DE MANTENIMIENTOS SIMGEM
// Con almacenamiento permanente
// =============================================

import {
    cargarDatos,
    guardarDatos
} from "./storage.js";


// Recuperar mantenimientos guardados

const mantenimientos = cargarDatos("simgem_mantenimientos");


// =============================================
// REGISTRAR MANTENIMIENTO
// =============================================

export function registrarMantenimiento(
    codigoActivo,
    tipo,
    fecha,
    descripcion
) {

    if (!codigoActivo || !tipo || !fecha || !descripcion) {

        return {
            correcto: false,
            mensaje: "Todos los campos son obligatorios."
        };

    }

    const nuevoMantenimiento = {
        codigoActivo,
        tipo,
        fecha,
        descripcion,
        estado: "Pendiente"
    };

    mantenimientos.push(nuevoMantenimiento);

    guardarDatos("simgem_mantenimientos", mantenimientos);

    return {
        correcto: true,
        mensaje: "Mantenimiento registrado correctamente."
    };

}


// =============================================
// ACTUALIZAR ESTADO DEL MANTENIMIENTO
// =============================================

export function actualizarEstadoMantenimiento(
    codigoActivo,
    tipo,
    fecha,
    nuevoEstado
) {

    const estadosPermitidos = [
        "Pendiente",
        "Completado"
    ];

    if (!estadosPermitidos.includes(nuevoEstado)) {
        return false;
    }

    const mantenimiento = mantenimientos.find(item =>
        item.codigoActivo === codigoActivo &&
        item.tipo === tipo &&
        item.fecha === fecha
    );

    if (!mantenimiento) {
        return false;
    }

    mantenimiento.estado = nuevoEstado;

    guardarDatos("simgem_mantenimientos", mantenimientos);

    return true;

}


// =============================================
// CONSULTAR MANTENIMIENTOS
// =============================================

export function obtenerMantenimientos() {

    return [...mantenimientos];

}
