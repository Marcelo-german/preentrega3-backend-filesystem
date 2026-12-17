// 1. Importamos fs (versión con promesas) y path para armar la ruta del archivo
import fs from "node:fs/promises";
import path from "node:path";

// 2. Ruta al archivo JSON, compatible con ESM: import.meta.dirname es la carpeta
//    de ESTE archivo, así funciona sin importar desde dónde se ejecute la app
const filePath = path.join(import.meta.dirname, "..", "data", "services.json");

// 3. Función auxiliar para crear errores con código de estado HTTP
const createError = (message, status) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// 4. Reglas de validación: cada campo con su tipo y su chequeo
const rules = {
  name: (v) => typeof v === "string" && v.trim() !== "",
  description: (v) => typeof v === "string" && v.trim() !== "",
  duration: (v) => typeof v === "number" && v > 0,
  price: (v) => typeof v === "number" && v >= 0,
  category: (v) => typeof v === "string" && v.trim() !== "",
  available: (v) => typeof v === "boolean",
};

// 5. Mensajes de error para cada campo
const messages = {
  name: "name es obligatorio y debe ser texto",
  description: "description es obligatorio y debe ser texto",
  duration: "duration es obligatorio y debe ser un número mayor a 0",
  price: "price es obligatorio y debe ser un número mayor o igual a 0",
  category: "category es obligatorio y debe ser texto",
  available: "available es obligatorio y debe ser true o false",
};

export default class ServiceManager {
  // 6. AUXILIAR: lee el archivo y devuelve el array de servicios
  async #readFile() {
    let data;
    try {
      data = await fs.readFile(filePath, "utf-8");
    } catch (error) {
      // 6.1 El archivo todavía no existe: es el caso inicial, lo creamos con []
      if (error.code === "ENOENT") {
        await this.#writeFile([]);
        return [];
      }
      // 6.2 Otro problema (por ejemplo, permisos): error 500
      throw createError(
        `No se pudo leer el archivo de servicios (${error.code})`,
        500,
      );
    }
    // 6.3 Convertimos el texto en array; si el JSON está roto, error 500
    //     (así nunca se sobrescribe el archivo con datos vacíos)
    try {
      const services = JSON.parse(data);
      if (!Array.isArray(services)) throw new Error("no es un array");
      return services;
    } catch {
      throw createError(
        "El archivo services.json no contiene un JSON válido",
        500,
      );
    }
  }

  // 7. AUXILIAR: guarda el array completo en el archivo
  async #writeFile(services) {
    try {
      // 7.1 Nos aseguramos de que exista la carpeta data
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      // 7.2 Escribimos el JSON con 2 espacios para que sea legible
      await fs.writeFile(filePath, JSON.stringify(services, null, 2), "utf-8");
    } catch (error) {
      throw createError(
        `No se pudo guardar el archivo de servicios (${error.code})`,
        500,
      );
    }
  }

  // 8. Valida los datos; con partial = true solo revisa los campos que vinieron
  validate(data, partial = false) {
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      throw createError("El body debe ser un objeto JSON", 400);
    }
    for (const field of Object.keys(rules)) {
      const present = data[field] !== undefined;
      if (!present && partial) continue;
      if (!rules[field](data[field])) {
        throw createError(messages[field], 400);
      }
    }
  }

  // 9. Devuelve los servicios; si llegan filtros, los aplica
  async getServices(filters = {}) {
    let services = await this.#readFile();
    // 9.1 Filtro por categoría (sin importar mayúsculas o minúsculas)
    if (filters.category !== undefined) {
      const category = filters.category.toLowerCase();
      services = services.filter((s) => s.category.toLowerCase() === category);
    }
    // 9.2 Filtro por disponibilidad (true o false)
    if (filters.available !== undefined) {
      services = services.filter((s) => s.available === filters.available);
    }
    return services;
  }

  // 10. Busca un servicio por id; si no existe, error 404
  async getServiceById(id) {
    const services = await this.#readFile();
    const service = services.find((s) => s.id === id);
    if (!service) throw createError(`No existe un servicio con id ${id}`, 404);
    return service;
  }

  // 11. Crea un servicio nuevo con id numérico automático
  async addService(data) {
    // 11.1 Validamos ANTES de leer o escribir: si falla, el archivo no se toca
    this.validate(data);
    const services = await this.#readFile();
    // 11.2 Próximo id = el id más alto guardado + 1 (o 1 si no hay ninguno).
    //      Se calcula desde el archivo, así no se repiten ids aunque se reinicie el servidor
    const nextId =
      services.length > 0 ? Math.max(...services.map((s) => s.id)) + 1 : 1;
    const newService = {
      id: nextId,
      name: data.name,
      description: data.description,
      duration: data.duration,
      price: data.price,
      category: data.category,
      available: data.available,
    };
    services.push(newService);
    await this.#writeFile(services);
    return newService;
  }

  // 12. Actualiza un servicio sin permitir cambiar el id
  async updateService(id, data) {
    const { id: _ignorado, ...cambios } = data ?? {};
    this.validate(cambios, true);
    const services = await this.#readFile();
    const index = services.findIndex((s) => s.id === id);
    if (index === -1)
      throw createError(`No existe un servicio con id ${id}`, 404);
    // 12.1 Solo copiamos los campos permitidos
    for (const field of Object.keys(rules)) {
      if (cambios[field] !== undefined) services[index][field] = cambios[field];
    }
    await this.#writeFile(services);
    return services[index];
  }

  // 13. Elimina un servicio por id
  async deleteService(id) {
    const services = await this.#readFile();
    const index = services.findIndex((s) => s.id === id);
    if (index === -1)
      throw createError(`No existe un servicio con id ${id}`, 404);
    const [deleted] = services.splice(index, 1);
    await this.#writeFile(services);
    return deleted;
  }
}
