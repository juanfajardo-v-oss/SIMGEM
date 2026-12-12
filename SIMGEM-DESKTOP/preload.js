const { contextBridge } = require("electron");

const API_URL = "http://localhost:3000/api";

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
            throw new Error(
                datos.mensaje || "Error en la solicitud a SIMGEM."
            );
        }

        return datos;

    } catch (error) {
        console.error("Error de comunicación con SIMGEM:", error);
        throw error;
    }
}

contextBridge.exposeInMainWorld("simgemDesktop", {

    plataforma: "escritorio",

    nombre: "SIMGEM",

    consultar: async (endpoint) => {
        return solicitarAPI(endpoint);
    },

    registrar: async (endpoint, datos) => {
        return solicitarAPI(endpoint, {
            method: "POST",
            body: JSON.stringify(datos)
        });
    },

    actualizar: async (endpoint, datos) => {
        return solicitarAPI(endpoint, {
            method: "PATCH",
            body: JSON.stringify(datos)
        });
    }

});
