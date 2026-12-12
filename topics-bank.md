# Banco de temas — videos diarios estilo Dankev

Archivo editable: la usuaria puede tachar, quitar y agregar temas.
El cron diario toma UN tema por día, EN ORDEN, y marca con `[x]`
los que ya se hicieron. SIN GUERRAS (usuaria, 2026-12-03): saltar
[guerra-estados] y [que-pasaria-si] de declaración de guerra hasta
que ella diga lo contrario. No reordenar los pendientes sin avisarle
a la usuaria.

ROTACIÓN (usuaria, 2026-12-05): NO repetir el mismo tipo de tema dos
días seguidos. Frida + Che fueron 2 personajes seguidos y no se repite:
las biografías/personajes van ESPACIADAS con otros estilos (lugares,
eventos, inventos, animales, comida, misterios). El banco tiene ~100
temas pendientes cubriendo los 20 estilos (datos históricos, qué pasaría
si no bélico, biografías, duelos sin guerra, curiosidades, récords,
misterios, inventos, comida, lugares, animales, espacio, deportes,
música, cine, dinero, ciencia, idiomas, cuerpo). El orden de esta lista
YA es la rotación: el cron toma el primer tema sin [x] que no sea guerra.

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
- [x] frida-nacio — ¿Dónde nació Frida Kahlo? [nacio] [corto]
  VIDEO 2026-12-04: frida-nacio.mp4 (147.7 s, 1080x1920) y horizontal (1920x1080), en Drive Vertical/Horizontal. Guion de ChatGPT (conv. continuación, 482 palabras), narración Dankev por secciones 146.00 s. Render 2K cancelado por 2 reinicios de la VM; vertical y horizontal a 1080.
  Ángulo: Coyoacán, Ciudad de México, 1907 (ella decía 1910). La Casa Azul.
  Verificar fecha y lugar exactos.
- [x] che-nacio — ¿Dónde nació el Che Guevara? [nacio] [corto]
  VIDEO 2026-12-04: che-nacio.mp4 (153.1 s, 1440x2560 2K) y horizontal (2560x1440 2K), en Drive Vertical/Horizontal. Guion de ChatGPT (conv. continuación, 432 palabras), narración Dankev por secciones 151.35 s. 21 clips reales (8.3/min), 3 fotos, 5 memes, 4 poses temáticas nuevas. Render GitHub 2K: vertical run 47469424457, horizontal run 47473936688. V2 madrugada 2026-12-05 con 10 momentos del Che.
  Ángulo: Rosario, Argentina, 1928. De Rosario al mundo. Verificar fecha.
- [x] muro-berlin — ¿Dónde cayó el Muro de Berlín? [evento] [corto]
  VIDEO 2026-12-05: muro-berlin.mp4 (137.0 s, 1440x2560 2K) y horizontal (2560x1440 2K), en Drive Vertical/Horizontal. Guion de ChatGPT (conv. continuación, 409 palabras), narración Dankev por secciones 135.24 s. 21 clips reales, 5 fotos, 5 memes, 4 poses temáticas nuevas. Render GitHub 2K: vertical run 47508996667, horizontal run 47515021327.
  Ángulo: Berlín, Alemania, 9 de noviembre de 1989. 28 años separando
  la ciudad. Verificar datos del muro (155 km, 1961-1989).
- [x] gran-muralla — ¿Dónde está la Gran Muralla China? [lugar] [corto]
  VIDEO 2026-12-06: gran-muralla.mp4 (121.2 s, 1440x2560 2K) y horizontal (2560x1440 2K), en Drive Vertical/Horizontal. Guion de ChatGPT (conv. continuación, 392 palabras), narración Dankev por secciones 119.48 s. 15 clips reales, 4 fotos, 5 memes, 4 poses temáticas nuevas. Render GitHub 2K: vertical run 47639898919 (2h07m), horizontal run 47651822890 (1h19m) — los runners fueron lentos hoy y la VM se reinició 2 veces (se recuperaron los dos watch con reintento). China SIN bandera (las estrellas se recortan por la geometría: solo color dorado, como Apolo/EE. UU.).
  Ángulo: China, 21,196 km, la estructura más larga jamás construida.
  Verificar longitud y datos.
- [x] messi-espana — ¿A qué edad llegó Messi a España? [edad] [corto]
  VIDEO 2026-12-07: messi-espana.mp4 (139.6 s, 1440x2560 2K) y horizontal (2560x1440 2K), en Drive Vertical/Horizontal. Guion preparado 2026-12-05 (441 palabras, archivo local; no se pidió a ChatGPT), narración Dankev por secciones 137.85 s. 19 clips reales, 4 fotos, 4 memes, 4 poses temáticas nuevas. Render GitHub 2K: vertical run 47790638935 (58m), horizontal run 47800902884 (1h03m). Push inicial rechazado por raws >100 MB en tmp/ (se excluyó tmp/ del render y se arregló github_render.sh, commit 9fc554b).
  Ángulo: llegó con 13 años al Barcelona en 2000, con su familia.
  Verificar edad y año.
- [x] titanic — ¿Dónde se hundió el Titanic? [evento] [corto]
  Ángulo: Atlántico Norte, 15 de abril de 1912, a unos 3,800 m de
  profundidad. Verificar fecha y lugar.
- [x] que-pasaria-sin-luna — ¿Qué pasaría si la Luna desapareciera? [que-pasaria-si] [corto]
  Ángulo: mareas, el eje de la Tierra, las noches. Verificar datos.
- [x] shakira-nacio — ¿Dónde nació Shakira? [nacio] [corto]
  Ángulo: Barranquilla, Colombia, 1977. De la costa caribeña al mundo.
  Verificar fecha.
- [x] ajolote — ¿Dónde vive el ajolote? [animal] [corto]
  VIDEO 2026-12-11: ajolote.mp4 (164.7 s, 1440x2560 2K) y horizontal (2560x1440 2K), en Drive Vertical/Horizontal. Guion de ChatGPT (conv. continuación, 479 palabras), narración Dankev por secciones 163.01 s. 20 clips reales usados, 4 fotos, 5 memes, 4 poses temáticas nuevas. Render GitHub 2K: vertical run 48754513184, horizontal run 48771144454 (watch cortado por red/reinicio de VM; recuperados).
  Ángulo: Xochimilco, México, el anfibio que regenera su cuerpo, en
  peligro de extinción. Verificar datos.
- [ ] imprenta — ¿Dónde se inventó la imprenta moderna? [invento] [corto]
  Ángulo: Mainz, Alemania, Gutenberg hacia 1440. Verificar fecha y lugar.
- [ ] cafe — ¿De dónde viene el café? [comida] [corto]
  Ángulo: Etiopía, la leyenda de Kaldi y las cabras. Verificar origen.
- [ ] einstein-eeuu — ¿A qué edad se fue Einstein a Estados Unidos? [edad] [corto]
  Ángulo: 54 años, en 1933, huyendo del nazismo; se quedó en Princeton.
  Verificar edad y año.
- [ ] everest — ¿Dónde está el monte Everest? [lugar] [corto]
  Ángulo: Nepal/China, 8,849 m, el techo del mundo. Verificar altura.
- [ ] area-51 — ¿Qué es el Área 51? [misterio] [corto]
  Ángulo: desierto de Nevada, EEUU, base secreta y ovnis. Verificar datos.
- [ ] cristiano-nacio — ¿Dónde nació Cristiano Ronaldo? [nacio] [corto]
  Ángulo: Funchal, Madeira, Portugal, 1985. De una isla pequeña al mundo.
  Verificar fecha y lugar.
- [ ] piramides-guiza — ¿Dónde están las pirámides de Guiza? [lugar] [corto]
  Ángulo: Egipto, hacia 2560 a.C., la Gran Pirámide. Verificar fechas.
- [ ] primer-vuelo — ¿Dónde fue el primer vuelo en avión? [invento] [corto]
  Ángulo: Kitty Hawk, EEUU, 17 de diciembre de 1903, los hermanos Wright.
  Verificar fecha.
- [ ] torre-eiffel — ¿Dónde está la Torre Eiffel? [lugar] [corto]
  Ángulo: París, 1889, 330 m, construida para la Exposición Universal.
  Verificar datos.
- [ ] marie-curie-nacio — ¿Dónde nació Marie Curie? [nacio] [corto]
  Ángulo: Varsovia, Polonia, 1867. Dos premios Nobel, dos ciencias.
  Verificar fecha y lugar.
- [ ] chocolate — ¿De dónde viene el chocolate? [comida] [corto]
  Ángulo: Mesoamérica, el cacao. Verificar origen.
- [ ] stonehenge — ¿Dónde está Stonehenge y para qué era? [misterio] [corto]
  Ángulo: Inglaterra, hacia 2500 a.C. Verificar datos.
- [ ] salma-hollywood — ¿A qué edad se fue Salma Hayek a Hollywood? [edad] [corto]
  Ángulo: 25 años, en 1991, de Coatzacoalcos a Los Ángeles sin hablar
  inglés. Verificar edad y año.
- [ ] gran-canon — ¿Dónde está el Gran Cañón? [lugar] [corto]
  Ángulo: Arizona, EEUU, 446 km de largo. Verificar datos.
- [ ] ballena-azul — ¿Dónde vive la ballena azul? [animal] [corto]
  Ángulo: océanos, hasta 30 m, el animal más grande que existe.
  Verificar datos.
- [ ] telefono — ¿Dónde se inventó el teléfono? [invento] [corto]
  Ángulo: Bell, 1876. Verificar fecha.
- [ ] beethoven-nacio — ¿Dónde nació Beethoven? [nacio] [corto]
  Ángulo: Bonn, Alemania, 1770; se quedó sordo y siguió componiendo.
  Verificar fecha.
- [ ] auroras — ¿Dónde se ven las auroras boreales? [lugar] [corto]
  Ángulo: Noruega, Islandia, el cielo verde. Verificar datos.
- [ ] por-que-cielo-azul — ¿Por qué el cielo es azul? [ciencia] [corto]
  Ángulo: dispersión de Rayleigh. Verificar la explicación.
- [ ] cataratas-iguazu — ¿Dónde están las cataratas del Iguazú? [lugar] [corto]
  Ángulo: Argentina/Brasil, 275 saltos. Verificar datos.
- [ ] van-gogh-nacio — ¿Dónde nació Van Gogh? [nacio] [corto]
  Ángulo: Zundert, Países Bajos, 1853. Verificar fecha.
- [ ] primer-billete — ¿Dónde se inventó el billete? [dinero] [corto]
  Ángulo: China, siglo VII. Verificar fecha.
- [ ] triangulo-bermudas — ¿Dónde está el Triángulo de las Bermudas? [misterio] [corto]
  Ángulo: Atlántico, entre Florida, Bermudas y Puerto Rico. Verificar datos.
- [ ] pizza — ¿Dónde se inventó la pizza? [comida] [corto]
  Ángulo: Nápoles, Italia. Verificar origen.
- [ ] cleopatra-nacio — ¿Dónde nació Cleopatra? [nacio] [corto]
  Ángulo: Alejandría, Egipto, 69 a.C. Verificar fecha.
- [ ] machu-picchu — ¿Dónde está Machu Picchu? [lugar] [corto]
  Ángulo: Perú, 2,430 m, ciudad inca. Verificar datos.
- [ ] internet-nacio — ¿Dónde nació el internet? [invento] [corto]
  Ángulo: ARPANET, 1969. Verificar fecha.
- [ ] santorini — ¿Dónde está Santorini? [lugar] [corto]
  Ángulo: Grecia, isla volcánica en el Egeo. Verificar datos.
- [ ] newton-nacio — ¿Dónde nació Newton? [nacio] [corto]
  Ángulo: Woolsthorpe, Inglaterra, 1643. Verificar fecha.
- [ ] tiburon-blanco — ¿Dónde vive el tiburón blanco? [animal] [corto]
  Ángulo: océanos, hasta 6 m. Verificar datos.
- [ ] rueda — ¿Dónde se inventó la rueda? [invento] [corto]
  Ángulo: Mesopotamia, hacia 3500 a.C. Verificar fecha.
- [ ] mariachi — ¿De dónde viene el mariachi? [musica] [corto]
  Ángulo: Jalisco, México. Verificar origen.
- [ ] mandela-nacio — ¿Dónde nació Mandela? [nacio] [corto]
  Ángulo: Mvezo, Sudáfrica, 1918. Verificar fecha.
- [ ] lineas-nazca — ¿Dónde están las líneas de Nazca? [misterio] [corto]
  Ángulo: Perú, geoglifos gigantes. Verificar datos.
- [ ] tacos — ¿Dónde nacieron los tacos? [comida] [corto]
  Ángulo: México. Verificar origen.
- [ ] guepardo — ¿Dónde vive el animal más rápido? [animal] [corto]
  Ángulo: África, el guepardo corre a ~100 km/h. Verificar datos.
- [ ] leonardo-nacio — ¿Dónde nació Leonardo da Vinci? [nacio] [corto]
  Ángulo: Vinci, Italia, 1452. Verificar fecha.
- [ ] estacion-espacial — ¿Dónde está la Estación Espacial Internacional? [espacio] [corto]
  Ángulo: en órbita, a 400 km, a 28,000 km/h. Verificar datos.
- [ ] hollywood-nacio — ¿Dónde nació Hollywood? [cine] [corto]
  Ángulo: Los Ángeles, EEUU. Verificar origen.
- [ ] por-que-gatos-ronronean — ¿Por qué ronronean los gatos? [curiosidad] [corto]
  Ángulo: 25-150 vibraciones por segundo. Verificar datos.
- [ ] mozart-nacio — ¿Dónde nació Mozart? [nacio] [corto]
  Ángulo: Salzburgo, Austria, 1756. Verificar fecha.
- [ ] edificio-mas-alto — ¿Dónde está el edificio más alto? [record] [corto]
  Ángulo: Burj Khalifa, Dubái, 828 m. Verificar altura.
- [ ] rock-nacio — ¿Dónde nació el rock and roll? [musica] [corto]
  Ángulo: EEUU, años 50. Verificar origen.
- [ ] mexico-vs-guatemala — ¿Qué pasaría si México le declara la guerra a Guatemala? [que-pasaria-si] [corto]
  Ángulo: vecinos, mismo idioma, historia compartida; comparar territorio,
  gente y dinero en clave de broma, no de guerra real. Verificar:
  Guatemala ~17.6 M hab., 108,889 km²; México 126 M hab., 1,964,375 km².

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
- [ ] papel — ¿Dónde se inventó el papel? [invento] [largo]
  Ángulo: China, Cai Lun, año 105. Verificar fecha.
- [ ] shakespeare-nacio — ¿Dónde nació Shakespeare? [nacio] [largo]
  Ángulo: Stratford, Inglaterra, 1564. Verificar fecha.
- [ ] primera-mujer-espacio — ¿Quién fue la primera mujer en el espacio? [espacio] [largo]
  Ángulo: Valentina Tereshkova, 1963. Verificar fecha.
- [ ] que-pasaria-sin-abejas — ¿Qué pasaría si desaparecieran las abejas? [que-pasaria-si] [largo]
  Ángulo: polinización y comida. Verificar datos.
- [ ] panda — ¿Dónde vive el panda gigante? [animal] [largo]
  Ángulo: China, come bambú. Verificar datos.
- [ ] darwin-nacio — ¿Dónde nació Darwin? [nacio] [largo]
  Ángulo: Shrewsbury, Inglaterra, 1809, la evolución. Verificar fecha.
- [ ] descubrimiento-america — ¿Dónde llegó Colón en 1492? [historia] [largo]
  Ángulo: San Salvador, Bahamas, 12 de octubre de 1492. Verificar fecha y lugar.
- [ ] primer-pelicula — ¿Cuál fue la primera película? [cine] [largo]
  Ángulo: hermanos Lumière, París, 1895. Verificar fecha.
- [ ] vino — ¿Dónde se inventó el vino? [comida] [largo]
  Ángulo: Georgia, hacia 6000 a.C. Verificar fecha.
- [ ] revolucion-francesa — ¿Dónde empezó la Revolución francesa? [historia] [largo]
  Ángulo: París, 1789, la Bastilla. Verificar fecha.
- [ ] corazon — ¿Cuánto late el corazón en un día? [cuerpo] [largo]
  Ángulo: unas 100,000 veces al día. Verificar datos.
- [ ] sushi — ¿De dónde viene el sushi? [comida] [largo]
  Ángulo: Japón. Verificar origen.
- [ ] agujero-negro — ¿Dónde está el agujero negro más cercano? [espacio] [largo]
  Ángulo: Gaia BH1, a 1,560 años luz. Verificar datos.
- [ ] grito-dolores — ¿Dónde se dio el Grito de Dolores? [historia] [largo]
  Ángulo: Dolores, Hidalgo, 16 de septiembre de 1810. Verificar fecha.
- [ ] cerebro — ¿Cuánto pesa el cerebro? [cuerpo] [largo]
  Ángulo: unos 1.4 kg. Verificar datos.
- [ ] espanol-origen — ¿De dónde viene el español? [idioma] [largo]
  Ángulo: Castilla, del latín vulgar. Verificar origen.
- [ ] persona-mas-alta — ¿Quién fue la persona más alta? [record] [largo]
  Ángulo: Robert Wadlow, 2.72 m. Verificar datos.
- [ ] nahuatl — ¿Qué palabras vienen del náhuatl? [idioma] [largo]
  Ángulo: chocolate, tomate, aguacate. Verificar origen.
- [ ] huesos — ¿Cuántos huesos tiene el cuerpo? [cuerpo] [largo]
  Ángulo: 206 en un adulto. Verificar datos.
- [ ] olimpiadas-origen — ¿Dónde nacieron las Olimpiadas? [deporte] [largo]
  Ángulo: Olimpia, Grecia, 776 a.C. Verificar fecha.
- [ ] adn — ¿Dónde se descubrió el ADN? [ciencia] [largo]
  Ángulo: 1953, Watson, Crick, Wilkins y Franklin. Verificar fecha.
- [ ] mundial-primer — ¿Dónde fue el primer Mundial? [deporte] [largo]
  Ángulo: Uruguay, 1930. Verificar fecha.
- [ ] vacunas — ¿Dónde se inventó la primera vacuna? [ciencia] [largo]
  Ángulo: Jenner, 1796. Verificar fecha.
- [ ] maraton-origen — ¿De dónde viene el maratón? [deporte] [largo]
  Ángulo: Grecia, 490 a.C. Verificar datos.
- [ ] duelo-messi-cristiano — ¿Quién es mejor, Messi o Cristiano? [duelo] [largo]
  Ángulo: duelo sin guerra, goles y títulos. Verificar datos.
- [ ] estornudo — ¿A qué velocidad sale un estornudo? [cuerpo] [largo]
  Ángulo: unos 160 km/h. Verificar datos.
- [ ] duelo-coca-pepsi — Coca-Cola vs Pepsi, ¿cuál gana? [duelo] [largo]
  Ángulo: duelo sin guerra, historia y ventas. Verificar datos.
- [ ] por-que-luna-cambia — ¿Por qué cambia la Luna? [curiosidad] [largo]
  Ángulo: las fases de la Luna. Verificar la explicación.
- [ ] duelo-perros-gatos — ¿Perros o gatos? [duelo] [largo]
  Ángulo: duelo sin guerra. Verificar datos.
- [ ] que-pasaria-sin-internet — ¿Qué pasaría si se apagara el internet? [que-pasaria-si] [largo]
  Ángulo: un día sin internet. Verificar datos.
- [ ] pulpos-3-corazones — ¿Por qué el pulpo tiene 3 corazones? [curiosidad] [largo]
  Ángulo: el pulpo. Verificar datos.
- [ ] telescopio-webb — ¿Dónde está el telescopio James Webb? [espacio] [largo]
  Ángulo: punto L2, a 1.5 millones de km. Verificar datos.
- [ ] opera — ¿Dónde nació la ópera? [musica] [largo]
  Ángulo: Italia, hacia 1600. Verificar fecha.
- [ ] caida-roma — ¿Dónde cayó el Imperio romano? [historia] [largo]
  Ángulo: Roma, año 476. Verificar fecha.
- [ ] rio-mas-largo — ¿Cuál es el río más largo del mundo? [record] [largo]
  Ángulo: Nilo contra Amazonas. Verificar datos.
- [ ] disney-nacio — ¿Dónde nació Walt Disney? [cine] [largo]
  Ángulo: Chicago, 1901. Verificar fecha.
- [ ] dolar — ¿Por qué el dólar es la moneda mundial? [dinero] [largo]
  Ángulo: el dólar. Verificar datos.
- [ ] colibri — ¿Dónde vive el colibrí más pequeño? [animal] [largo]
  Ángulo: Cuba, el zunzuncito. Verificar datos.
- [ ] studio-ghibli — ¿Dónde está el Studio Ghibli? [cine] [largo]
  Ángulo: Japón, Miyazaki. Verificar datos.
- [ ] maraton-record — ¿Cuál es el récord del maratón? [deporte] [largo]
  Ángulo: Kipchoge, 1:59:40 (no oficial). Verificar datos.
- [ ] gravedad — ¿Qué es la gravedad? [ciencia] [largo]
  Ángulo: Newton y Einstein. Verificar la explicación.
- [ ] pinguinos — ¿Dónde viven los pingüinos? [animal] [largo]
  Ángulo: Antártida. Verificar datos.
- [ ] evolucion — ¿Qué es la evolución? [ciencia] [largo]
  Ángulo: Darwin. Verificar la explicación.
- [ ] michael-jackson-nacio — ¿Dónde nació Michael Jackson? [nacio] [largo]
  Ángulo: Gary, Indiana, 1958. Verificar fecha.
- [ ] hamburguesa — ¿Dónde se inventó la hamburguesa? [comida] [largo]
  Ángulo: EEUU/Alemania, hay debate. Verificar origen.
- [ ] electricidad — ¿Quién inventó la electricidad? [ciencia] [largo]
  Ángulo: Franklin, Edison, Tesla (no se inventa, se descubre). Verificar datos.
- [ ] ingles-palabras — ¿Por qué el inglés tiene tantas palabras? [idioma] [largo]
  Ángulo: el inglés. Verificar datos.
- [ ] perseverance-marte — ¿Dónde aterrizó el Perseverance? [espacio] [largo]
  Ángulo: Marte, cráter Jezero, 2021. Verificar fecha.
- [ ] super-bowl — ¿Dónde se juega el Super Bowl? [deporte] [largo]
  Ángulo: EEUU, el evento más visto. Verificar datos.
- [ ] gran-barrera-coral — ¿Dónde está la Gran Barrera de Coral? [lugar] [largo]
  Ángulo: Australia, 2,300 km. Verificar datos.
- [ ] espana-vs-francia — ¿Qué pasaría si España le declara la guerra a Francia? [que-pasaria-si] [largo]
  Ángulo: vecinos con siglos de historia; comparar territorio, gente y
  dinero. OJO: Francia en world-atlas incluye la Guayana Francesa, así
  que el spec debe usar zoom 2.5 y centro [2.5, 46.5] para Francia.
  Verificar: España ~48.3 M hab., 505,990 km²; Francia ~68.4 M hab.,
  551,695 km² (metropolitana).
