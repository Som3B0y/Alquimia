# Alquimia — Guía y Prompt Maestro para Recrearla como App Android Nativa

Copia y pega el bloque de abajo en un **nuevo proyecto de AI Studio en modo Android (Kotlin / Jetpack Compose)** para recrear **Alquimia** con exactamente el mismo diseño, marca y funcionalidades 100% locales.

---

## Prompt listo para copiar y pegar

```text
Crea una aplicación móvil nativa para Android (Kotlin + Jetpack Compose + Material 3) llamada "Alquimia".

### 1. Concepto y privacidad
- Suite de herramientas PDF y convertidores de archivos que funciona 100% localmente en el dispositivo (sin backend, sin cuentas, sin subir archivos a internet y sin recopilar datos).
- Todo el texto de la interfaz, títulos, botones, mensajes de error y avisos debe estar en español natural.
- Debe funcionar completamente sin conexión a internet.
- Usar el Selector de Archivos nativo de Android (Storage Access Framework / ActivityResultContracts) y guardar/compartir resultados usando MediaStore / FileProvider / ShareSheet.

### 2. Identidad visual (Tema AMOLED Obsidiana + Coral)
- Estilo ultra-minimalista, pensado específicamente para pantallas AMOLED.
- Paleta exacta (solo tema oscuro):
  - Fondo principal (canvas): #000000 (negro absoluto AMOLED)
  - Barra lateral / navegación / barras de app: #0A0A0C
  - Tarjetas y paneles: #0E0E11
  - Superficies sutiles / campos / tabs inactivos: #17171C
  - Bordes finos (1dp): #222229 (enfocados / fuertes: #32323C)
  - Texto principal: #F4F4F6
  - Texto secundario: #9A9AA6
  - Metadatos sutiles: #787886
  - Acento único (CTAs principales, pestaña activa, íconos activos, sliders): #F05A3E (coral cálido; hover/pressed #DC4A2F; fondo suave #24120F)
  - Estados semánticos: Éxito #34C77B (sobre #0E2016), Error #F26B6B (sobre #221111)
- Tipografía limpia y moderna (Plus Jakarta Sans o similar para títulos, sans legible para cuerpo y fuente monoespaciada tabular para tamaños de archivo, conteo de páginas, dimensiones y formatos).
- Reglas de diseño:
  - Sin pills decorativas para metadatos (usar texto limpio con separadores "·").
  - Sin brillos neón, degradados morados ni sombras pesadas; profundidad plana con bordes finos de 1dp.
  - En las vistas previas de páginas PDF y hojas de documento, conservar el fondo blanco real (#FFFFFF) del papel para mantener fidelidad visual.
  - Área táctil mínima de 48dp en botones y controles.

### 3. Ícono de la app ("Prisma Coral")
- Diseña un ícono adaptativo de Android (Adaptive Icon) sobre fondo negro puro #000000:
  - Emblema geométrico minimalista plano en blanco mate (#F5F5F5) que combina una hoja de documento plegada y un triángulo/prisma alquímico.
  - Un único detalle geométrico interior en forma de rombo coral cálido (#F05A3E).
  - Sin texto, sin degradados ni sombras 3D, con margen seguro para recorte circular/squircle en Android.

### 4. Estructura de navegación
- Pantalla de inicio ("Alquimia"):
  - Título "Alquimia" y breve descripción de procesamiento 100% local.
  - Barra de búsqueda instantánea para filtrar herramientas.
  - Pestañas con indicador subrayado coral: "Todas", "PDF", "Imágenes", "Datos y ZIP".
  - Cuadrícula limpia de tarjetas minimalistas con ícono de línea, nombre, descripción breve, formatos (`PDF → PDF`, `PNG / JPG / WebP`, etc.) y botón/acción "Abrir".
- Navegación cómoda (Bottom Navigation o Drawer lateral) para saltar rápido entre inicio y herramientas recientes, más una pequeña pantalla de "Acerca de y Privacidad" (indicando que no recopila datos, útil para Google Play).

### 5. Herramientas funcionales (100% locales en Kotlin/Android)

#### Herramientas PDF (usar PdfRenderer nativo de Android + PdfDocument / pdfbox-android o librería compatible)
1. **Unir PDF**: Seleccionar varios PDFs, reordenar (subir/bajar o arrastrar), quitar archivos, elegir nombre de salida y combinar en un solo PDF.
2. **Dividir PDF**: Ver miniaturas de páginas, elegir páginas tocándolas, definir rangos (ej. "1-3, 5, 7-9"), o separar cada hoja en un PDF individual dentro de un ZIP.
3. **Organizar y rotar**: Miniaturas reales de cada página para mover de posición, girar (-90° / +90° / girar todo) y eliminar páginas antes de guardar.
4. **PDF a imágenes**: Renderizar páginas seleccionadas o todas a PNG, JPG o WebP eligiendo resolución/escala y calidad; descargar individualmente o en ZIP.
5. **Imágenes a PDF**: Elegir varias imágenes (JPG, PNG, WebP), reordenarlas, configurar tamaño de hoja (A4, Carta, Ajustar a imagen), orientación (Auto, Vertical, Horizontal) y margen (Ninguno, Pequeño, Amplio).
6. **Comprimir PDF**: Dos modos:
   - Ligera: compactación estructural conservando texto seleccionable.
   - Fuerte (visual): recompresión de páginas a JPEG con slider de resolución (DPI) y calidad, mostrando peso antes, después y porcentaje ahorrado.
7. **Marca de agua y numeración**: Texto diagonal/personalizado (texto, tamaño, opacidad, ángulo, color por defecto coral #F05A3E) y/o numeración ("Página 1 de N" o solo número en esquina/centro) con vista previa real sobre la primera página.
8. **Extraer texto**: Extraer texto seleccionable organizado por página, mostrar conteo de palabras y caracteres, copiar al portapapeles y exportar como `.txt` o `.md`.
9. **Editar metadatos**: Ver, editar o limpiar título, autor, asunto, palabras clave, creador y productor del PDF.

#### Convertidores de imágenes (Bitmap / Canvas nativo de Android)
10. **Convertir imágenes**: Conversión por lotes entre PNG, JPG y WebP con slider de calidad, color de fondo para transparencias al pasar a JPG, ancho máximo opcional y comparativa de tamaño antes/después; descarga individual o en ZIP.
11. **Redimensionar imagen**: Cambiar ancho y alto exacto en píxeles con bloqueo de proporción, accesos rápidos (25%, 50%, 75%, 100%) y selección de formato/calidad de salida.

#### Convertidores de datos, texto y archivos
12. **Datos: CSV ↔ JSON ↔ Excel (.xlsx)**: Cargar archivo o pegar texto CSV/JSON, vista previa en tabla (primeras filas con números tabulares), separador CSV (coma, punto y coma, tabulación), opción de JSON con sangría, copiar o exportar archivo.
13. **Markdown a HTML y PDF**: Editor con vista previa renderizada en vivo (sanitizada), abrir archivo `.md`, copiar HTML, exportar `.html` o `.md`, e imprimir/guardar como PDF usando PrintManager de Android.
14. **Comprimir y extraer ZIP** (java.util.zip):
    - Crear ZIP: añadir varios archivos, elegir nombre y empaquetar con compresión DEFLATE.
    - Extraer ZIP: abrir archivo ZIP, listar contenido con tamaños y extraer archivos individuales o todos.

### 6. Experiencia y calidad
- Mostrar progreso claro en operaciones pesadas (corutinas en `Dispatchers.IO`, nunca bloquear la UI).
- Manejar estados vacíos, carga y errores claros (ej. PDF protegido con contraseña o dañado) con mensajes en español.
- Respetar safe areas (edge-to-edge con status bar y navigation bar en negro AMOLED `#000000` e íconos claros).
```

---

## Notas de referencia del diseño actual

- **Nombre de la app:** `Alquimia`
- **Colores clave:**
  - Negro AMOLED: `#000000`
  - Sidebar / Header: `#0A0A0C`
  - Tarjetas: `#0E0E11`
  - Bordes: `#222229`
  - Acento Coral: `#F05A3E` (hover `#DC4A2F`)
  - Texto principal: `#F4F4F6`
  - Texto secundario: `#9A9AA6`
- **Fuentes:** `Plus Jakarta Sans`, `Public Sans`, `JetBrains Mono`
- **Íconos generados en este proyecto:**
  - `public/pwa-512x512.png` (512×512)
  - `public/pwa-maskable-512x512.png` (512×512 con margen seguro para Android)
  - `public/apple-touch-icon.png` (180×180)
  - `src/assets/images/alquimia_icon_coral_1797958798756.jpg`

---

## Checklist rápido para Google Play Store

1. **Nombre del paquete único** (ejemplo: `com.tuusuario.alquimia`).
2. **Ícono adaptativo de Android** + ícono de tienda `512×512 PNG`.
3. **Gráfico de funciones (Feature Graphic)** `1024×500 PNG` (fondo `#000000` + logo Prisma Coral + título Alquimia).
4. **Capturas de pantalla** de teléfono (mínimo 2, en modo AMOLED).
5. **Política de privacidad** (puedes alojar un texto simple indicando que Alquimia procesa todos los archivos 100% localmente y no recopila ni transmite datos personales).
6. **Compilación firmada `.aab` (Android App Bundle)** para subir en Google Play Console.
7. **Seguridad de los datos (Data Safety):** indicar que la app no recopila ni comparte datos de usuarios.
