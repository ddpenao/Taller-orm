'use strict';
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Libro = sequelize.define('Libro', {
  id:                 { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  titulo:             { type: DataTypes.STRING(255), allowNull: false },
  isbn:               { type: DataTypes.STRING(20),  allowNull: false, unique: true },
  anio_publicacion:   { type: DataTypes.INTEGER,     allowNull: true  },
  copias_disponibles: { type: DataTypes.INTEGER,     allowNull: false, defaultValue: 1,
                        validate: { min: 0 } },
  activo:             { type: DataTypes.BOOLEAN,     defaultValue: true }
}, { tableName: 'libros', timestamps: true });

module.exports = Libro;
