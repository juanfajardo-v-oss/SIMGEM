// =============================================
// MÓDULO DE GESTIÓN DE ACTIVOS SIMGEM
// Con almacenamiento permanente
// =============================================

import {
    cargarDatos,
    guardarDatos
} from "./storage.js";


// Recuperar activos guardados

const activos = cargarDatos("simgem_activos");


// =============================================
// REGISTRAR ACTIVO
// =============================================

export function registrarActivo(codigo, nombre, tipo) {

    if (!codigo || !nombre || !tipo) {

        return {
            correcto: false,
            mensaje: "Todos los campos son obligatorios."
        };

    }

    const existe = activos.some(
        activo => activo.codigo === codigo
    );

    if (existe) {

        return {
            correcto: false,
            mensaje: "El código ya está registrado."
        };

    }

    const nuevoActivo = {
        codigo,
        nombre,
        tipo,
        estado: "Disponible"
    };

    activos.push(nuevoActivo);

    // Guardar automáticamente

    guardarDatos("simgem_activos", activos);

    return {
        correcto: true,
        mensaje: "Activo registrado correctamente."
    };

}


// =============================================
// CONSULTAR ACTIVOS
// =============================================

export function obtenerActivos() {

    return [...activos];

}
