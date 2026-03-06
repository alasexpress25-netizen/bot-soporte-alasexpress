# ✅ TODO LISTO PARA CAMBIAR MÁQUINA

## 📦 Backup Realizado
✅ **backup_antes_cambio_maquina_20251126_144105.tar.gz** (1.9MB)
✅ **Git commit:** "Sistema Envios completo - Antes cambio maquina" (commit 6067fd9)
✅ **Servicios detenidos:** Backend y Frontend cerrados

---

## 🔄 PASOS PARA CAMBIAR MÁQUINA

### 1. Detener Codespace
```bash
# Desde terminal
gh codespace stop

# O desde navegador:
# https://github.com/codespaces
# Buscar "psychic-spoon-wrj4q77..."
# Click "..." → "Stop codespace"
```

### 2. Esperar 30 segundos
⏳ El codespace debe estar completamente detenido

### 3. Cambiar tipo de máquina
1. Ve a: https://github.com/codespaces
2. Encuentra: "psychic-spoon-wrj4q77..."
3. Click en **3 puntos** (...)
4. Click: **"Change machine type"**
5. Selecciona: **2-core, 8 GB RAM**
6. Click: **"Update codespace"**

### 4. Reiniciar Codespace
- Click en el nombre del codespace para abrirlo
- Espera que se inicie (2-3 minutos)

---

## 🚀 AL REINICIAR

### Verificar que todo funciona:
```bash
# 1. Ver nuevo tipo de máquina
nproc  # Debe mostrar: 2

# 2. Iniciar servicios
cd /workspaces/dotnet-codespaces

# Backend
cd SampleApp/BackEnd && nohup dotnet watch run --urls "http://0.0.0.0:8080" --non-interactive > /tmp/backend.log 2>&1 &

# Frontend
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd && nohup dotnet watch run --urls "http://0.0.0.0:8081" --non-interactive > /tmp/frontend.log 2>&1 &

# 3. Ver logs (después de 10 seg)
tail -f /tmp/backend.log
```

### O usar script de inicio:
```bash
./start-services.sh
```

---

## 📊 Ahorro Logrado

| Concepto | Antes | Después | Ahorro |
|----------|-------|---------|--------|
| Máquina | 4-core ($0.36/h) | 2-core ($0.18/h) | 50% |
| Auto-stop | 4 horas | 30 min | 87.5% |
| Storage | 129MB | 14MB | 89% |
| **Costo mensual** | **~$22** | **~$3-7** | **$15-19/mes** |

---

## ✅ Estado del Proyecto

### Última sesión completada:
- ✅ Sistema de Envíos completo
- ✅ Integración Mapbox (geocodificación, routing, TSP)
- ✅ Optimización de ruta con algoritmo TSP
- ✅ Gestión de estados (Pending → InTransit → Delivered/Cancelled)
- ✅ Integración Google Maps y Waze
- ✅ Cascada de estados a Bultos
- ✅ Control de acceso por rol
- ✅ 0 errores de compilación

### Archivos importantes:
- `TESTING_SISTEMA_ENVIOS.md` - Plan de pruebas completo
- `AHORRO_COSTOS_GITHUB.md` - Guía de optimización
- `optimizar-costos.sh` - Script de limpieza semanal
- `DOCUMENTACION_COMPLETA_PROYECTO.md` - Documentación técnica

---

## 🎯 Próximos Pasos Sugeridos

1. Probar flujo completo de envíos (ver TESTING_SISTEMA_ENVIOS.md)
2. Verificar optimización con múltiples envíos
3. Probar cambios de estado
4. Validar integración Maps/Waze
5. Configurar datos de empresa (Datos Empresa)

---

## 💡 Recordatorios

- **Detener codespace al terminar:** `gh codespace stop`
- **Limpiar semanalmente:** `./optimizar-costos.sh`
- **Verificar gastos:** https://github.com/settings/billing

---

**Fecha:** 26 Nov 2025, 14:45
**Estado:** ✅ Listo para cambio de máquina
**Backup:** backup_antes_cambio_maquina_20251126_144105.tar.gz
