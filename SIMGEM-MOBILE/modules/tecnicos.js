// =============================================
// MÓDULO DE GESTIÓN DE TÉCNICOS SIMGEM
// Con almacenamiento permanente
// =============================================

import {
    cargarDatos,
    guardarDatos
} from "./storage.js";


// Recuperar técnicos guardados

const tecnicos = cargarDatos("simgem_tecnicos");


// =============================================
// REGISTRAR TÉCNICO
// =============================================

export function registrarTecnico(
    documento,
    nombre,
    especialidad,
    telefono
) {

    if (!documento || !nombre || !especialidad || !telefono) {

        return {
            correcto: false,
            mensaje: "Todos los campos son obligatorios."
        };

    }

    const existe = tecnicos.some(
        tecnico => tecnico.documento === documento
    );

    if (existe) {

        return {
            correcto: false,
            mensaje: "El técnico ya se encuentra registrado."
        };

    }

    const nuevoTecnico = {
        documento,
        nombre,
        especialidad,
        telefono,
        estado: "Disponible"
    };

    tecnicos.push(nuevoTecnico);

    // Guardar automáticamente

    guardarDatos("simgem_tecnicos", tecnicos);

    return {
        correcto: true,
        mensaje: "Técnico registrado correctamente."
    };

}


// =============================================
// CONSULTAR TÉCNICOS
// =============================================

export function obtenerTecnicos() {

    return [...tecnicos];

}

