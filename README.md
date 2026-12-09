# Music Manager v3.8

Aplicacion web local para gestionar tu biblioteca musical: ver todos tus
archivos de audio, compararlos con playlists publicas de YouTube Music o
Spotify, comparar carpetas (PC vs DAP), generar dummies para Spotiflac,
generar playlists M3U para el Hiby R1, buscar canciones en playlists
guardadas, marcar matches manuales, guardar accesos directos a playlists,
detectar duplicados, reproducir canciones, editar metadata + caratulas +
letras masivamente, ver canciones eliminadas, organizar por carpetas
(**de a una playlist a la vez**), acceder a un indice de sitios para
descargar musica FLAC, sincronizar carpetas A → B.

## Novedades en v3.8

- **Organizar: selector de playlist**. Ahora puedes elegir procesar SOLO
  una playlist en vez de todo masivo. Las canciones que no están en la
  playlist seleccionada se ignoran completamente (no aparecen en el plan).
- **Organizar: detección "ya en su lugar"**. Si una canción ya está dentro
  de una subcarpeta cuyo nombre coincide con el de su playlist, se marca
  con badge azul "✓ Ya en su lugar" y NO se mueve (activado por defecto,
  configurable). La fila aparece levemente atenuada para indicarlo.
- **Organizar: nuevos stats**. El resumen ahora muestra "Ya en su carpeta"
  y (cuando aplica el filtro) "Filtradas (otra playlist)".
- Funciona con la lógica v3.4 intacta: las opciones nuevas son aditivas,
  si no se setean el comportamiento es igual que antes.

## Novedades en v3.7.6

- **Bugfix crítico M4A + sync**: `MP4Cover.FMT_PNG` y `MP4Cover.FMT_JPEG`
  ya no existen en mutagen 1.47+ (se renombraron a `FORMAT_PNG`/`FORMAT_JPEG`).
  Sin este fix, TODA carátula de archivos .m4a fallaba al extraer/guardar
  con `type object 'MP4Cover' has no attribute 'FMT_PNG'`, lo que
  imposibilitaba comparar carátulas en la sincronización. Ahora se resuelve
  en runtime con `getattr` + fallback a los enteros del estándar MP4.
- **Bugfix MOVE falsos**: el sync marcaba como MOVE archivos que estaban
  en la misma carpeta raíz en A y B, por diferencias de mayúsculas/
  minúsculas o separadores mixtos (`\` vs `/`). Ahora las rutas se
  normalizan antes de comparar (case-insensitive, separadores unificados,
  sin trailing slashes). Además, cuando hay varios archivos con el mismo
  título+artista en B, se elige el de la ruta más parecida al de A
  (no siempre el `[0]`).
- **Fix CSS tabla sync**: las 9 columnas se desbordaban en pantallas
  normales, no se podía ver la columna "Detalle". Ahora:
  - Celdas `.sync-path` y `.sync-detail` usan `text-overflow: ellipsis`
    (corte con `...`) en vez de `word-break: break-all`
  - `title=""` en cada celda → al pasar el mouse ves la ruta completa
  - Contenedor con `overflow-x: auto` para scroll horizontal si hace falta
  - En pantallas anchas (≥1400px) las columnas se ensanchan a 320px
- Verificado visualmente con Playwright + VLM.

## Novedades en v3.7.1-fix

- **Bugfix crítico**: el exe descargado de GitHub Actions crasheaba al
  arrancar con `SyntaxError: f-string expression part cannot include a
  backslash` en `app/auto_metadata.py` línea 254. La línea usaba el walrus
  operator (`:=`) dentro de un f-string con comillas escapadas, algo que
  solo permite Python 3.12+. Como el CI usaba Python 3.11, el exe compilado
  no podía ejecutar la línea y abortaba al importar `web_app.py`.
- **Fix**: extracción del regex `track_m` ANTES del dict, eliminando el
  walrus dentro del f-string. El código ahora funciona en Python 3.10+.
- **CI subido a Python 3.12** en `release.yml` (coincide con el entorno de
  desarrollo).
- **Step "Sanity check de sintaxis"** añadido al workflow: compila todos
  los `.py` ANTES de invocar PyInstaller. Así futuros errores de sintaxis
  se detectan en segundos en vez de esperar al runtime del exe.
- **Bugfix anterior mantenido** (de v3.7-sync): `_get_first_tag` en
  `metadata_reader.py` ahora envuelve `key in mutagen_file` en try-except
  para evitar `ValueError` en FLAC easy=True.

## Novedades en v3.7-sync

- **Nueva pestaña "Sincronizar Carpetas"** (grupo Biblioteca): sincroniza tu
  música del PC (carpeta A) con tu DAP u otra carpeta (B). Detecta:
  - **+ Copiar**: canciones nuevas en A que faltan en B
  - **− Borrar**: canciones en B que ya no están en A
  - **→ Mover**: canciones presentes en ambos pero en distintas carpetas
  - **✎ Metadatos**: canciones presentes en ambos pero con tags distintos
    (título/artista/álbum/año/género/pista) o carátula distinta
- **Flujo de 3 pasos**: (1) Analizar (solo lectura, no toca nada) → (2)
  Revisar tabla con píldoras de colores y selección por checkbox → (3)
  Confirmar con modal de resumen y aplicar.
- **Píldoras de colores**: cada tipo de cambio tiene su color distintivo
  (verde copiar, rojo borrar, amarillo mover, azul metadatos) tanto en
  filtros como en filas y resumen.
- **Papelera por defecto**: los borrados van a la papelera de reciclaje
  (configurable), no se borran definitivamente.
- **Nuevo módulo `app/sync_folders.py`**: `preview_sync()` genera el plan,
  `apply_sync()` lo ejecuta. El matching es por (título+artista)
  normalizado, igual que `folder_compare.py`.
- **Bugfix en `metadata_reader._get_first_tag`**: en FLAC easy=True,
  mutagen lanzaba `ValueError` al probar claves exóticas como `©nam`
  (MP4). Ahora se envuelve en try-except y continúa con la siguiente
  clave. Sin este fix, la detección de cambios de metadatos fallaba en
  archivos FLAC.

## Novedades en v3.6-ui

- **Topbar con grupos desplegables**: las 11 pestañas planas se agrupan en
  5 botones (Mi Música directo + 4 grupos: Biblioteca, Playlists, Metadatos,
  Herramientas). El menú se genera dinámicamente desde `app/tabs_config.py`.
- **`app/tabs_config.py`**: registro central de pestañas y subpestañas.
  Agregar / reordenar / ocultar / reagrupar se hace editando solo este archivo
  (sin tocar web_app.py ni base.html). Las rutas Flask se registran solas.
- **CSS responsive**: en pantallas angostas los labels se ocultan (solo iconos)
  y los dropdowns se alinean a la derecha para no salirse.
- **`static/js/topbar.js`**: lógica mínima para abrir/cerrar los dropdowns
  (click, click fuera, Esc).

## Novedades en v3.5-exe

- **Ejecutable real de Windows + Releases automáticos**: MusicManager.exe
  compilado con PyInstaller y publicado automáticamente en GitHub Releases
  cada vez que subes un tag `v*`. Ver la sección
  [Ejecutable .exe y Releases automáticos](#ejecutable-exe-y-releases-automáticos)
  más abajo.
- **ZIP portable completo**: el Release no es solo el exe. Incluye el ZIP con
  exe + app/ + templates/ + static/ + data/ + LEEME-PORTABLE.txt + checksums
  SHA256, listo para descomprimir y usar en cualquier Windows.
- **Archivos nuevos**: `launcher.py` (punto de entrada del exe: arranca Flask,
  elige puerto libre 5000-5020 y abre el navegador solo), `MusicManager.spec`,
  `version.txt`, `requirements-build.txt`, `build_local.bat`,
  `.github/workflows/release.yml`, `.gitignore` y `LEEME-PORTABLE.txt`.
- **`.env` protegido**: `.gitignore` evita subir credenciales de Spotify al
  repositorio público por error.

## Ejecutable .exe y Releases automáticos

Desde v3.5-exe el proyecto se compila en un `MusicManager.exe` real (PyInstaller)
y GitHub Actions publica un **Release automático** con todo lo necesario.

### ¿Qué contiene el Release? (¿solo el exe? NO)

El exe lleva dentro el runtime de Python y las librerías de pip, pero los
módulos `app/*.py`, `templates/`, `static/` y `data/` se cargan **del disco**
(para poder editarlos sin recompilar). Por eso el Release incluye:

| Archivo | Para qué sirve |
|---|---|
| `MusicManager-v3.5-exe-windows-portable.zip` | **Descarga este**: exe + app/ + templates/ + static/ + data/ + LEEME-PORTABLE.txt |
| `MusicManager-v3.5-exe.exe` | Solo para reemplazar el exe de una instalación ya existente |
| `SHA256SUMS.txt` | Checksums para verificar la integridad |

### Cómo publicar una versión nueva

```bat
REM 1. Guarda tus cambios (el .py/.html/.js que quieras)
git add .
git commit -m "v3.5-exe: descripcion del cambio"
git push origin main

REM 2. Crea y sube el tag de version (esto dispara el Release)
git tag v3.5-exe
git push origin v3.5-exe
```

- El build tarda ~10 minutos. Cuando termina, el Release aparece en:
  `https://github.com/matias-ramirez705/-Music-Manager/releases`
- Cada push a `main` (sin tag) también compila el exe y lo guarda como
  **artefacto de prueba** en la pestaña *Actions* (sin crear Release).

### Compilar localmente (sin GitHub)

Doble clic en `build_local.bat`: genera `dist\MusicManager.exe` y el ZIP
portable en `dist\`. Útil para probar el exe antes de publicar un tag.

### Actualizar una instalación portable

- **Cambios de código** (.py/.html/.js/.css): reemplaza los archivos de
  `app/`, `templates/` y `static/`. No hace falta tocar el exe.
- **Cambios de dependencias** (requirements.txt): reemplaza el exe por el
  del nuevo Release. Los datos de `data/` nunca se pierden.

## Novedades en v3.23 - v3.34

- **Buscador de canciones en Playlists Guardadas** (v3.26): nuevo buscador
  arriba del selector de orden que busca una canción en TODAS las
  playlists guardadas de una sola vez. Muestra en qué playlist está cada
  canción, si está en Mi Música (✓/✗), y link para abrirla en la
  plataforma. Soporta ruso, "Artist - Title" vs "Title", y coincidencias
  parciales.
- **Match manual de canciones** (v3.28-v3.34): en el modal de playlist,
  los badges ✓/✗ de la columna "¿En Mi Música?" son clickeables. Si una
  canción no se detecta automáticamente (nombres muy distintos), hacés
  clic en ✗ → confirmás → se marca como descargada. Se persiste en
  `data/manual_matches.json`. También podés desmarcar con clic en ✓.
  Funciona con títulos que contienen comillas dobles (ej: "Speed").
- **Comparación inteligente de títulos** (v3.24): la función
  `expand_title_variants` genera todas las variantes posibles de un
  nombre ("Artist - Title", "Title", "Artist Title", "Title Artist")
  para que coincida sin importar el orden. Funciona en: Comparar con
  Playlist, modal de playlist, contador de descargadas, dots de Mi Música.
- **Soporte para caracteres Unicode (cirílico, etc.)** (v3.25): las
  funciones de normalización ahora mantienen letras de todos los idiomas
  (ruso, griego, japonés, etc.) en vez de eliminarlas. También limpia
  automáticamente el sufijo "- Topic" que añade YouTube Music.
- **Modal de playlist unificado** (v3.32): el modal de Playlists
  Guardadas ahora es idéntico al de Mi Música, con buscador de
  canciones, contador de descargadas con barra de progreso, y badges
  ✓/✗ clickeables.
- **Filtro "Sin playlist" en Mi Música** (v3.27): nueva opción en el
  filtro de playlist para ver solo las canciones que NO están en ninguna
  playlist guardada.
- **Link clickeable en buscador de canciones** (v3.27): la columna
  Plataforma del buscador de canciones ahora es un link que abre la
  canción directamente en YouTube Music o Spotify.
- **Limpieza de código Spotify OAuth** (v3.23): eliminados endpoints
  huérfanos de Spotify OAuth que nunca funcionaron para +100 canciones.
  `setup_spotify.bat` ahora redirige a Exportify.

## Novedades en v3.22

- **Nueva pestana "🎵 M3U Hiby"**: genera y edita playlists M3U para el
  Hiby R1 (y otros DAPs compatibles). Incluye 2 sub-pestanas:
  - **Generar M3U**: selecciona una playlist guardada, escanea la musica
    del Hiby, cruza los titulos y genera un archivo .m3u con rutas
    relativas (../Musica/...). Solo incluye las canciones que ESTAN en
    el Hiby. Lista las faltantes. Guarda directo en /playlist_data/.
  - **Editar M3U**: lista los .m3u existentes en el Hiby, permite
    editarlos inline (ruta, titulo, artista), anadir/quitar canciones,
    guardar cambios o eliminar M3U completos.
  - Formato: #EXTM3U + #EXTINF:duracion,Titulo - Artista + ruta relativa
  - Codificacion UTF-8
  - Compatible con el formato del Hiby R1 (carpeta /playlist_data/)

## Novedades en v3.20 - v3.21

- **Nuevas fuentes de busqueda de metadata**: SoundCloud y osu!
  anadidas al selector de fuente en Editar Metadata.
  - **SoundCloud** (via yt-dlp scsearch): excelente para remixes,
    musica independiente, DJs y canciones que no estan en plataformas
    comerciales. No requiere API key. Thumbnails en alta resolucion
    (original o t500x500).
  - **osu!** (beatmap search): para musica de juegos de ritmo, remixes
    de anime y musica comunitaria de internet. Incluye BPM. Experimental
    (el endpoint puede requerir autenticacion en algunos casos).
  - **Todas**: ahora busca en iTunes + MusicBrainz + SoundCloud + osu!
    a la vez (4 fuentes).
- **Thumbnails de SoundCloud en alta resolucion** (v3.21): arreglado
  el problema donde las caratulas venian en 16x16. Ahora se reescriben
  las URLs a t500x500 o se hace una segunda pasada con yt-dlp para
  obtener el thumbnail original.

## Novedades en v3.17 - v3.19

- **Renombrar archivos ya NO los manda a Eliminados**: cuando renombras
  un archivo (desde Editar Metadata o la sub-pestana Renombrar), el
  sistema automaticamente busca en la lista de Eliminados cualquier
  entrada con el mismo titulo+artista y la elimina. Asi los archivos
  renombrados no aparecen como "eliminados" falsamente.
- **Hover visual en filas de Duplicados**: al pasar el cursor por una
  fila de duplicados, se resalta con fondo verde claro, borde izquierdo
  verde de 3px, sombra suave y se desplaza 2px a la derecha. Para la
  fila "best" (mejor calidad), el hover es mas intenso.
- **Ordenar Playlists Guardadas**: nuevo selector desplegable con 5 modos:
  - Recientes (default, como antes)
  - Nombre (A-Z) — alfabetico
  - Fecha de agregado — las mas nuevas primero
  - Mas canciones — por cantidad de tracks
  - Personalizado — asignas un numero a cada playlist (input numerico
    en cada card, menor = primero)
  - El modo elegido se guarda en localStorage entre sesiones.
  - Con cualquier modo que NO sea "Recientes", las playlists ya NO se
    mueven de lugar al abrirlas o actualizarlas.
- **Modal de playlist - columna "¿En Mi Musica?"**: cambio la columna
  "Album" (que casi nunca mostraba nada) por "¿En Mi Musica?" que
  muestra:
  - ✓ verde si la cancion esta en tu biblioteca local
  - ✗ rojo si no esta
  - — neutral si no hay musica local escaneada
  - Funciona en ambos modales: el de Mi Musica (clic en dots de playlist)
    y el de Playlists Guardadas (clic en Abrir o en la card).
- **Contador de descargadas en el modal de playlist**: debajo de la info
  de la playlist, ahora aparece una linea con "X descargadas de Y" + una
  barra de progreso animada. El numero cambia de color:
  - Verde si todas estan descargadas
  - Naranja si faltan algunas
  - Rojo si ninguna esta descargada
  - Se actualiza en tiempo real cuando usas el buscador del modal.
- **Contador de descargadas en las tarjetas de Playlists Guardadas**:
  cada tarjeta ahora muestra "X / Y descargadas" con una barra de progreso
  mini (60px x 4px) debajo de la linea de "N canciones | Acceso: fecha".
  Solo aparece si hay musica local escaneada.
- **Abrir playlist desde Playlists Guardadas sin recargar la pagina**:
  antes, al hacer clic en "Abrir" o en una card, se recargaba toda la
  pagina. Ahora abre el modal directamente sin recarga.
- **Modo de nombres anti-colision al renombrar**: si al renombrar ya
  existe un archivo con ese nombre, se anade automaticamente _1, _2,
  _3, ... hasta encontrar uno libre.

## Novedades en v3.16

- **Nueva pestana "📦 Spotiflac"**: genera archivos dummy (senuelo) tiny
  a partir de tu musica real para enganar a Spotiflac y que marque como
  duplicadas las canciones que ya pasaste al Hiby R1, sin ocupar espacio
  real. Incluye:
  - Tracking de canciones ya generadas (en `data/spotiflac_dummies.json`):
    la proxima vez solo genera las nuevas, no todo desde cero.
  - Soporta 11 formatos: FLAC, OPUS, OGG, M4A/MP4, AAC, MP3, WAV, AIFF,
    APE, WV, WMA.
  - FLAC con metadata real (VORBIS_COMMENT con titulo/artista/album/
    genero/ISRC). Los demas formatos son stubs minimos.
  - Preview antes de generar: ver que archivos se van a generar, con que
    nombre y formato.
  - Modo de nombres: original del archivo o formato Spotiflac
    (`Titulo - Artista.ext`).
  - Historial completo con fecha, opcion de vaciarlo.
  - Descarga directa del ZIP desde el navegador.
  - Instrucciones integradas (ruta del telefono, pasos a seguir).

## Novedades en v3.15

- **Bug arreglado: info tecnica N/A en archivos Opus**: mutagen no expone
  sample_rate ni bitrate para Opus (es lossy con sample_rate nativo fijo
  de 48000 Hz). Ahora se reporta 48000 Hz como sample rate y se estima
  el bitrate desde `(tamano * 8) / duracion`.
- **Nuevo filtro "⚠ Falta info tecnica" en Mi Musica**: detecta
  rapidamente que canciones tienen metadata tecnica incompleta
  (duration=0 OR bitrate=0 OR sample_rate=0 OR channels=0).
- **Bug arreglado: borrados desde Duplicados no aparecian en Eliminados**:
  ahora `/api/delete-file` captura la metadata ANTES de borrar y la
  registra en `data/deleted_songs.json` automaticamente. No hace falta
  re-escanear Mi Musica para que aparezcan en la pestana Eliminados.

## Novedades en v3.14

- **Bug arreglado: sub-pestana Caratulas solo mostraba 363 de 809
  canciones**: el endpoint `/api/batch/artwork-status` truncaba la lista
  a `[:300]` por categoria (con caratula + sin caratula = max 600).
  Quitado el limite, ahora muestra TODAS las canciones.
- Mismo bug arreglado en `/api/batch/lyrics-status` (tambien tenia
  `[:300]`).

## Novedades en v3.13

- **Bug arreglado: sub-pestana Caratulas perdia el buscador al cambiar
  una caratula**: antes, al guardar una caratula nueva se llamaba
  `checkArtwork()` que re-escaneaba todo y reconstrucia el HTML,
  perdiendo el texto del buscador, el filtro seleccionado y la posicion
  de scroll. Ahora se preserva todo automaticamente:
  - Texto del buscador se mantiene
  - Filtro (Todas / Con caratula / Sin caratula) se mantiene
  - Filtro por extension se mantiene
  - Posicion de scroll se mantiene
  - Bonus: la fila del archivo recien modificado se resalta en verde
    por 1.2 segundos para que sepas donde estabas.

## Novedades en v3.12

- **Nueva pestana "⇄ Comparar Carpetas"**: compara los archivos de audio
  de dos carpetas distintas (ej: tu PC vs tu DAP Hiby R1) para ver que
  canciones te faltan pasar. Incluye:
  - 2 paneles en paralelo (PC | DAP) con columnas: #, Nombre del
    archivo, Formato, Duracion, Peso.
  - Colores para identificar facilmente: rojo (solo en A, faltan en B),
    naranja (solo en B, faltan en A), verde (comunes).
  - Click en cualquier fila abre el explorador de archivos de Windows
    con ese archivo seleccionado.
  - Buscador en tiempo real + checkboxes para mostrar/ocultar comunes
    o faltantes.
  - Coincidencia por titulo normalizado (sin acentos, lowercase, sin
    parentesis, sin feat/ft) para que funcione aunque tengas formatos
    distintos (MP3 vs FLAC) o nombres ligeramente distintos.

## Novedades en v3.11

- **Correccion de v3.10**: la pestaña Metadatos YA tenia 3 sub-pestanas
  (Editar Metadata, Caratulas, Letras) que se rompieron al reescribir
  `editor.html`. Ahora restauradas correctamente.
- **Cuarta sub-pestana "🔤 Renombrar" (Analizador de Nombres)**: compara
  el nombre del archivo en disco con el titulo/artista de la metadata.
  Las canciones marcadas con ⚠ podrian necesitar renombrarse. Incluye:
  - Tabla: #, Nombre del archivo, Nombre cancion (metadata), Artista,
    Renombrar.
  - Buscador en tiempo real + filtro por estado (Todas / Solo las que
    necesitan renombrar / Solo las OK).
  - Boton renombrar en cada fila con proteccion anti-colision
    (automaticamente anade _1, _2, _3, ... si ya existe un archivo con
    ese nombre).
  - Click en fila abre el archivo en "Editar Metadata".
  - Badge visual naranja (Revisar) o verde (OK) para identificar
    rapidamente que falta arreglar.

## Novedades en v3.10

- **Volumen del Preview en Editar Metadata**: el preview de 30s desde
  iTunes ahora respeta el volumen del reproductor principal (antes
  sonaba al 100% sin importar el slider). Se sincroniza en tiempo real:
  si moves el slider mientras suena el preview, el volumen se actualiza
  al instante.
- **Renombrado anti-colision**: si al renombrar ya existe un archivo con
  ese nombre, NO falla: automaticamente anade _1, _2, _3, ... hasta
  encontrar uno libre. Limpieza inteligente de sufijos previos (no apila
  _1_1_1).

## Novedades en v3.9

- **Boton "↻ Recargar" de Eliminados tambien re-escanea Mi Musica**:
  antes solo refrescaba la lista actual, no detectaba nuevas
  eliminaciones. Ahora consulta la carpeta previa, llama a `/api/scan`
  (que dispara la deteccion de eliminados en el backend) y recarga la
  lista. Muestra toast con cuantas eliminadas nuevas se detectaron.
- **Anchos y alineaciones de tabla Eliminados** (#deleted-table):
  Nombre agrandado 2.5x, Formato y Playlists centrados, Eliminar
  achicado a la mitad y centrado.
- **Centrar boton play en "Escuchar local" de Comparar con Playlist**:
  el boton .play-btn tiene `display:flex` que ignora `text-align:center`
  del td. Anadido `margin: 0 auto` especifico.
- **Modal de playlist guardada (pestaña Playlists Guardadas)**: Titulo
  agrandado y alineado a izquierda, "Ir a cancion" achicado y centrado,
  Duracion centrada.

## Novedades en v3.8

- **Nueva pestana "🗑 Eliminados"**: canciones que borraste del disco.
  Se detectan automaticamente al re-escanear tu biblioteca. Incluye:
  - Columnas: #, Nombre, Artista, Formato, Playlists (dots clickeables
    como en Mi Musica), Comentario (clic para editar), Eliminar (boton
    de quitar de la lista, no toca el disco).
  - Modal de comentario con presets "No me gusto" / "Repetida" o
    comentario libre.
  - Filtro por tipo de comentario (sin comentario / "No me gusto" /
    "Repetida" / personalizado).
  - Persistencia en `data/deleted_songs.json`.
  - Deteccion automatica: al re-escanear Mi Musica, compara con el
    escaneo anterior y registra las canciones que ya no estan en el disco.
  - Exclusion automatica: las canciones eliminadas NO aparecen como
    "faltantes" en Comparar con Playlist (el usuario ya decidio borrarlas
    a proposito).

## Novedades en v3.6 - v3.7

- **Headers anti-cache en Flask**: fuerza al navegador a siempre pedir
  HTML/JS/CSS frescos. Evita el bug de "veo la version vieja del codigo"
  tras editar.
- **Alineaciones y anchos corregidos** en Mi Musica, Comparar Playlist y
  modal de playlist:
  - Mi Musica: duracion, formato y copiar centrados; Artista ancha para
    que no se corte el nombre; Ruta mas compacta.
  - Comparar: bug de columna Copiar/Abrir online intercambiados corregido
    (el boton 📋 Copiar ahora cae en su columna, no en "Abrir online").
  - Modal de playlist: titulo a la izquierda; album y duracion centrados;
    columnas redimensionadas.

## Novedades en v3.0–v3.5

- **Pestana "Metadatos" con sub-pestanas**: Editar Metadata, Caratulas
  (masivo) y Letras (masivo).
- **Caratulas masivo**: analizar, redimensionar todas, descargar
  faltantes desde iTunes, busqueda manual con multiple fuente.
- **Letras masivo**: analizar, descargar faltantes desde lrclib.net,
  ver letra con reproductor integrado, busqueda manual con preview.
- **Seguidor de letra sincronizada** (LRC) en el reproductor principal.
- **Reproductor flotante persistente**: al cambiar de pestana, la musica
  se restaura al volver con la posicion correcta.
- **Control de volumen** en el reproductor con icono 🔊/🔉/🔇.
- **Clic en ruta abre explorador** en Mi Musica y Duplicados.
- **Playlists CSV en archivos JSON individuales**: cada playlist
  importada desde CSV se guarda en `data/Spotify/<nombre>.json`.
- **Bug corregido: canciones con apostrofos** (Can't Stop, Don't Know
  What To Say, etc.) ahora funcionan correctamente.

## Novedades en v2.0–v2.1

- **Pestana "⬇ Descargas FLAC"**: indice de 48 sitios y programas para
  descargar musica en FLAC, extraidos de https://fmhy.net/audio.
  - Audio Ripping Sites, Audio Ripping Tools (streamrip, OrpheusDL,
    SpotiFLAC, DeemixFix, etc.), Telegram Bots, Download Sites, sitios
    por genero.
  - Archivo `data/download_sites.txt` editable desde la UI.
  - Buscador, filtros, toggle de estado (OK/Caido).
- **Agregar enlaces a la lista de Descargas FLAC** con verificacion
  automatica de duplicados.

## Novedades en v1.12–v1.16

- **Pestana "📁 Organizar"**: mueve canciones a subcarpetas por playlist.
  Modo individual (boton por fila) o plan masivo. Resolucion de
  conflictos cuando una cancion esta en varias playlists.
- **Cargar playlists desde TXT**: importacion masiva de URLs de
  playlists con comentarios.
- **Anchos de columna en Comparar Playlist** con `table-layout: fixed`.
- **Dots de color en Organizar** (rojo = YouTube Music, verde = Spotify).

## Caracteristicas principales

### 11 pestañas:

1. **♪ Mi Música** — escanea carpetas, muestra tabla con nombre, artista,
   álbum, duración, formato, calidad (bits/kHz), playlists, tamaño y ruta.
   Reproductor integrado, filtros (formato, playlist, sin playlist,
   duplicados, metadata con error, falta info técnica), búsqueda, badges
   de duplicados. Clic en ruta abre explorador. Clic en dots de playlist
   abre modal con buscador, columna "¿En Mi Música?" (✓/✗ clickeables),
   contador de descargadas con barra de progreso.

2. **⧉ Duplicados** — detecta canciones repetidas en diferentes
   formatos/calidades. Marca la mejor versión. Hover visual en filas
   (verde, borde, sombra). Botón borrar con doble
   confirmación (envia a papelera de reciclaje). Las canciones borradas
   se registran automáticamente en la pestaña Eliminados. Exportar CSV.

3. **★ Playlists Guardadas** — guarda enlaces de playlists públicas de
   YouTube Music o importa playlists de Spotify desde CSV (Exportify).
   Carga masiva desde TXT. Cada playlist CSV se guarda en su propio JSON.
   Buscador de canciones que busca en TODAS las playlists guardadas.
   Modal de detalle unificado con buscador, columna "¿En Mi Música?"
   (✓/✗ clickeables para match manual), contador de descargadas con
   barra de progreso. Ordenamiento: recientes, nombre, fecha, más
   canciones, o personalizado. Las tarjetas muestran "X / Y descargadas".

4. **⇄ Comparar Playlist** — compara tu música local con una playlist.
   Muestra faltantes, coincidencias, calidad local, formato, botón
   reproducir local, y enlace a la plataforma con color. Las canciones
   en la pestaña Eliminados se excluyen automáticamente de los
   faltantes. Exporta CSV. Persiste entre pestañas.

5. **✎ Metadatos** — con 4 sub-pestañas:
   - **Editar Metadata**: edita tags (título, artista, álbum, año,
     pista, género). Busca metadata en iTunes, MusicBrainz, Last.fm,
     SoundCloud y osu! con preview de 30s que respeta el volumen del
     reproductor. SoundCloud excelente para remixes y música
     independiente. osu! para música de juegos de ritmo. Gestiona
     carátulas. Renombrar archivo con protección anti-colisión.
   - **🖼 Carátulas** (masivo): analizar, redimensionar todas, descargar
     faltantes desde iTunes. Preserva el buscador y scroll al cambiar
     una carátula. Muestra TODAS las canciones (sin límite).
   - **📝 Letras** (masivo): analizar, descargar faltantes desde
     lrclib.net, ver letra con reproductor integrado.
   - **🔤 Renombrar** (Analizador de Nombres): compara el nombre del
     archivo en disco con el título/artista de la metadata. Botón
     renombrar con anti-colisión.

6. **📁 Organizar** — mueve canciones a subcarpetas por playlist.
   Modo individual (botón por fila) o plan masivo. Resolución de
   conflictos cuando una canción está en varias playlists.

7. **⬇ Descargas FLAC** — índice de 48 sitios/programas para descargar
   música FLAC. Agregar enlaces, editar TXT, toggle de estado.
   Extraído de fmhy.net/audio.

8. **🗑 Eliminados** — canciones que borraste del disco. Se detectan
   automáticamente al re-escanear o al borrar desde Duplicados.
   Comentarios con presets ("No me gustó", "Repetida") o texto libre.
   Dots de playlist para ver en qué playlists estaba. Botón quitar de
   la lista (no toca el disco).

9. **⇄ Comparar Carpetas** — compara archivos de audio de 2 carpetas
   (ej: PC vs DAP Hiby R1). 2 paneles en paralelo con colores: rojo
   (solo en A), naranja (solo en B), verde (comunes). Click en fila
   abre explorador.

10. **📦 Spotiflac** — genera archivos dummy tiny para engañar a
    Spotiflac y que marque como duplicadas las canciones que ya pasaste
    al Hiby R1. Tracking de generados, soporta 11 formatos, FLAC con
    metadata real. Descarga directa del ZIP.

11. **🎵 M3U Hiby** (v3.22) — genera y edita playlists M3U para el
    Hiby R1. 2 sub-pestanas: Generar (cruza playlist guardada con la
    música del Hiby, rutas relativas ../Musica/...) y Editar (editor
    inline de M3U existentes). Guarda directo en /playlist_data/.
    Formato compatible con Hiby R1.

### Reproductor flotante:
- Carátula miniatura, controles play/pausa/skip, barra de progreso
  personalizada con gradiente verde, control de volumen.
- Persiste entre pestañas (restaura posición al volver).
- Volumen sincronizado con el preview de iTunes en Editar Metadata.
- Seguidor de letra sincronizada (LRC).
- Solo se cierra al pulsar la X.

### Soporte de formatos:
- **Audio**: MP3, FLAC, WAV, M4A, AAC, OGG, Opus, AIFF, ALAC, APE, WavPack
- **Opus**: info técnica con sample_rate 48000 nativo y bitrate estimado
- **Playlists**: YouTube Music (completo), Spotify (100 por URL o CSV
  ilimitado via Exportify)
- **Metadata**: iTunes, MusicBrainz, Last.fm, SoundCloud, osu!
- **CSV**: Exportify (español e inglés)
- **Dummies Spotiflac**: FLAC, OPUS, OGG, M4A/MP4, AAC, MP3, WAV, AIFF,
  APE, WV, WMA

## Requisitos

- **Python 3.10 o superior** (https://www.python.org/downloads/)
  - Marca "Add Python to PATH" durante la instalacion.
- Navegador moderno (Chrome, Firefox, Edge).
- Conexion a internet para leer playlists y buscar metadata.

## Instalacion en Windows

1. Copia la carpeta del proyecto donde quieras tenerlo.
2. Haz **doble clic en `setup_env.bat`**.
   - Crea entorno virtual `.venv` e instala todas las dependencias.
   - Solo se hace la primera vez.
3. Si vienes de una version anterior: ejecuta `setup_env.bat` de nuevo
   (responde "S" para recrear el entorno).
4. Ejecuta `run.bat`.
5. Se abre el navegador en http://127.0.0.1:5000.
6. Para detener: cierra la ventana CMD o presiona `Ctrl+C`.

## Estructura del proyecto

```
music_manager/
|-- main.py                  <- arranca la aplicacion
|-- setup_env.bat            <- configura el entorno (ejecutar 1 vez)
|-- run.bat                  <- ejecuta la aplicacion
|-- requirements.txt         <- librerias necesarias
|-- data/                    <- se crea automaticamente al arrancar
|   |-- saved_playlists.json <- indice de playlists guardadas
|   |-- deleted_songs.json   <- registro de canciones eliminadas
|   |-- spotiflac_dummies.json <- tracking de dummies generados
|   |-- playlists.txt        <- URLs para carga masiva de playlists
|   |-- download_sites.txt   <- indice de sitios para descargar FLAC
|   `-- Spotify/             <- playlists CSV en JSON individuales
|-- app/                     <- codigo Python modular
|   |-- scanner.py           -> escanea carpetas
|   |-- metadata_reader.py   -> lee/escribe tags (mutagen) + workaround Opus
|   |-- audio_quality.py     -> interpreta calidad (bits, kHz, etc.)
|   |-- playlist_youtube.py  -> lee playlists YT Music
|   |-- playlist_spotify.py  -> lee playlists Spotify
|   |-- spotify_official.py  -> API oficial via spotipy (opcional)
|   |-- auto_metadata.py     -> busca metadata en iTunes/MusicBrainz/Last.fm
|   |-- csv_playlist.py      -> parsea CSV de Exportify
|   |-- txt_playlist.py      -> parsea TXT con URLs de playlists
|   |-- saved_playlists.py   -> persiste playlists en JSON
|   |-- duplicates.py        -> detecta canciones repetidas
|   |-- deleted_songs.py     -> persiste canciones eliminadas
|   |-- artwork.py           -> caratulas: ver/redimensionar/descargar
|   |-- batch_artwork.py     -> caratulas masivo
|   |-- lyrics.py            -> letras: leer/descargar/lrc
|   |-- batch_lyrics.py      -> letras masivo
|   |-- organizer.py         -> mueve canciones por playlist
|   |-- download_sites.py    -> gestiona indice de sitios FLAC
|   |-- folder_compare.py    -> compara 2 carpetas (PC vs DAP)
|   |-- spotiflac_dummy.py   -> genera dummies para Spotiflac
|   |-- m3u_generator.py     -> genera/edita M3U para Hiby R1 (v3.22)
|   |-- manual_matches.py    -> matches manuales de canciones (v3.28)
|   `-- web_app.py           -> servidor Flask con todas las rutas
|-- templates/               <- HTML de las pestanas
|   |-- base.html, index.html, duplicates.html
|   |-- saved_playlists.html, compare.html
|   |-- metadata_master.html (sub-pestanas Metadatos)
|   |-- editor.html, organize.html, downloads.html
|   |-- deleted.html, folder_compare.html, spotiflac.html
|   `-- m3u_hiby.html        -> M3U para Hiby R1 (v3.22)
`-- static/                  <- CSS y JS
    |-- favicon.svg          -> icono de nota musical
    |-- css/style.css        -> estilo oscuro tipo Spotify
    `-- js/
        |-- app.js, player.js, local.js, compare.js
        |-- editor.js, rename.js (Analizador de Nombres)
        |-- duplicates.js, saved_playlists.js
        |-- organize.js, downloads.js
        |-- deleted.js, folder_compare.js, spotiflac.js
        |-- m3u_hiby.js      -> M3U para Hiby R1 (v3.22)
        |-- batch_artwork.js, batch_lyrics.js
```

## Solucion de problemas

| Problema | Solucion |
|---|---|
| Error al actualizar desde v1.x/v2.x/v3.x | Borra `.venv` y vuelve a ejecutar `setup_env.bat`. |
| Veo la version vieja del codigo tras actualizar | Los headers anti-cache (v3.6+) deberian prevenirlo. Si pasa: Ctrl+Shift+R en el navegador. |
| YouTube Music no carga | `pip install --upgrade yt-dlp` dentro de `.venv`. |
| Spotify solo carga 100 canciones | Usa Exportify (https://exportify.app/) para exportar como CSV e importalo. |
| Los botones no funcionan | Presiona `Ctrl+Shift+R` en el navegador para limpiar cache. |
| Las caratulas no aparecen | mutagen cubre MP3/FLAC/M4A/OGG. Algun formato puede no soportarse. |
| Audio no reproduce | Prueba con Chrome/Firefox/Edge actualizados. |
| Pestaña Duplicados vacia | Escanea tu musica en "Mi Musica" primero. |
| Pestaña Eliminados vacia | Se llena automaticamente al borrar canciones (desde Duplicados o borrando archivos del disco y re-escaneando). |
| Pestaña Renombrar vacia | Escanea tu musica en "Mi Musica" primero. |
| Pestaña Spotiflac vacia | Escanea tu musica en "Mi Musica" primero. |
| Info tecnica N/A en Opus | Normal en v3.14 y anteriores. Actualiza a v3.15+ que tiene workaround. |
| Caratulas solo muestra 363 canciones | Bug de v3.13 y anteriores. Actualiza a v3.14+. |
| Archivo renombrado aparece en Eliminados | Bug de v3.16 y anteriores. Actualiza a v3.17+ que lo limpia automaticamente. |
| Playlists se mueven de lugar al abrirlas | Bug de v3.16 y anteriores. Actualiza a v3.17+ y usa orden por nombre/fecha/personalizado. |
| Modal de playlist no muestra "¿En Mi Música?" | Actualiza a v3.17+. Requiere haber escaneado Mi Musica primero. |
| Contador de descargadas no aparece en cards | Actualiza a v3.19+. Requiere haber escaneado Mi Musica primero. |
| No encuentro metadata de remixes o música independiente | Actualiza a v3.20+. Usa SoundCloud como fuente de búsqueda. |
| Carátulas de SoundCloud se ven pixeladas (16x16) | Bug de v3.20. Actualiza a v3.21+ que reescribe URLs a t500x500. |
| Quiero crear playlists M3U para el Hiby R1 | v3.22+. Pestaña "🎵 M3U Hiby" → Generar desde playlist guardada. |
| El Hiby no lee el M3U | Asegúrate de guardarlo en /playlist_data/ con rutas relativas ../Musica/... y codificación UTF-8. |
| Canciones en ruso no se detectan | Actualiza a v3.25+. Soporte Unicode completo (cirílico, etc.). |
| "Artist - Title" no coincide con "Title" | Actualiza a v3.24+. Comparación inteligente con variantes. |
| Quiero marcar manualmente una canción como descargada | v3.28+. Clic en ✗ en el modal de playlist → confirmar. |
| El badge ✓/✗ no responde al clic | Actualiza a v3.34+. Usa event delegation + encodeURIComponent. |
| No encuentro en qué playlist está una canción | v3.26+. Buscador de canciones en Playlists Guardadas. |
| El reproductor se detiene al cambiar de pestana | Es normal: hay una pausa breve. Al volver, se restaura desde la posicion guardada. |

## Actualizar dependencias

```bat
cd music_manager
.venv\Scripts\activate
pip install --upgrade flask mutagen yt-dlp requests Pillow spotipy python-dotenv Send2Trash
```

## Flujo de trabajo tipico (PC → Hiby R1 → Spotiflac → M3U)

1. **Descargar en Spotiflac** (Android): descarga las canciones que quieras.
2. **Pasar al PC**: copia los archivos de audio del telefono a una carpeta
   del PC.
3. **Escanear en Mi Musica**: abre Music Manager → Mi Musica → escanea
   la carpeta donde copiaste las canciones.
4. **Arreglar metadata**: ve a Metadatos → Editar Metadata. Corrige
   titulo, artista, album. Busca metadata en iTunes/MusicBrainz/Last.fm/
   SoundCloud/osu! segun el tipo de cancion (SoundCloud para remixes,
   osu! para musica de juegos).
5. **Ajustar caratulas**: ve a Metadatos → Caratulas. Analiza, descarga
   faltantes, redimensiona.
6. **Revisar letras**: ve a Metadatos → Letras. Analiza, descarga
   faltantes.
7. **Renombrar archivos**: ve a Metadatos → Renombrar. Revisa que
   nombres esten OK y renombra los que tengan ⚠.
8. **Pasar al Hiby R1**: copia los archivos arreglados al DAP via USB.
9. **Comparar carpetas**: ve a Comparar Carpetas. Carpeta A = tu musica
   en PC, Carpeta B = la musica en el Hiby R1. Verifica que no te falte
   pasar ninguna cancion.
10. **Borrar del telefono**: borra las canciones del telefono para
    liberar espacio.
11. **Generar dummies para Spotiflac**: ve a Spotiflac. Genera el ZIP de
    dummies, pasalo al telefono, descomprime en
    `/storage/emulated/0/Music/SpotyFlac/`. Escanea la biblioteca en
    Spotiflac. Ahora las canciones que ya pasaste al Hiby R1 aparecen
    como duplicadas al buscar, evitando que las descargues de nuevo.
12. **Generar playlists M3U para el Hiby**: ve a M3U Hiby → Generar.
    Selecciona una playlist guardada, indica la carpeta del Hiby (ej: G:\),
    y genera el .m3u con las canciones que estan en el DAP. Guarda en
    `G:\playlist_data\`. El Hiby mostrara la playlist con su nombre.
13. **Marcar matches manuales**: si una cancion no se detecta
    automaticamente (nombres muy distintos), abri la playlist desde
    Mi Musica o Playlists Guardadas, busca la cancion, haz clic en ✗
    y confirmalo. Se marcara como descargada.
