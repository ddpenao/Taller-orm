'use strict';
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Autor = sequelize.define('Autor', {
  id:           { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  nombre:       { type: DataTypes.STRING(100), allowNull: false },
  apellido:     { type: DataTypes.STRING(100), allowNull: false },
  nacionalidad: { type: DataTypes.STRING(80),  allowNull: true  }
}, { tableName: 'autores', timestamps: true });

module.exports = Autor;
