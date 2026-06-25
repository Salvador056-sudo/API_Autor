const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();

app.use(cors());
app.use(express.json());

// ============================================
// CRUD DE AUTORES CON SOFT DELETE
// ============================================

// 1. GET - Obtener todos los autores activos
app.get('/api/autores', async (req, res) => {
    try {
        const resultado = await pool.query(
            'SELECT * FROM autores WHERE activo = true ORDER BY id ASC'
        );
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. GET - Obtener TODOS los autores (incluyendo inactivos) - solo para admin
app.get('/api/autores/todos', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT * FROM autores ORDER BY id ASC');
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. GET - Obtener un autor por ID
app.get('/api/autores/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const resultado = await pool.query('SELECT * FROM autores WHERE id = $1', [id]);
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Autor no encontrado' });
        }
        res.json(resultado.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 4. POST - Crear autor
app.post('/api/autores', async (req, res) => {
    try {
        const { nombre, nacionalidad } = req.body;
        if (!nombre) {
            return res.status(400).json({ error: 'Nombre es requerido' });
        }
        const nuevo = await pool.query(
            'INSERT INTO autores (nombre, nacionalidad, activo) VALUES ($1, $2, true) RETURNING *',
            [nombre, nacionalidad || null]
        );
        res.status(201).json(nuevo.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. PUT - Actualizar autor
app.put('/api/autores/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, nacionalidad } = req.body;
        const resultado = await pool.query(
            'UPDATE autores SET nombre = $1, nacionalidad = $2 WHERE id = $3 RETURNING *',
            [nombre, nacionalidad, id]
        );
        if (resultado.rows.length === 0) {
            return res.status(404).json({ error: 'Autor no encontrado' });
        }
        res.json(resultado.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// 6. DELETE - Soft Delete (desactivar autor y sus libros)
app.delete('/api/autores/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        // Verificar si el autor existe
        const check = await pool.query('SELECT * FROM autores WHERE id = $1', [id]);
        if (check.rows.length === 0) {
            return res.status(404).json({ error: 'Autor no encontrado' });
        }
        if (!check.rows[0].activo) {
            return res.status(400).json({ error: 'El autor ya está inactivo' });
        }
        
        // ✅ Desactivar el autor
        const resultado = await pool.query(
            'UPDATE autores SET activo = false WHERE id = $1 RETURNING id, nombre, activo',
            [id]
        );
        
        // ✅ Desactivar TODOS los libros del autor
        try {
            await axios.put(`http://localhost:6005/api/libros/desactivar-por-autor/${id}`, {});
            console.log(`📚 Libros del autor ${id} desactivados`);
        } catch (err) {
            console.warn('No se pudieron desactivar los libros del autor:', err.message);
        }
        
        res.json({
            mensaje: `Autor "${resultado.rows[0].nombre}" y sus libros desactivados correctamente`,
            autor: resultado.rows[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 7. PUT - Reactivar autor
app.put('/api/autores/:id/reactivar', async (req, res) => {
    try {
        const { id } = req.params;
        const check = await pool.query('SELECT * FROM autores WHERE id = $1', [id]);
        if (check.rows.length === 0) {
            return res.status(404).json({ error: 'Autor no encontrado' });
        }
        if (check.rows[0].activo) {
            return res.status(400).json({ error: 'El autor ya está activo' });
        }
        const resultado = await pool.query(
            'UPDATE autores SET activo = true WHERE id = $1 RETURNING id, nombre, activo',
            [id]
        );
        res.json({
            mensaje: `Autor "${resultado.rows[0].nombre}" reactivado correctamente`,
            autor: resultado.rows[0]
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 6006;
app.listen(PORT, () => {
    console.log(`✍️ API Autores escuchando en http://localhost:${PORT}`);
});
