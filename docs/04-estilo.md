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

Un plano de Coria dibujado a mano por un cartógrafo del siglo XVIII, apoyado sobre una mesa, del que se levanta la ciudad en volumen. Todo lo que se ve tiene que poder explicarse como **papel, tinta o acuarela**. Nada brilla, nada refleja y no hay degradados digitales.

### Paleta

| Uso                       | Color     | Notas                                  |
| ------------------------- | --------- | -------------------------------------- |
| Papel                     | `#EFE3C8` | Base de la maqueta y de los paneles    |
| Papel en sombra           | `#E2D2AE` | Bordes del pliego y fondo de la mesa   |
| Tinta                     | `#5A4632` | Contornos, rayado y textos             |
| Fachadas                  | `#F4EBD6` |                                        |
| Tejados                   | `#B98B6A` | Tono de referencia de la teja          |
| Aguada de tejado          | `#CDA07A` | El que se pinta: el anterior pesaba    |
| Piedra (muralla y torres) | `#D8C6A0` |                                        |
| Aguada verde              | `#9DAF86` | Huertos, césped y árboles              |
| Aguada de río             | `#8FB3B0` |                                        |
| Rúbrica                   | `#A23E2B` | Marcadores, números y el lugar abierto |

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

### Tipografías

- **IM Fell English** (normal y cursiva, solo 400) para el título, la cartela y los nombres de los lugares. Su juego de caracteres latino incluye las tildes, la ñ, ¿ y ¡.
- **EB Garamond** variable para todos los textos. Los datos usan sus cifras alineadas y tabulares (`font-variant-numeric: lining-nums tabular-nums`), así que no hace falta una monoespaciada.

### Cómo se dibuja en 3D

| Elemento                        | Técnica                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Papel**                       | Grano de ruido en el mismo shader del rayado, sin imágenes. La maqueta se apoya en un pliego más grande, con el borde irregular (siempre el mismo), un filete de tinta y una sombra plana desplazada sobre la mesa.                                                                                                                                                                                                                                                                 |
| **Contornos de tinta**          | `EdgesGeometry` con un ángulo mínimo de 30°. En la ciudad, las aristas de cada zona se fusionan en un solo `LineSegments`, así que son pocas llamadas de dibujo. En los lugares destacados la línea es más gruesa.                                                                                                                                                                                                                                                                  |
| **Sombras con rayado**          | Shader propio inyectado en el material con `onBeforeCompile`. Donde la luz baja de un umbral aparecen líneas paralelas, y más abajo un segundo rayado cruzado. Las líneas se calculan en el espacio del mundo (proyección triplanar), para que no «resbalen» al mover la cámara, y su grosor se corrige con `fwidth` para que se vean igual de cerca que de lejos.                                                                                                                  |
| **Sombras proyectadas**         | El mismo rayado aplicado sobre el mapa de sombras del suelo, en lugar de zonas oscuras.                                                                                                                                                                                                                                                                                                                                                                                             |
| **Agua**                        | Aguada: color modulado por ruido, más oscuro en las orillas donde se acumula el pigmento, y unas pocas ondas a tinta que se mueven despacio.                                                                                                                                                                                                                                                                                                                                        |
| **Árboles**                     | Copas redondeadas en aguada verde con rayado y contorno de tinta (una copia algo mayor vista por dentro), y tronco a tinta. Instanciadas: los árboles sueltos y las hileras de OSM, y los bosques (cada 11 m, con desorden) y huertos (cada 8 m, en cuadrícula) rellenos dentro de sus zonas.                                                                                                                                                                                       |
| **Calles**                      | Pintadas en la textura del suelo: papel entre dos líneas de tinta, y los caminos a trazos. Las calles en puente se dibujan en volumen. Las principales llevan su nombre en cursiva de IM Fell English sobre el suelo, con un halo de papel, una vez por calle y centrado en su tramo recto más largo. Los nombres se pintan en un atlas de canvas con las fuentes ya cargadas y se colocan en una banda que sigue el terreno: una sola llamada de dibujo y sin el worker de `Text`. |
| **Tejados**                     | A dos, tres o cuatro aguas, con la aguada de tejado. Las cumbreras y las limas se dibujan a tinta y los faldones a la sombra se rayan como las fachadas.                                                                                                                                                                                                                                                                                                                            |
| **Ventanas**                    | Las dibuja el mismo shader del rayado, sin geometría: rectángulos verticales a tinta por plantas de 3,2 m, repartidos a lo largo de cada pared y con huecos al azar (siempre los mismos). No salen en los hastiales ni en los templos, y se desvanecen al alejar la cámara. En la Fase 4 se encienden de noche.                                                                                                                                                                     |
| **Puentes**                     | Tablero de piedra con pretil, en rampa entre los dos extremos, y pilas cada 14 m donde hay altura debajo. Los arcos del Puente Medieval llegan con su modelo en la Fase 3.                                                                                                                                                                                                                                                                                                          |
| **Muralla**                     | Piedra con rayado y almenas de 1,2 × 0,7 × 1,1 m cada 2,4 m por las dos caras del adarve.                                                                                                                                                                                                                                                                                                                                                                                           |
| **Personas, coches y cigüeñas** | Siluetas sencillas a tinta, con una aguada plana.                                                                                                                                                                                                                                                                                                                                                                                                                                   |

No se usa postprocesado. El viñeteado y el tono de la mesa se hacen con CSS detrás del canvas transparente.

### Detalles de cartografía

El pliego deja un margen ancho al sur (150 m) para estas tres piezas, pintadas en un canvas sobre el papel. La vista general encuadra el pliego entero: la cámara se aleja lo justo para que quepan las esquinas del pliego, con el pliego centrado en pantalla. En horizontal mira desde el sudeste (azimut 35°, elevación 38°); en vertical, casi desde el sur y algo más alta (12° y 46°), para que el pliego llene la pantalla del móvil.

- **Cartela** en el centro del margen con el nombre completo en el idioma activo («Coria, la ciudad amurallada, en miniatura») en IM Fell English, doble filete y volutas.
- **Rosa de los vientos** a la derecha, apuntando al norte real. Como está dibujada sobre el pliego, gira con la cámara.
- **Escala gráfica** a la izquierda, en metros y en varas castellanas (1 vara = 0,8359 m), de 0 a 200 en tramos de 50.
- **Marcadores** de los lugares con el número en rojo de rúbrica, dentro de un círculo doble a tinta.

### Ambientes de luz

| Ambiente      | Cómo se ve                                                                                                                                    |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Día           | Papel limpio, sol alto y rayado ligero                                                                                                        |
| Atardecer     | El papel amarillea, las sombras se alargan y el rayado se densifica                                                                           |
| Noche         | «El plano a la luz de una vela»: papel y tinta en sepia oscuro, un círculo de luz cálida que sigue a la cámara y ventanas y farolas en dorado |
| Hora de Coria | Pasa entre los tres según la posición real del sol                                                                                            |

### Interfaz

- Paneles de papel con un filete doble a tinta en el borde, sin desenfoque ni sombras de interfaz moderna.
- Fichas con letra capitular en la primera palabra y un florón como separador.
- Botones con borde de tinta. Al pasar el ratón, la tinta se rellena.
- Contraste comprobado sobre el papel: tinta 7,0 : 1, rúbrica 5,1 : 1 e índigo 6,5 : 1, válidos para texto. El ocre (3,1 : 1) y el verdete (3,8 : 1) solo cumplen el mínimo de elementos gráficos, así que en la leyenda se usan como muestra de color y el texto va siempre en tinta.

### Resaltado de un lugar

El lugar abierto conserva su aguada de color y su tinta en rojo de rúbrica. El resto de la ciudad pierde la aguada y se queda en tinta sobre papel, como un boceto.

### Riesgos

| Riesgo                                                    | Cómo se controla                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------------------ |
| El rayado «parpadea» al alejar la cámara                  | Grosor con `fwidth` y densidad que baja con la distancia                       |
| Coste del shader en móviles                               | `PerformanceMonitor` cambia a sombreado plano a dos tonos si no llega a 30 fps |
| Las capturas de referencia cambian por el ruido del papel | Semilla fija en el modo de prueba                                              |
| El resultado no convence                                  | Prueba de estilo al inicio de la Fase 2, aprobada con capturas antes de seguir |

### Tokens

Todos los colores, fuentes, grosores de línea y umbrales del rayado viven en `src/theme/`. Los componentes nunca escriben un color directamente.
