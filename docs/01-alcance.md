# 01 · Alcance

Documentos relacionados: [00 · Decisiones](00-decisiones.md) · [02 · Plano y datos](02-plano-y-datos.md) · [03 · Arquitectura](03-arquitectura.md) · [04 · Estilo](04-estilo.md) · [05 · Tests](05-tests.md) · [06 · Fases](06-fases.md)

## La experiencia

Mientras se carga, una pantalla dibuja a tinta el perfil de la catedral, trazo a trazo, con «CORIA» dentro. Después aparece la maqueta: un disco centrado en el recinto amurallado y el Puente Medieval, sobre un fondo casi blanco. A partir de ahí la persona puede:

- **Mirar la maqueta**: arrastrar para girar, rueda o pellizco para acercar, WASD o flechas para moverse y doble clic para centrar. En el móvil, un dedo gira, dos acercan y desplazan, y el doble toque centra.
- **Abrir un lugar** desde la maqueta, el menú «Lugares», el botón «Explora la ciudad» o la URL: la cámara vuela hasta él y se abre su página.
- **Filtrar por categoría** con la leyenda: las demás categorías se apagan en la maqueta.
- **Ver la hora de Coria** junto al interruptor de luz. La maqueta se hace de día o de noche sola con el amanecer y el anochecer reales de Coria, y el interruptor Día / Noche la cambia cuando se quiera, hasta el siguiente cambio del sol.
- **Pausar la vida** con el botón de pausa de la esquina inferior derecha. Con movimiento reducido empieza en pausa.
- **Acercar y alejar** con los botones + y − de la esquina inferior derecha.
- **Volver** a la vista general con el botón redondo de la barra superior o la tecla Esc.
- **Cambiar de idioma** entre español, inglés y portugués con el desplegable de la barra superior, sin perder el lugar abierto ni la posición de la cámara.

Toda la interfaz cumple las WCAG 2.2 en el nivel AA (ver «Accesibilidad» en [04 · Estilo](04-estilo.md)).

## Pantallas

Rutas en español. Las de inglés y portugués llevan el prefijo `/en` o `/pt` y la ruta traducida (ver D-15).

| Ruta           | Qué muestra                                                              |
| -------------- | ------------------------------------------------------------------------ |
| `/`            | La maqueta, la barra superior, la leyenda, «Explora la ciudad» y el zoom |
| `/lugar/:slug` | La maqueta con la cámara en el lugar y su página por encima              |
| `/acerca`      | Página encima de la maqueta: qué es, cómo se hizo, créditos y licencias  |
| Cualquier otra | Página 404 que vuelve a la maqueta                                       |

### Página de un lugar

Sigue la estructura de la referencia con nuestro contenido. La maqueta queda fija detrás, con el lugar encuadrado a un lado del texto, y la página se desplaza por encima:

- **Portada**: contador y categoría («03 / 10 · Defensivo»), el nombre en grande, la época en cursiva, la primera frase del texto, las coordenadas, «Explorar de cerca» y «Cómo llegar».
- **Capítulos** en tarjetas sobre la maqueta: «Historia» (el resto del texto, unas 120 palabras en total, con fuentes) y «Datos destacados» (tres datos).
- Después, también en tarjetas sobre la maqueta, sin hoja opaca que la tape: **Fotografías** de Wikimedia Commons con autor y licencia; **Ubicación**, con un plano de las posiciones de los 10 lugares y las distancias en línea recta a los otros 9; **Explora más**, con los lugares ordenados por distancia y «Anterior» y «Siguiente»; **Fuentes**; y «Volver a la ciudad».
- Las tarjetas entran con movimiento al llegar a ellas, y la cámara gira un poco alrededor del lugar en cada capítulo.
- Unos puntos a la derecha llevan a cada capítulo.
- La línea de tiempo y las partes del edificio con puntos señalados se dejan para más adelante: necesitan contenido nuevo.

## Lugares

Los identificadores son los de OpenStreetMap consultados el 10/12/2026. Las épocas y los textos se escriben y se contrastan con fuentes en la Fase 3, en los tres idiomas. Los slugs de la tabla son los del español; cada idioma tiene los suyos.

| Slug                     | Lugar                                           | Categoría  | Referencia en OSM                       |
| ------------------------ | ----------------------------------------------- | ---------- | --------------------------------------- |
| `catedral`               | Catedral de Santa María de la Asunción          | Religioso  | way 50546484 (con mirador)              |
| `castillo`               | Castillo de Coria y su torre del homenaje       | Defensivo  | node 643082119                          |
| `muralla`                | Muralla y puertas                               | Defensivo  | 11 tramos `barrier=city_wall`           |
| `puente-medieval`        | Puente Medieval, el puente que se quedó sin río | Ingeniería | node 1972883200                         |
| `carcel-real`            | Museo de la Cárcel Real                         | Civil      | way 645338976                           |
| `plaza-san-pedro`        | Plaza de San Pedro                              | Plazas     | calle peatonal «Plaza de San Pedro»     |
| `convento-madre-de-dios` | Convento de la Madre de Dios                    | Religioso  | edificio «Convento de la Madre de Dios» |
| `iglesia-santiago`       | Iglesia de Santiago                             | Religioso  | way 645338990                           |
| `seminario-conciliar`    | Seminario Conciliar                             | Religioso  | way 645335305                           |
| `carcel-episcopal`       | Cárcel Episcopal                                | Civil      | node 9749956439 («Cárcel eclesiástica») |

Otros candidatos por si quieres cambiar alguno: Palacio de los Duques de Alba, Plaza de la Cava, Mirador de la Catedral y la ribera del Alagón.

La Cárcel Episcopal es un punto en OpenStreetMap, sin edificio. El edificio que le corresponde se elige con fotos y la ortofoto del PNOA antes de modelarlo.

Las **puertas** de la muralla no tienen nombre en OpenStreetMap. Se colocan a mano en los datos de contenido, con sus coordenadas, y se comprueban con ortofoto del PNOA.

### Categorías de la leyenda

| Categoría  | Qué incluye                               |
| ---------- | ----------------------------------------- |
| Religioso  | Catedral, iglesias, conventos y Seminario |
| Defensivo  | Castillo, muralla y puertas               |
| Ingeniería | Puente Medieval                           |
| Civil      | Cárceles, palacios y edificios públicos   |
| Plazas     | Plazas y miradores                        |
| Naturaleza | Río, ribera, arbolado y cigüeñas          |

La leyenda solo muestra las categorías que tienen algún lugar. Naturaleza no tiene lugares todavía, así que su pigmento queda reservado.

## Vida y ambiente

Un pueblo tranquilo:

- Unas 60 personas caminando, casi todas intramuros, por las calles peatonales y residenciales del grafo real de calles. Fuera de la muralla van por las aceras y cruzan por los pasos de peatones. Algunas salen por el Puente Medieval.
- Unos 28 coches y furgonetas, a escala real, por todas las calles con tráfico de fuera de la muralla, respetando el sentido de cada calle, por su carril y haciendo fila: la avenida de Extremadura (EX-109), la carretera de Casillas de Coria, la calle del Hospital, la calle Lagares, la calle del Encierro y las demás. Cruzan los puentes de la carretera, nunca el Puente Medieval.
- 6 semáforos donde los registra OpenStreetMap, con su ciclo de verde, ámbar y rojo. Los coches paran en rojo y los peatones cruzan en su verde.
- 24 pasos de cebra situados sobre la ortofoto PNOA del IGN. Los coches paran si alguien está cruzando.
- 8 cigüeñas con nido en las torres de la Catedral, Santiago, el Castillo y el Convento, que despegan, planean en círculos y vuelven. De noche se quedan en el nido: las que vuelan al anochecer terminan su vuelo y ninguna despega hasta el amanecer.
- Nubes en volumen que pasan con su sombra sobre la maqueta, y banderas en el Castillo y el Museo de la Cárcel Real.
- Farolas de pie en las plazas y las calles anchas, y faroles en la fachada en las calles estrechas, que se ven de día y se encienden de noche. Ventanas que se encienden poco a poco, no todas a la vez, al anochecer.
- La Catedral iluminada de noche, como en la realidad.
- Los dos miradores de los cortes de la muralla junto a la Catedral, con su barandilla de hierro.
- Los habitantes son ambiente: no se pueden seleccionar ni seguir.

Con el disco del rediseño, el Alagón queda fuera de la maqueta (pasa a más de 100 m al sur del Puente Medieval, el puente que se quedó sin río), así que el agua en movimiento se deja fuera.

## Fuera de alcance

- Interiores de los edificios.
- Datos en tiempo real de la ciudad (tráfico, eventos, tiempo).
- Modo paseo en primera persona (queda como opcional en la Fase 8).
- Realidad virtual.
