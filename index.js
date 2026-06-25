
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();

app.use(cors());
app.use(express.json());

// ============================================
// CRUD DE AUTORES
// ============================================

// 1. GET - Obtener todos los autores
app.get('/api/autores', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT * FROM autores ORDER BY id ASC');
    res.json(resultado.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET - Obtener un autor por ID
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

// 3. POST - Crear autor
app.post('/api/autores', async (req, res) => {
  try {
    const { nombre, nacionalidad } = req.body;
    
    if (!nombre) {
      return res.status(400).json({ error: 'Nombre es requerido' });
    }
    
    const nuevo = await pool.query(
      'INSERT INTO autores (nombre, nacionalidad) VALUES ($1, $2) RETURNING *',
      [nombre, nacionalidad || null]
    );
    
    res.status(201).json(nuevo.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. PUT - Actualizar autor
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

// 5. DELETE - Eliminar autor
app.delete('/api/autores/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query('DELETE FROM autores WHERE id = $1 RETURNING *', [id]);
    
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Autor no encontrado' });
    }
    
    res.json({ mensaje: 'Autor eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// LISTEN
const PORT = process.env.PORT || 6006;
app.listen(PORT, () => {
  console.log(` API Autores escuchando en http://localhost:${PORT}`);
});
