# 01 · Alcance

Documentos relacionados: [00 · Decisiones](00-decisiones.md) · [02 · Plano y datos](02-plano-y-datos.md) · [03 · Arquitectura](03-arquitectura.md) · [04 · Estilo](04-estilo.md) · [05 · Tests](05-tests.md) · [06 · Fases](06-fases.md)

## La experiencia

Al entrar se ve la maqueta completa desde arriba, en diagonal, mientras se carga. La cámara baja despacio hasta la vista general. A partir de ahí la persona puede:

- **Mirar la maqueta**: arrastrar para girar, rueda o pellizco para acercar, WASD o flechas para moverse y doble clic para centrar.
- **Abrir un lugar** desde la maqueta, la lista o la URL: la cámara vuela hasta él y se abre su ficha.
- **Filtrar por categoría** con la leyenda: las demás categorías se apagan en la maqueta.
- **Cambiar la luz**: Día, Atardecer, Noche y Hora de Coria.
- **Seguir** a una cigüeña, una persona o un coche con la tecla F o el botón «Seguir».
- **Volver** a la vista general con «Restablecer cámara» o la tecla Esc.
- **Cambiar de idioma** entre español, inglés y portugués desde la cabecera, sin perder el lugar abierto ni la posición de la cámara.

## Pantallas

Rutas en español. Las de inglés y portugués llevan el prefijo `/en` o `/pt` y la ruta traducida (ver D-15).

| Ruta           | Qué muestra                                                              |
| -------------- | ------------------------------------------------------------------------ |
| `/`            | La maqueta, la cabecera, la leyenda, la lista de lugares y los controles |
| `/lugar/:slug` | La maqueta con la cámara en el lugar y su ficha abierta                  |
| `/acerca`      | Qué es el proyecto, cómo se hizo, créditos y licencias                   |
| Cualquier otra | Página 404 que vuelve a la maqueta                                       |

### Ficha de un lugar

- Nombre, categoría y época.
- Un texto breve (unas 120 palabras), escrito con fuentes citadas al final de la ficha.
- Tres datos destacados, por ejemplo «Siglos XV–XVIII» o «Torre de 4 plantas».
- Galería de fotos de Wikimedia Commons con autor y licencia.
- Enlace «Cómo llegar» a OpenStreetMap.
- Botón «Explorar de cerca», que acerca la cámara y la hace girar alrededor del lugar.
- «Anterior» y «Siguiente» para recorrer los 8 lugares en orden, con el contador «03 / 08».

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

La leyenda solo muestra las categorías que tienen algún lugar. Naturaleza entra cuando lleguen la ribera y las cigüeñas; hasta entonces su pigmento queda reservado.

## Vida y ambiente

- Personas caminando por calles peatonales, con rutas sacadas del grafo real de calles.
- Coches solo por las calles exteriores con tráfico.
- Cigüeñas con nido en la Catedral y en otras torres, que despegan y planean de vez en cuando.
- El Alagón con agua en movimiento, nubes que pasan, banderas y farolas que se encienden de noche.
- Ventanas que se iluminan al atardecer de forma escalonada.
- La ficha de cualquier elemento animado (persona, coche o cigüeña) muestra datos inventados y simpáticos, como en la referencia: nombre, a dónde va y cuánto lleva recorrido.

## Fuera de alcance

- Interiores de los edificios.
- Datos en tiempo real de la ciudad (tráfico, eventos, tiempo).
- Modo paseo en primera persona (queda como opcional en la Fase 7).
- Sonido ambiente (opcional en la Fase 7).
- Realidad virtual.
