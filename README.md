# Sistema Backend de Turnos y Reservas · Persistencia de servicios con FileSystem

Preentrega 3 del curso de Backend de Coderhouse: API REST con Express para gestionar el recurso `services` del Sistema Backend de Turnos y Reservas. Los servicios se guardan en un archivo JSON con el módulo `fs/promises`, así que los datos se mantienen aunque el servidor se reinicie.

## Tecnologías

- Node.js v24 con ESM (import / export)
- Express 5
- dotenv (variables de entorno)
- FileSystem con `node:fs/promises` y async/await

## Estructura

```
src/
├── config/
│   └── env.config.js
├── data/
│   └── services.json
├── managers/
│   └── ServiceManager.js
├── app.js
└── server.js
package.json
.env.example
.gitignore
README.md
```

- `env.config.js`: carga y valida las variables de entorno.
- `services.json`: archivo donde se guardan los servicios.
- `ServiceManager.js`: lee y escribe el archivo, valida los datos y tiene la lógica de servicios.
- `app.js`: define los endpoints de `/api/services`, la ruta 404 y el manejo de errores.
- `server.js`: enciende el servidor en el puerto del `.env`.

## Persistencia con FileSystem

Los servicios se guardan en:

```
src/data/services.json
```

La ruta se arma en `ServiceManager.js` con `import.meta.dirname` y `path.join`, que es la forma compatible con ESM. Así el archivo se encuentra sin importar desde qué carpeta se ejecute la app.

Cómo funciona:

- `ServiceManager` tiene dos métodos auxiliares privados que centralizan el acceso al archivo:
  - `#readFile()`: lee `services.json` con `fs.readFile` y lo convierte en array con `JSON.parse`.
  - `#writeFile(services)`: guarda el array completo con `fs.writeFile` y `JSON.stringify` (con 2 espacios para que sea legible).
- Cada operación (listar, buscar, crear, actualizar, eliminar) lee el archivo, trabaja sobre el array y, si hubo cambios, lo vuelve a escribir.
- Todo es asincrónico, con `async/await`.

Ids numéricos:

- El `id` es un número entero y se genera solo: se busca el id más alto que hay en el archivo y se le suma 1. Si no hay servicios, el primero es 1.
- Como se calcula leyendo el archivo, después de reiniciar el servidor no se repiten ids.
- Si se manda un `id` en el body de POST o PUT, se ignora.

Manejo de errores del archivo:

- Si `services.json` no existe, se crea con un array vacío `[]`.
- Si el archivo no se puede leer o tiene un JSON inválido, la API responde 500 y **no** sobrescribe el archivo, para no perder datos.
- Si el archivo no se puede guardar, la API responde 500.
- En los errores 500, la respuesta incluye el campo `error` con el motivo real, y el error completo se muestra en la terminal:

```json
{
  "status": "error",
  "message": "Error interno del servidor",
  "error": "El archivo services.json no contiene un JSON válido"
}
```

## Instalación

1. Clonar el repositorio:

```
git clone https://github.com/Marcelo-german/preentrega3-backend-filesystem.git
cd preentrega3-backend-filesystem
```

2. Instalar dependencias:

```
npm install
```

3. Crear el archivo `.env` copiando la plantilla `.env.example`:

En Windows (PowerShell):

```
Copy-Item .env.example .env
```

En Linux o macOS:

```
cp .env.example .env
```

4. Completar los valores en `.env`:

```
PORT=8080
NODE_ENV=development
```

## Variables de entorno

| Variable   | Obligatoria | Valores posibles                      | Para qué sirve                     |
| ---------- | ----------- | ------------------------------------- | ---------------------------------- |
| `PORT`     | Sí          | Un número entero mayor a 0 (ej: 8080) | Puerto donde escucha el servidor   |
| `NODE_ENV` | Sí          | `development`, `production` o `test`  | Indica en qué entorno corre la app |

El archivo `.env` no se sube al repositorio (está en `.gitignore`). En su lugar se sube `.env.example`, con los nombres de las variables sin valores.

Si falta alguna variable o tiene un valor inválido, la app no arranca y muestra un mensaje claro.

## Ejecución

Modo desarrollo (se reinicia solo al guardar):

```
npm run dev
```

Modo producción:

```
npm start
```

El servidor queda en http://localhost:8080 (o en el puerto definido en `PORT`).

## Recurso `services`

Cada servicio tiene esta forma:

```json
{
  "id": 1,
  "name": "Corte de pelo",
  "description": "Corte clásico para hombre o mujer",
  "duration": 30,
  "price": 6500,
  "category": "peluqueria",
  "available": true
}
```

| Campo         | Tipo    | Regla                                             |
| ------------- | ------- | ------------------------------------------------- |
| `id`          | number  | Se genera automáticamente; no se envía en el body |
| `name`        | string  | Obligatorio, no vacío                             |
| `description` | string  | Obligatorio, no vacío                             |
| `duration`    | number  | Obligatorio, mayor a 0 (minutos)                  |
| `price`       | number  | Obligatorio, mayor o igual a 0                    |
| `category`    | string  | Obligatorio, no vacío                             |
| `available`   | boolean | Obligatorio, `true` o `false`                     |

## Endpoints

Todas las respuestas tienen el mismo formato:

- Éxito: `{ "status": "success", "payload": ... }`
- Error: `{ "status": "error", "message": "..." }`

| Método | Ruta                 | Qué hace                                          | Códigos            |
| ------ | -------------------- | ------------------------------------------------- | ------------------ |
| GET    | `/api/services`      | Devuelve todos los servicios (acepta filtros)     | 200, 400, 500      |
| GET    | `/api/services/:sid` | Devuelve un servicio por id                       | 200, 400, 404, 500 |
| POST   | `/api/services`      | Crea un servicio (el id se genera solo)           | 201, 400, 500      |
| PUT    | `/api/services/:sid` | Actualiza un servicio (no se puede cambiar el id) | 200, 400, 404, 500 |
| DELETE | `/api/services/:sid` | Elimina un servicio                               | 200, 400, 404, 500 |

- 400: datos inválidos o id que no es un número entero mayor a 0 (ej: `/api/services/abc`).
- 404: no existe un servicio con ese id.
- 500: error al leer o guardar `services.json` (el campo `error` indica el motivo).

### GET /api/services

Devuelve todos los servicios. Acepta filtros opcionales por query params:

- `category`: filtra por categoría (no distingue mayúsculas).
- `available`: `true` o `false`. Cualquier otro valor responde 400.

```
GET http://localhost:8080/api/services
GET http://localhost:8080/api/services?category=salud
GET http://localhost:8080/api/services?category=salud&available=true
```

### GET /api/services/:sid

Devuelve el servicio con ese id.

```
GET http://localhost:8080/api/services/2
```

### POST /api/services

Crea un servicio y lo guarda en `services.json`. Responde 201.

```
POST http://localhost:8080/api/services
```

Body:

```json
{
  "name": "Manicura",
  "description": "Limado, esmaltado y cuidado de uñas",
  "duration": 40,
  "price": 8000,
  "category": "estetica",
  "available": true
}
```

### PUT /api/services/:sid

Actualiza solo los campos enviados en el body y guarda el cambio en el archivo. El `id` no se puede modificar.

```
PUT http://localhost:8080/api/services/1
```

Body:

```json
{
  "price": 7000,
  "available": false
}
```

### DELETE /api/services/:sid

Elimina el servicio del archivo y devuelve el servicio eliminado.

```
DELETE http://localhost:8080/api/services/3
```

## Prueba de persistencia

Después de cada cambio, se detiene el servidor con `Ctrl + C`, se vuelve a iniciar con `npm run dev` y se verifica con Postman que el cambio quedó guardado en `services.json`:

1. POST `/api/services` → crea el servicio con id 4. Después de reiniciar, GET `/api/services/4` lo sigue devolviendo.
2. PUT `/api/services/4` → cambia el precio. Después de reiniciar, GET `/api/services/4` muestra el precio nuevo.
3. DELETE `/api/services/4` → elimina el servicio. Después de reiniciar, GET `/api/services/4` responde 404.
4. POST `/api/services` después de reiniciar → recibe un id nuevo, sin repetir los ids existentes.
