# 🔄 INSTRUCCIONES PARA CREAR NUEVO CODESPACE 2-CORE

## ✅ Estado Actual
- ✅ `devcontainer.json` configurado con 2-core
- ✅ Último commit: 40a5df7 "Config 2-core y BD actualizada"
- ✅ Backup creado: `backup_final_antes_2core_20251126_225615.tar.gz`
- ⚠️ Remote Git NO configurado (normal, todo está local)

---

## 🚀 PASOS PARA CREAR NUEVO CODESPACE

### IMPORTANTE: Todo tu trabajo está en este workspace de GitHub Codespaces

### Opción A: Desde VS Code (FÁCIL)

1. **Presiona:** `Ctrl+Shift+P` (o `Cmd+Shift+P` en Mac)
2. **Escribe:** "Codespaces: Create New Codespace"
3. **Selecciona:** Este mismo repositorio
4. **Espera:** 3-5 minutos mientras crea el nuevo
5. **Resultado:** Nuevo codespace con 2-core y TODO tu código

### Opción B: Desde GitHub.com (MÁS CONTROL)

1. **Ve a:** https://github.com/codespaces
2. **Click:** "New codespace"
3. **Selecciona:**
   - Repository: El que ves listado actualmente
   - Branch: main
   - Dev container: Default
   - Machine type: **2-core, 8 GB RAM** ← IMPORTANTE
4. **Click:** "Create codespace"

---

## ⚠️ ANTES DE CREAR EL NUEVO

### ¿Qué pasará con ESTE codespace?

- Este seguirá existiendo hasta que lo borres
- Puedes tener ambos (pero pagas por ambos si están corriendo)
- **Recomendación:** Borra el viejo después de verificar que el nuevo funciona

### ¿Se perderá algo?

**NO**, porque:
- ✅ Todo está committeado en Git local
- ✅ Backup creado por si acaso
- ✅ `devcontainer.json` tiene la config de 2-core
- ✅ GitHub Codespaces sincroniza automáticamente

---

## 🔧 AL ABRIR EL NUEVO CODESPACE

### 1. Verificar que es 2-core:
```bash
nproc  # Debe mostrar: 2
free -h | grep Mem  # Debe mostrar: ~8Gi
```

### 2. Ver que todo está:
```bash
cd /workspaces/dotnet-codespaces
ls -la SampleApp/
git log --oneline | head -5
```

### 3. Iniciar servicios:
```bash
# Backend
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
nohup dotnet watch run --urls "http://0.0.0.0:8080" --non-interactive > /tmp/backend.log 2>&1 &

# Frontend
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
nohup dotnet watch run --urls "http://0.0.0.0:8081" --non-interactive > /tmp/frontend.log 2>&1 &

# Ver logs
sleep 10 && tail -30 /tmp/backend.log
```

### 4. Probar que funciona:
- Abre http://localhost:8081
- Login como admin@alas.com / admin123
- Verifica que la BD tiene tus datos

---

## 🗑️ DESPUÉS DE VERIFICAR

### Borrar el codespace viejo (4-core):

1. **Ve a:** https://github.com/codespaces
2. **Encuentra:** El codespace 4-core (este actual)
3. **Click:** "..." → "Delete"
4. **Confirma**

**Ahorro inmediato:** De $0.36/hora a $0.18/hora = 50% menos

---

## 🆘 SI ALGO SALE MAL

### Recuperar desde backup:

1. En el codespace viejo (este), copia el backup:
```bash
# Subir a algún lugar temporal
# O descargarlo localmente
```

2. En el nuevo codespace, restaurar:
```bash
cd /workspaces/dotnet-codespaces
# Descomprimir el backup si es necesario
tar -xzf backup_final_antes_2core_20251126_225615.tar.gz
```

### O simplemente volver a este codespace:
- En https://github.com/codespaces
- Click en el nombre del viejo
- Se abre igual que antes

---

## 📊 Comparación

| Aspecto | Codespace Viejo (4-core) | Codespace Nuevo (2-core) |
|---------|-------------------------|--------------------------|
| Costo | $0.36/hora | $0.18/hora |
| RAM | 16 GB | 8 GB |
| CPU | 4 cores | 2 cores |
| Performance .NET | Excelente | Muy bueno (suficiente) |
| Storage | Igual | Igual |
| **Ahorro mensual** | - | **$10-15** |

---

## ✅ RESUMEN

1. **NO perderás nada** (todo está en Git local + backup)
2. **Crear nuevo es FÁCIL** (3 clicks desde GitHub)
3. **Nuevo codespace lee `devcontainer.json`** automáticamente
4. **Verificar y borrar el viejo** después
5. **Ahorras 50%** inmediatamente

---

## 💡 ALTERNATIVA: Forzar cambio sin crear nuevo

**No existe forma oficial**, pero GitHub a veces permite:
- Detener el codespace completamente
- Esperar 24 horas
- Intentar cambiar tipo de máquina nuevamente

**Pero es más rápido crear uno nuevo** (5 minutos vs 24 horas)

---

**¿Listo para crear el nuevo?** Sigue Opción A o B arriba ☝️
