# Próximos Pasos - Sistema Alas Express

## Estado Actual ✅

### Módulos Completados:
1. **Autenticación JWT** - Login, refresh tokens, multi-tenancy
2. **Gestión Clientes** - CRUD completo con validaciones
3. **Gestión Conductores** - CRUD completo con validaciones
4. **Gestión Artículos** - CRUD completo con escaneo código barras
5. **Gestión Bultos** - CRUD completo con estados y seguimiento
6. **Gestión Pedidos** - CRUD completo con generación automática de números ⭐ NUEVO

---

## Roadmap de Desarrollo

### Fase 1: Integración Mapbox 🗺️
**Prioridad:** Alta  
**Tiempo estimado:** 2-3 días

#### Backend:
1. Agregar `MapboxApiKey` en `appsettings.json`
2. Crear `Services/MapboxService.cs`:
   - `ValidarDireccionAsync(string direccion)` → Lat/Long
   - `GeocodificarAsync(string direccion)` → Dirección normalizada
   - `ObtenerRutaOptimizadaAsync(List<Coordenadas> puntos)` → Ruta con distancias

#### Frontend:
1. Instalar Mapbox GL JS (CDN o npm)
2. Crear componente `MapboxAddressInput.razor`:
   - Input con autocomplete
   - Sugerencias de Mapbox
   - Captura automática LAT/LONG al seleccionar
   - Vista previa mapa con marcador
3. Integrar en:
   - `Pedidos.razor` (direcciones origen/destino)
   - `Clientes.razor` (dirección del cliente)
   - `Bultos.razor` (dirección de entrega)

#### Documentación:
- Obtener API Key: https://account.mapbox.com
- Plan gratuito: 50,000 requests/mes
- Documentación: https://docs.mapbox.com/api/search/geocoding/

---

### Fase 2: Generación de Bultos desde Pedidos 📦
**Prioridad:** Alta  
**Tiempo estimado:** 2-3 días

#### Backend (`BultoEndpoints.cs`):
1. **Nuevo endpoint:** `POST /api/bultos/desde-pedido/{pedidoId}`
   - Recibe: PedidoId, estrategia de empaque (manual/automático)
   - Genera: Bultos con artículos del pedido
   - Hereda: ClienteId, Dirección destino del pedido
   - Actualiza: Estado pedido a "EnPreparacion"
   
2. **Nuevo endpoint:** `GET /api/bultos/por-pedido/{pedidoId}`
   - Lista todos los bultos de un pedido

#### Frontend:
1. **Modificar `Pedidos.razor`:**
   - Botón "Generar Bultos" en pedidos Aprobados
   - Modal para estrategia de empaque:
     - **Manual:** Usuario define cuántos bultos y distribuye artículos
     - **Automático:** Sistema sugiere basado en peso/volumen
   - Vista previa de bultos a generar

2. **Modificar `Bultos.razor`:**
   - Filtro adicional: "Por Pedido"
   - Columna con NumeroPedido
   - Badge indicando si pertenece a un pedido

#### Lógica de Negocio:
```csharp
// Estrategia Automática:
- Si artículos < 5 → 1 bulto
- Si peso total > 25kg → dividir en bultos de max 25kg
- Si volumen > 0.5m³ → dividir proporcionalmente
- Generar CodigoEtiqueta: "{NumeroPedido}-B01", "-B02", etc.
```

---

### Fase 3: Sistema de Viajes 🚚
**Prioridad:** Alta  
**Tiempo estimado:** 3-4 días

#### Backend:
1. Crear entidad `Viaje`:
   ```csharp
   public class Viaje
   {
       public Guid Id { get; set; }
       public int EmpresaId { get; set; }
       public int ConductorId { get; set; }
       public DateTime FechaSalida { get; set; }
       public DateTime? FechaRegreso { get; set; }
       public string EstadoViaje { get; set; } // Programado, EnCurso, Completado
       public List<Bulto> Bultos { get; set; }
   }
   ```

2. Crear `ViajeEndpoints.cs`:
   - `POST /api/viajes` - Crear viaje
   - `GET /api/viajes` - Listar viajes
   - `GET /api/viajes/{id}` - Detalle con bultos
   - `PUT /api/viajes/{id}/iniciar` - Conductor inicia viaje
   - `PUT /api/viajes/{id}/finalizar` - Finalizar viaje
   - `POST /api/viajes/{id}/bultos` - Asignar bultos al viaje
   - `GET /api/viajes/conductor/{conductorId}` - Viajes de un conductor

3. Migración: `AddViajesSystem`

#### Frontend:
1. Crear `Pages/Viajes.razor` (rol Logística):
   - Listar viajes (tabla con conductor, fecha, estado, cantidad bultos)
   - Crear viaje:
     - Seleccionar conductor disponible
     - Fecha/hora salida
     - Asignar bultos (multiselect con estado "Listo")
   - Ver detalle: Mapa con puntos de entrega
   - Optimizar ruta (Mapbox Directions API)

2. Crear `Data/ViajeService.cs`

#### Optimización de Rutas:
- Usar Mapbox Directions API
- Algoritmo: Problema del viajante (TSP)
- Entrada: Lista de coordenadas destino
- Salida: Orden óptimo de entregas

---

### Fase 4: Portal Conductor (App Móvil / Web Responsive) 📱
**Prioridad:** Media
**Tiempo estimado:** 5-7 días

#### Backend:
1. Endpoints específicos conductor:
   - `GET /api/conductor/viajes` - Mis viajes del día
   - `GET /api/conductor/viajes/{id}/bultos` - Bultos de mi viaje
   - `PUT /api/conductor/bultos/{id}/iniciar-entrega` - Marcar "En camino"
   - `PUT /api/conductor/bultos/{id}/entregar` - Entregar con foto/firma

#### Frontend (nuevo proyecto Blazor WebAssembly):
1. Crear `FrontEnd.Conductor`:
   - Login específico conductor (email + PIN)
   - Vista dashboard: Viaje del día
   - Lista de entregas ordenadas por ruta
   - Detalle entrega:
     - Dirección con botón "Navegar" (abre Waze/Google Maps)
     - Artículos a entregar
     - Campo receptor + documento
     - Captura foto (opcional)
     - Firma digital
   - Historial de entregas

2. Diseño responsive (mobile-first)
3. PWA (Progressive Web App) para instalar en celular

---

### Fase 5: Portal Cliente 👥
**Prioridad:** Media
**Tiempo estimado:** 4-5 días

#### Backend:
1. Endpoints específicos cliente:
   - `POST /api/cliente/pedidos` - Crear pedido (sin aprobación admin)
   - `GET /api/cliente/pedidos` - Mis pedidos
   - `GET /api/cliente/pedidos/{id}/tracking` - Seguimiento en tiempo real
   - `GET /api/cliente/articulos-disponibles` - Catálogo de productos

#### Frontend:
1. Crear `Pages/ClientePortal/`:
   - `CrearPedido.razor`:
     - Catálogo de artículos con fotos
     - Carrito de compras
     - Dirección con Mapbox autocomplete
     - Confirmación pedido
   - `MisPedidos.razor`:
     - Historial con estados
     - Tracking en tiempo real (mapa)
     - Estimación de llegada
   - `Perfil.razor`:
     - Ver/editar datos personales
     - Direcciones guardadas

2. Notificaciones en tiempo real:
   - SignalR para actualizar estado pedido
   - "Tu pedido fue aprobado"
   - "Tu pedido está en camino"
   - "Tu pedido fue entregado"

---

### Fase 6: Notificaciones y Alertas 🔔
**Prioridad:** Media
**Tiempo estimado:** 2-3 días

#### Backend:
1. Crear `Services/NotificationService.cs`:
   - Email (SendGrid / SMTP)
   - SMS (Twilio)
   - Push notifications (Firebase)

2. Eventos que disparan notificaciones:
   - Pedido creado → Email a admin
   - Pedido aprobado → Email a cliente
   - Viaje iniciado → Notif a cliente "En camino"
   - Bulto entregado → Email a cliente + admin

#### Frontend:
1. Agregar SignalR Hub para notificaciones en tiempo real
2. Toast notifications en todas las páginas
3. Campana con contador en navbar

---

### Fase 7: Reportes y Métricas 📊
**Prioridad:** Baja
**Tiempo estimado:** 3-4 días

#### Backend:
1. Crear `ReportesEndpoints.cs`:
   - `GET /api/reportes/pedidos-por-mes`
   - `GET /api/reportes/entregas-por-conductor`
   - `GET /api/reportes/articulos-mas-vendidos`
   - `GET /api/reportes/tiempos-promedio-entrega`

#### Frontend:
1. Crear `Pages/Reportes.razor`:
   - Dashboard con gráficos (Chart.js o Blazor Charts)
   - KPIs:
     - Total pedidos del mes
     - Tasa de entrega a tiempo
     - Conductor más eficiente
     - Artículo más vendido
   - Filtros por fecha, cliente, conductor

---

### Fase 8: Optimizaciones y Mejoras 🚀
**Prioridad:** Baja (continuo)

1. **Performance:**
   - Paginación en listados grandes
   - Cache de artículos y clientes (Redis)
   - Lazy loading en tablas

2. **Seguridad:**
   - Rate limiting por endpoint
   - Logging de acciones críticas
   - Encriptación de datos sensibles

3. **UX:**
   - Dark mode
   - Teclado shortcuts
   - Búsqueda global
   - Exportar a Excel/PDF

4. **Testing:**
   - Unit tests backend (xUnit)
   - Integration tests endpoints
   - E2E tests frontend (Playwright)

---

## Estimación Total de Tiempo

| Fase | Prioridad | Tiempo | Status |
|------|-----------|--------|--------|
| 1. Mapbox | Alta | 2-3 días | 🔜 Próximo |
| 2. Bultos desde Pedidos | Alta | 2-3 días | ⏳ Planificado |
| 3. Sistema Viajes | Alta | 3-4 días | ⏳ Planificado |
| 4. Portal Conductor | Media | 5-7 días | ⏳ Planificado |
| 5. Portal Cliente | Media | 4-5 días | ⏳ Planificado |
| 6. Notificaciones | Media | 2-3 días | ⏳ Planificado |
| 7. Reportes | Baja | 3-4 días | ⏳ Planificado |
| 8. Optimizaciones | Baja | Continuo | ⏳ Planificado |

**Total:** ~22-33 días de desarrollo (estimado para 1 desarrollador)

---

## Prioridad Inmediata (Esta Semana)

### 1. Integración Mapbox (Alta Prioridad) 🎯
**Objetivo:** Reemplazar entrada manual de coordenadas por autocomplete de direcciones

**Tareas:**
- [ ] Crear cuenta Mapbox y obtener API Key
- [ ] Configurar `appsettings.json` con API Key
- [ ] Crear `MapboxService.cs` en backend
- [ ] Crear componente `MapboxAddressInput.razor`
- [ ] Integrar en `Pedidos.razor`
- [ ] Testing: Crear pedido con autocomplete funcional

**Resultado esperado:**  
Usuario escribe "Av Corrien..." → Mapbox sugiere "Av Corrientes 1234, CABA" → Al seleccionar captura LAT/LONG automáticamente → Se guarda en pedido

---

### 2. Generación de Bultos desde Pedidos (Alta Prioridad) 🎯
**Objetivo:** Permitir que Logística genere bultos físicos a partir de un pedido aprobado

**Tareas:**
- [ ] Crear endpoint `POST /api/bultos/desde-pedido/{pedidoId}`
- [ ] Crear endpoint `GET /api/bultos/por-pedido/{pedidoId}`
- [ ] Agregar botón "Generar Bultos" en detalle pedido
- [ ] Modal para estrategia de empaque (manual/automático)
- [ ] Actualizar estado pedido a "EnPreparacion" al generar bultos
- [ ] Testing: Pedido aprobado → Generar 2 bultos → Verificar asociación

**Resultado esperado:**  
Admin aprueba pedido → Logística lo ve en lista → Click "Generar Bultos" → Selecciona estrategia → Sistema crea bultos con artículos → Bultos aparecen en lista con vínculo al pedido

---

## 🔥 PENDIENTE PARA MAÑANA 28/NOV/2025

### Sistema de Reinicio Diario del Contador de Optimizaciones

**Contexto:**  
El botón "Optimizar Ruta" para Conductores tiene un límite de 2 usos por día. Actualmente el contador se guarda en localStorage pero **NO se reinicia automáticamente cada día**.

**Problema Actual:**
```javascript
// localStorage actual (CUENTA REGRESIVA):
optimizacionesRestantes = 0  // Cuando llega a 0, ya no puede usar más
// Necesita resetear a 2 cada día nuevo
```

**Solución Requerida:**
Agregar validación de fecha en `GestionEnvios.razor` → `OnInitializedAsync()`

```csharp
// AGREGAR ESTO EN OnInitializedAsync():
protected override async Task OnInitializedAsync()
{
    var conductorId = await LocalStorage.GetItemAsync("userId") ?? "0";
    
    // Claves localStorage
    optimizacionesUsadasKey = $"optimizacionesUsadas_{conductorId}";
    var fechaKey = $"fechaOptimizacion_{conductorId}";
    
    // Obtener fecha guardada
    var fechaGuardada = await LocalStorage.GetItemAsync(fechaKey);
    var fechaHoy = DateTime.Now.ToString("yyyy-MM-dd");
    
    // Si la fecha cambió, resetear contador a 2 (cuenta regresiva)
    if (fechaGuardada != fechaHoy)
    {
        await LocalStorage.SetItemAsync(optimizacionesUsadasKey, "0");
        await LocalStorage.SetItemAsync(fechaKey, fechaHoy);
        optimizacionesRestantes = 2;  // ✅ RESETEAR A 2 (no a 0)
    }
    else
    {
        // Mismo día, cargar contador existente
        var usadas = int.Parse(await LocalStorage.GetItemAsync(optimizacionesUsadasKey) ?? "0");
        optimizacionesRestantes = 2 - usadas;  // Cuenta regresiva: 2, 1, 0
    }
    
    // ... resto del código OnInitializedAsync
}
```

**Resultado Esperado (CUENTA REGRESIVA):**
- Conductor entra hoy → `optimizacionesRestantes = 2` → Botón muestra "Quedan 2 optimización(es)"
- Usa 1ª optimización → `optimizacionesRestantes = 1` → Botón muestra "Quedan 1 optimización(es)"
- Usa 2ª optimización → `optimizacionesRestantes = 0` → Botón se oculta (ya no puede usar más)
- **Mañana (28/NOV/2025)** → Al entrar a Gestión de Envíos:
  - Sistema detecta fecha diferente
  - Resetea `optimizacionesUsadas_{conductorId}` a "0"
  - Resetea `optimizacionesRestantes` a **2** (vuelve a tener 2 usos)
  - Guarda `fechaOptimizacion_{conductorId}` = "2025-11-28"
  - Botón vuelve a aparecer con "Quedan 2 optimización(es)"

**Archivos a Modificar:**
1. `/workspaces/dotnet-codespaces/SampleApp/FrontEnd/Pages/GestionEnvios.razor`
   - Líneas ~343-357: Modificar `OnInitializedAsync()`

**Testing:**
1. Login como Conductor
2. Usar 2 optimizaciones (verificar botón desaparece)
3. Cambiar fecha del sistema manualmente: `sudo date -s "2025-11-28 09:00:00"`
4. Refrescar página
5. Verificar botón aparece nuevamente con contador en 2

---

## Contacto y Soporte

**Desarrollado por:** GitHub Copilot  
**Proyecto:** Alas Express - Sistema de Gestión Logística  
**Última actualización:** 27 de noviembre de 2025

---

## Recursos Útiles

- **Mapbox Docs:** https://docs.mapbox.com
- **ASP.NET Core Docs:** https://docs.microsoft.com/aspnet/core
- **Blazor Docs:** https://docs.microsoft.com/aspnet/core/blazor
- **SignalR Docs:** https://docs.microsoft.com/aspnet/core/signalr
- **Entity Framework Core:** https://docs.microsoft.com/ef/core
