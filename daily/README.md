# Runbook — videos diarios estilo Dankev

Lo lee el agente del cron cada día a las 2:00 am. También lo puede leer
cualquier agente que vaya a producir un video de la serie.

## Meta

Todos los días, **UN video de 2-3 minutos (~400-450 palabras)**,
en versión vertical (1080x1920) y horizontal (1920x1080), en el
formato aprobado por la usuaria, subido a las carpetas de Drive
"Vertical" (id `1A05UCAgVWFtbAp0CyKlBf3j12w2ZbzlB`) y "Horizontal"
(id `1BQtocyjJsR7Z68o6MBt1svkvVEXYNZgB`) dentro de "Videos temporales"
(id `15e-H8C52Ovw-QRLRLSmObWy7Wk7LKAiy`).
Destino final: todavía NO decidido por la usuaria; sigue siendo la
carpeta temporal. No cambiarlo por tu cuenta.

**REGLA DE TEMAS (usuaria, 2026-12-03): SIN GUERRAS.** Nada de
batallas ni de "le declara la guerra". Los temas salen del banco en
orden, saltando los de guerra ([guerra-estados] y los [que-pasaria-si]
de declaración de guerra). Temas variados: nacimientos, edades,
eventos, historia, ciencia, cultura, curiosidades, "¿qué pasaría si...?"
NO bélicos.

## Formato aprobado (no cambiar)

- Una sola voz narradora: Fish Audio, voz **"Dankev"
  `98c9d463762e4d71821ace6cd84c343a`**, modelo `s2.1-pro-free`.
  Nivelar con ffmpeg loudnorm a **-16 LUFS**.
- Mascota **Mapi** (gatito sabio), poses transparentes en
  `public/assets/mapi/` (`sorprendida, senalando, riendo, asombrada,
  guino, pulgar, saludo`), **680 px abajo a la izquierda** (20,1220).
  El lado derecho queda tapado en las redes: nada importante a la derecha.
- Mapa Remotion: **globo QUIETO al enfocar** (sin deriva). Solo sonido
  **pop** al entrar cada imagen o video. Renders a **2K** (escala
  1.3333333333333333 = 1440x2560, CRF 18; 1080 como respaldo).
- Memes: **~900 px FÍSICOS de ancho, centrados** (en el spec,
  `memeWidth = 900/escala`: 1080 → 900, 2K → 675, 4K → 450; lo ponen
  `make_video.py --scale` y `build_horizontal.py --scale`), borde
  dorado, encima de Mapi. Ventana 3 s (GIFs) o 5-10 s (memes de video).
  Fuentes: GIFs de Giphy, memes de video de Vlipsy (`bin/vlipsy.py`)
  o clips de YouTube (yt-dlp). Las fuentes son de ~480 px: a más ancho
  en pantalla, más suave se ve el meme.
  **REGLA CRÍTICA:** el `Loop` de Remotion debe durar exactamente lo que
  dura el clip real en fotogramas (medido con ffprobe), no la ventana.
  Si no, el meme se reproduce una vez y se congela en su último
  fotograma ~2 s. `make_video.py` lo mide y rellena solo, pero si escribes
  el spec a mano, mide cada meme con ffprobe antes.
- Fotos: Wikimedia Commons (gratuitas, CC BY/BY-SA — dar crédito al
  fotógrafo si el video se publica; guardar la fuente en `FUENTES.md`
  dentro de la carpeta de ayudas). Pixabay y Pexels están BLOQUEADOS
  desde este entorno (403). Fotos verticales casi a pantalla completa
  (1080x1522 en (0,199)); apaisadas en marco ancho.
- Clips de video: yt-dlp directo con `--impersonate chrome`
  (720p/1080p). **USAR SIEMPRE LA RUTA COMPLETA
  `~/workspace/bin/yt-dlp`** (wrapper persistente, sobrevive a reinicios
  de la VM; el `yt-dlp` de /usr/local/bin se borra al reiniciar y el
  comando pelado da "command not found"). **OJO: el bloqueo de YouTube
  va y viene** ("Sign in to confirm you're not a bot" incluso con
  --impersonate chrome; funcionó 2026-12-03 y la noche del 04, bloqueado
  la mañana del 04): si el directo da ese error, NO reintentarlo
  varias veces — pasar DE INMEDIATO al respaldo `~/workspace/bin/yt-720.py`
  (Invidious, verificado funcionando 2026-12-04) o Giphy.
  **Regla de calidad (usuaria, 2026-12-03): si un clip horizontal
  se va a usar en vertical (recortado para llenar 1080x1920), bajarlo
  en MEJOR CALIDAD (4K o 2K) para que no pierda tanto al estirar; en
  el horizontal se ve bien igual.**
- Checklist por video (regla de la usuaria): texto/datos en pantalla,
  voz, sonidos pop, Mapi con poses, imágenes reales y al menos un clip
  de video real cuando el tema lo pida.
- **Guerras/batallas: HIPOTÉTICAS, no territoriales.** NUNCA repetir la
  fórmula de rounds territorio/gente/dinero (eso ya se usó en Monterrey
  vs CDMX y la usuaria dijo que el segundo video se sentía como copia).
  La batalla es un versus de mentiras: cada bando pone a un personaje
  famoso o viral con una habilidad (ej. Jalisco: el Canelo Álvarez, que
  con un solo golpe te manda a dormir; Nuevo León: Adrián Marcelo, que
  te destruye con un comentario; refuerzos: Checo Pérez a 300 por hora,
  Samuel García con un fosfo fosfo). Los datos (población, km², PIB)
  van como apoyo y chiste, no como rounds. Tono de cotorreo, chistines
  y referencias que se entiendan entre ellos, no guerra real de personas.
  Ejemplo bueno: `~/workspace/voices/jalisco-vs-nl/guion.txt` (v2,
  2026-11-30).
- **FLUJO (usuaria, 2026-11-30 20:24): muchos memes, imágenes de
  referencia y videos; UNA COSA A LA VEZ — nunca dos ayudas visuales
  (foto/meme/video) en pantalla al mismo tiempo; SOLO los textos en
  pantalla pueden aparecer junto a otras cosas (chips encima de la
  ayuda); el flujo NUNCA se queda quieto — siempre pasa algo: el mapa
  se mueve, aparece una imagen, un meme, un video... Un video al día,
  sin prisa: tómate tu tiempo.
- **RITMO / DENSIDAD VISUAL (usuaria, 2026-12-04): el video va CARGADO
  de información, clips y detalles: un cambio visual cada 5-6 SEGUNDOS
  como máximo (clips, fotos, memes, tarjetas de datos, chips,
  movimientos de mapa). Un video de ~155 s lleva unos 26-30 momentos
  visuales. Cada lugar o bloque (~30 s de narración) lleva 5-6
  visuales seguidos, por ejemplo: foto → clip real → otra foto o
  segundo clip → meme → tarjeta de datos → movimiento de mapa. Las
  fotos que podrían ser videos deben ser videos (un clip real por
  lugar como mínimo). Nada de tramos largos con solo el globo y la
  narración.**
- **MEMES EN CADA BROMA (usuaria, 2026-12-04): un meme CADA VEZ que el
  guion hace una broma o dice algo chistoso — no un número fijo. GIFs
  de Giphy y/o memes de video de Vlipsy, lo que mejor vaya con el
  chiste, en el momento exacto de la broma. Usar todo lo disponible:
  GIFs, video-memes, fotos, clips reales, mapa, chips, tarjetas.**
- **POSES TEMÁTICAS DE MAPI (usuaria, 2026-12-04): NO reutilizar solo
  las 7 poses existentes — crear poses NUEVAS de Mapi con vestuario y
  accesorios del tema de cada video. Ejemplos: si el tema es Frida
  Kahlo, Mapi con traje de la época; si se habla de pintura, Mapi con
  una paleta de colores en la mano. La pose debe ir con lo narrado Y
  con el tema.**
- **CLIPS CASI CONTINUOS (usuaria, 2026-12-04): el video va LLENO de
  clips de video reales, casi uno tras otro. Los clips solo
  desaparecen cuando se mueve el mapa (viajes entre lugares). Los
  textos en pantalla (chips) pueden ir ENCIMA de los videos sin
  problema. MÍNIMO DE CLIPS (usuaria, 2026-12-04): mínimo **8 a 10
  clips por minuto de video**, de unos **5 s cada uno**, dejando
  espacios para el movimiento del mapa, los memes y demás. Para un
  video de ~150 s, eso son **20 a 25 clips**. El video debe ser
  mayormente video en movimiento, no fotos.**
- **MAPi CAMBIA DE POSICIÓN, NO SOLO DE ROPA (usuaria, 2026-12-04):
  las poses temáticas deben variar también en POSICIÓN y TAMAÑO en
  pantalla (arriba/abajo, más grande/más chica, a la izquierda/al
  centro), no solo el vestuario. En el Che v1 Mapi siempre estaba en
  el mismo lugar (20,1220, 680 px) y se notaba. El spec debe llevar
  x/y/escala por pose y variarlos en cada cambio de pose.**
- **EL PERSONAJE DEL QUE SE HABLA SALE TODO EL VIDEO (usuaria,
  2026-12-04): en biografías y "¿dónde nació...?" de una persona, el
  personaje debe aparecer MUCHAS veces — fotos y, si existen, videos
  de archivo de esa persona — no solo una imagen. Los videos de
  archivo del personaje valen más que el relleno genérico (paisajes,
  motos, desiertos). En el Che v1 solo salió el retrato de Korda una
  vez y el resto fue relleno. Fuentes de archivo: Archive.org
  (dominio público), Wikimedia Commons (fotos y videos), YouTube.**
- **ZONA LIMPIA DETRÁS DE MAPI (usuaria, 2026-12-04): el mapa no
  debe poner ningún país pegado a Mapi como una mancha. En el Che v1
  los países vecinos en verde (Uruguay, Chile...) salían como una
  mancha verde junto a su cabeza durante todo el video. Al encuadrar
  cada zoom, el área detrás de Mapi (abajo a la izquierda) debe ser
  océano limpio; verificarlo en los stills de cada cambio de cámara
  y de pose, y ajustar el encuadre (desplazar el punto de enfoque)
  hasta que no haya ningún país pegado a ella.**
- **BANDERAS EN ALTA RESOLUCIÓN (usuaria, 2026-12-04): las banderas
  se ven borrosas al hacer zoom porque se estiran. Se descargan en
  w2560 (scripts/descargar-banderas.mjs, actualizado 2026-12-04;
  antes w640). Si una bandera se sigue viendo suave al máximo zoom,
  bajar el zoom de ese momento en vez de estirarla más.**
- **SIN TEXTOS ENCIMADOS (defecto del Che v1): en el cierre se
  encimaron dos textos ("¿Cómo crees que lo logró?" sobre "Un
  muchacho de Rosario..."). Un solo texto a la vez; verificar el
  outro en los stills.**
- **Guiones: MANUAL MAESTRO en `daily/MANUAL-GUIONES.md`** (estilo de
  creación de guiones de la usuaria, 2026-11-30): LEERLO antes de
  escribir cualquier guion. Entretenimiento informativo, humor
  mexicano con picardía y sarcasmo, datos reales integrados a la
  historia (nunca lista de estadísticas), gancho variado, humor
  distribuido en todo el guion, referencias con función narrativa,
  cierre memorable relacionado con el tema. ~130-155 palabras por
  minuto de narración.
- **Personas famosas (usuaria, 2026-12-01): cuando el guion menciona
  a una persona (Canelo, Adrián Marcelo, Samuel García...), poner su
  imagen o un clip de video en ese momento — hay mucho material en
  internet. Y un poco más de gifs/memes de lo habitual.**
- **Formato B — sin mapa / mapa mínimo (usuaria, 2026-12-03):** para
  algunos temas el mapa no es lo principal: se usa SOLO al inicio para
  ubicar el lugar (globo → país/ciudad, unos segundos) y después el
  video se llena con clips de video reales a pantalla completa,
  imágenes y memes. Clips: de YouTube con yt-dlp directo
  (`--impersonate chrome`, 720p/1080p, verificado 2026-12-03;
  Invidious `~/workspace/bin/yt-720.py` como respaldo). Memes: no solo GIFs cortos de Giphy — también memes MÁS
  LARGOS (clips de video de Vlipsy o de YouTube, 5-10 s); la ventana
  del meme (to-from) debe durar lo mismo que el clip real en
  fotogramas (regla anti-congelado: el Loop dura exactamente lo que
  dura el clip). Mapi sigue abajo a la izquierda y los textos van en
  chips encima. Estilos con Formato B: biografías, música, cine y
  series, curiosidades, animales, comida, inventos, misterios, récords,
  ciencia explicada, idiomas, cuerpo humano, dinero. Con mapa (y luego
  lleno de imágenes/clips): datos históricos, lugares, espacio,
  "¿dónde nació...?".

## Herramientas

- Proyecto: `~/workspace/mapa-remotion/` (Remotion 4.0.547).
- Composición genérica: `src/DailyVideo.tsx` (lee el spec de
  `src/dailySpec.ts`, generado por el builder).
- Builder: `daily/make_video.py` (narración, validación, stills,
  render 1080, verificación, subida a Drive).
- Banco de temas: `topics-bank.md` (en orden, con `[ ]`/`[x]`).
- Estado de las corridas: `~/workspace/goals/wise-narrator-and-girl-voice-dialogues/hidden_files/daily-state.json`.
- Voz: `~/workspace/custom-connectors/custom.fish-audio/bin/fish_audio.py`.
- Memes: `~/workspace/custom-connectors/custom.giphy/bin/giphy.py`
  (search / download mp4). Vlipsy (memes de video):
  `~/workspace/custom-connectors/custom.vlipsy/bin/vlipsy.py`
  (search / trending / get / download; clave pública de prueba).
  Descarga directa sin clave: `https://media.vlipsy.com/vlips/{id}/480p.mp4`.
- Reglas de memes: `~/workspace/your_files/uso-de-memes-y-clips.md`.

## Fuentes de video (usuaria, 2026-12-04)

Ampliar fuentes: NO solo YouTube. YouTube SIGUE (yt-dlp directo con
`--impersonate chrome`, respaldo Invidious). **Siempre verificar que
el clip vaya con el tema** (ver el clip o al menos su
miniatura/descripción antes de usarlo; si no corresponde, no va).
- **Mixkit (mixkit.co)** — VERIFICADO 2026-12-04: descarga directa
  con curl, sin cuenta ni clave. MP4 en
  `assets.mixkit.co/videos/<id>/<id>-1080.mp4` (también 720p/360p).
  Gratis, sin atribución. Buscar por tema en mixkit.co y copiar el
  enlace del video.
- **Coverr (coverr.co)** — VERIFICADO 2026-12-04: descarga directa
  con curl, sin cuenta ni clave. MP4 en
  `cdn.coverr.co/videos/<slug>/<res>.mp4` (360p/720p/1080p/4K).
  Gratis, sin atribución.
- **Wikimedia Commons** — videos .webm vía API
  (`commons.wikimedia.org/w/api.php`). Licencias CC, crédito si se
  publica. Anotar en FUENTES.md.
- **Archive.org** — metraje de dominio público (ideal historia /
  archivo). Búsqueda sin clave (advancedsearch API), descarga directa
  `https://archive.org/download/<id>/<archivo>`.
- **Pexels API (api.pexels.com)** — EMISIÓN DE CLAVES EN PAUSA
  (verificado 2026-12-04: "New API key issuance is currently paused
  and cannot be requested"). No se puede sacar clave nueva por ahora,
  con ninguna cuenta. Cuenta creada con la cuenta de Google de Zamuel
  Lito. Reintentarlo cuando Pexels reanude la emisión. Mientras tanto
  Pexels solo sirve navegando (el navegador sí entra y descarga).
- **Pixabay API (pixabay.com/api/videos/)** — CLAVE EN BÓVEDA SIN
  VERIFICAR (custom.pixabay): rechazada 2 veces por la API (error 400
  "Invalid or missing API key"). Pixabay bloquea el navegador de la
  nube con Cloudflare en el callback de Google (varios intentos, no
  temporal). Pixabay queda FUERA hasta nuevo aviso.
- NO verificados por curl (cargan con JavaScript; el navegador sí los
  abre, pero no sirven para descarga directa automatizada): Videvo,
  Mazwai, Videezy (este último ni responde).
- Regla de calidad: si un clip horizontal se usa en vertical, bajarlo
  en MEJOR CALIDAD (4K o 2K).
- **Verificación navegando (usuaria, 2026-12-04): cuando se preparan
  los clips, buscarlos NAVEGANDO en la página, VER el video antes de
  descargarlo y solo entonces bajarlo. La API (Pixabay/Pexels) es
  para la corrida automática de las 2 am, que no tiene a nadie
  navegando. Pixabay bloquea el navegador de la nube con Cloudflare;
  para Pixabay la vía automática es la API.**

## Corrida diaria (paso a paso)

### 1. Elegir el tema

Lee `topics-bank.md` y toma en orden el siguiente tema sin `[x]` que
NO sea de guerra (saltando [guerra-estados] y [que-pasaria-si] de
declaración de guerra). Si el banco se acaba, AVISA a la usuaria en el
reporte; no inventes temas fuera del banco sin su visto bueno.

### 2. Por cada tema (en orden, uno a la vez)

**a) Investigar datos reales.** Busca en la web (browser.search) los
datos del guion: poblaciones, superficies, PIB, fechas, lugares.
**Nunca inventes un dato.** Si un dato no se verifica, se quita del
guion o se cambia el ángulo. Guarda las fuentes en
`public/assets/daily/<slug>/FUENTES.md`.

**b) Guion estilo Dankev** en `~/workspace/voices/<slug>/guion.txt`
(una sola línea, sin saltos): PRIMERO pídeselo a ChatGPT en la
conversación "Batalla hipotética creativa" de la usuaria
(https://chatgpt.com/c/6b0e34fa-b510-83e8-b579-2ed769fb3c72, cuenta
"Sakura Flores"; la sesión ya está iniciada en el perfil por defecto
del navegador; si pide iniciar sesión, NO inventes credenciales,
pasa al plan B). Si ChatGPT no responde o da error, escríbelo tú
mismo siguiendo el MANUAL MAESTRO. Gancho en 1 frase (pregunta +
número si se puede) → datos duros con comparaciones impactantes →
cierre con pregunta al público ("¿Tú de qué lado estás?",
"¿Te subirías?", "Cuéntame en los comentarios"). Segunda persona,
sarcasmo ligero, ritmo rápido. Largo: **~400-450 palabras (2-3 min)**.
La narración corre a ~2.4 palabras por segundo.

**c) Conseguir ayudas.** En `public/assets/daily/<slug>/`:
- 2-3 fotos reales (Wikimedia Commons, mínimo 1080 px de ancho;
  bajar las de 6000 px a ~1920 px con ffmpeg para que el render no
  se arrastre).
- 3-5 memes (Giphy): 1 por remate (gancho, dato fuerte, chiste,
  cierre). Descargar en mp4.
- 1 clip de video real cuando el tema lo pida (`~/workspace/bin/yt-dlp --impersonate chrome`, 720p/1080p; si YouTube bloquea con "Sign in to confirm you're not a bot", pasar de inmediato al respaldo: yt-720.py).
- Anotar cada fuente en `FUENTES.md`.

**d) Escribir el spec** en `daily/specs/<slug>.json` (ver
`daily/specs/jalisco-vs-nl.json` como ejemplo completo). Tiempos
(30 fps, narración empieza en el fotograma 21, ~2.4 palabras/s):
- Cámara: paradas en `camera`. La primera es `{frame: 0, target:
  {kind: 'globe'}}`. Viaje al país: llegada ~105. México con bandera
  hasta ~180, acercamiento hasta ~225, luego viajes a cada lugar
  (45-60 f por viaje) y paradas quietas. Dos paradas seguidas con el
  MISMO objetivo = globo quieto (así se cumple la regla).
  Objetivos: `country` (nombre en inglés como en world-atlas),
  `state` (solo estados de México), `point` (lon/lat + país base +
  zoom, para lugares pequeños como la CDMX, con `rings`).
- `flags`: el país principal con su bandera (código ISO 2 letras;
  el builder la descarga de flagcdn si falta). OJO: países con
  territorios de ultramar (Francia, Reino Unido, EEUU, Países Bajos)
  necesitan `center` + `zoom` en el objetivo (Francia: zoom 2.5,
  centro [2.5, 46.5]) y su bandera puede verse mal por la geometría:
  si pasa, usa solo color, sin bandera.
- `highlights`: equipos/estados en color (dorado `#ffc94d` para el
  primero, rojo `#ff5a5a` para el segundo).
- `aids`: `photo-full` (vertical), `photo-box` (apaisada),
  `card-bars` / `card-big` (datos), `video-full` / `video-box` /
  `photo-video` (corte rápido foto→video, `split` en fotogramas),
  `chip` (cierre). Cada ayuda lleva su chip con título y subtítulo.
  **`hsrc` (opcional, en photo/video-full y -box):** fuente propia
  para la horizontal — `build_horizontal.py` sustituye `src` por
  `hsrc` en el spec horizontal. Sirve cuando una foto necesita un
  recorte distinto en cada orientación (p. ej. una foto apaisada
  cuyo recorte automático vertical deja fuera a la persona: se crea
  un recorte vertical `*-v.jpg` para la vertical y se deja la
  original en `hsrc` para la horizontal; o un recorte apaisado
  `*-h.jpg` en `hsrc` cuando el centrado horizontal corta las
  caras por arriba). La vertical ignora `hsrc`.
- `memes`: `{from, to, src, top}`; el builder mide `loopFrames` y
  `height` con ffprobe. Ventana 3 s (90 f). `top` según la altura
  para que no tape a Mapi (Mapi empieza en y=1220) ni el chip.
- `poses`: una pose por tramo (`sorprendida` gancho, `senalando`
  datos, `riendo` chiste, `asombrada` dato grande, `guino`
  sarcasmo, `pulgar` cierre).
- `hookText`: texto grande arriba durante el gancho.

**e) Construir con el builder:**
```
python3 daily/make_video.py --slug <slug> --guion ~/workspace/voices/<slug>/guion.txt --upload
```
El builder genera la narración, valida el spec, hace stills de
verificación, renderiza a 2K (escala 1.3333333333333333, estándar diario;
si el render 2K falla, reintenta a 1080 con `--scale 1.0`) y sube la
vertical a la carpeta Vertical de Drive. Luego renderiza la horizontal con la composición
JaliscoHorizontal (spec `daily/specs/<slug>-horizontal.json`) y la
sube a la carpeta Horizontal de Drive. **Mira los stills**
(`out/<slug>-still-*.jpg`) antes de dar el video por bueno: el mapa
debe verse bien, las fotos no deben tapar el texto y Mapi debe estar
visible. Si un still se ve mal, corrige el spec y reconstruye
(el builder reescribe `src/dailySpec.ts`, así que basta con volver
a correrlo).

**f) Verificar el video.** El builder ya verifica 1080x1920, h264 +
AAC y duración. Además: el archivo debe pesar más de 1 MB y la
duración debe estar en el rango del tema (corto 20-50 s, largo
60-90 s).

### 3. Cerrar la corrida

- Marca el tema con `[x]` en `topics-bank.md`.
- Actualiza `daily-state.json` en `hidden_files` del goal: fecha,
  temas, archivos mp4, ids de Drive y cualquier fallo.
- Reporta a la usuaria en español: el video (nombre + duración),
  vertical y horizontal en Drive, y cualquier fallo.

## Render en GitHub Actions (cuando esté configurado)

El render puede hacerse en GitHub Actions para no ocupar la máquina
local y aprovechar sus 4 vCPU. Repo preparado en
`~/workspace/mapa-remotion-github/` (11 MB: código + poses de Mapi,
banderas y sfx; sin node_modules, sin out/, sin assets viejos).
Workflow `.github/workflows/render.yml` (workflow_dispatch, inputs:
composition DailyVideo/JaliscoHorizontal, scale 1=1080 /
1.3333333333333333=2K / 2=4K, out_name, artifact_name; pasos: checkout,
setup-node 22 con cache, npm ci, remotion browser ensure, render
h264 CRF 18, ffprobe, upload-artifact 1 día). Script
`daily/github_render.sh <slug> <composition> <scale> <out_name>`:
sincroniza el código y los assets del día, borra los assets viejos
del repo (para no inflarlo), commit, push, dispara el workflow, espera
con `gh run watch`, baja el artifact y lo verifica con ffprobe.
Estándar diario: **2K** (scale 1.3333333333333333, usuaria 2026-12-03).
Repo **PÚBLICO** (usuaria, 2026-12-03): los minutos de Actions son
gratis e ilimitados en repo público. Para que los assets del día
(narración, fotos, clips) NO queden públicos, van en una rama temporal
`render-<slug>-<comp>` que `github_render.sh` borra al terminar, junto
con el artifact del mp4; en el repo público solo queda el código. Los
assets solo son visibles durante el render (~1-2 h). PENDIENTE: la
usuaria debe iniciar sesión en GitHub (`gh auth login`) y crear el repo
(nombre propuesto: `mapa-remotion`); hasta entonces el render es local
(2K, con respaldo a 1080 si falla). Ventana del video diario: 2 am a
8 am (6 h).

## Si algo falla

- Si un video falla (narración, render, subida), NO borres lo que ya
  se hizo: sube los que sí salieron, marca solo esos en el banco y
  reporta el fallo con el mensaje de error exacto. No re-renderices
  un video que ya quedó bien.
- Si Giphy o Fish Audio devuelven error de cuota/rate-limit, espera
  y reintenta ese video una vez; si sigue fallando, sigue con el
  siguiente y repórtalo.
- Si el banco se acaba, no improvises temas: avisa en el reporte.
- Si un país/estado no existe en la geometría, el builder lo dice
  claro: cambia el ángulo del video (p. ej. solo el país, con anillo
  en la ciudad) en vez de forzarlo.

## Lo que NO se puede automatizar del todo

- La investigación y el guion: los hace el agente (con búsqueda web).
- La elección de la foto y el meme exactos: el agente los busca y
  los revisa en los stills. Si una foto o meme no se ve bien, el
  agente lo cambia y reconstruye.
- Estados fuera de México: no hay geometría de estados de otros
  países; para esos temas usa el país + anillo en la ciudad.
- Vlipsy: hay helper con la clave pública de prueba de su documentación
  (`custom.vlipsy/bin/vlipsy.py`); la clave propia es opcional y se pide
  por correo a api@vlipsy.com. La descarga directa no necesita clave.
