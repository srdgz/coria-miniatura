# 01 · Alcance

Documentos relacionados: [00 · Decisiones](00-decisiones.md) · [02 · Plano y datos](02-plano-y-datos.md) · [03 · Arquitectura](03-arquitectura.md) · [04 · Estilo](04-estilo.md) · [05 · Tests](05-tests.md) · [06 · Fases](06-fases.md)

## La experiencia

Mientras se carga, una pantalla dibuja a tinta el perfil de la catedral, trazo a trazo, sobre una línea de suelo. Después aparece la maqueta: un disco centrado en el recinto amurallado y el Puente Medieval, sobre un fondo casi blanco. A partir de ahí la persona puede:

- **Mirar la maqueta**: arrastrar para girar, rueda o pellizco para acercar, WASD o flechas para moverse y doble clic para centrar.
- **Abrir un lugar** desde la maqueta, el menú «Lugares», el botón «Explora la ciudad» o la URL: la cámara vuela hasta él y se abre su página.
- **Filtrar por categoría** con la leyenda: las demás categorías se apagan en la maqueta.
- **Ver la hora de Coria** junto al interruptor de luz. La maqueta se hace de día o de noche sola con el amanecer y el anochecer reales de Coria, y el interruptor Día / Noche la cambia cuando se quiera, hasta el siguiente cambio del sol.
- **Conocer a sus habitantes**: un clic en una persona, un coche o una cigüeña abre su tarjeta, y «Seguir» (o la tecla F) hace que la cámara lo acompañe.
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
| «Acerca de»    | Diálogo desde la barra superior: qué es, cómo se hizo y créditos         |
| Cualquier otra | Página 404 que vuelve a la maqueta                                       |

### Página de un lugar

Sigue la estructura de la referencia con nuestro contenido. La maqueta queda fija detrás, con el lugar encuadrado a un lado del texto, y la página se desplaza por encima:

- **Portada**: contador y categoría («03 / 08 · Defensivo»), el nombre en grande, la época en cursiva, la primera frase del texto, las coordenadas, «Explorar de cerca» y «Cómo llegar».
- **Capítulos** en tarjetas sobre la maqueta: «Historia» (el resto del texto, unas 120 palabras en total, con fuentes) y «Datos destacados» (tres datos).
- Después, en una hoja opaca: **Fotografías** de Wikimedia Commons con autor y licencia; **Ubicación**, con un plano de las posiciones de los 8 lugares y las distancias en línea recta a los otros 7; **Explora más**, con una tarjeta por lugar ordenada por distancia y «Anterior» y «Siguiente»; **Fuentes**; y «Volver a la ciudad».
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

Otros candidatos por si quieres cambiar alguno: Palacio de los Duques de Alba, Plaza de la Cava, Cárcel eclesiástica, Mirador de la Catedral y la ribera del Alagón.

Las **puertas** de la muralla no tienen nombre en OpenStreetMap. Se colocan a mano en los datos de contenido, con sus coordenadas, y se comprueban con ortofoto del PNOA.

### Categorías de la leyenda

| Categoría  | Qué incluye                                |
| ---------- | ------------------------------------------ |
| Religioso  | Catedral, iglesias y conventos             |
| Defensivo  | Castillo, muralla y puertas                |
| Ingeniería | Puente Medieval                            |
| Civil      | Cárcel Real, palacios y edificios públicos |
| Plazas     | Plazas y miradores                         |
| Naturaleza | Río, ribera, arbolado y cigüeñas           |

La leyenda solo muestra las categorías que tienen algún lugar. Naturaleza no tiene lugares todavía, así que su pigmento queda reservado.

## Vida y ambiente

Un pueblo tranquilo:

- Unas 60 personas caminando, casi todas intramuros, por las calles peatonales y residenciales del grafo real de calles.
- Unos 15 coches, solo por las calles de fuera de la muralla con tráfico.
- 8 cigüeñas con nido en las torres de la Catedral, Santiago, el Castillo y el Convento, que despegan, planean en círculos y vuelven.
- Nubes que pasan con su sombra sobre la maqueta, y banderas en el Castillo y el Museo de la Cárcel Real.
- Farolas de noche, y ventanas que se encienden poco a poco, no todas a la vez, al anochecer.
- Tarjeta de cualquier persona, coche o cigüeña con datos inventados y simpáticos, como en la referencia: nombre, a dónde va y cuánto lleva recorrido, con «Seguir».

Con el disco del rediseño, el Alagón queda fuera de la maqueta (pasa a más de 100 m al sur del Puente Medieval, el puente que se quedó sin río), así que el agua en movimiento se deja fuera.

## Fuera de alcance

- Interiores de los edificios.
- Datos en tiempo real de la ciudad (tráfico, eventos, tiempo).
- Modo paseo en primera persona (queda como opcional en la Fase 7).
- Sonido ambiente (opcional en la Fase 7).
- Realidad virtual.
