// API Segura de IPLAN para Consulta de Consumo de Clientes Corporativos
const express = require('express');
const { Client } = require('pg'); // Driver de base de datos PostgreSQL
const app = express();

app.use(express.json());

// CONFIGURACIÓN CON CONSULTAS PARAMETRIZADAS (Evita inyección SQL)
app.get('/api/v1/consumo-red', async (req, res) => {
    const { idCliente, nroInterfaz } = req.query;

    // 1. VALIDACIÓN EN EL LADO DEL SERVIDOR (Filtrado estricto)
    // Se valida que el idCliente sea puramente numérico para desechar strings maliciosos
    const regexNumerico = /^[0-9]+$/;
    if (!regexNumerico.test(idCliente)) {
        return res.status(400).json({ 
            error: "Formato de idCliente inválido. Se rechaza la solicitud por seguridad." 
        });
    }

    // Se valida que el número de interfaz cumpla el patrón técnico estándar (ej: eth-01)
    const regexInterfaz = /^eth-[0-9]{2}$/;
    if (!regexInterfaz.test(nroInterfaz)) {
        return res.status(400).json({ 
            error: "Formato de interfaz inválido. Posible intento de inyección de comandos." 
        });
    }

    try {
        // 2. USO DE CONSULTAS PARAMETRIZADAS (PREPARED STATEMENTS)
        // El motor de BD trata a los parámetros como datos puros, nunca como código ejecutable
        const queryTexto = 'SELECT * FROM telemetria_clientes WHERE id_cliente = $1 AND interfaz = $2';
        const valoresParametros = [parseInt(idCliente, 10), nroInterfaz];

        const dbClient = new Client({ connectionString: process.env.DATABASE_URL });
        await dbClient.connect();

        const resultado = await dbClient.query(queryTexto, valoresParametros);
        await dbClient.end();

        return res.status(200).json({ datosConsumo: resultado.rows });
    } catch (err) {
        // No se exponen trazas de error internas detalladas al cliente para evitar "Information Disclosure"
        return res.status(500).json({ error: "Falla interna en el procesamiento seguro de datos." });
    }
});

app.listen(3000, () => console.log('Servidor seguro de IPLAN corriendo en puerto 3000'));
 