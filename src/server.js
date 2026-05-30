'use strict';
/**
 * src/server.js
 * Servidor Express — API REST de la Biblioteca Digital
 */

const express = require('express');
const cors    = require('cors');
const path    = require('path');

const service = require('./services/BibliotecaService');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ── Servir el frontend estático ──────────────────────────────────
app.use(express.static(path.join(__dirname, '../public')));

// ════════════════════════════════════════════════════════════════
// LIBROS
// ════════════════════════════════════════════════════════════════

// GET /api/libros?pagina=1&porPagina=10
app.get('/api/libros', async (req, res) => {
  const pagina   = parseInt(req.query.pagina)   || 1;
  const porPagina = parseInt(req.query.porPagina) || 50;
  const result = await service.listarLibrosActivos({ pagina, porPagina });
  res.status(result.ok ? 200 : 500).json(result);
});

// POST /api/libros  body: { titulo, isbn, anio_publicacion, copias_disponibles, autores_ids[] }
app.post('/api/libros', async (req, res) => {
  const result = await service.registrarLibro(req.body);
  res.status(result.ok ? 201 : 400).json(result);
});

// ════════════════════════════════════════════════════════════════
// AUTORES
// ════════════════════════════════════════════════════════════════

app.get('/api/autores', async (_req, res) => {
  const result = await service.listarAutores();
  res.status(result.ok ? 200 : 500).json(result);
});

app.post('/api/autores', async (req, res) => {
  const result = await service.crearAutor(req.body);
  res.status(result.ok ? 201 : 400).json(result);
});

// ════════════════════════════════════════════════════════════════
// USUARIOS
// ════════════════════════════════════════════════════════════════

app.get('/api/usuarios', async (_req, res) => {
  const result = await service.listarUsuarios();
  res.status(result.ok ? 200 : 500).json(result);
});

app.post('/api/usuarios', async (req, res) => {
  const result = await service.crearUsuario(req.body);
  res.status(result.ok ? 201 : 400).json(result);
});

// ════════════════════════════════════════════════════════════════
// PRÉSTAMOS
// ════════════════════════════════════════════════════════════════

// GET /api/prestamos  (activos)
app.get('/api/prestamos', async (_req, res) => {
  const result = await service.listarPrestamosActivos();
  res.status(result.ok ? 200 : 500).json(result);
});

// POST /api/prestamos  body: { libro_id, usuario_id, dias_prestamo }
app.post('/api/prestamos', async (req, res) => {
  const result = await service.registrarPrestamo(req.body);
  res.status(result.ok ? 201 : 400).json(result);
});

// PATCH /api/prestamos/:id/devolucion
app.patch('/api/prestamos/:id/devolucion', async (req, res) => {
  const result = await service.registrarDevolucion(parseInt(req.params.id));
  res.status(result.ok ? 200 : 400).json(result);
});

// ════════════════════════════════════════════════════════════════
// FALLBACK → index.html (SPA)
// ════════════════════════════════════════════════════════════════
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`\n📚 Biblioteca API corriendo en http://localhost:${PORT}\n`);
});

module.exports = app;
