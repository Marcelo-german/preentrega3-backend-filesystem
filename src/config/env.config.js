// 1. Cargamos las variables del archivo .env en process.env
import "dotenv/config";

// 2. Variables obligatorias: sin ellas la app no arranca
const REQUIRED_VARS = ["PORT", "NODE_ENV"];

// 3. Valores permitidos para NODE_ENV
const VALID_ENVS = ["development", "production", "test"];

// 4. Función que muestra el error y corta la ejecución (Fail-Fast)
const failFast = (message) => {
  console.error(`[env.config] ERROR: ${message}`);
  process.exit(1);
};

// 5. Buscamos las variables que faltan o que están vacías
const missing = REQUIRED_VARS.filter((name) => !process.env[name]?.trim());
if (missing.length > 0) {
  failFast(
    `Faltan variables de entorno: ${missing.join(", ")}. Copiá .env.example como .env y completá los valores.`,
  );
}

// 6. PORT tiene que ser un número entero mayor a 0
const PORT = Number(process.env.PORT);
if (!Number.isInteger(PORT) || PORT <= 0) {
  failFast(
    `PORT debe ser un número entero mayor a 0 (valor recibido: "${process.env.PORT}").`,
  );
}

// 7. NODE_ENV tiene que ser uno de los valores permitidos
const NODE_ENV = process.env.NODE_ENV.trim();
if (!VALID_ENVS.includes(NODE_ENV)) {
  failFast(
    `NODE_ENV debe ser ${VALID_ENVS.join(", ")} (valor recibido: "${NODE_ENV}").`,
  );
}

// 8. Exportamos la configuración ya validada para usarla en todo el proyecto
export const config = {
  PORT,
  NODE_ENV,
};
