# 💰 GUÍA DE AHORRO DE COSTOS - GITHUB CODESPACES

## 📊 Estado Actual (Nov 26, 2025)
- **Gasto mensual:** ~$22.86
- **Incluido gratis:** $33.03 (120 horas máquina 2-core)
- **Exceso:** $10.87 (esto es lo que pagas)

## 🎯 META: Reducir a $0-5/mes (ahorro de $17-22)

---

## ✅ ACCIONES INMEDIATAS (YA REALIZADAS)

1. ✅ Limpieza de storage:
   - Eliminados ~190MB de backups viejos
   - Limpiados bins/obj de .NET
   - Proyecto reducido de 129MB → 14MB
   
2. ✅ Script de optimización creado: `./optimizar-costos.sh`

---

## 🔧 CONFIGURACIONES CRÍTICAS (HACER AHORA)

### 1. Auto-Stop (CRÍTICO)
**Esto solo lo puedes hacer TÚ desde el navegador:**

1. Ve a: https://github.com/settings/codespaces
2. Busca: **"Default idle timeout"**
3. Cambia a: **30 minutos** (actualmente probablemente está en 4 horas)
4. Guarda cambios

**Ahorro estimado:** 75% del tiempo de máquina = **$15-18/mes**

---

### 2. Tipo de Máquina (IMPORTANTE)
**Cómo verificar tu máquina actual:**
```bash
nproc  # Si dice 4 o más, estás usando máquina cara
```

**Cómo cambiar a 2-core (50% más barato):**

**Opción A - Para ESTE codespace:**
1. Detén este codespace: `gh codespace stop`
2. Ve a: https://github.com/codespaces
3. Click en "..." → "Change machine type"
4. Selecciona: "2-core"

**Opción B - Para FUTUROS codespaces:**
1. Ve a tu repo: https://github.com/alasexpress25-netizen/dotnet-codespaces
2. Settings → Codespaces
3. Set up prebuild → Machine type: "2-core"

**Ahorro estimado:** 50% del costo por hora = **$5-8/mes**

---

## 📅 RUTINAS DE MANTENIMIENTO

### Diaria (al terminar de trabajar):
```bash
# Detener codespace
gh codespace stop

# O desde navegador: https://github.com/codespaces → Stop
```

### Semanal (ejecutar script):
```bash
./optimizar-costos.sh
```

### Mensual (revisar):
```bash
# Ver codespaces activos
gh codespace list

# Borrar los que no uses
gh codespace delete -c <nombre-viejo>
```

---

## 💡 MEJORES PRÁCTICAS

### ❌ NO HACER:
- Dejar codespace corriendo toda la noche
- Tener múltiples codespaces del mismo repo
- Usar máquina 4-core para desarrollo simple
- Acumular backups sin limpiar

### ✅ SÍ HACER:
- Detener cuando no uses (más de 30 min)
- Usar máquina 2-core (suficiente para .NET)
- Limpiar storage semanalmente
- Tener solo 1 codespace por repo

---

## 📈 CÁLCULO DE COSTOS

### Plan Gratuito Incluye:
- **120 horas/mes** en máquina 2-core
- **15 GB** de storage
- Si trabajas 4 horas/día, 5 días/semana = ~80 horas/mes
- **Resultado: $0** si usas correctamente

### Si Usas Máquina 4-core:
- **60 horas/mes** incluidas
- $0.36/hora después del límite
- Trabajando 80 horas/mes = 20 horas extra × $0.36 = **$7.20/mes**
- Con auto-stop malo (16 horas/día): **$50-100/mes** ⚠️

---

## 🚨 ALERTAS DE GASTO

### Revisa tu uso actual:
1. https://github.com/settings/billing/summary
2. Mira "Codespaces" → "View details"
3. Si ves >100 horas/mes → **PROBLEMA**

### Si los costos suben:
```bash
# Ver cuántos codespaces tienes
gh codespace list

# Ver uso de storage
du -sh /workspaces/*

# Ejecutar limpieza
./optimizar-costos.sh
```

---

## 📞 RESUMEN EJECUTIVO

### Para reducir de $22 a $0-5:

1. **Auto-stop a 30 min** (ahorra $15-18)
2. **Máquina 2-core** (ahorra $5-8)
3. **Detener al terminar** (ahorra $10-15)
4. **Limpiar semanalmente** (ahorra $1-2)

### Tiempo requerido:
- Configuración inicial: **5 minutos**
- Mantenimiento: **2 min/día + 5 min/semana**

### ROI:
- **Ahorro anual:** $204-264
- **Esfuerzo:** Mínimo (rutina automática)

---

## 🔗 Enlaces Útiles

- Billing: https://github.com/settings/billing
- Codespaces: https://github.com/codespaces
- Documentación costos: https://docs.github.com/billing/managing-billing-for-github-codespaces

---

**Última actualización:** 26 Nov 2025
**Próxima revisión:** 3 Dic 2025
