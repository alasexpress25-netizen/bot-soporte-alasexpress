# INSTRUCCIONES PARA PRÓXIMA SESIÓN - DICIEMBRE 2025

## 📋 AL INICIAR NUEVA SESIÓN

### PASO 1: Lee Estos Archivos PRIMERO
```
1. INICIO_SESION_01DIC2025.md          ← LEE PRIMERO (checklist rápido)
2. PROMPT_CONTEXTO_COMPLETO_30NOV2025.md ← LEE SEGUNDO (contexto técnico completo)
3. INSTRUCCIONES_PROXIMA_SESION.md      ← LEE TERCERO (este archivo - tareas pendientes)
```

### PASO 2: Verificar Estado del Sistema
```bash
# ¿Servicios corriendo?
ps aux | grep dotnet

# ¿Logs OK?
tail -50 /tmp/frontend.log
tail -50 /tmp/backend.log

# ¿Todo responde?
curl -I http://localhost:8081
curl -I http://localhost:8080
```

### PASO 3: Si No Están Corriendo
```bash
cd /workspaces/dotnet-codespaces
./restart-clean.sh
```

## ✅ COMPLETADO - NO REPETIR

### Sistema de Internacionalización (i18n)
- [x] LocalizationService como Singleton
- [x] 60 archivos JSON de traducción (10 páginas × 6 idiomas)
- [x] Español: 100% completo
- [x] Inglés: 100% completo
- [x] Portugués: 100% completo, sin mezcla
- [x] Alemán: 100% completo, sin mezcla
- [x] Italiano: 100% completo, sin mezcla
- [x] Francés: 100% completo, sin mezcla
- [x] Schedule page: días traducidos (completos y abreviados)
- [x] Schedule page: 35+ claves faltantes agregadas
- [x] Métodos dinámicos: ObtenerNombreDiaTraducido() y ObtenerNombreDiaAbreviado()
- [x] Fix hardcoding: DateTime.ToString() eliminado
- [x] Fix backend: NombreDia del DTO no se usa más
- [x] Testing: Todas las páginas verificadas en 6 idiomas
- [x] Backups: 2 backups completos creados

### Páginas 100% Traducidas
- [x] Articles (Artículos)
- [x] Clients (Clientes)
- [x] CompanyData (Datos de Empresa)
- [x] Drivers (Conductores)
- [x] Home (Inicio)
- [x] Navigation (Navegación + cambio de idioma)
- [x] Packages (Paquetes)
- [x] Schedule (Horarios) ⭐
- [x] ShippingManagement (Gestión de Envíos)
- [x] ShippingRequests (Solicitudes de Envío)

## 🎯 TAREAS PENDIENTES (Si el Usuario las Solicita)

### Posibles Mejoras Futuras

#### 1. Optimización de Rendimiento
- [ ] Implementar cache de traducciones en memoria
- [ ] Precargar idiomas más usados
- [ ] Lazy loading de traducciones por página

#### 2. Herramientas de Desarrollo
- [ ] Script para validar que todas las claves existen en todos los idiomas
- [ ] Script para detectar claves no usadas
- [ ] Script para detectar textos hardcodeados en páginas

#### 3. Testing Automatizado
- [ ] Unit tests para LocalizationService
- [ ] Integration tests para cambio de idioma
- [ ] Tests E2E para cada página en cada idioma

#### 4. Documentación de Usuario
- [ ] Manual de usuario en español
- [ ] User manual in English
- [ ] Manual do usuário em português
- [ ] Benutzerhandbuch auf Deutsch
- [ ] Manuale utente in italiano
- [ ] Manuel d'utilisateur en français

#### 5. Nuevas Funcionalidades
- [ ] Agregar más idiomas si se requiere (chino, japonés, etc.)
- [ ] Persistir idioma seleccionado en localStorage
- [ ] Detectar idioma del navegador automáticamente
- [ ] Permitir override de traducciones por empresa

## ⚠️ COSAS PARA NO OLVIDAR

### LocalizationService
```csharp
// SIEMPRE Singleton
builder.Services.AddSingleton<LocalizationService>();

// NUNCA Scoped
// builder.Services.AddScoped<LocalizationService>(); ❌
```

### En Cada Página Razor
```csharp
@inject LocalizationService Loc
@implements IDisposable

protected override async Task OnInitializedAsync()
{
    Loc.SetCurrentPage("PageName"); // ⚠️ NUNCA OLVIDAR ESTO
    Loc.OnChange += StateHasChanged;
    await base.OnInitializedAsync();
}

public void Dispose()
{
    Loc.OnChange -= StateHasChanged;
}
```

### Para Fechas y Días
```razor
<!-- ❌ NUNCA HACER ESTO -->
@fecha.ToString("ddd")
@horario.NombreDia

<!-- ✅ SIEMPRE HACER ESTO -->
@ObtenerNombreDiaAbreviado((int)fecha.DayOfWeek)
@ObtenerNombreDiaTraducido(horario.DiaSemana)
```

### Para Agregar Nuevas Traducciones
```bash
# ORDEN CORRECTO:
# 1. Español (base)
jq '. + {"NewKey": "Nuevo Texto"}' Page.es.json > temp.json && mv temp.json Page.es.json

# 2. Inglés (referencia)
jq '. + {"NewKey": "New Text"}' Page.en.json > temp.json && mv temp.json Page.en.json

# 3. Resto en batch
for lang in pt de it fr; do
  jq '. + {"NewKey": "Translation_'$lang'"}' Page.$lang.json > temp.json
  mv temp.json Page.$lang.json
done

# 4. Reiniciar Frontend
pkill -f "dotnet.*FrontEnd"
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd
dotnet run --urls "http://0.0.0.0:8081" > /tmp/frontend.log 2>&1 &
```

## 🔍 DEBUGGING RÁPIDO

### Problema: Traducciones no cargan
```bash
# 1. ¿Frontend corriendo?
ps aux | grep "dotnet.*FrontEnd"

# 2. ¿JSON accesibles?
curl http://localhost:8081/Resources/Schedule.pt.json | jq . | head

# 3. ¿Errores en logs?
grep -i "error\|exception" /tmp/frontend.log | tail -20

# 4. ¿SetCurrentPage llamado?
grep "SetCurrentPage" /workspaces/dotnet-codespaces/SampleApp/FrontEnd/Pages/*.razor
```

### Problema: Texto en inglés aparece
```bash
# 1. ¿Clave existe en JSON?
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd/wwwroot/Resources
jq 'keys' Schedule.pt.json | grep -i "problemKey"

# 2. ¿Página usa la clave?
grep -i "problemKey" ../Pages/HorariosEmpresa.razor

# 3. Si falta, agregar
jq '. + {"ProblemKey": "Traducción Correcta"}' Schedule.pt.json > temp.json
mv temp.json Schedule.pt.json

# 4. Reiniciar
pkill -f "dotnet.*FrontEnd" && cd ../.. && dotnet run --urls "http://0.0.0.0:8081" &
```

### Problema: Días en español/inglés
```bash
# 1. ¿Página usa métodos correctos?
grep "ObtenerNombreDia" /workspaces/dotnet-codespaces/SampleApp/FrontEnd/Pages/HorariosEmpresa.razor

# 2. Si no, restaurar desde backup
cd /workspaces/dotnet-codespaces/backups
BACKUP="BACKUP_FINAL_30NOV2025_"
cp $BACKUP*/Pages/HorariosEmpresa.razor ../SampleApp/FrontEnd/Pages/

# 3. Reiniciar
cd ..
./restart-clean.sh
```

## 📦 BACKUPS DISPONIBLES

### BACKUP_FINAL_30NOV2025_XXXXXX
- **Contenido**: Estado final completo con todos los fixes
- **Cuándo usar**: Restauración de emergencia

### BACKUP_TRADUCCIONES_COMPLETAS_20251130_040914
- **Contenido**: Estado antes de fix de días abreviados
- **Cuándo usar**: Si algo falló en el último fix

### Restaurar Backup
```bash
cd /workspaces/dotnet-codespaces/backups
BACKUP_DIR=$(ls -td BACKUP_FINAL_30NOV2025_* | head -1)

# Ver contenido
ls -la $BACKUP_DIR/

# Restaurar todo
cp -r $BACKUP_DIR/Resources/* ../SampleApp/FrontEnd/wwwroot/Resources/
cp -r $BACKUP_DIR/Pages/* ../SampleApp/FrontEnd/Pages/
cp $BACKUP_DIR/LocalizationService.cs ../SampleApp/FrontEnd/Services/
cp $BACKUP_DIR/Program.cs ../SampleApp/FrontEnd/

# Limpiar y reiniciar
cd ..
./restart-clean.sh
```

## 🎨 PATRONES DE CÓDIGO

### Nueva Página con Traducciones
```razor
@page "/nueva-pagina"
@inject LocalizationService Loc
@implements IDisposable

<h3>@Loc["PageTitle"]</h3>
<p>@Loc["Description"]</p>

@code {
    protected override async Task OnInitializedAsync()
    {
        Loc.SetCurrentPage("NewPage"); // Nombre del JSON sin extensión
        Loc.OnChange += StateHasChanged;
        await base.OnInitializedAsync();
    }

    public void Dispose()
    {
        Loc.OnChange -= StateHasChanged;
    }
}
```

### Crear JSONs para Nueva Página
```bash
cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd/wwwroot/Resources

# Español
cat > NewPage.es.json << 'EOF'
{
  "PageTitle": "Título de la Página",
  "Description": "Descripción de la página"
}
EOF

# Inglés
cat > NewPage.en.json << 'EOF'
{
  "PageTitle": "Page Title",
  "Description": "Page description"
}
EOF

# Resto con jq
for lang in pt de it fr; do
  jq '{
    PageTitle: "Title_'$lang'",
    Description: "Description_'$lang'"
  }' NewPage.es.json > NewPage.$lang.json
done

# TODO: Reemplazar traducciones con texto real
```

## 📊 MÉTRICAS ACTUALES

- **Archivos de traducción**: 60
- **Claves traducidas**: ~2,500+
- **Idiomas**: 6 (es, en, pt, de, it, fr)
- **Páginas**: 10
- **Cobertura**: 100%
- **Sin mezcla de idiomas**: ✅
- **Días dinámicos**: ✅
- **Testing manual**: ✅

## 🚀 COMANDOS RÁPIDOS

```bash
# Ver estado
ps aux | grep dotnet && tail -5 /tmp/frontend.log

# Reinicio rápido Frontend
pkill -f "dotnet.*FrontEnd" && cd /workspaces/dotnet-codespaces/SampleApp/FrontEnd && nohup dotnet run --urls "http://0.0.0.0:8081" > /tmp/frontend.log 2>&1 &

# Ver claves de una página
grep -oP '@Loc\["\K[^"]+' /workspaces/dotnet-codespaces/SampleApp/FrontEnd/Pages/HorariosEmpresa.razor | sort -u

# Contar claves en JSON
jq 'keys | length' /workspaces/dotnet-codespaces/SampleApp/FrontEnd/wwwroot/Resources/Schedule.pt.json

# Buscar texto hardcodeado (debería retornar poco)
grep -r "Horario\|Schedule\|Agenda" /workspaces/dotnet-codespaces/SampleApp/FrontEnd/Pages/*.razor | grep -v "@Loc"
```

## 📝 NOTAS IMPORTANTES

1. **LocalizationService es Singleton**: No cambiar nunca a Scoped
2. **SetCurrentPage es obligatorio**: En cada página que use traducciones
3. **DateTime.ToString() prohibido**: Siempre usar métodos de traducción
4. **jq es tu amigo**: Usa batch updates para múltiples idiomas
5. **Backup antes de cambios grandes**: Siempre crear snapshot
6. **Testing después de cada cambio**: Probar en al menos 2 idiomas
7. **Logs son importantes**: Revisar antes y después de cambios
8. **Reiniciar Frontend después de JSON**: Los cambios en JSON requieren restart

## 🎓 LECCIONES APRENDIDAS

1. **Singleton evita bugs**: Estado compartido entre componentes
2. **Aislamiento por página funciona**: Sin conflictos de claves
3. **jq ahorra tiempo**: Batch updates de JSON eficientes
4. **Backup es crítico**: Snapshots antes de cambios mayores
5. **Testing continuo detecta problemas rápido**: No esperar al final
6. **Traducciones dinámicas son necesarias**: Para fechas, días, etc.
7. **Documentación es inversión**: Ahorra tiempo en próximas sesiones

---

## 🎉 EL SISTEMA ESTÁ LISTO

**✅ Traducciones 100% funcionales**

**✅ Sin mezcla de idiomas**

**✅ Código limpio y mantenible**

**✅ Documentación completa**

**✅ Backups disponibles**

### ¿Qué Sigue?

**Depende del usuario:**
- ¿Nuevas funcionalidades?
- ¿Más idiomas?
- ¿Optimizaciones?
- ¿Testing automatizado?
- ¿Documentación de usuario?

**O simplemente mantener y usar el sistema actual que funciona perfectamente** ✨

---

**Última actualización**: 30 de noviembre de 2025
**Próxima revisión**: Al inicio de próxima sesión
**Documentación completa**: Ver PROMPT_CONTEXTO_COMPLETO_30NOV2025.md
