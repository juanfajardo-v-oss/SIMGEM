// =============================================
// SISTEMA DE ALMACENAMIENTO SIMGEM
// =============================================

// Recuperar información guardada

export function cargarDatos(clave) {

    try {

        const datos = localStorage.getItem(clave);

        return datos ? JSON.parse(datos) : [];

    } catch (error) {

        console.error(
            "Error al recuperar los datos:",
            error
        );

        return [];

    }

}


// Guardar información permanentemente

export function guardarDatos(clave, datos) {

    try {

        localStorage.setItem(
            clave,
            JSON.stringify(datos)
        );

        return true;

    } catch (error) {

        console.error(
            "Error al guardar los datos:",
            error
        );

        return false;

    }

}
