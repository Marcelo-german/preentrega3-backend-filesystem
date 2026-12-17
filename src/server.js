// 1. Importamos la config primero (carga y valida el .env)
import { config } from "./config/env.config.js";

// 2. Importamos la app armada en app.js
import app from "./app.js";

// 3. Encendemos el servidor en el puerto leído desde el .env
app.listen(config.PORT, () => {
  console.log(
    `Servidor corriendo en http://localhost:${config.PORT} (modo ${config.NODE_ENV})`,
  );
});
