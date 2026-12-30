# 03 · Arquitectura

Documentos relacionados: [00 · Decisiones](00-decisiones.md) · [01 · Alcance](01-alcance.md) · [02 · Plano y datos](02-plano-y-datos.md) · [04 · Estilo](04-estilo.md) · [05 · Tests](05-tests.md) · [06 · Fases](06-fases.md)

## Stack

Versiones estables consultadas el 10/12/2026. Se fijan en la Fase 0.

| Pieza                  | Elección                                                                                      | Versión |
| ---------------------- | --------------------------------------------------------------------------------------------- | ------- |
| Interfaz               | React + React DOM                                                                             | 19.3    |
| 3D                     | Three.js                                                                                      | 0.187   |
| 3D en React            | @react-three/fiber                                                                            | 9.8     |
| Utilidades 3D          | @react-three/drei (`CameraControls`, `Instances`, `Bvh`, `PerformanceMonitor`, `AdaptiveDpr`) | 10.7    |
| Rutas                  | React Router, modo de datos, con rutas por idioma                                             | 8.5     |
| Idiomas                | Diccionarios tipados propios y APIs `Intl` (sin i18next)                                      | —       |
| Estado                 | Zustand                                                                                       | 5.1     |
| Validación de datos    | Zod                                                                                           | 4.6     |
| Build                  | Vite + @vitejs/plugin-react                                                                   | 8.4     |
| Lenguaje               | TypeScript estricto, fijado en ~6.0 porque typescript-eslint aún no admite la 7               | 6.0     |
| Estilos de la interfaz | CSS Modules con variables CSS generadas desde los tokens del estilo                           | —       |
| Tipografías            | Fontsource: IM Fell English y EB Garamond variable                                            | 5.3     |
| Sombreado              | Shaders propios en GLSL inyectados con `onBeforeCompile` (papel, tinta, rayado y aguada)      | —       |
| Script del plano       | Node 24 ejecutando TypeScript directamente, Turf para simplificar y sharp para las fotos      | —       |

No se usa GSAP: `CameraControls` ya hace los vuelos de cámara con suavizado, y las animaciones de la interfaz son transiciones CSS. Tampoco hace falta postprocesado: el estilo «Plano antiguo» se resuelve en los propios materiales (ver [04 · Estilo](04-estilo.md#cómo-se-dibuja-en-3d)).

## Capas

```
scripts/
├── data/                  Proceso del plano y del relieve: fetch, build y photos (ver 02 · Plano y datos)
├── prerender.ts           Tras el build: un HTML por ruta con sus cabeceras, sitemap.xml y robots.txt
├── media.ts               A mano: imágenes para compartir y capturas y GIF del README
└── check-bundle.ts        Peso del build frente al presupuesto

src/
├── domain/                TypeScript puro: sin React, sin Three.js, sin navegador
│   ├── geo/               Proyección a metros, polígonos, simplificación y área
│   ├── city/              Tipos de CityData, alturas, tejados, ancho de calles, farolas (de pie o de pared) y barandillas de los miradores
│   ├── terrain/           Lectura de la malla de alturas e interpolación bilineal en cualquier punto
│   ├── landmarks/         Catálogo de lugares con id estable, categorías, orden y navegación anterior/siguiente
│   ├── i18n/              Idiomas admitidos, slugs y rutas traducidas, y paso de una URL a su equivalente en otro idioma
│   ├── life/              Rutas sobre el grafo de calles, paseantes, coches, semáforos y vuelo de cigüeñas
│   ├── sky/               Posición del sol para Coria, amanecer y anochecer
│   ├── camera/            Encuadres: vista general, vista de cada lugar y límites de la cámara
│   ├── seo/               Cabeceras de cada ruta: título, descripción, canonical, hreflang y Open Graph
│   └── random.ts          Generador aleatorio con semilla, para que todo sea reproducible
├── data/                  Datos generados (city, terrain, photos); nunca se editan a mano
├── content/               Textos de la interfaz, fichas y créditos
│   ├── es/                Origen: define la forma de todos los textos
│   ├── en/                Tiene que cumplir la forma del español
│   ├── pt/                Tiene que cumplir la forma del español
│   └── photos.ts          Fotos elegidas de Commons, comunes a los tres idiomas
├── theme/                 Tokens del estilo elegido: colores, materiales, luces y tipografías
├── state/                 Store de Zustand y selectores
├── scene/                 Todo lo que depende de React Three Fiber
│   ├── Experience.tsx     Canvas, luces, cámara y montaje de la ciudad
│   ├── city/              Edificios fusionados por zona con sus tejados, muralla y puentes
│   ├── landmarks/         Un componente por lugar (Catedral, Castillo, …) y su resaltado
│   ├── nature/            Terreno, río, árboles y zonas verdes
│   ├── life/              Personas, coches, cigüeñas, nubes y banderas
│   ├── environment/       Cielo, sol, luna, niebla y farolas
│   ├── camera/            CameraRig: sincroniza la URL y el store con CameraControls
│   ├── interaction/       Paso del ratón, clic y teclado sobre la maqueta
│   ├── cartography/       Rótulos de calles
│   ├── night/             Paso de día a noche y luz de la Catedral
│   ├── street/            Farolas, semáforos y barandillas, instanciados
│   └── materials/         Papel, tinta, rayado y aguada: los fragmentos GLSL y los materiales que los usan
├── ui/                    Componentes de interfaz normales (DOM)
│   ├── layout/            Barra superior, menús de lugares e idioma, interruptor de luz y hora de Coria
│   ├── about/             Página «Acerca de»: proceso, créditos y licencias
│   ├── controls/          Desplegable accesible y estilos comunes de los controles
│   ├── city/              Leyenda, «Explora la ciudad», ayuda, zoom y pausa de la vista general
│   ├── landmark-view/     Página de un lugar: portada, capítulos, fotos, ubicación, explora más y fuentes
│   ├── legend/            Leyenda y filtros
│   └── feedback/          Carga, sin WebGL y errores
├── routes/                Pantallas de React Router: Home, Landmark, About, NotFound, bajo un layout por idioma
├── platform/              Detección de WebGL, movimiento reducido, dispositivo táctil y ganchos de prueba
└── app/                   main.tsx, router, proveedores y ErrorBoundary
```

### Reglas de dependencia

Se comprueban con `eslint-plugin-boundaries`, así que el CI falla si alguien las rompe.

| Capa      | Puede importar                                            |
| --------- | --------------------------------------------------------- |
| `domain`  | Nada de fuera de `domain`                                 |
| `data`    | `domain` (solo tipos)                                     |
| `content` | `domain` (solo tipos)                                     |
| `theme`   | `domain` (solo tipos)                                     |
| `state`   | `domain`                                                  |
| `scene`   | `domain`, `data`, `content`, `theme`, `state`, `platform` |
| `ui`      | `domain`, `content`, `theme`, `state`, `platform`         |
| `routes`  | Todo lo anterior salvo `scripts`                          |
| `app`     | Todo lo anterior                                          |
| `scripts` | `domain`                                                  |

`scene` y `ui` no se importan entre sí: comparten el estado a través de `state` y la URL. El script del plano usa las mismas funciones de `domain` que la web, así que la proyección, el cálculo de alturas y la consulta del relieve solo se escriben una vez. `scene` lee de `content` solo los textos que se dibujan en 3D, como los rótulos.

## Flujo de una visita a `/en/place/cathedral`

1. El loader de la ruta `/en` carga los textos en inglés con `import()` dinámico. El layout de idioma los reparte por contexto y pone `lang="en-GB"` en el documento.
2. La ruta de lugar usa la misma pantalla que la maqueta, así que el canvas no se vuelve a montar. Esa pantalla traduce el slug `cathedral` al id estable del lugar con `domain/i18n`. Si no existe en ese idioma, muestra la 404.
3. La ruta guarda en el store el id del lugar abierto y pinta la página del lugar desde `content/en`.
4. `CameraRig` ve el cambio y pide a `domain/camera` el encuadre de la Catedral, descontando la parte de la pantalla que tapa el texto (a la izquierda en el ordenador, abajo en el móvil). Vuela hasta él, o corta directamente con movimiento reducido.
   Un clic en la maqueta no navega desde `scene`: deja en el store el lugar pedido y la pantalla navega a su URL.
5. `scene/landmarks` resalta la Catedral y apaga un poco lo demás.
6. Al volver a la ciudad, la ruta navega a `/en` y la cámara vuelve a la vista general.

7. Si se cambia a portugués, `domain/i18n` da la URL equivalente (`/pt/local/catedral`). Como el id del lugar no cambia, la cámara no se mueve.

## Luz y vida

- La luz vive en el store (`lighting`). `domain/sky` calcula el amanecer y el anochecer de Coria y `domain/view` decide la luz de cada momento: la del sol, salvo que la persona haya elegido otra antes del siguiente cambio. Esa elección se guarda en `localStorage` con su fecha de caducidad. Un temporizador en `app` cambia la luz al llegar el amanecer o el anochecer.
- La interfaz cambia sus variables CSS; la maqueta funde un uniforme compartido por todos los materiales (`nightUniform`), sin recompilar shaders. Las ventanas se encienden según ese mismo uniforme, cada una con su umbral, así que se van encendiendo poco a poco; de lejos cada fachada aporta solo la luz que cubren sus ventanas.
- El zoom y el reinicio de la vista llegan a `CameraRig` como peticiones en el store (`viewRequest`).
- `domain/life` da la posición de cada persona, coche y cigüeña como función pura del tiempo: cada una recorre un circuito cerrado sacado con semilla del grafo de calles (o un vuelo circular desde su nido), así que la misma semilla da siempre el mismo recorrido. `scene/life` aplica esas posiciones en un `useFrame` por sistema, sobre `InstancedMesh`.
- La red de coches junta todas las calles con tráfico de fuera de la muralla, también las de convivencia y los puentes de la carretera, con el sentido único de OpenStreetMap. Los semáforos (`domain/life/signals`) tienen un ciclo fijo en función del tiempo de la vida. `domain/life/traffic` simula el avance de los coches en pasos cortos, con carriles, filas, semáforos y pasos de peatones, y `scene/life/motion` lo guarda para no repetirlo en cada fotograma (ver D-30).
- Los paseantes de fuera de la muralla andan por la red de aceras de `domain/life/sidewalks`, que cruza las calles solo en los pasos de peatones de `domain/life/crossings`. `domain/life/facades` indexa las plantas de los edificios para que aceras, caminos y carriles no se metan en ellos.
- Las cigüeñas reciben la hora del último anochecer en el tiempo de la vida: si a esa hora estaban volando, terminan el vuelo; después se quedan en el nido hasta que vuelve el día.
- Los habitantes no reciben clics. El reloj de la vida (`lifeClock`) se para con la pausa.

## Rendimiento

- **Geometría estática fusionada** por zona (intramuros norte, intramuros sur, extramuros) con `mergeGeometries`: unas pocas llamadas de dibujo para cientos de edificios.
- **InstancedMesh** para árboles, farolas, personas, coches y cigüeñas. Las ventanas no son geometría: las dibuja el shader del rayado sobre las fachadas.
- **Colores de vértice** en lugar de muchos materiales distintos, con 4 o 5 materiales en toda la escena.
- **Contornos de tinta fusionados**: las aristas de cada zona van en un solo `LineSegments`.
- **Sombra de las nubes por vértice**: se calcula en el vertex shader y se interpola, porque es tan suave que no necesita hacerse píxel a píxel. Cada ventana saca su encendido, su tono y su intensidad de un mismo número aleatorio. Con WebGL por software, como en la CI, cada operación por píxel cuenta.
- **Resolución y rayado adaptativos**: si `PerformanceMonitor` (en `QualityMonitor`) detecta que no se llega a 30 fps, primero baja la resolución por pasos (2 → 1,5 → 1). Si aun así no llega, los materiales cambian a sombreado plano a dos tonos sin rayado (`MeshToonMaterial`). Cada paso es de una sola vez y no se vuelve atrás. Con `?prueba` el monitor no se monta, para que las capturas no dependan de la máquina. Con `?fps` se ve un contador de fotogramas.
- **Sombras** de una sola luz direccional, con un mapa de sombras ajustado al encuadre y actualizado solo cuando cambia el sol.
- **Raycasting** limitado a los lugares. `Bvh` solo se añade si medir el toque en el móvil demuestra que hace falta.
- **Carga en dos pasos**: primero la interfaz y la base de la maqueta, y después el JSON de la ciudad con `import()` dinámico y una animación de construcción.
- La animación de la vida se calcula en `domain/life` con funciones puras de tiempo y se aplica en un único `useFrame` por sistema.

- **Arranque sin bloqueos**: ninguna tarea debe ocupar el hilo principal más de 50 ms en un ordenador, porque Lighthouse simula un móvil cuatro veces más lento y mide justo eso (TBT).
  - `platform/webgl` despierta la gráfica en un worker y espera a que la página haya pintado antes de comprobar WebGL. Preguntarlo sin más deja la página parada unos 300 ms.
  - `ShaderWarmup` compila los shaders en segundo plano y el primer fotograma espera a que estén.
  - Los cálculos largos van repartidos en componentes (zonas de edificios, nubes, carreteras, aceras, habitantes), porque React solo puede ceder el paso entre un componente y otro. El tráfico se prepara en tramos cortos con `motion.prepare`.
  - `scene/geometry/edges` saca las mismas aristas que `EdgesGeometry` de three en la mitad de tiempo.

## Errores y casos límite

- **Sin WebGL**: `platform/webgl` lo detecta antes de montar el canvas y `ui/feedback` muestra la imagen fija con la lista de lugares.
- **Fallo en la escena**: un ErrorBoundary alrededor del canvas muestra el mismo modo sin WebGL, y la interfaz sigue funcionando.
- **Pérdida de contexto WebGL** (habitual en móviles al cambiar de app): al oír `webglcontextlost` se muestra «Recuperando la maqueta…». Con `webglcontextrestored` la escena vuelve a dibujarse con la cámara y el lugar que tenía, porque los dos viven en el store y en la URL. Si en 5 s no vuelve, se pasa al modo sin WebGL con un botón para reintentar, que monta el canvas de nuevo.

## Modo de prueba

Con `?prueba` en la URL y solo en builds de desarrollo y de test (`import.meta.env.MODE !== "production"`):

- El tiempo se congela en una hora fija y la aleatoriedad usa una semilla fija.
- Los vuelos de cámara terminan al instante.
- `window.__coria` expone `renderer.info` (llamadas de dibujo y triángulos), el estado del store y los encuadres, para los tests E2E y de rendimiento.
- `document.body.dataset.sceneReady` marca cuándo la maqueta ha terminado de montarse.

En producción este código no se incluye en el bundle.
