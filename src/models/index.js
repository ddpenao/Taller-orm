'use strict';
/**
 * models/index.js
 * Punto central: importa todos los modelos y define las asociaciones.
 * Las asociaciones DEBEN definirse DESPUÉS de que todos los modelos
 * están inicializados, para evitar referencias circulares.
 */

const Autor    = require('./Autor');
const Libro    = require('./Libro');
const Usuario  = require('./Usuario');
const Prestamo = require('./Prestamo');

// ─────────────────────────────────────────────────────────────────
// R2: RELACIONES
// ─────────────────────────────────────────────────────────────────

// N:M — Libro ↔ Autor (tabla intermedia explícita: libro_autores)
// Se usa tabla intermedia con nombre explícito porque la relación
// tiene identidad propia y podría recibir atributos en el futuro.
Libro.belongsToMany(Autor, {
  through: 'libro_autores',
  foreignKey: 'libro_id',
  otherKey: 'autor_id',
  as: 'autores'
});
Autor.belongsToMany(Libro, {
  through: 'libro_autores',
  foreignKey: 'autor_id',
  otherKey: 'libro_id',
  as: 'libros'
});

// N:1 — Prestamo → Libro
Prestamo.belongsTo(Libro, {
  foreignKey: 'libro_id',
  as: 'libro'
});
Libro.hasMany(Prestamo, {
  foreignKey: 'libro_id',
  as: 'prestamos'
});

// N:1 — Prestamo → Usuario
Prestamo.belongsTo(Usuario, {
  foreignKey: 'usuario_id',
  as: 'usuario'
});
Usuario.hasMany(Prestamo, {
  foreignKey: 'usuario_id',
  as: 'prestamos'
});

module.exports = { Autor, Libro, Usuario, Prestamo };
