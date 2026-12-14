# 06 · Fases

Documentos relacionados: [00 · Decisiones](00-decisiones.md) · [01 · Alcance](01-alcance.md) · [02 · Plano y datos](02-plano-y-datos.md) · [03 · Arquitectura](03-arquitectura.md) · [04 · Estilo](04-estilo.md) · [05 · Tests](05-tests.md)

Cada fase se hace en su propia rama y termina con los tests en verde y la web revisada en el navegador. Se integra en `main` cuando la apruebas.

## Fase 0 · Proyecto base (`main`)

- Vite + React + TypeScript estricto + React Three Fiber, con un canvas que muestra la base vacía de la maqueta y una ruta de prueba.
- Estructura de carpetas de [03 · Arquitectura](03-arquitectura.md) y reglas de capas en ESLint.
- Un test de ejemplo en cada nivel de [05 · Tests](05-tests.md), para dejar montadas las herramientas.
- Prettier, husky + commitlint y CI en GitHub Actions.
- Repositorio en GitHub y proyecto en Vercel.
- **Criterio de hecho:** el CI pasa entero y la base se ve en Vercel en el ordenador y en el móvil.

## Fase 1 · Plano real (`feat/city-data`)

- `data:fetch` y `data:build` con `domain/geo`, `domain/city` y `domain/terrain`.
- `coria.city.json` y `coria.terrain.bin` generados, validados y con sus tests de contrato.
- Edificios como bloques grises con su altura, calles, muralla, río y zonas verdes, sin estilo todavía.
- Relieve real del IGN, con los edificios, calles, muralla y río asentados en él, y la sección del terreno en el borde.
- `CameraControls` con los límites de la maqueta.
- **Criterio de hecho:** superpuesta a una captura de OpenStreetMap, la maqueta coincide; el desnivel entre la Catedral y el Puente Medieval se nota sin exagerar la altura; la vista general cumple el presupuesto de llamadas de dibujo.

## Fase 2 · Estilo de la ciudad (`feat/city-style`)

- **Prueba de estilo** primero: papel, tinta, rayado y aguada sobre la Plaza de San Pedro y un tramo de muralla. Se para hasta que apruebes las capturas.
- Tokens de «Plano antiguo» en `src/theme/`.
- Tejados a dos, tres y cuatro aguas, fachadas, ventanas dibujadas en el shader, muralla con almenas, árboles y base de la maqueta con forma de pliego (sustituida por un disco en el rediseño).
- Cartela, rosa de los vientos, escala gráfica (retiradas en el rediseño) y rótulos de las calles principales.
- Luz de día, sombras rayadas, plan B sin rayado y cámara inicial.
- Cabecera, pie con créditos y tipografías.
- Rutas por idioma, selector de idioma y textos de la interfaz en español, inglés y portugués.
- **Criterio de hecho:** apruebas la prueba de estilo y después tres capturas (vista general, intramuros de cerca y la muralla) antes de seguir.

## Fase 3 · Lugares (`feat/landmarks`)

- Los 8 lugares modelados en código y las puertas de la muralla.
- Marcadores numerados, leyenda con filtros y lista accesible.
- Rutas de lugar en los tres idiomas, ficha, vuelos de cámara, anterior y siguiente, y «Explorar de cerca».
- Textos de las fichas en los tres idiomas, con fuentes, y fotos de Commons con `data:photos`.
- **Criterio de hecho:** los 8 lugares se reconocen al compararlos con fotos, y todas las fichas tienen fuentes y créditos en los tres idiomas.

## Rediseño (`feat/redesign`)

Entre la Fase 3 y la 4, a partir de la revisión de lo hecho:

- Maqueta redonda y más pequeña, centrada en el recinto amurallado y el Puente Medieval, sobre un fondo casi blanco. Sin cartela, rosa de los vientos ni escala.
- Tipografías más legibles: Newsreader, Atkinson Hyperlegible Next e IBM Plex Mono.
- Menús como los de la referencia: barra con «Explorar la ciudad», «Lugares» y «Acerca de», idioma en un desplegable, interruptor de día y noche, reinicio de la vista, leyenda en tarjeta, «Explora la ciudad», ayuda y zoom.
- Página de lugar como la de la referencia, con nuestro contenido.
- Pantalla de carga con el perfil de la catedral dibujándose.
- Noche completa: cielo y suelo oscuros, ventanas encendidas y farolas. Se adelanta desde la Fase 4.
- Revisión WCAG 2.2 AA.
- **Criterio de hecho:** todos los niveles de tests en verde, sin violaciones de axe de día ni de noche.

## Fase 4 · Vida y ambiente (`feat/life`)

- Paseantes, unos pocos coches, cigüeñas, nubes en volumen con sombra y banderas. El río queda fuera del disco.
- Los habitantes son ambiente, sin selección, y la vida tiene pausa (WCAG 2.2.2).
- Las puertas de Guía, San Pedro, Rollo y Carmen enseñan su arco por las dos caras, aunque la muralla de OpenStreetMap pase por delante.
- Cabecera con «Coria» y el subtítulo debajo, y pantalla de carga con «CORIA» dentro del perfil.
- Hora local de Coria junto al interruptor, y luz automática con el amanecer y el anochecer reales; el interruptor sigue mandando hasta el siguiente cambio. Sin Atardecer.
- Ventanas que se encienden poco a poco al anochecer, con luces variadas y sin manchas de luz al alejarse.
- **Criterio de hecho:** la maqueta se mantiene en 60 fps en el ordenador con toda la vida activa.

## Fase 5 · Móvil, accesibilidad y rendimiento (`feat/polish`)

Ya están de fases anteriores: el modo sin WebGL, el movimiento reducido (la cámara salta, la noche cambia de golpe y la vida empieza en pausa), Lighthouse en el CI, el límite de llamadas de dibujo y triángulos, y dos capturas de referencia. Esta fase cierra lo que falta.

**Móvil**

- Con un lugar abierto, el botón de volver ya no tapa «Coria».
- La fila de pastillas de la leyenda se desliza, y un degradado en el borde avisa de que hay más; la pastilla activa siempre se ve entera.
- En la vista general, los marcadores que quedan a menos de 24 px se agrupan en uno con el número de lugares. Al tocarlo, la cámara se acerca hasta separarlos.
- Los créditos caben en una línea («© OpenStreetMap · IGN») y enlazan a «Acerca de», donde van completos.
- Con el móvil en horizontal, la página del lugar va a la derecha, como en el ordenador.

**Gestos y teclado**

- Con el dedo: uno gira, dos acercan y desplazan, y el doble toque centra donde se toca. La página no hace zoom ni se desplaza al tocar la maqueta.
- Con el teclado, sobre la maqueta: flechas o WASD mueven, + y − acercan, y el doble clic centra, como ya promete [01 · Alcance](01-alcance.md).

**Resistencia**

- Si el móvil pierde el contexto WebGL (al cambiar de app, por ejemplo), aparece «Recuperando la maqueta…» y la escena vuelve sola al recuperarlo, con la misma cámara y el mismo lugar. Si en 5 s no vuelve, se pasa al modo sin WebGL con un botón para reintentar.

**Rendimiento**

- Antes de quitar el rayado, `QualityMonitor` baja la resolución por pasos (2 → 1,5 → 1). El sombreado plano queda como último paso.
- Con `?fps` se ve un contador de fotogramas, para medir en un móvil real sin herramientas.
- Se mide el coste del toque en el móvil, y `Bvh` solo se añade si hace falta.

**Accesibilidad**

- Revisión a 320 px de ancho, con el texto al 200 % y en horizontal (1.4.10, 1.4.4 y 1.3.4).
- Ningún control queda tapado ni por debajo de 24 × 24 px en el móvil, marcadores incluidos (2.4.11 y 2.5.8).

**Tests y CI**

- El presupuesto de peso cuenta también los datos de la ciudad y el relieve.
- Capturas nuevas: la vista general de noche, la Catedral abierta y la vista general en el Pixel 7.
- Un test mide el coste de cada fotograma con WebGL por software y lo deja en el resumen del CI, para ver venir una subida antes de que falle otro test.

**Criterio de hecho:** todos los niveles de tests en verde, y probada por ti en un móvil real: gira, acerca, abre lugares, cambia a noche, vuelve tras cambiar de app y da 30 fps o más con `?fps`.

## Fase 6 · Publicación (`feat/launch`)

- Página `/acerca` con el proceso, créditos y licencias.
- Imagen para compartir (Open Graph) en cada idioma, y título, descripción y enlaces `hreflang` por ficha.
- Revisión de los textos en inglés y portugués por una persona nativa, si es posible.
- README con capturas y un GIF de la maqueta.
- **Criterio de hecho:** publicada en Vercel y el enlace se ve bien al compartirlo.

## Fase 7 · Opcionales

Cada uno por separado y solo si te apetece:

- Modo paseo en primera persona por las calles.
- Sonido ambiente: campanas de la Catedral, cigüeñas crotorando y el río.
- Modo Sanjuanes, con la ciudad engalanada en junio.
- Vídeo corto para LinkedIn grabado desde la web.
