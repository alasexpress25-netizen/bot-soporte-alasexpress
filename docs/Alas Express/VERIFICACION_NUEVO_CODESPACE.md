# ✅ PROMPT DE VERIFICACIÓN - NUEVO CODESPACE

## 📋 Cuando abras el nuevo codespace, copia y pega esto:

```
Hola GitHub Copilot, necesito que verifiques que este codespace está configurado correctamente.

Por favor ejecuta estas verificaciones:

1. VERIFICAR TIPO DE MÁQUINA:
   - Ejecuta: nproc
   - Ejecuta: free -h | grep Mem
   - ESPERADO: 2 cores y ~8GB RAM

2. VERIFICAR QUE EL PROYECTO SE CARGÓ:
   - Lista: ls -la /workspaces/dotnet-codespaces/SampleApp/
   - Verifica que existen: BackEnd/ y FrontEnd/
   - Ejecuta: git log --oneline | head -5
   - ESPERADO: Ver commits recientes (a3f3cba, 6a1637f, etc.)

3. VERIFICAR BASE DE DATOS:
   - Verifica: ls -lh /workspaces/dotnet-codespaces/SampleApp/BackEnd/app.db
   - ESPERADO: Archivo app.db existe (~300KB o más)

4. VERIFICAR CONFIGURACIÓN:
   - Lee: cat /workspaces/dotnet-codespaces/.devcontainer/devcontainer.json | grep -A2 hostRequirements
   - ESPERADO: "cpus": 2

5. VERIFICAR DOCUMENTACIÓN:
   - Lista: ls -lh /workspaces/dotnet-codespaces/*.md | wc -l
   - ESPERADO: 20+ archivos .md
   - Confirma que existe: PROMPT_CONTEXTO_COMPLETO_26NOV2025.md

6. VERIFICAR ESTRUCTURA COMPLETA:
   - Ejecuta: find /workspaces/dotnet-codespaces/SampleApp -name "*.csproj" | wc -l
   - ESPERADO: 2 archivos (BackEnd.csproj y FrontEnd.csproj)

7. VERIFICAR MIGRATIONS:
   - Lista: ls /workspaces/dotnet-codespaces/SampleApp/BackEnd/Migrations/ | wc -l
   - ESPERADO: 40+ archivos (20+ migraciones)

8. RESUMEN FINAL:
   - Dime si TODO está correcto
   - Si algo falta, indícame qué
   - Confirma el tipo de máquina (2-core o 4-core)
   - Confirma que tienes acceso al PROMPT_CONTEXTO_COMPLETO_26NOV2025.md

Después de verificar, lee el archivo PROMPT_CONTEXTO_COMPLETO_26NOV2025.md para cargar todo el contexto del proyecto.
```

---

## 🔍 VERIFICACIÓN DESDE GITHUB (Alternativa)

También puedes verificar desde GitHub sin abrir el codespace:

### 1. **Ver el código subido:**
```
https://github.com/alasexpress25-netizen/dotnet-codespaces
```
- Debería mostrar: SampleApp/, .devcontainer/, muchos archivos .md
- Último commit: "Redact Google credentials from context"

### 2. **Ver el devcontainer.json:**
```
https://github.com/alasexpress25-netizen/dotnet-codespaces/blob/main/.devcontainer/devcontainer.json
```
- Busca la línea con `"cpus": 2`
- Si está ahí, el nuevo codespace usará 2-core automáticamente

### 3. **Ver lista de codespaces:**
```
https://github.com/codespaces
```
- Verás el viejo (alasexpress2 - 4-core)
- Y el nuevo cuando lo crees

---

## 💡 COMANDOS RÁPIDOS DE VERIFICACIÓN

Si prefieres verificar manualmente, ejecuta esto en el nuevo codespace:

```bash
echo "=== VERIFICACIÓN RÁPIDA ===" && \
echo "CPU cores: $(nproc)" && \
echo "RAM: $(free -h | grep Mem | awk '{print $2}')" && \
echo "Proyecto: $(ls /workspaces/dotnet-codespaces/SampleApp/ | grep -E 'BackEnd|FrontEnd' | wc -l) carpetas principales" && \
echo "Base de datos: $(ls -lh /workspaces/dotnet-codespaces/SampleApp/BackEnd/app.db 2>/dev/null | awk '{print $5}' || echo 'NO EXISTE')" && \
echo "Migrations: $(ls /workspaces/dotnet-codespaces/SampleApp/BackEnd/Migrations/*.cs 2>/dev/null | wc -l) archivos" && \
echo "Docs: $(ls /workspaces/dotnet-codespaces/*.md 2>/dev/null | wc -l) archivos .md" && \
echo "" && \
echo "✅ Si ves 2 cores, ~8GB RAM, 2 carpetas principales, BD >200KB, 40+ migrations y 20+ docs = TODO CORRECTO"
```

---

## 🎯 RESULTADO ESPERADO:

```
=== VERIFICACIÓN RÁPIDA ===
CPU cores: 2
RAM: 7.7Gi
Proyecto: 2 carpetas principales
Base de datos: 324K
Migrations: 40 archivos
Docs: 25 archivos .md

✅ Si ves 2 cores, ~8GB RAM, 2 carpetas principales, BD >200KB, 40+ migrations y 20+ docs = TODO CORRECTO
```

---

## ⚠️ SI ALGO SALE MAL:

### Problema: Sigue siendo 4-core
**Solución:** El devcontainer.json no se aplicó. Borra el codespace y créalo de nuevo.

### Problema: Faltan archivos
**Solución:** El push no se completó. Verifica en GitHub que todos los archivos estén subidos.

### Problema: No hay app.db
**Solución:** Normal, se regenera al iniciar. Ejecuta las migraciones:
```bash
cd /workspaces/dotnet-codespaces/SampleApp/BackEnd
dotnet ef database update
```

---

## 📝 DESPUÉS DE VERIFICAR:

Una vez confirmado que todo está bien, di:

```
Hola, lee el archivo PROMPT_CONTEXTO_COMPLETO_26NOV2025.md para cargar el contexto completo del proyecto.
```

Y yo cargaré toda la información del proyecto automáticamente 🚀

---

**Última actualización:** 26 Nov 2025, 23:30
**Propósito:** Verificar que el nuevo codespace 2-core tiene todo el proyecto correctamente
