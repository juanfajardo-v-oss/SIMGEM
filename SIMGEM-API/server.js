
// =============================================
// SIMGEM - API CENTRAL
// Node.js + Express + PostgreSQL
// =============================================

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();

app.use(cors());
app.use(express.json());

// =============================================
// CONEXIÓN CON POSTGRESQL
// =============================================

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,

    // SSL para Azure; sin SSL para PostgreSQL local
    ssl: process.env.DB_HOST === "localhost"
        ? false
        : {
            rejectUnauthorized: false
        }
});

// =============================================
// RUTA PRINCIPAL
// =============================================

app.get("/", (req, res) => {
    res.json({
        mensaje: "API SIMGEM funcionando correctamente",
        estado: "Activa"
    });
});

// =============================================
// VERIFICAR CONEXIÓN CON POSTGRESQL
// =============================================

app.get("/api/estado", async (req, res) => {
    try {
        const resultado = await pool.query(
            "SELECT current_database() AS base_datos"
        );

        res.json({
            api: "Conectada",
            baseDatos: resultado.rows[0].base_datos,
            conexion: "Exitosa"
        });

    } catch (error) {
        console.error("Error de conexión:", error.message);

        res.status(500).json({
            api: "Activa",
            conexion: "Fallida"
        });
    }
});

// =============================================
// MÓDULO DE ACTIVOS
// =============================================

// CONSULTAR ACTIVOS

app.get("/api/activos", async (req, res) => {
    try {
        const resultado = await pool.query(
            "SELECT codigo, nombre, tipo, estado FROM activos ORDER BY codigo"
        );

        res.json(resultado.rows);

    } catch (error) {
        console.error("Error al consultar activos:", error.message);

        res.status(500).json({
            mensaje: "Error al consultar los activos."
        });
    }
});

// REGISTRAR ACTIVO

app.post("/api/activos", async (req, res) => {
    try {
        const { codigo, nombre, tipo } = req.body;

        if (
            !codigo?.trim() ||
            !nombre?.trim() ||
            !tipo?.trim()
        ) {
            return res.status(400).json({
                mensaje: "Código, nombre y tipo son obligatorios."
            });
        }

        const resultado = await pool.query(
            `INSERT INTO activos (codigo, nombre, tipo)
             VALUES ($1, $2, $3)
             RETURNING codigo, nombre, tipo, estado`,
            [
                codigo.trim(),
                nombre.trim(),
                tipo.trim()
            ]
        );

        res.status(201).json({
            mensaje: "Activo registrado correctamente.",
            activo: resultado.rows[0]
        });

    } catch (error) {

        if (error.code === "23505") {
            return res.status(409).json({
                mensaje: "Ya existe un activo con ese código."
            });
        }

        console.error("Error al registrar activo:", error.message);

        res.status(500).json({
            mensaje: "Error al registrar el activo."
        });
    }
});

// =============================================
// MÓDULO DE TÉCNICOS
// =============================================

// CONSULTAR TÉCNICOS

app.get("/api/tecnicos", async (req, res) => {
    try {
        const resultado = await pool.query(
            `SELECT documento, nombre, especialidad, telefono, estado
             FROM tecnicos
             ORDER BY nombre`
        );

        res.json(resultado.rows);

    } catch (error) {
        console.error("Error al consultar técnicos:", error.message);

        res.status(500).json({
            mensaje: "Error al consultar los técnicos."
        });
    }
});

// REGISTRAR TÉCNICO

app.post("/api/tecnicos", async (req, res) => {
    try {
        const {
            documento,
            nombre,
            especialidad,
            telefono
        } = req.body;

        if (
            !documento?.trim() ||
            !nombre?.trim() ||
            !especialidad?.trim()
        ) {
            return res.status(400).json({
                mensaje: "Documento, nombre y especialidad son obligatorios."
            });
        }

        const resultado = await pool.query(
            `INSERT INTO tecnicos
             (documento, nombre, especialidad, telefono)
             VALUES ($1, $2, $3, $4)
             RETURNING documento, nombre, especialidad, telefono, estado`,
            [
                documento.trim(),
                nombre.trim(),
                especialidad.trim(),
                telefono?.trim() || null
            ]
        );

        res.status(201).json({
            mensaje: "Técnico registrado correctamente.",
            tecnico: resultado.rows[0]
        });

    } catch (error) {

        if (error.code === "23505") {
            return res.status(409).json({
                mensaje: "Ya existe un técnico con ese documento."
            });
        }

        console.error("Error al registrar técnico:", error.message);

        res.status(500).json({
            mensaje: "Error al registrar el técnico."
        });
    }
});

// =============================================
// MÓDULO DE MANTENIMIENTOS
// =============================================

// CONSULTAR MANTENIMIENTOS

app.get("/api/mantenimientos", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                m.id,
                m.codigo_activo AS "codigoActivo",
                a.nombre AS "nombreActivo",
                m.tipo,
                m.fecha,
                m.descripcion,
                m.estado
            FROM mantenimientos m
            INNER JOIN activos a
                ON m.codigo_activo = a.codigo
            ORDER BY m.fecha DESC, m.id DESC
        `);

        res.json(resultado.rows);

    } catch (error) {
        console.error("Error al consultar mantenimientos:", error.message);

        res.status(500).json({
            mensaje: "Error al consultar los mantenimientos."
        });
    }
});

// REGISTRAR MANTENIMIENTO

app.post("/api/mantenimientos", async (req, res) => {
    try {
        const {
            codigoActivo,
            tipo,
            fecha,
            descripcion
        } = req.body;

        if (
            !codigoActivo?.trim() ||
            !tipo?.trim() ||
            !fecha ||
            !descripcion?.trim()
        ) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios."
            });
        }

        const resultado = await pool.query(
            `INSERT INTO mantenimientos
             (codigo_activo, tipo, fecha, descripcion)
             VALUES ($1, $2, $3, $4)
             RETURNING
                id,
                codigo_activo AS "codigoActivo",
                tipo,
                fecha,
                descripcion,
                estado`,
            [
                codigoActivo.trim(),
                tipo.trim(),
                fecha,
                descripcion.trim()
            ]
        );

        res.status(201).json({
            mensaje: "Mantenimiento registrado correctamente.",
            mantenimiento: resultado.rows[0]
        });

    } catch (error) {

        if (error.code === "23503") {
            return res.status(400).json({
                mensaje: "El activo seleccionado no existe."
            });
        }

        console.error("Error al registrar mantenimiento:", error.message);

        res.status(500).json({
            mensaje: "Error al registrar el mantenimiento."
        });
    }
});

// =============================================
// MÓDULO DE ÓRDENES DE TRABAJO
// =============================================

// CONSULTAR ÓRDENES

app.get("/api/ordenes", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                o.numero,
                m.id AS "mantenimientoId",
                m.codigo_activo AS "codigoActivo",
                m.tipo AS "tipoMantenimiento",
                t.documento AS "tecnicoDocumento",
                t.nombre AS "tecnicoNombre",
                o.actividad,
                o.estado
            FROM ordenes_trabajo o
            INNER JOIN mantenimientos m
                ON o.mantenimiento_id = m.id
            INNER JOIN tecnicos t
                ON o.tecnico_documento = t.documento
            ORDER BY o.numero
        `);

        res.json(resultado.rows);

    } catch (error) {
        console.error("Error al consultar órdenes:", error.message);

        res.status(500).json({
            mensaje: "Error al consultar las órdenes."
        });
    }
});

// REGISTRAR ORDEN

app.post("/api/ordenes", async (req, res) => {
    try {
        const {
            mantenimientoId,
            tecnicoDocumento,
            actividad
        } = req.body;

        if (
            !mantenimientoId ||
            !tecnicoDocumento?.trim() ||
            !actividad?.trim()
        ) {
            return res.status(400).json({
                mensaje: "Todos los campos son obligatorios."
            });
        }

        const siguiente = await pool.query(`
            SELECT COALESCE(
                MAX(CAST(SUBSTRING(numero FROM 4) AS INTEGER)),
                0
            ) + 1 AS numero
            FROM ordenes_trabajo
            WHERE numero ~ '^OT-[0-9]+$'
        `);

        const numero = "OT-" +
            String(siguiente.rows[0].numero).padStart(3, "0");

        const resultado = await pool.query(
            `INSERT INTO ordenes_trabajo
             (numero, mantenimiento_id, tecnico_documento, actividad)
             VALUES ($1, $2, $3, $4)
             RETURNING numero, mantenimiento_id, tecnico_documento, actividad, estado`,
            [
                numero,
                mantenimientoId,
                tecnicoDocumento.trim(),
                actividad.trim()
            ]
        );

        res.status(201).json({
            mensaje: "Orden de trabajo creada correctamente.",
            orden: resultado.rows[0]
        });

    } catch (error) {

        if (error.code === "23503") {
            return res.status(400).json({
                mensaje: "El mantenimiento o el técnico seleccionado no existe."
            });
        }

        console.error("Error al crear orden:", error.message);

        res.status(500).json({
            mensaje: "Error al crear la orden de trabajo."
        });
    }
});

// =============================================
// ACTUALIZAR ESTADO DE UNA ORDEN
// Y SINCRONIZAR SU MANTENIMIENTO
// =============================================

app.patch("/api/ordenes/:numero/estado", async (req, res) => {
    const client = await pool.connect();

    try {
        const { numero } = req.params;
        const { estado } = req.body;

        const estadosPermitidos = [
            "Pendiente",
            "En proceso",
            "Completada"
        ];

        if (!estadosPermitidos.includes(estado)) {
            return res.status(400).json({
                mensaje: "El estado seleccionado no es válido."
            });
        }

        await client.query("BEGIN");

        const resultado = await client.query(
            `UPDATE ordenes_trabajo
             SET estado = $1
             WHERE numero = $2
             RETURNING numero, mantenimiento_id, estado`,
            [estado, numero]
        );

        if (resultado.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                mensaje: "No se encontró la orden."
            });
        }

        const orden = resultado.rows[0];

        const estadoMantenimiento =
            estado === "Completada" ? "Completado" : "Pendiente";

        await client.query(
            `UPDATE mantenimientos
             SET estado = $1
             WHERE id = $2`,
            [estadoMantenimiento, orden.mantenimiento_id]
        );

        await client.query("COMMIT");

        res.json({
            mensaje: "Estado de la orden y mantenimiento actualizado correctamente.",
            orden: {
                numero: orden.numero,
                estado: orden.estado
            },
            estadoMantenimiento
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Error al actualizar estado:", error.message);

        res.status(500).json({
            mensaje: "Error al actualizar el estado de la orden."
        });

    } finally {
        client.release();
    }
});

// =============================================
// REPORTES - INDICADORES GENERALES
// =============================================

app.get("/api/reportes/resumen", async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM mantenimientos)
                    AS total_mantenimientos,

                (SELECT COUNT(*) FROM mantenimientos
                 WHERE estado = 'Pendiente')
                    AS mantenimientos_pendientes,

                (SELECT COUNT(*) FROM mantenimientos
                 WHERE estado = 'Completado')
                    AS mantenimientos_completados,

                (SELECT COUNT(*) FROM ordenes_trabajo
                 WHERE estado = 'En proceso')
                    AS ordenes_en_proceso
        `);

        res.json(resultado.rows[0]);

    } catch (error) {
        console.error("Error al consultar resumen:", error.message);

        res.status(500).json({
            mensaje: "Error al consultar los indicadores."
        });
    }
});

// =============================================
// REPORTES - HISTORIAL DE MANTENIMIENTOS
// =============================================

app.get("/api/reportes/mantenimientos", async (req, res) => {
    try {
        const {
            codigoActivo,
            estado,
            desde,
            hasta
        } = req.query;

        const resultado = await pool.query(`
            SELECT
                m.id,
                m.codigo_activo AS "codigoActivo",
                a.nombre AS "nombreActivo",
                m.tipo,
                m.fecha,
                m.descripcion,
                m.estado
            FROM mantenimientos m
            INNER JOIN activos a
                ON m.codigo_activo = a.codigo
            WHERE
                ($1::VARCHAR IS NULL OR m.codigo_activo = $1)
                AND ($2::VARCHAR IS NULL OR m.estado = $2)
                AND ($3::DATE IS NULL OR m.fecha >= $3)
                AND ($4::DATE IS NULL OR m.fecha <= $4)
            ORDER BY m.fecha DESC, m.id DESC
        `, [
            codigoActivo || null,
            estado || null,
            desde || null,
            hasta || null
        ]);

        res.json({
            cantidad: resultado.rowCount,
            mantenimientos: resultado.rows
        });

    } catch (error) {
        console.error("Error al consultar historial:", error.message);

        res.status(500).json({
            mensaje: "Error al consultar el historial de mantenimientos."
        });
    }
});

// =============================================
// INICIAR SERVIDOR
// =============================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(
        `API SIMGEM ejecutándose en el puerto ${PORT}`
    );
});
