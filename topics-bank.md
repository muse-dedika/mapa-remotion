# Banco de temas — videos diarios estilo Dankev

Archivo editable: la usuaria puede tachar, quitar y agregar temas.
El cron diario toma UN tema por día, EN ORDEN, y marca con `[x]`
los que ya se hicieron. SIN GUERRAS (usuaria, 2026-12-03): saltar
[guerra-estados] y [que-pasaria-si] de declaración de guerra hasta
que ella diga lo contrario. No reordenar los pendientes sin avisarle
a la usuaria.

Formato de cada tema: `- [ ] slug — título [tipo] [corto|largo]`.
Los datos entre paréntesis son ORIENTATIVOS: el agente del cron DEBE
verificarlos con búsqueda web antes de escribir el guion. Nunca inventar.

## Cortos (20-50 s)

- [x] jalisco-vs-nl — Guerra de estados: Jalisco vs Nuevo León [guerra-estados] [corto]
  VIDEO DE PRUEBA DEL PIPELINE (2026-11-30, no subido a Drive):
  jalisco-vs-nl.mp4 (47.0 s, 1080x1920, h264+AAC, 25 MB) en
  ~/workspace/mapa-remotion/out/. Datos verificados: Jalisco 8,348,151 hab.
  y 78,588 km², PIB 7.5% (INEGI PIBE 2023); NL 5,784,442 hab. y 64,156 km²,
  PIB 7.9% (INEGI PIBE 2023).
- [ ] edomex-vs-cdmx — Guerra de estados: Estado de México vs CDMX [guerra-estados] [corto]
  Ángulo: el estado más poblado del país contra la capital. Verificar:
  Edomex ~16.99 M hab. (el más poblado), 22,351 km²; CDMX 9.2 M hab.,
  1,495 km²; PIB Edomex ~8.7%, CDMX ~14.8%.
- [ ] frida-nacio — ¿Dónde nació Frida Kahlo? [nacio] [corto]
  Ángulo: Coyoacán, Ciudad de México, 1907 (ella decía 1910). La Casa Azul.
  Verificar fecha y lugar exactos.
- [ ] che-nacio — ¿Dónde nació el Che Guevara? [nacio] [corto]
  Ángulo: Rosario, Argentina, 1928. De Rosario al mundo. Verificar fecha.
- [ ] messi-espana — ¿A qué edad llegó Messi a España? [edad] [corto]
  Ángulo: llegó con 13 años al Barcelona en 2000, con su familia.
  Verificar edad y año.
- [ ] shakira-nacio — ¿Dónde nació Shakira? [nacio] [corto]
  Ángulo: Barranquilla, Colombia, 1977. De la costa caribeña al mundo.
  Verificar fecha.
- [ ] muro-berlin — ¿Dónde cayó el Muro de Berlín? [evento] [corto]
  Ángulo: Berlín, Alemania, 9 de noviembre de 1989. 28 años separando
  la ciudad. Verificar datos del muro (155 km, 1961-1989).
- [ ] mexico-vs-guatemala — ¿Qué pasaría si México le declara la guerra a Guatemala? [que-pasaria-si] [corto]
  Ángulo: vecinos, mismo idioma, historia compartida; comparar territorio,
  gente y dinero en clave de broma, no de guerra real. Verificar:
  Guatemala ~17.6 M hab., 108,889 km²; México 126 M hab., 1,964,375 km².
- [ ] einstein-eeuu — ¿A qué edad se fue Einstein a Estados Unidos? [edad] [corto]
  Ángulo: 54 años, en 1933, huyendo del nazismo; se quedó en Princeton.
  Verificar edad y año.

## Largos (60-90 s)

- [x] brasil-vs-argentina — ¿Qué pasaría si Brasil le declara la guerra a Argentina? [que-pasaria-si] [largo]
  Ángulo: el clásico sudamericano llevado al mapa: territorio, gente,
  dinero y fútbol (5 mundiales contra 3). Verificar: Brasil ~216 M hab.,
  8.5 M km²; Argentina ~46 M hab., 2.78 M km²; PIB de ambos.
- [ ] japon-vs-corea — ¿Qué pasaría si Japón le declara la guerra a Corea del Sur? [que-pasaria-si] [largo]
  Ángulo: dos potencias vecinas separadas por el mar; tecnología contra
  tecnología. Verificar: Japón ~124 M hab., 377,975 km²; Corea del Sur
  ~51.7 M hab., 100,210 km²; PIB de ambos.
- [ ] eeuu-vs-china — ¿Qué pasaría si Estados Unidos le declara la guerra a China? [que-pasaria-si] [largo]
  Ángulo: las dos economías más grandes del planeta frente a frente.
  Verificar: EEUU ~334 M hab., 9.83 M km²; China ~1,411 M hab., 9.6 M km²;
  PIB de ambos (nominal y PPA).
- [x] batalla-puebla — ¿Dónde pasó la batalla de Puebla? [evento] [largo]
  Ángulo: 5 de mayo de 1862, los fuertes de Loreto y Guadalupe, el ejército
  mexicano contra el francés. Verificar fecha, lugar y generales.
- [ ] cristiano-nacio — ¿Dónde nació Cristiano Ronaldo? [nacio] [largo]
  Ángulo: Funchal, Madeira, Portugal, 1985. De una isla pequeña al mundo.
  Verificar fecha y lugar.
- [x] apolo-11 — ¿Dónde aterrizó el Apolo 11? [evento] [largo]
  Ángulo: Mar de la Tranquilidad, Luna, 20 de julio de 1969. Armstrong
  y Aldrin. Verificar fecha y datos de la misión.
- [ ] marie-curie-nacio — ¿Dónde nació Marie Curie? [nacio] [largo]
  Ángulo: Varsovia, Polonia, 1867. Dos premios Nobel, dos ciencias.
  Verificar fecha y lugar.
- [ ] salma-hollywood — ¿A qué edad se fue Salma Hayek a Hollywood? [edad] [largo]
  Ángulo: 25 años, en 1991, de Coatzacoalcos a Los Ángeles sin hablar
  inglés. Verificar edad y año.
- [ ] espana-vs-francia — ¿Qué pasaría si España le declara la guerra a Francia? [que-pasaria-si] [largo]
  Ángulo: vecinos con siglos de historia; comparar territorio, gente y
  dinero. OJO: Francia en world-atlas incluye la Guayana Francesa, así
  que el spec debe usar zoom 2.5 y centro [2.5, 46.5] para Francia.
  Verificar: España ~48.3 M hab., 505,990 km²; Francia ~68.4 M hab.,
  551,695 km² (metropolitana).
