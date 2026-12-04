# Trabajo de noche 2026-12-01 — ESTADO (actualizado 08:20 UTC)

2 videos nuevos, vertical + horizontal. La usuaria duerme; entregar cuando estén los 4 mp4 + Drive.

## Videos
- **Video 1: brasil-vs-argentina** — "¿Qué pasaría si Brasil le declara la guerra a Argentina?" (guerra hipotética de fútbol: Pelé, Maradona, Messi, Neymar). Guion 449 palabras, narración 142.74 s (verificada con silencedetect, orden correcto). Spec vertical `daily/specs/brasil-vs-argentina.json` (totalFrames 4334, 144.5 s). Stills verificados (globo, Cristo, Pelé, Gol del Siglo, Messi, card-bars). Spec horizontal `daily/specs/brasil-vs-argentina-horizontal.json` (totalFrames 4334).
- **Video 2: apolo-11** — "¿Dónde aterrizó el Apolo 11?" (evento histórico). Guion 449 palabras, narración 144.98 s (verificada, silencios en 12.6, 29.1, 46.5, 63.3, 78.8, 94.9, 110.4, 128.2). Spec vertical `daily/specs/apolo-11.json` (totalFrames 4401, 146.7 s). Stills verificados (globo, huella, Saturno V, despegue, alarma, moonwalk, cierre). Spec horizontal `daily/specs/apolo-11-horizontal.json` (totalFrames 4401). EE. UU. SIN bandera (territorios de ultramar → solo color dorado + anillo en Cabo Cañaveral).

## Clips cortados (verificados visualmente, 10 s c/u)
- apolo: `clip-despegue-corto.mp4` (30–40 s, bola de fuego liftoff), `clip-moonwalk-corto.mp4` (60–70 s, escalerilla/primer paso).
- brasil: `gol-del-siglo-corto.mp4` (5–15 s, corrida + "genio, genio... gooooool"), `messi-copa-corto.mp4` (150–160 s, Messi con el trofeo).

## Pendiente (en orden)
1. ~~Esperar a que termine el render horizontal de Jalisco~~ — TERMINADO 08:36 UTC (1920x1080, h264+AAC, 155.07 s, 73 MB). La agente principal ya lo registró en MEMORY.md y lo subió a Drive.
2. Renders (uno a la vez, ~30 min c/u):
   a. ~~Vertical Brasil~~ — TERMINADO y verificado: `out/brasil-vs-argentina.mp4` (1080x1920, h264+AAC, 144.47 s, 58.6 MB, 4334/4334 fotogramas). 3 fotogramas del mp4 verificados visualmente (meme sorprendido, Gol del Siglo, card-bars).
   b. Horizontal Brasil: TERMINADO y verificado: `out/brasil-vs-argentina-horizontal.mp4` (1920x1080, h264+AAC, 144.47 s, 57.3 MB, 4334/4334 fotogramas). 2 fotogramas del mp4 verificados visualmente (Gol del Siglo, card-bars). Nota: el primer intento murió por el reinicio de VM de las 09:29 UTC; el relanzamiento completó.
   c. Vertical Apolo: TERMINADO y verificado: `out/apolo-11.mp4` (1080x1920, h264+AAC, 146.71 s, 76.6 MB, 4401 fotogramas). 2 fotogramas del mp4 verificados visualmente (despegue, moonwalk).
   d. Horizontal Apolo: TERMINADO y verificado: `out/apolo-11-horizontal.mp4` (1920x1080, h264+AAC, 146.71 s, 66.6 MB, 4401/4401 fotogramas). 2 fotogramas del mp4 verificados visualmente (despegue, moonwalk).
3. Verificar cada mp4 con ffprobe — HECHO (los 4: resoluciones, h264+AAC, duraciones 144.47 s / 146.71 s). Fotogramas del mp4 final verificados visualmente en los 4 (despegue, moonwalk, Gol del Siglo, card-bars).
4. Subir los 4 a Drive "Videos temporales" — HECHO:
   - brasil-vs-argentina.mp4 → 13BiHEWUQA9VO87sOdKSfWPttnIg1nYST
   - brasil-vs-argentina-horizontal.mp4 → 1jjKrJnK5o9QgRr-1lMuXmu1MAqhSR34-
   - apolo-11.mp4 → 1Ex0cG0ehtwoCkKLilbpKhgDUJNat57VS
   - apolo-11-horizontal.mp4 → 1mYnY46qCuc7fhMjqKM9caa6E67ZOeH4n
   (La verificación con `drive files get/list` no devolvió salida — sintaxis del CLI — pero cada subida devolvió su id, nombre y mimeType video/mp4 de la API.)
5. Marcar brasil-vs-argentina y apolo-11 con [x] en `topics-bank.md` — HECHO (líneas 48 y 66).
6. Reportar a la agente principal — HECHO (reporte final).
   c. Vertical Apolo: `python3 daily/make_video.py --slug apolo-11 --spec daily/specs/apolo-11.json`.
   d. Horizontal Apolo: primero stills (`npx remotion still JaliscoHorizontal ...` tras `python3 daily/build_horizontal.py --slug apolo-11`), mirarlos, luego `npx remotion render JaliscoHorizontal out/apolo-11-horizontal.mp4 --codec=h264 --crf=18`.
3. Verificar cada mp4 con ffprobe (1080x1920 o 1920x1080, h264 + AAC, 2-3 min).
4. Subir los 4 a Drive "Videos temporales" (id 15e-H8C52Ovw-QRLRLSmObWy7Wk7LKAiy) con `hatch_gws_cli drive files create --json '{"name":"...","parents":["15e-H8C52Ovw-QRLRLSmObWy7Wk7LKAiy"]}' --upload <ruta>`.
5. Marcar brasil-vs-argentina y apolo-11 con [x] en `~/workspace/mapa-remotion/topics-bank.md`.
6. Reportar a la agente principal: temas, 4 archivos, stills, ids de Drive, problemas.

## Notas / caveats
- **Incidencia 09:29 UTC: la VM se reinició** (uptime 0 min) y mató el render horizontal de Brasil a los ~19 min (SIGTERM, sin mp4). Relanzado desde cero. Los renders NO sobreviven a reinicios; lo ya renderizado (Brasil vertical) sigue intacto en disco. Es el segundo reinicio de la noche (el primero fue ~07:44 UTC).
- Reporte del agente terminador de Brasil (363fe229) recibido 09:29 UTC: confirma narración 142.74 s (silencedetect en los 8 límites), secciones, assets y FUENTES.md. Nota: su estimación de que el gol cae a los 30–35 s del clip era incorrecta — verificado visualmente que la corrida y el gol están en 5–15 s (el corte usado). También señala que no hay foto de Neymar ni del Maracaná: la S6 usa tarjeta + chip (sin foto) y la S8 usa rio/buenos-aires; aceptado, no se re-renderiza.
- FUENTES.md de brasil advierte: las 6 fotos las bajó el agente original (muerto por reinicio de VM) sin registrar la página exacta ni la licencia — verificar antes de publicar. El clip de Messi es de CONMEBOL/Relatos DSports (resumen de la final), cita breve.
- Meme brasil `meme-gol.mp4` es vertical (900x1119): en horizontal se recorta ~79 px abajo (top 40). Cosmetico, aceptado.
- NO tocar: cron `daily-dankev-videos` (pausado), versión vertical de Jalisco ni su render horizontal.
- Agentes hijos: Apolo (6682b839) completado y reportado; Brasil terminador (363fe229) completado (reporte pendiente de entrega por el runtime).
