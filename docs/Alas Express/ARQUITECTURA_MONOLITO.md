# Arquitectura del Proyecto: Monolito Blazor Server

## ⚠️ IMPORTANTE PARA DESARROLLADORES Y AGENTES DE IA

Este proyecto utiliza una arquitectura **Monolítica** basada en **Blazor Server**.

### Estructura Real
Aunque existen carpetas para `FrontEnd_Legacy` y `BackEnd`, **el proyecto activo y funcional es ÚNICAMENTE `BackEnd`**.

- **Proyecto Activo:** `/SampleApp/BackEnd/`
- **Puerto:** 8080
- **Tecnología:** ASP.NET Core + Blazor Server (Todo en uno)

### ¿Por qué existe la carpeta FrontEnd_Legacy?
La carpeta `FrontEnd_Legacy` (anteriormente `FrontEnd`) es un remanente de una arquitectura anterior o separada que **NO SE DEBE UTILIZAR** para el despliegue actual en Azure. Se ha renombrado para evitar confusiones.

### Flujo de Trabajo Correcto
1. **NO** intentar levantar nada de `FrontEnd_Legacy`.
2. **NO** modificar archivos en `SampleApp/FrontEnd_Legacy/`.
3. Todas las vistas (`.razor`), servicios de UI y lógica de servidor residen dentro de `SampleApp/BackEnd/`.

### Despliegue en Azure
El proyecto está diseñado para desplegarse como un **único App Service** que contiene tanto la API como la Interfaz de Usuario.

---
**Regla de Oro:** Si necesitas modificar la UI, busca los archivos en `SampleApp/BackEnd/Pages/` o `SampleApp/BackEnd/Shared/`. Ignora la carpeta `FrontEnd`.
