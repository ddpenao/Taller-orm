# Biblioteca Digital — Sistema ORM

Backend Node.js + Sequelize + SQLite con frontend HTML integrado.

## Estructura

```
biblioteca-orm/
  src/
    config/       → database.js (SQLite con Sequelize)
    models/       → Autor, Libro, Usuario, Prestamo, index.js (asociaciones)
    migrations/   → schema.js (up/down)
    seeders/      → seed.js, run-seed.js
    services/     → BibliotecaService.js (R4+R5+R6)
    server.js     → Express API REST
  public/
    index.html    → Frontend completo
  package.json
```

## Instalación y uso

### 1. Instalar dependencias

```bash
npm install
```

### 2. Crear la base de datos y cargar datos de prueba

```bash
npm run setup
# equivale a: npm run migrate && npm run seed
```

### 3. Iniciar el servidor

```bash
npm start
# o en modo desarrollo con auto-reload:
npm run dev
```

### 4. Abrir el frontend

Ir a **http://localhost:3000** en el navegador.

---

## Endpoints de la API

| Método | URL | Descripción |
|--------|-----|-------------|
| GET    | /api/libros | Listar libros activos con autores |
| POST   | /api/libros | Registrar libro con autores |
| GET    | /api/autores | Listar autores |
| POST   | /api/autores | Crear autor |
| GET    | /api/usuarios | Listar usuarios activos |
| POST   | /api/usuarios | Crear usuario |
| GET    | /api/prestamos | Listar préstamos activos |
| POST   | /api/prestamos | Registrar préstamo |
| PATCH  | /api/prestamos/:id/devolucion | Registrar devolución |

---

## Comandos disponibles

```bash
npm install
npm run setup         # migrate + seed
npm start             # Inicia servidor (puerto 3000)
npm run dev           # Inicia con nodemon
```
