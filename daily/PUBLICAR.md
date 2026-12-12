# Publicar un video (Dedika + Instagram)

## Horario de publicación — 2 videos al día (usuaria, 2026-12-07)
- **9:00 AM:** el siguiente video pendiente de la cola (`~/workspace/goals/wise-narrator-and-girl-voice-dialogues/hidden_files/publish-queue.json`, en orden, el primero con status "pending"). Cron `publish-9am-backlog`. La cola tiene 7 videos (Jalisco, Brasil, Apolo, Puebla, Lugares, Frida, Che) y se acaba en ~7 días; cuando se vacíe, el cron avisa y no publica nada.
- **Cuando la cola se vacíe (~14 dic): la creación diaria de las 2 AM pasa a 2 videos al día** para mantener el ritmo de 2 publicaciones diarias (usuaria, 2026-12-07, pre-autorizado). La usuaria dirá cuándo volver a 1 al día ("hasta que estemos al día").
- **7:00 PM:** el video nuevo del día (el de la corrida de las 2 AM, según daily-state.json). Cron `publish-7pm-daily`. Si el video del día no está listo, no se publica nada (nunca un video viejo).
- Título: A por defecto, salvo que la usuaria elija otro. Si no hay kit/miniatura preparados, el cron los prepara desde el guion.
- La publicación diaria a las 7 PM es fija desde 2026-12-07 (la usuaria: "quedamos que todos los días a las 7") — ya no se pregunta cada día si se publica.

## Kit
- `~/workspace/your_files/kit-publicar-<slug>/kit-publicar-<slug>.docx`: 3 títulos estilo Dankev, descripción corta + 8 hashtags. Miniatura: `~/workspace/your_files/miniatura-<slug>.jpg` (1920x1080, <2 MB).

## Dedika (Facebook, TikTok, YouTube)
- Preparar: copiar vertical y horizontal a DEDIKA APP / BANCO DE HISTORIAS (id `1MPzzwb54ON0teZoTRfMRqoZTGYx_UgF7`); subir la miniatura a DEDIKA APP / IMAGENES (id `1QbqkQ4wajrPW3gjOCUikWLY4Vf1yXlxN`). Las copias NO piden tarjeta.
- POST A (vertical → facebook + tiktok): `archivo_id` vertical; `facebook: {descripcion}`; `tiktok: {descripcion, portada_segundo: 2}`.
- POST B (horizontal → youtube): `archivo_id` horizontal; `youtube: {titulo, descripcion, tags (hashtags sin #), miniatura_id}`.
- **OJO timeout:** el POST puede dar timeout del lado del cliente pero SÍ haberse procesado. Verificar SIEMPRE con GET publicaciones antes de reintentar (un reintento duplica).
- Verificar: GET publicaciones + estado por red (Facebook URL, YouTube URL, TikTok PUBLISH_COMPLETE + video_id).
- Miniatura YouTube: el canal no tiene permitidas las miniaturas personalizadas (verificar en YouTube Studio) — se rechaza y el video sale igual; la usuaria lo acepta por lo pronto.

## Después de publicar — REGLA 2026-12-06: copiar + papelera (NO mover) — VERIFICADO 2026-12-07
- El MOVE (`files update` con addParents/removeParents) pedía tarjeta de aprobación cada vez. Nuevo flujo: COPIAR los videos a DEDIKA APP / YA PUBLICADOS (id `1_oa18iAE2cEPblTfPotplaxuNlm7ZetQ`) y la miniatura a YA PUBLICADOS / MINIATURAS (id `1UQL3IdNkPwYvsrE8TNF-OjXWXEFzJURj`); luego mandar a la PAPELERA (`trashed: true`) las copias de BANCO DE HISTORIAS / IMAGENES. **Verificado con Messi (2026-12-07): copias y papelera NO pidieron tarjeta.**

## Instagram — DEFINITIVAMENTE FUERA (usuaria, 2026-12-06)
- No publicar en Instagram ni intentarlo. La publicación es solo las 3 de Dedika.
- Referencia (por si algún día lo pide de nuevo): la subida directa (rupload) SOLO pasa archivos pequeños (~7 MB); 20/50/127 MB dan ProcessingFailedError. La ruta video_url con enlace público SÍ funcionó una vez (Muro: https://www.instagram.com/reel/DgoYeB4hSue/; re-encode 1080p CRF 22, ~50 MB; `ig_reel.py publish-url <url> <caption.txt>`). La ruta GitHub (rama temporal + raw.githubusercontent.com) se intentó con Gran Muralla y se canceló por orden de la usuaria antes de probar el publish — NO probada. La cuenta anonymous_jrz ES profesional.
