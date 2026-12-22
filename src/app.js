// 1. Importamos Express y el ServiceManager
import express from "express";
import ServiceManager from "./managers/ServiceManager.js";

// 2. Creamos la aplicación y una instancia del manager
const app = express();
const manager = new ServiceManager();

// 3. Middleware para leer JSON en el body (va antes de las rutas)
app.use(express.json());

// 4. Función auxiliar: convierte :sid a número; si no es válido, error 400
const parseId = (sid) => {
  const id = Number(sid);
  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error("El id debe ser un número entero mayor a 0");
    error.status = 400;
    throw error;
  }
  return id;
};

// 5. GET /api/services → todos los servicios, con filtros opcionales (req.query)
app.get("/api/services", async (req, res) => {
  const { category, available } = req.query;
  const filters = {};
  // 5.1 category: si viene, la pasamos tal cual
  if (category !== undefined) filters.category = category;
  // 5.2 available: llega como texto, lo pasamos a boolean
  if (available !== undefined) {
    if (available !== "true" && available !== "false") {
      return res
        .status(400)
        .json({ status: "error", message: "available debe ser true o false" });
    }
    filters.available = available === "true";
  }
  const services = await manager.getServices(filters);
  res.status(200).json({ status: "success", payload: services });
});

// 6. GET /api/services/:sid → un servicio por id (req.params)
app.get("/api/services/:sid", async (req, res) => {
  const id = parseId(req.params.sid);
  const service = await manager.getServiceById(id);
  res.status(200).json({ status: "success", payload: service });
});

// 7. POST /api/services → crea un servicio (req.body); responde cuando terminó de guardar
app.post("/api/services", async (req, res) => {
  const newService = await manager.addService(req.body);
  res.status(201).json({ status: "success", payload: newService });
});

// 8. PUT /api/services/:sid → actualiza un servicio sin cambiar el id
app.put("/api/services/:sid", async (req, res) => {
  const id = parseId(req.params.sid);
  const updated = await manager.updateService(id, req.body);
  res.status(200).json({ status: "success", payload: updated });
});

// 9. DELETE /api/services/:sid → elimina un servicio
app.delete("/api/services/:sid", async (req, res) => {
  const id = parseId(req.params.sid);
  const deleted = await manager.deleteService(id);
  res.status(200).json({ status: "success", payload: deleted });
});

// 10. Si la ruta no existe, respondemos 404
app.use((req, res) => {
  res.status(404).json({ status: "error", message: "Ruta no encontrada" });
});

// 11. Manejador de errores: usa el status del error (400, 404, 500) o 500 por defecto
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  // 11.1 Error 500: lo mostramos completo en la terminal y respondemos
  //      el mensaje general más el motivo real en "error"
  if (status === 500) {
    console.error(err);
    return res.status(500).json({
      status: "error",
      message: "Error interno del servidor",
      error: err.message,
    });
  }
  // 11.2 Errores del cliente (400, 404): respondemos el mensaje del error
  res.status(status).json({ status: "error", message: err.message });
});

// 12. Exportamos la app para que server.js la encienda
export default app;
