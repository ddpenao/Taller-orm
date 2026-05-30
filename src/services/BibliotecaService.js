'use strict';
/**
 * services/BibliotecaService.js
 * R4 + R5 + R6: Operaciones CRUD con transacciones y validaciones.
 *
 * Todas las operaciones que modifican múltiples tablas se ejecutan
 * dentro de una transacción. Se retorna un objeto { ok, data, error }
 * para facilitar el manejo en la capa superior.
 */

const { Op }                = require('sequelize');
const sequelize             = require('../config/database');
const { Autor, Libro, Usuario, Prestamo } = require('../models');

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════
const ok    = (data)  => ({ ok: true,  data });
const fail  = (error) => ({ ok: false, error: error.message ?? error });

function diasDesdeHoy(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toISOString().split('T')[0];
}

// ═══════════════════════════════════════════════════════════════════
// R4-a: Registrar un libro con sus autores
// ─────────────────────────────────────────────────────────────────
// Recibe: { titulo, isbn, anio_publicacion, copias_disponibles, autores_ids[] }
// Dentro de una transacción: crea el libro y luego asocia los autores.
// ═══════════════════════════════════════════════════════════════════
async function registrarLibro({ titulo, isbn, anio_publicacion, copias_disponibles = 1, autores_ids = [] }) {
  const t = await sequelize.transaction();
  try {
    // R6: isbn único → la constraint del modelo lo valida
    const libro = await Libro.create(
      { titulo, isbn, anio_publicacion, copias_disponibles },
      { transaction: t }
    );

    if (autores_ids.length > 0) {
      const autores = await Autor.findAll({
        where: { id: { [Op.in]: autores_ids } },
        transaction: t
      });
      if (autores.length !== autores_ids.length) {
        throw new Error('Uno o más IDs de autor no existen');
      }
      await libro.setAutores(autores, { transaction: t });
    }

    await t.commit();

    // Recargar con autores para retornar datos completos
    const result = await Libro.findByPk(libro.id, {
      include: [{ model: Autor, as: 'autores' }]
    });
    return ok(result);

  } catch (err) {
    await t.rollback();
    return fail(err);
  }
}

// ═══════════════════════════════════════════════════════════════════
// R4-b: Listar libros activos con sus autores (sin N+1)
// ─────────────────────────────────────────────────────────────────
// Usa include con eager loading → Sequelize genera un JOIN.
// ═══════════════════════════════════════════════════════════════════
async function listarLibrosActivos({ pagina = 1, porPagina = 10 } = {}) {
  try {
    const offset = (pagina - 1) * porPagina;
    const { count, rows } = await Libro.findAndCountAll({
      where: { activo: true },
      include: [{ model: Autor, as: 'autores', through: { attributes: [] } }],
      order: [['titulo', 'ASC']],
      limit:  porPagina,
      offset,
      distinct: true   // necesario con include para count correcto
    });
    return ok({ total: count, pagina, por_pagina: porPagina, libros: rows });
  } catch (err) {
    return fail(err);
  }
}

// ═══════════════════════════════════════════════════════════════════
// R4-c + R5: Registrar un préstamo (atómico)
// ─────────────────────────────────────────────────────────────────
// 1. Verifica que el libro existe y tiene copias disponibles (R6).
// 2. Crea el préstamo.
// 3. Decrementa copias_disponibles.
// Si cualquier paso falla → rollback.
// ═══════════════════════════════════════════════════════════════════
async function registrarPrestamo({ libro_id, usuario_id, dias_prestamo = 14 }) {
  const t = await sequelize.transaction();
  try {
    // Bloqueo pesimista: SELECT ... FOR UPDATE para evitar race condition
    const libro = await Libro.findByPk(libro_id, {
      transaction: t,
      lock: t.LOCK.UPDATE
    });
    if (!libro)          throw new Error(`Libro con ID ${libro_id} no encontrado`);
    if (!libro.activo)   throw new Error('El libro no está disponible en la biblioteca');

    // R6: no se puede prestar si no hay copias
    if (libro.copias_disponibles <= 0) {
      throw new Error(`No hay copias disponibles de "${libro.titulo}"`);
    }

    const usuario = await Usuario.findByPk(usuario_id, { transaction: t });
    if (!usuario)        throw new Error(`Usuario con ID ${usuario_id} no encontrado`);
    if (!usuario.activo) throw new Error('El usuario no está activo');

    const hoy = new Date().toISOString().split('T')[0];

    const prestamo = await Prestamo.create({
      libro_id,
      usuario_id,
      fecha_prestamo:            hoy,
      fecha_devolucion_esperada: diasDesdeHoy(dias_prestamo),
      fecha_devolucion_real:     null
    }, { transaction: t });

    // R5: si esto falla → rollback automático del create anterior
    await libro.decrement('copias_disponibles', { by: 1, transaction: t });

    await t.commit();

    const result = await Prestamo.findByPk(prestamo.id, {
      include: [
        { model: Libro,   as: 'libro'   },
        { model: Usuario, as: 'usuario' }
      ]
    });
    return ok(result);

  } catch (err) {
    await t.rollback();
    return fail(err);
  }
}

// ═══════════════════════════════════════════════════════════════════
// R4-d + R5: Registrar devolución (atómico)
// ─────────────────────────────────────────────────────────────────
// 1. Busca el préstamo activo.
// 2. Registra fecha_devolucion_real.
// 3. Incrementa copias_disponibles.
// ═══════════════════════════════════════════════════════════════════
async function registrarDevolucion(prestamo_id) {
  const t = await sequelize.transaction();
  try {
    const prestamo = await Prestamo.findByPk(prestamo_id, {
      include: [{ model: Libro, as: 'libro', lock: true }],
      transaction: t,
      lock: t.LOCK.UPDATE
    });

    if (!prestamo) throw new Error(`Préstamo ${prestamo_id} no encontrado`);
    if (prestamo.fecha_devolucion_real) {
      throw new Error('Este préstamo ya fue devuelto');
    }

    const hoy = new Date().toISOString().split('T')[0];
    await prestamo.update({ fecha_devolucion_real: hoy }, { transaction: t });

    // R5: si falla el increment → rollback del update
    await prestamo.libro.increment('copias_disponibles', { by: 1, transaction: t });

    await t.commit();
    return ok({ mensaje: 'Devolución registrada correctamente', prestamo_id, fecha: hoy });

  } catch (err) {
    await t.rollback();
    return fail(err);
  }
}

// ═══════════════════════════════════════════════════════════════════
// R4-e: Consultar préstamos activos (sin fecha_devolucion_real)
// ═══════════════════════════════════════════════════════════════════
async function listarPrestamosActivos() {
  try {
    const prestamos = await Prestamo.findAll({
      where: { fecha_devolucion_real: null },
      include: [
        { model: Libro,   as: 'libro',
          include: [{ model: Autor, as: 'autores', through: { attributes: [] } }] },
        { model: Usuario, as: 'usuario' }
      ],
      order: [['fecha_devolucion_esperada', 'ASC']]  // vencen primero al tope
    });
    return ok(prestamos);
  } catch (err) {
    return fail(err);
  }
}

// ═══════════════════════════════════════════════════════════════════
// Extras de utilidad
// ═══════════════════════════════════════════════════════════════════
async function crearAutor({ nombre, apellido, nacionalidad }) {
  try {
    const autor = await Autor.create({ nombre, apellido, nacionalidad });
    return ok(autor);
  } catch (err) { return fail(err); }
}

async function crearUsuario({ nombre, email }) {
  try {
    const usuario = await Usuario.create({ nombre, email });
    return ok(usuario);
  } catch (err) { return fail(err); }
}

async function listarAutores() {
  try {
    return ok(await Autor.findAll({ order: [['apellido', 'ASC']] }));
  } catch (err) { return fail(err); }
}

async function listarUsuarios() {
  try {
    return ok(await Usuario.findAll({ where: { activo: true } }));
  } catch (err) { return fail(err); }
}

module.exports = {
  registrarLibro,
  listarLibrosActivos,
  registrarPrestamo,
  registrarDevolucion,
  listarPrestamosActivos,
  crearAutor,
  crearUsuario,
  listarAutores,
  listarUsuarios
};
