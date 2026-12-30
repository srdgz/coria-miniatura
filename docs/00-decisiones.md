# 00 · Decisiones

**Coria, la ciudad amurallada, en miniatura** es una maqueta 3D interactiva del recinto amurallado de Coria (Cáceres), hecha con el plano real de OpenStreetMap y el relieve real del IGN. Se puede girar, acercar y recorrer. Los lugares más conocidos tienen su propia ficha, y la ciudad tiene vida: gente paseando, cigüeñas, el río y un ciclo de día y noche. Está en español, inglés y portugués. La idea parte de la web «My Town · Coimbatore», pero el código, el plano y el estilo son propios.

Este documento recoge las decisiones de producto y técnicas. Todas quedaron aprobadas el 10/12/2026.

Documentos relacionados: [01 · Alcance](01-alcance.md) · [02 · Plano y datos](02-plano-y-datos.md) · [03 · Arquitectura](03-arquitectura.md) · [04 · Estilo](04-estilo.md) · [05 · Tests](05-tests.md) · [06 · Fases](06-fases.md)

## Ya decidido

| Tema          | Decisión                                                                          |
| ------------- | --------------------------------------------------------------------------------- |
| Interfaz      | React (respondido el 10/12/2026)                                                  |
| Código        | Arquitectura por capas pensada para este proyecto (respondido el 10/12/2026)      |
| Plano         | El plano real de la zona amurallada (respondido el 10/12/2026)                    |
| Calidad       | Proyecto con tests (respondido el 10/12/2026)                                     |
| Estilo        | Parecido al de la referencia, adaptado a nuestro gusto (respondido el 10/12/2026) |
| Estilo visual | «Plano antiguo», la opción D (respondido el 10/12/2026)                           |
| Nombre        | «Coria, la ciudad amurallada, en miniatura» (respondido el 10/12/2026)            |
| Terreno       | Lo más real posible (respondido el 10/12/2026)                                    |
| Idiomas       | Español, inglés y portugués (respondido el 10/12/2026)                            |
| Portfolio     | No se añade por ahora (respondido el 10/12/2026)                                  |

## Producto

### D-01 · Nombre: «Coria, la ciudad amurallada, en miniatura» — Aprobada (10/12/2026)

| Idioma    | Nombre completo                           | Nombre corto       |
| --------- | ----------------------------------------- | ------------------ |
| Español   | Coria, la ciudad amurallada, en miniatura | Coria en miniatura |
| Inglés    | Coria, the walled town, in miniature      | Coria in miniature |
| Portugués | Coria, a cidade amuralhada, em miniatura  | Coria em miniatura |

- El nombre completo va en la cabecera, la cartela de la maqueta, el título de la portada y la imagen para compartir.
- El nombre corto se usa donde no cabe el completo: el título de las fichas en la pestaña («Catedral · Coria en miniatura») y el README.
- Carpeta y repositorio: `coria-miniatura`.

### D-02 · Tres idiomas: español, inglés y portugués — Aprobada (10/12/2026)

- **Español** es el idioma principal y el de origen de todos los textos.
- **Portugués de Portugal** (pt-PT), por la cercanía de Coria con la frontera. Si prefieres portugués de Brasil, se cambia antes de la Fase 3.
- **Inglés** británico.
- Los nombres propios de calles y plazas no se traducen. Los de los lugares sí cuando hay forma habitual («Catedral de Coria» → «Coria Cathedral»).
- Los textos de las fichas los redacto en los tres idiomas con las mismas fuentes. Se recomienda que una persona nativa revise el portugués y el inglés antes de publicar.
- Mecanismo técnico en D-22.

### D-03 · Ámbito: el recinto amurallado y su borde — Aprobada (10/12/2026)

La muralla ocupa unos 375 × 355 m. La maqueta abarca un rectángulo de unos **1.110 × 770 m** alrededor, más largo hacia el sur, para incluir el Puente Medieval, la ladera y la ribera del Alagón. Fuera del recinto los edificios se simplifican hasta el borde de la base de la maqueta, donde el terreno se corta y deja ver su sección, como un diorama.

### D-04 · Ocho lugares destacados — Aprobada (10/12/2026)

Catedral, Castillo, Muralla y puertas, Puente Medieval, Museo de la Cárcel Real, Plaza de San Pedro, Convento de la Madre de Dios e Iglesia de Santiago. Detalle en [01 · Alcance](01-alcance.md#lugares).

### D-05 · Una ciudad con vida, a escala de pueblo — Aprobada (10/12/2026)

El casco antiguo es casi todo peatonal, así que dentro de la muralla hay sobre todo **personas**: paseantes, alguien con perro, gente sentada en las plazas. Los **coches** circulan solo por las calles de fuera con tráfico real según OpenStreetMap. Hay además **cigüeñas** en las torres, el **río** en movimiento, nubes y banderas.

### D-06 · Día y noche al ritmo del sol de Coria — Aprobada (10/12/2026), revisada (14/12/2026)

Dos ambientes, Día y Noche, con el interruptor de la barra superior. Junto a él se ve la hora local de Coria. La maqueta pasa sola de día a noche y de noche a día con el amanecer y el anochecer reales de Coria, calculados en el código propio con la latitud y longitud de la ciudad, sin librerías. La persona puede cambiarla cuando quiera: su elección se mantiene hasta el siguiente amanecer o anochecer, y entonces vuelve a mandar el sol.

La versión aprobada el 10/12 tenía además Atardecer y un modo «Hora de Coria» aparte; se quitan al empezar la Fase 4 para no cargar la barra.

### D-07 · Accesible aunque sea 3D — Aprobada (10/12/2026)

- Todo lo que se puede hacer en la maqueta se puede hacer también desde la interfaz normal: lista de lugares, fichas y controles, con teclado y lector de pantalla.
- Con `prefers-reduced-motion` los vuelos de cámara son cortes directos y se para la animación de fondo.
- Sin WebGL se muestra una imagen fija de la maqueta y las fichas siguen funcionando.
- Contraste AA en toda la interfaz.
- El atributo `lang` del documento cambia con el idioma, para que los lectores de pantalla pronuncien bien.

### D-08 · Repositorio público, sin portfolio por ahora — Aprobada (10/12/2026)

Repositorio público en GitHub con licencia MIT para el código. No se añade al portfolio por ahora; se puede reconsiderar cuando esté publicado.

### D-09 · Fotos de Wikimedia Commons con créditos — Aprobada (10/12/2026)

La referencia busca fotos en Wikipedia cada vez que se abre una ficha. Aquí se eligen a mano en Commons y un script guarda en el repositorio la miniatura, el autor y la licencia de cada una. Así no depende de una API en tiempo real y los créditos aparecen siempre.

## Técnicas

### D-10 · Vite + React, sin Next.js — Aprobada (10/12/2026)

Todo el contenido vive en un canvas que solo existe en el navegador, así que el renderizado en servidor no aporta nada. Una SPA con Vite es más ligera, arranca antes y se publica como sitio estático. El título de la pestaña lo pone React 19 al navegar. Lo que leen los buscadores y las redes sociales va en un HTML estático por ruta (ver D-23).

### D-11 · React Three Fiber + drei — Aprobada (10/12/2026)

React Three Fiber es la forma estándar de usar Three.js desde React: cada parte de la ciudad es un componente y el estado se comparte con la interfaz sin puentes. drei aporta piezas probadas (`CameraControls`, `Instances`, `PerformanceMonitor`, `Bvh`) que la referencia programaba a mano.

### D-12 · Plano y relieve procesados en build, nunca en tiempo real — Aprobada (10/12/2026)

Un script descarga los datos de OpenStreetMap (Overpass) y el relieve del IGN (WCS), los proyecta a metros, los limpia y genera archivos compactos que se guardan en el repositorio. La web nunca consulta esos servicios. Detalle en [02 · Plano y datos](02-plano-y-datos.md).

### D-13 · Edificios del plano y lugares modelados en código — Aprobada (10/12/2026)

- Los ~370 edificios se generan a partir de su planta real en OpenStreetMap, con su altura cuando está registrada y una estimación cuando no.
- Los 10 lugares destacados se modelan **en código** como componentes propios, con más detalle, igual que la referencia. Así no hace falta Blender y todo se puede revisar en el repositorio.
- Si algún lugar necesita más detalle del que es razonable hacer en código, se valora un modelo GLB para ese lugar concreto.

### D-14 · Terreno: relieve real del IGN — Aprobada (10/12/2026)

Se usa el **Modelo Digital del Terreno de 5 m** del IGN (licencia CC BY 4.0), que el servicio WCS del IGN entrega para la zona exacta sin descargas manuales. Comprobado el 10/12/2026 sobre la zona de la maqueta:

| Punto              | Altitud |
| ------------------ | ------- |
| Catedral           | 263 m   |
| Plaza de San Pedro | 264 m   |
| Borde norte        | 260 m   |
| Puente Medieval    | 223 m   |
| Mínimo de la zona  | 218 m   |
| Máximo de la zona  | 268 m   |

Hay **unos 40 m de desnivel** entre la Catedral y el Puente Medieval, así que el cerro se ve sin exagerar la altura. La escala vertical es 1 : 1: en la Fase 1 se comprobó que el cerro se lee bien así.

El servicio da la altura en metros enteros. Para que no se vean escalones se interpola y se suaviza, sin mover ningún punto más de 1 m. Si en la Fase 1 los 5 m se quedan cortos en escaleras y taludes, se valora el MDT de 2 m de LiDAR del CNIG, que hay que descargar a mano. Detalle en [02 · Plano y datos](02-plano-y-datos.md#terreno).

### D-15 · React Router con URLs limpias y por idioma — Aprobada (10/12/2026)

React Router 8 en modo de datos. El español no lleva prefijo, y el inglés y el portugués llevan el suyo, con la ruta y el slug traducidos:

| Pantalla | Español           | Inglés                | Portugués            |
| -------- | ----------------- | --------------------- | -------------------- |
| Maqueta  | `/`               | `/en`                 | `/pt`                |
| Lugar    | `/lugar/catedral` | `/en/place/cathedral` | `/pt/local/catedral` |
| Acerca   | `/acerca`         | `/en/about`           | `/pt/sobre`          |

Vercel sirve el HTML de cada ruta (ver D-23) y redirige el resto a `index.html`. La URL es la fuente de verdad del idioma y del lugar abierto. Al cambiar de idioma se va a la misma pantalla en el otro idioma, sin mover la cámara.

### D-16 · Zustand para el estado compartido — Aprobada (10/12/2026)

Un store pequeño con lo que la maqueta y la interfaz comparten: lugar resaltado, ambiente de luz, filtros de la leyenda, modo de cámara y elemento seguido. La maqueta y la interfaz no se importan entre sí: solo se comunican a través del store y de la URL.

### D-17 · Estilo visual: «Plano antiguo» — Aprobada (10/12/2026)

La maqueta parece un plano de cartógrafo del siglo XVIII que ha cobrado volumen: papel envejecido, tinta sepia, sombras con rayado y aguadas de acuarela. Se descartaron «Maqueta de papel», «Piedra y cal» y «Atardecer en la dehesa». Cómo se construye, en [04 · Estilo](04-estilo.md#estilo-elegido-d--plano-antiguo).

Como es la opción que más trabajo lleva, la Fase 2 empieza con una **prueba de estilo** sobre la Plaza de San Pedro y un tramo de muralla. Se aprueba con capturas antes de aplicarla a toda la ciudad.

### D-18 · Presupuesto de rendimiento — Aprobada (10/12/2026)

| Medida                            | Objetivo                     |
| --------------------------------- | ---------------------------- |
| Fotogramas en ordenador           | 60 fps                       |
| Fotogramas en móvil de gama media | 30 fps o más                 |
| Llamadas de dibujo por fotograma  | Menos de 150                 |
| Peso inicial (JS + datos, gzip)   | Menos de 1,5 MB              |
| Lighthouse                        | 90 o más en las cuatro áreas |

Se consigue fusionando la geometría estática por barrios, con `InstancedMesh` para todo lo repetido (ventanas, árboles, farolas, personas) y bajando la resolución sola si el dispositivo no llega. Los textos de cada idioma se cargan solo cuando se usan.

### D-19 · Tests en todos los niveles — Aprobada (10/12/2026)

Lógica pura, script del plano, escena 3D, interfaz, recorridos completos en los tres idiomas, capturas de referencia y presupuesto de rendimiento. Detalle en [05 · Tests](05-tests.md).

### D-20 · Calidad y publicación como en los demás proyectos — Aprobada (10/12/2026)

TypeScript estricto, ESLint con reglas de capas, Prettier, husky + commitlint, CI en GitHub Actions y publicación en Vercel. Una rama por fase y cada fase se integra en `main` cuando la apruebas.

### D-21 · Fuentes alojadas en el propio sitio — Aprobada (10/12/2026)

Las tipografías se sirven con Fontsource desde el propio dominio, no desde Google Fonts, para no enviar datos de los visitantes a terceros: `@fontsource/im-fell-english` y `@fontsource-variable/eb-garamond`, ambas con licencia OFL. Las dos cubren las letras del español y del portugués (ñ, ç, ã, õ y tildes).

### D-22 · Idiomas con diccionarios tipados propios — Aprobada (10/12/2026)

Para tres idiomas y unos pocos cientos de textos no hace falta i18next ni react-intl:

- Cada idioma es un módulo de TypeScript en `src/content/{es,en,pt}/`. El español define la forma y los otros dos tienen que cumplirla, así que **un texto que falte en inglés o portugués es un error de compilación**.
- Números, fechas y plurales con las APIs `Intl` del navegador.
- El idioma sale de la URL. En la primera visita a `/` se propone el del navegador con un aviso discreto, sin redirigir a la fuerza, y la elección se guarda en `localStorage`.
- El español va en el paquete principal porque es el idioma por defecto. El inglés y el portugués se cargan con `import()` dinámico en el loader de su ruta, así que quien visita en español no los descarga.

### D-23 · Cabeceras estáticas por ruta, generadas al construir — Aprobada (15/12/2026)

WhatsApp, LinkedIn y otras redes leen el título, la descripción y la imagen del HTML sin ejecutar JavaScript, así que lo que pone React no les llega. Al construir, un script copia `index.html` una vez por ruta con su `lang`, título, descripción, `canonical`, `hreflang` y etiquetas Open Graph y de Twitter. No es renderizado en servidor: la página sigue vacía hasta que carga la aplicación, que es lo mismo que hoy. Las imágenes se generan aparte, a mano, porque necesitan la GPU del ordenador y cambian poco.

### D-24 · Semáforos y miradores de OpenStreetMap, farolas por cálculo — Aprobada (15/12/2026)

OpenStreetMap tiene registrados 6 semáforos en la maqueta: cinco en el cruce de la avenida de Extremadura con la avenida del Puente Nuevo y la calle Cáceres, al nordeste de la muralla, y uno más abajo en la avenida del Puente Nuevo. Se usan tal cual, con su posición real. Los miradores a los lados de la Catedral también están: «Mirador de la Catedral» y «Paisajes del Valle del Alagón» (`tourism=viewpoint`), a 10–14 m de los cortes de la muralla. En cambio, solo hay 2 farolas registradas, así que las farolas se siguen colocando por cálculo, ahora con dos modelos según la calle.

### D-25 · Coches que paran en rojo, sin perder la posición en función del tiempo — Aprobada (15/12/2026)

Hoy la posición de cada persona, coche y cigüeña es una función pura del tiempo de la vida, y eso permite congelar la escena con `?prueba` y comprobarla en los tests. Los semáforos siguen un ciclo fijo que también depende solo de ese tiempo, y cada coche calcula su avance con las paradas en rojo que le tocan por el camino. Así el mismo instante da siempre la misma escena, con o sin semáforos.

### D-26 · Sonido con grabaciones reales y volumen por distancia — Aprobada (16/12/2026)

El sonido usa la Web Audio API con grabaciones reales con licencia libre, no sonidos sintetizados: unas campanas o unas cigüeñas hechas por código suenan a juguete. Cada sonido tiene su sitio en la maqueta y su volumen depende de la distancia a la cámara. Las horas de las campanas y el silencio nocturno de las cigüeñas son funciones puras de la hora de Coria, en `domain`, con tests. El sonido empieza apagado y sus ficheros solo se descargan al encenderlo, así que no pesa en la primera carga.

### D-27 · Modo Sanjuanes por fechas, con interruptor — Aprobada (16/12/2026)

El modo Sanjuanes se enciende solo del 23 al 29 de junio en la hora de Coria, como la noche se enciende sola al ponerse el sol, y un interruptor permite verlo el resto del año. El recorrido del encierro se define como una lista de calles del plano de OpenStreetMap, y un test comprueba que forman un camino continuo. El toro sigue las mismas reglas que la gente y los coches: su posición es una función pura del tiempo, así que la escena congelada con `?prueba` sigue siendo comprobable.

### D-28 · El castillo iluminado, menos que la Catedral — Aprobada (16/12/2026)

El castillo usa el mismo foco y las mismas luces en el suelo que la Catedral, cada uno con su intensidad en los tokens. La Catedral baja un poco y el castillo queda por debajo de ella, como en la realidad. Un test comprueba que la Catedral siempre está más iluminada.

### D-29 · Con `?prueba`, dibujar solo cuando algo cambia — Aprobada (16/12/2026)

En modo prueba la vida está congelada, así que redibujar 60 veces por segundo no aporta nada y, con WebGL por software en el CI, hace que cada paso de Playwright tarde segundos. Con `?prueba` el lienzo pasa a `frameloop="demand"` y se pide un fotograma cuando cambian la cámara, la noche, la calidad, el lugar abierto o un gancho de test. Fuera de `?prueba` no cambia nada. Si algún efecto no se puede adaptar sin trucos, la alternativa es bajar en modo prueba el tamaño del mapa de sombras y la densidad de píxeles, comprobando que las capturas siguen siendo fieles.

### D-30 · Tráfico con carriles y filas, y peatones por las aceras — Aprobada (18/12/2026)

Los coches eran demasiado grandes, se metían unos dentro de otros en las calles de doble sentido y en los semáforos, y los paseantes cruzaban por mitad de la calzada. Ahora:

- **Coches, personas y cigüeñas a escala real** de cerca (coches de 4,2 m, personas de 1,7 m y cigüeñas de unos 2 m de envergadura), y como mucho 1,5 veces más grandes de lejos.
- **Sentido de las calles**: `data:build` guarda `oneway` de OpenStreetMap. Los coches respetan el sentido único, van por su carril derecho en las calles de doble sentido y por el centro en las de sentido único. La red de coches usa todas las calles de fuera de la muralla, también las de fuera del disco, para que los circuitos se cierren; los coches que salen del disco se ocultan. Se quitan los fondos de saco y, donde a un coche solo le quedaría dar la vuelta, el tramo pasa a ser de salida.
- **Filas y cruces**: el avance de los coches se simula en pasos de 0,1 s. Cada coche frena ante el que tiene delante, ante un semáforo en rojo, ante el ámbar si aún puede parar y ante un paso de peatones ocupado. En los cruces pasa primero quien llega antes. Si varios coches se bloquean en círculo, pasa uno: primero el que solo está cediendo el paso, y si no hay ninguno, el de menor número.
- **Aceras y pasos de peatones**: los paseantes van por aceras a cada lado de las calles con tráfico y solo las cruzan por los pasos de peatones. Los pasos son los 6 semáforos de OpenStreetMap y 24 pasos de cebra situados a mano sobre la ortofoto PNOA del IGN, que se dibujan en el plano. En los semáforos los peatones esperan su verde, que es el rojo de los coches. Donde OpenStreetMap dibuja la calle hasta la fachada, la acera se aparta medio metro de los muros y el carril de los coches se acerca al centro, para que nadie atraviese una casa.

La escena sigue siendo la misma para el mismo instante: la simulación arranca 20 s antes, desde la posición que tendría cada coche con la calle libre, y de ahí avanza siempre igual. Por eso `?prueba` y los tests siguen funcionando.

### D-31 · Visitas con Vercel Web Analytics — Aprobada (30/12/2026)

Las visitas se cuentan con `@vercel/analytics`, que no usa cookies ni guarda datos que identifiquen a nadie, así que la web no necesita un aviso. El script se carga aparte, después de pintar la página, y solo en la web publicada: `vite.config.ts` lo activa cuando `VERCEL_ENV` es `production`. En desarrollo, en los tests y en las vistas previas de Vercel no se carga nada.
