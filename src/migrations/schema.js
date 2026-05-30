'use strict';
/**
 * migrations/schema.js
 * R3: Migraciones del esquema completo.
 * 
 * ORDEN CORRECTO (respeta dependencias FK):
 *   1. autores
 *   2. libros
 *   3. usuarios
 *   4. libro_autores  (depende de autores y libros)
 *   5. prestamos      (depende de libros y usuarios)
 */

const sequelize = require('../config/database');
const { QueryInterface, DataTypes } = require('sequelize');
const qi = sequelize.getQueryInterface();

async function up() {
  console.log('\n📦 Iniciando migraciones...\n');

  // 1. autores
  await qi.createTable('autores', {
    id:           { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    nombre:       { type: DataTypes.STRING(100), allowNull: false },
    apellido:     { type: DataTypes.STRING(100), allowNull: false },
    nacionalidad: { type: DataTypes.STRING(80),  allowNull: true  },
    createdAt:    { type: DataTypes.DATE, allowNull: false },
    updatedAt:    { type: DataTypes.DATE, allowNull: false }
  });
  console.log('  ✅ Tabla autores creada');

  // 2. libros
  await qi.createTable('libros', {
    id:                   { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    titulo:               { type: DataTypes.STRING(255), allowNull: false },
    isbn:                 { type: DataTypes.STRING(20),  allowNull: false, unique: true },
    anio_publicacion:     { type: DataTypes.INTEGER,     allowNull: true  },
    copias_disponibles:   { type: DataTypes.INTEGER,     allowNull: false, defaultValue: 1 },
    activo:               { type: DataTypes.BOOLEAN,     defaultValue: true },
    createdAt:            { type: DataTypes.DATE, allowNull: false },
    updatedAt:            { type: DataTypes.DATE, allowNull: false }
  });
  await qi.addIndex('libros', ['isbn'],            { unique: true, name: 'idx_libros_isbn' });
  await qi.addIndex('libros', ['activo', 'titulo'],               { name: 'idx_libros_activo_titulo' });
  console.log('  ✅ Tabla libros creada');

  // 3. usuarios
  await qi.createTable('usuarios', {
    id:        { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    nombre:    { type: DataTypes.STRING(150), allowNull: false },
    email:     { type: DataTypes.STRING(200), allowNull: false, unique: true },
    activo:    { type: DataTypes.BOOLEAN, defaultValue: true },
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: false }
  });
  await qi.addIndex('usuarios', ['email'], { unique: true, name: 'idx_usuarios_email' });
  console.log('  ✅ Tabla usuarios creada');

  // 4. libro_autores (tabla intermedia N:M)
  //    El par (libro_id, autor_id) es único → índice compuesto PK
  await qi.createTable('libro_autores', {
    libro_id: {
      type: DataTypes.INTEGER, allowNull: false,
      references: { model: 'libros',  key: 'id' },
      onDelete: 'CASCADE'
    },
    autor_id: {
      type: DataTypes.INTEGER, allowNull: false,
      references: { model: 'autores', key: 'id' },
      onDelete: 'CASCADE'
    },
    createdAt: { type: DataTypes.DATE, allowNull: false },
    updatedAt: { type: DataTypes.DATE, allowNull: false }
  });
  await qi.addIndex('libro_autores', ['libro_id', 'autor_id'], {
    unique: true,
    name: 'idx_libro_autores_pk'
  });
  console.log('  ✅ Tabla libro_autores creada');

  // 5. prestamos
  await qi.createTable('prestamos', {
    id:                        { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    libro_id:                  { type: DataTypes.INTEGER, allowNull: false,
                                 references: { model: 'libros',   key: 'id' } },
    usuario_id:                { type: DataTypes.INTEGER, allowNull: false,
                                 references: { model: 'usuarios', key: 'id' } },
    fecha_prestamo:            { type: DataTypes.DATEONLY, allowNull: false },
    fecha_devolucion_esperada: { type: DataTypes.DATEONLY, allowNull: false },
    fecha_devolucion_real:     { type: DataTypes.DATEONLY, allowNull: true, defaultValue: null },
    createdAt:                 { type: DataTypes.DATE, allowNull: false },
    updatedAt:                 { type: DataTypes.DATE, allowNull: false }
  });
  await qi.addIndex('prestamos', ['libro_id'],              { name: 'idx_prestamos_libro' });
  await qi.addIndex('prestamos', ['usuario_id'],            { name: 'idx_prestamos_usuario' });
  await qi.addIndex('prestamos', ['fecha_devolucion_real'], { name: 'idx_prestamos_dev_real' });
  console.log('  ✅ Tabla prestamos creada');

  console.log('\n✨ Migraciones completadas con éxito.\n');
}

async function down() {
  console.log('\n⏪ Revirtiendo migraciones...\n');
  // ORDEN INVERSO (primero las tablas con FK)
  await qi.dropTable('prestamos');
  await qi.dropTable('libro_autores');
  await qi.dropTable('usuarios');
  await qi.dropTable('libros');
  await qi.dropTable('autores');
  console.log('✅ Todas las tablas eliminadas.\n');
}

module.exports = { up, down };
