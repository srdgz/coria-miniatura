# 04 · Estilo

Documentos relacionados: [00 · Decisiones](00-decisiones.md) · [01 · Alcance](01-alcance.md) · [02 · Plano y datos](02-plano-y-datos.md) · [03 · Arquitectura](03-arquitectura.md) · [05 · Tests](05-tests.md) · [06 · Fases](06-fases.md)

## Qué tomamos de la referencia

- Vista de **maqueta sobre una base**, en diagonal, con cámara en perspectiva suave (campo de visión estrecho, casi isométrico).
- Formas sencillas, colores planos y suaves, y sombras limpias.
- Interfaz editorial: título con serifa en cursiva, textos con una sans sobria y datos en monoespaciada.
- Marcadores de lugar con número dentro de un círculo y un rótulo pequeño.

## Qué cambiamos en todas las opciones

- **Materiales de Coria**: cal, granito, pizarra, teja árabe y la piedra dorada de la Catedral.
- **Plano real**: calles torcidas, la muralla como contorno y el desnivel hacia el río, en lugar de una cuadrícula.
- **Cigüeñas** como detalle propio de la ciudad.
- **Tipografías distintas** de las de la referencia y alojadas en el propio sitio.

## Opciones

El 10/12/2026 se eligió la **D · Plano antiguo**. Las demás se dejan como registro de lo que se valoró. Los colores son un punto de partida y se ajustan en la Fase 2 sobre la maqueta real.

### A · Maqueta de papel

La más cercana a la referencia. Parece una maqueta de cartulina: todo muy claro, con contornos finos de tinta y el color reservado para los tejados y los lugares destacados.

| Uso        | Color     |
| ---------- | --------- |
| Base       | `#F2EDE3` |
| Fachadas   | `#FBF8F2` |
| Tejados    | `#D9A487` |
| Contornos  | `#3B3631` |
| Vegetación | `#A9BC8E` |
| Agua       | `#9CC3CF` |
| Acento     | `#C4553A` |

- Tipografías: **Fraunces** en cursiva para títulos, **Inter Tight** para textos y **IBM Plex Mono** para datos.
- Técnica: contornos con `Edges` de drei sobre los lugares y sombreado de dos tonos.
- Coste de rendimiento: medio, por los contornos.

### B · Piedra y cal

La más extremeña. Casas encaladas, granito gris, tejas rojizas y encinas, con la luz cálida de media tarde. Sin contornos: el volumen lo dan la luz y una oclusión ambiental suave que le da aspecto de maqueta.

| Uso     | Color     |
| ------- | --------- |
| Base    | `#E6D9C2` |
| Cal     | `#F7F3EA` |
| Granito | `#A9A39A` |
| Teja    | `#B8613E` |
| Encina  | `#5E6B3A` |
| Agua    | `#7FA9B3` |
| Acento  | `#8E3B2E` |

- Tipografías: **Cormorant Garamond** para títulos, **Manrope** para textos y **JetBrains Mono** para datos.
- Técnica: `MeshStandardMaterial` con colores de vértice y oclusión ambiental N8AO como postprocesado.
- Coste de rendimiento: medio-alto en móvil por el postprocesado (se desactiva solo si no llega).

### C · Atardecer en la dehesa

Más emocional. Toda la maqueta vive en una hora dorada permanente, con sombras violetas, cielo degradado y farolas que se encienden pronto. La interfaz es oscura y cálida.

| Uso        | Color     |
| ---------- | --------- |
| Cielo alto | `#C07AA8` |
| Cielo bajo | `#F6C28B` |
| Piedra     | `#E8C99A` |
| Teja       | `#C76B4A` |
| Sombras    | `#5B4B7A` |
| Agua       | `#6E8FB8` |
| Acento     | `#F2A541` |

- Tipografías: **DM Serif Display** para títulos y **DM Sans** para textos y datos.
- Técnica: luz hemisférica de dos colores, sombras teñidas y niebla de color.
- Coste de rendimiento: bajo.
- Pega: el modo Día pierde parte de su gracia, porque el estilo depende de la luz baja.

### D · Plano antiguo

Como un plano de cartógrafo del siglo XVIII que ha cobrado volumen: papel envejecido, tinta sepia, sombras con rayado y aguadas de acuarela en el río y los huertos.

| Uso          | Color     |
| ------------ | --------- |
| Papel        | `#EFE3C8` |
| Tinta        | `#5A4632` |
| Fachadas     | `#F4EBD6` |
| Tejados      | `#B98B6A` |
| Aguada verde | `#9DAF86` |
| Aguada río   | `#8FB3B0` |
| Acento       | `#A23E2B` |

- Tipografías: **IM Fell English** para títulos y **EB Garamond** para textos.
- Técnica: shader propio de rayado en las sombras y textura de papel en la base.
- Coste de rendimiento: alto de programar (shader propio) y medio al ejecutar.
- Pega: es la más original, pero también la que más trabajo lleva y la que más se aleja de la referencia.

## Estilo elegido: D · Plano antiguo

### La idea

Un plano de Coria dibujado a mano por un cartógrafo del siglo XVIII, del que se levanta la ciudad en volumen. Todo lo que se ve en la maqueta tiene que poder explicarse como **papel, tinta o acuarela**. Nada brilla, nada refleja y no hay degradados digitales.

Con el rediseño, la maqueta es un **disco** recortado del plano y apoyado sobre un fondo casi blanco, y la interfaz pasa a ser la de la referencia: pastillas, etiquetas en mayúsculas espaciadas y tarjetas redondeadas, que dejan todo el protagonismo a la maqueta.

### Paleta

| Uso                       | Color     | Notas                                  |
| ------------------------- | --------- | -------------------------------------- |
| Papel                     | `#EFE3C8` | Base de la maqueta                     |
| Tinta                     | `#5A4632` | Contornos, rayado y textos             |
| Fachadas                  | `#F4EBD6` |                                        |
| Tejados                   | `#B98B6A` | Tono de referencia de la teja          |
| Aguada de tejado          | `#CDA07A` | El que se pinta: el anterior pesaba    |
| Piedra (muralla y torres) | `#D8C6A0` |                                        |
| Aguada verde              | `#9DAF86` | Huertos, césped y árboles              |
| Aguada de río             | `#8FB3B0` |                                        |
| Rúbrica                   | `#A23E2B` | Marcadores, números y el lugar abierto |

### Paleta de la interfaz

La interfaz tiene dos juegos de colores, uno de día y otro de noche, que se cambian con variables CSS. Todos los pares de texto pasan 4,5 : 1 y los de elementos gráficos 3 : 1; lo comprueba `src/theme/tokens.test.ts`.

| Uso                  | Día       | Noche     | Contraste (día / noche)              |
| -------------------- | --------- | --------- | ------------------------------------ |
| Fondo                | `#F8F6F1` | `#171A22` |                                      |
| Superficie (tarjeta) | `#FFFDF9` | `#222632` |                                      |
| Línea                | `#E4DDD1` | `#3A3F4D` | Decorativa                           |
| Tinta (texto)        | `#2A2520` | `#EFE9DE` | 14,9 : 1 / 12,5 : 1                  |
| Texto secundario     | `#5C534A` | `#BDB4A6` | 7,0 : 1 / 8,5 : 1                    |
| Acento y foco        | `#A23E2B` | `#F0A07F` | 6,0 : 1 / 8,3 : 1                    |
| Pastilla activa      | `#24201C` | `#EFE9DE` | Texto invertido: 15,9 : 1 / 13,8 : 1 |

### Categorías de la leyenda

Los cartógrafos usaban pocos pigmentos, así que cada categoría tiene uno.

| Categoría  | Pigmento | Color     |
| ---------- | -------- | --------- |
| Religioso  | Carmín   | `#A23E2B` |
| Defensivo  | Índigo   | `#3E4F6B` |
| Ingeniería | Folio    | `#6B4E71` |
| Civil      | Ocre     | `#A8772B` |
| Plazas     | Siena    | `#8A5A3C` |
| Naturaleza | Verdete  | `#5F7A4E` |

De noche, cada pigmento tiene una versión más clara (`nightPigments`) que pasa 5,8 : 1 sobre la tarjeta oscura.

### Tipografías

Las del plano antiguo (IM Fell English y EB Garamond) se leían mal en pantalla, así que se cambian por tres familias pensadas para leer, todas servidas desde el propio sitio con Fontsource:

- **Newsreader** variable, con eje óptico, para títulos, el nombre de los lugares, la época en cursiva y los rótulos de las calles.
- **Atkinson Hyperlegible Next** variable para todos los textos. Está diseñada para lectores con baja visión: distingue bien la l, la I y el 1, y la O y el 0.
- **IBM Plex Mono** (400 y 500) para etiquetas en mayúsculas espaciadas, números, contadores, distancias y coordenadas, como en la referencia. Nunca baja de 12 px.

### Cómo se dibuja en 3D

| Elemento                        | Técnica                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Papel**                       | Grano de ruido en el mismo shader del rayado, sin imágenes. La maqueta es un disco de 330 m de radio con su corte de tierra rayado alrededor y una sombra suave debajo. Del plano solo entra lo que cabe entero en el disco.                                                                                                                                                                                                                                                                                                                                                                                 |
| **Contornos de tinta**          | `EdgesGeometry` con un ángulo mínimo de 30°. En la ciudad, las aristas de cada zona se fusionan en un solo `LineSegments`, así que son pocas llamadas de dibujo. En los lugares destacados la línea es más gruesa.                                                                                                                                                                                                                                                                                                                                                                                           |
| **Sombras con rayado**          | Shader propio inyectado en el material con `onBeforeCompile`. Donde la luz baja de un umbral aparecen líneas paralelas, y más abajo un segundo rayado cruzado. Las líneas se calculan en el espacio del mundo (proyección triplanar), para que no «resbalen» al mover la cámara, y su grosor se corrige con `fwidth` para que se vean igual de cerca que de lejos.                                                                                                                                                                                                                                           |
| **Sombras proyectadas**         | El mismo rayado aplicado sobre el mapa de sombras del suelo, en lugar de zonas oscuras.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Agua**                        | Aguada: color modulado por ruido, más oscuro en las orillas donde se acumula el pigmento, y unas pocas ondas a tinta que se mueven despacio.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Árboles**                     | Copas redondeadas en aguada verde con rayado y contorno de tinta (una copia algo mayor vista por dentro), y tronco a tinta. Instanciadas: los árboles sueltos y las hileras de OSM, y los bosques (cada 11 m, con desorden) y huertos (cada 8 m, en cuadrícula) rellenos dentro de sus zonas.                                                                                                                                                                                                                                                                                                                |
| **Calles**                      | Pintadas en la textura del suelo: papel entre dos líneas de tinta, y los caminos a trazos. Las calles en puente se dibujan en volumen. Las principales llevan su nombre en cursiva de IM Fell English sobre el suelo, con un halo de papel, una vez por calle y centrado en su tramo recto más largo. Los nombres se pintan en un atlas de canvas con las fuentes ya cargadas y se colocan en una banda que sigue el terreno: una sola llamada de dibujo y sin el worker de `Text`.                                                                                                                          |
| **Tejados**                     | A dos, tres o cuatro aguas, con la aguada de tejado. Las cumbreras y las limas se dibujan a tinta y los faldones a la sombra se rayan como las fachadas.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Ventanas**                    | Las dibuja el mismo shader del rayado, sin geometría: rectángulos verticales a tinta por plantas de 3,2 m, repartidos a lo largo de cada pared y con huecos al azar (siempre los mismos). No salen en los hastiales ni en los templos, y se desvanecen al alejar la cámara. De noche se encienden con luces cálidas distintas, un parteluz y un travesaño a tinta y un leve halo en la pared; de lejos solo aportan la luz que cubren.                                                                                                                                                                       |
| **Puentes**                     | Tablero de piedra con pretil, en rampa entre los dos extremos, y pilas cada 14 m donde hay altura debajo. Los arcos del Puente Medieval llegan con su modelo en la Fase 3.                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Muralla**                     | Piedra con rayado y almenas de 1,2 × 0,7 × 1,1 m cada 2,4 m por las dos caras del adarve.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **Personas, coches y cigüeñas** | Siluetas sencillas a tinta con una aguada plana, sin rayado. Todas a escala real de cerca y como mucho 1,5 veces más grandes de lejos. Personas de 1,7 m con ropa en los pigmentos de la paleta; coches de juguete de 4,2 m, una caja baja con la cabina encima, cristales azul pálido, techo claro y ruedas a tinta, en blanco, crema, azul y celeste, sin autobuses ni furgonetas, porque Coria no tiene línea urbana; cigüeñas blancas de unos 2 m de envergadura, con las puntas de las alas a tinta y el pico rojo de rúbrica, sobre nidos de ramas en las torres. De noche toman el tinte de la noche. |
| **Farolas y semáforos**         | Dos modelos a tinta, instanciados. De pie: poste de fundición de 3,5 m con un farol de cuatro caras, en las plazas y las calles anchas, en la acera y nunca en la calzada de una calle con tráfico. De pared: brazo de hierro con un farol colgado a 4 m, en la fachada más cercana de las calles estrechas. De día se ven como piezas oscuras; de noche el farol se enciende en ámbar con su halo. Semáforos: poste de 3 m con su caja y una luz verde, ámbar o roja que también se ve de día; como los coches, de lejos crecen como mucho 1,5 veces.                                                       |
| **Catedral de noche**           | Iluminada con focos desde abajo: la piedra pasa a un ocre cálido más claro abajo y más tenue arriba, las ventanas altas brillan y unos puntos de luz en el suelo marcan los focos. Destaca sobre la ciudad oscura.                                                                                                                                                                                                                                                                                                                                                                                           |
| **Miradores**                   | En los dos cortes de la muralla junto a la Catedral, una barandilla de hierro a tinta de 1,1 m, de balaustres finos, entre los dos extremos del muro.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **Nubes y banderas**            | Nubes en volumen a 140 m, cúmulos de bolas de papel con la base plana, sombreadas de arriba abajo y con borde de tinta, que cruzan despacio y dejan una sombra suave en el suelo. Banderas de tela en un mástil a tinta, que ondean en el shader.                                                                                                                                                                                                                                                                                                                                                            |

No se usa postprocesado. El viñeteado y el tono de la mesa se hacen con CSS detrás del canvas transparente.

### Encuadre

El disco se centra entre el recinto amurallado y el Puente Medieval. La vista general lo encuadra entero con algo de aire alrededor (margen 1,32), para que la maqueta se vea pequeña y completa entre la barra superior y los controles de abajo. En horizontal mira desde el sudeste (azimut 35°, elevación 38°); en vertical, casi desde el sur y algo más alta (12° y 46°).

La cartela, la rosa de los vientos y la escala gráfica se retiran: el nombre ya está en la barra superior y la maqueta gira, así que la rosa confundía más que orientaba.

- **Marcadores** de los lugares con el número en rojo de rúbrica, dentro de un círculo doble a tinta.

### Ambientes de luz

| Ambiente | Cómo se ve                                                                                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Día      | Papel limpio, sol alto y rayado ligero, sobre fondo casi blanco                                                                                                                                          |
| Noche    | El papel se tiñe de azul pizarra, la tinta se oscurece, un tercio de las ventanas se encienden en ámbar, se encienden las farolas y la Catedral se ilumina. De lejos, las ventanas son un moteado cálido |

El paso entre día y noche dura 0,9 s (inmediato con movimiento reducido), y las ventanas no se encienden a la vez: cada una tiene su momento dentro del paso. Lo hace un solo uniforme compartido por todos los materiales, así que no se recompila ningún shader.

La maqueta sigue al sol de Coria: se hace de noche al anochecer y de día al amanecer. Si se cambia con el interruptor, la elección dura hasta el siguiente cambio del sol. Junto al interruptor se lee la hora local de Coria en mono («18:42»); en el móvil va debajo de «Coria».

### Interfaz

Sigue la referencia:

- **Barra superior**: a la izquierda, «Coria» en Newsreader y debajo «La ciudad amurallada, en miniatura» en cursiva; a la derecha, una pastilla con «Explorar la ciudad», «Lugares ▾» y «Acerca de», el idioma en un desplegable («ES ▾»), el interruptor «Día / Noche» y un botón redondo para volver a la vista inicial. En pantallas estrechas la navegación se pliega en un botón de menú.
- **Lugares ▾** lista los 10 lugares numerados («01 Catedral…») con el punto de su categoría a la derecha.
- **Leyenda** en una tarjeta abajo a la izquierda, con el punto de color, el nombre y el número de lugares de cada categoría. En el móvil es una fila de pastillas que se desliza, con un degradado en el borde mientras hay más.
- **Marcadores agrupados**: cuando dos o más se solapan en la pantalla (sus centros quedan a menos de un marcador, 40 px), se dibuja una pila de discos, la de delante en tinta, con el número de lugares en mono y en papel, para que no se confunda con el número de un lugar. Al tocarla, la cámara se acerca hasta separarlos.
- **«Explora la ciudad ↑»** en una pastilla oscura abajo en el centro, que abre el primer lugar, con la ayuda de gestos debajo y los créditos centrados al pie. En el móvil los créditos se abrevian en una línea («© OpenStreetMap · IGN») y enlazan a «Acerca de».
- **Móvil en horizontal**: la página del lugar va a un lado, como en el ordenador.
- **Zoom** + y − abajo a la derecha, y debajo el botón redondo de pausa de la vida.
- **Hora de Coria** junto al interruptor de luz, en mono.
- **Acerca de** es una página encima de la maqueta, con la misma forma que la de un lugar.
- **Página de un lugar**: todos los capítulos son tarjetas sobre la maqueta, alternando lado, y el lugar sigue a la vista. Cada tarjeta entra con un deslizamiento y un fundido al llegar a ella, y la cámara gira unos grados alrededor del lugar en cada capítulo. «Desliza para explorar» pasa a ser una pastilla visible con una flecha que rebota; al tocarla baja al siguiente capítulo, y se oculta al empezar a desplazarse. Con movimiento reducido no hay animaciones ni giro.
- **Imagen para compartir**: 1200 × 630, la maqueta en su encuadre sobre el papel, sin controles, y a la izquierda el nombre en Newsreader: «Coria» y el subtítulo en la portada, el nombre del lugar y «Coria en miniatura» en cada ficha.

### Pantalla de carga

El perfil de la catedral (un solo trazo SVG) se dibuja a tinta, sin línea de suelo, se rellena de una aguada carmín muy suave y vuelve a empezar mientras carga la maqueta, con «CORIA» en mono dentro del dibujo. El lector de pantalla oye «Dibujando Coria…». Al terminar se funde en 0,7 s. Con movimiento reducido el dibujo aparece ya completo y quieto.

### Accesibilidad (WCAG 2.2 AA)

- Contraste comprobado en tests para los dos juegos de colores (1.4.3 y 1.4.11).
- Objetivos de al menos 24 × 24 px (2.5.8); los botones redondos miden 44 px.
- El foco nunca queda tapado por la barra superior (2.4.11): la página de lugar reserva ese espacio al desplazarse.
- Los desplegables siguen el patrón de divulgación: botón con `aria-expanded`, Esc cierra y devuelve el foco, y se cierran al salir con el tabulador o pulsar fuera.
- El nombre accesible de cada control contiene su texto visible (2.5.3).
- El día y la noche, los filtros y «Explorar de cerca» son botones con `aria-pressed`; el filtro anuncia cuántos lugares se ven.
- Todo se maneja con teclado, y el movimiento se reduce si el sistema lo pide.
- La vida se mueve sola, así que tiene un botón de pausa siempre a mano (2.2.2), y con movimiento reducido empieza en pausa.
- Con movimiento reducido, la ficha y la leyenda se desplazan de golpe, sin animar el scroll.

### Resaltado de un lugar

El lugar abierto conserva su aguada de color y su tinta en rojo de rúbrica. El resto de la ciudad pierde la aguada y se queda en tinta sobre papel, como un boceto.

### Riesgos

| Riesgo                                                    | Cómo se controla                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------------------ |
| El rayado «parpadea» al alejar la cámara                  | Grosor con `fwidth` y densidad que baja con la distancia                       |
| Coste del shader en móviles                               | Si no llega a 30 fps, baja la resolución y, como último paso, quita el rayado  |
| Las capturas de referencia cambian por el ruido del papel | Semilla fija en el modo de prueba                                              |
| El resultado no convence                                  | Prueba de estilo al inicio de la Fase 2, aprobada con capturas antes de seguir |

### Tokens

Todos los colores, fuentes, grosores de línea y umbrales del rayado viven en `src/theme/`. Los componentes nunca escriben un color directamente.
