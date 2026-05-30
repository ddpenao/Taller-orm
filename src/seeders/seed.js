'use strict';
/**
 * seeders/seed.js
 * R7: Datos iniciales — 3 autores, 5 libros, 2 usuarios, 2 préstamos.
 */

const service = require('../services/BibliotecaService');

async function seed() {
  console.log('\n🌱 Insertando datos de prueba...\n');

  // ─── 3 Autores ───────────────────────────────────────────────────
  const [a1, a2, a3] = await Promise.all([
    service.crearAutor({ nombre: 'Gabriel',   apellido: 'García Márquez', nacionalidad: 'Colombiana' }),
    service.crearAutor({ nombre: 'Jorge Luis', apellido: 'Borges',         nacionalidad: 'Argentina'  }),
    service.crearAutor({ nombre: 'Isabel',     apellido: 'Allende',        nacionalidad: 'Chilena'    }),
  ]);
  console.log('  👤 Autores creados:', [a1, a2, a3].map(r => r.data.nombre + ' ' + r.data.apellido));

  // ─── 5 Libros con autores ────────────────────────────────────────
  const libros = await Promise.all([
    service.registrarLibro({
      titulo: 'Cien años de soledad',
      isbn: '978-84-376-0494-7',
      anio_publicacion: 1967,
      copias_disponibles: 3,
      autores_ids: [a1.data.id]
    }),
    service.registrarLibro({
      titulo: 'El amor en los tiempos del cólera',
      isbn: '978-84-376-0495-4',
      anio_publicacion: 1985,
      copias_disponibles: 2,
      autores_ids: [a1.data.id]
    }),
    service.registrarLibro({
      titulo: 'Ficciones',
      isbn: '978-84-206-3093-8',
      anio_publicacion: 1944,
      copias_disponibles: 4,
      autores_ids: [a2.data.id]
    }),
    service.registrarLibro({
      titulo: 'El Aleph',
      isbn: '978-84-206-3094-5',
      anio_publicacion: 1949,
      copias_disponibles: 2,
      autores_ids: [a2.data.id]
    }),
    service.registrarLibro({
      titulo: 'La casa de los espíritus',
      isbn: '978-84-397-0649-3',
      anio_publicacion: 1982,
      copias_disponibles: 3,
      autores_ids: [a3.data.id]
    }),
  ]);
  console.log('  📚 Libros creados:', libros.map(r => `"${r.data.titulo}"`).join(', '));

  // ─── 2 Usuarios ──────────────────────────────────────────────────
  const [u1, u2] = await Promise.all([
    service.crearUsuario({ nombre: 'Ana Torres',    email: 'ana.torres@email.com'   }),
    service.crearUsuario({ nombre: 'Carlos Medina', email: 'carlos.medina@email.com' }),
  ]);
  console.log('  👥 Usuarios creados:', [u1, u2].map(r => r.data.nombre));

  // ─── 2 Préstamos ─────────────────────────────────────────────────
  const p1 = await service.registrarPrestamo({
    libro_id: libros[0].data.id,   // Cien años de soledad
    usuario_id: u1.data.id,
    dias_prestamo: 14
  });
  const p2 = await service.registrarPrestamo({
    libro_id: libros[2].data.id,   // Ficciones
    usuario_id: u2.data.id,
    dias_prestamo: 7
  });
  console.log('  📋 Préstamos creados:', [p1, p2].map(r =>
    `"${r.data.libro.titulo}" → ${r.data.usuario.nombre}`
  ));

  console.log('\n✅ Seed completado.\n');
}

module.exports = seed;
