# 05 · Tests

Documentos relacionados: [00 · Decisiones](00-decisiones.md) · [01 · Alcance](01-alcance.md) · [02 · Plano y datos](02-plano-y-datos.md) · [03 · Arquitectura](03-arquitectura.md) · [04 · Estilo](04-estilo.md) · [06 · Fases](06-fases.md)

Una web 3D es difícil de probar si toda la lógica está dentro de los componentes. Por eso la arquitectura saca a `domain` todo lo que se puede calcular sin dibujar, y cada nivel de tests cubre lo que el anterior no puede ver.

## Niveles

| Nivel           | Qué prueba                                     | Herramienta                                     | Dónde corre                               |
| --------------- | ---------------------------------------------- | ----------------------------------------------- | ----------------------------------------- |
| 1 · Lógica      | `domain` completo                              | Vitest                                          | Node                                      |
| 2 · Plano       | El script de datos y el JSON generado          | Vitest + Zod                                    | Node                                      |
| 3 · Escena      | Que los componentes 3D montan lo que deben     | Vitest + @react-three/test-renderer             | Node, sin WebGL                           |
| 4 · Interfaz    | Componentes DOM con interacción real           | Vitest en modo navegador + vitest-browser-react | Chromium con Playwright                   |
| 5 · Recorridos  | La web completa con WebGL real                 | Playwright + axe                                | Chromium, Firefox, WebKit y móvil emulado |
| 6 · Capturas    | Que la maqueta no cambia de aspecto sin querer | Playwright `toHaveScreenshot`                   | Chromium en Linux (CI)                    |
| 7 · Rendimiento | Presupuesto de D-18                            | Playwright + Lighthouse CI                      | Chromium                                  |

## 1 · Lógica

Cobertura mínima del **100 %** en `domain`, exigida por Vitest. Ejemplos:

- `geo`: la proyección de la esquina de la muralla da los metros esperados y vuelve a la misma coordenada; el área de un polígono conocido; la simplificación no da la vuelta a los polígonos.
- `city`: la estimación de alturas es determinista y respeta `height` y `building:levels`.
- `landmarks`: anterior y siguiente dan la vuelta en los extremos; todos los ids son únicos.
- `i18n`: cada lugar tiene slug en los tres idiomas, sin repetidos dentro de un idioma; cualquier URL de un idioma se traduce a su equivalente en los otros dos y vuelve a la original.
- `terrain`: la interpolación devuelve la cota exacta en los nodos de la malla y valores intermedios entre ellos; fuera de la maqueta da la cota del borde.
- `life`: un paseante nunca sale del grafo de calles; un coche nunca entra en una calle peatonal, en el Puente Medieval ni intramuros; misma semilla, mismo recorrido; cada circuito vuelve a su inicio.
- `life`: hay coches en la avenida de Extremadura, la carretera de Casillas, la calle del Hospital, la calle Lagares y la calle del Encierro; alguna persona cruza el Puente Medieval.
- `life`: un coche que llega a un semáforo en rojo se queda parado hasta el verde y luego sigue; en verde no para; la posición sigue siendo la misma para el mismo instante.
- `life`: un coche hace fila detrás del que está parado, se cruza con los que vienen de frente por su carril, cede en los cruces y espera en un paso de peatones ocupado; si dos coches se bloquean, uno pasa primero. Las calles de sentido único solo se recorren en su sentido.
- `life`: las aceras van a cada lado de las calles con tráfico, se unen en las esquinas, cruzan la calle solo en los pasos de peatones y no se meten en los edificios; los carriles se apartan de las fachadas.
- `life`: de noche ninguna cigüeña despega, y la que volaba al anochecer acaba en su nido.
- `city`: las farolas de pared quedan pegadas a una fachada y las de pie, dentro de la calle o la plaza, sin tocar edificios; la barandilla de cada mirador une los dos extremos del corte de la muralla.
- `landmarks`: los arcos de las cuatro puertas quedan fuera de la muralla real por las dos caras.
- `sky`: el sol de Coria sale y se pone a horas razonables en los solsticios y equinoccios (comparado con tablas publicadas, con margen de 2 minutos).
- `view`: la luz sigue al sol, y una elección de la persona dura justo hasta el siguiente amanecer o anochecer.
- `camera`: el encuadre de cada lugar deja el lugar dentro de la vista y la cámara por encima del terreno.
- `landmarks` y `camera`: dos marcadores a menos de un marcador de distancia se agrupan, también en cadena, y la cámara se acerca lo justo para separar el par más cercano.
- `seo`: cada ruta tiene su título y su descripción en su idioma, un `canonical` absoluto y `hreflang` recíprocos con los otros idiomas.
- `view`: las teclas de la cámara, y la resolución baja de 2 a 1,5 y a 1 antes de quitar el rayado.
- `theme`: los pares de colores de texto de la interfaz cumplen el contraste AA (4,5 : 1) y los de elementos gráficos, 3 : 1.

## 2 · Plano

- **Con un recorte real**: `scripts/data/__fixtures__/` guarda un trozo pequeño de la respuesta de Overpass (la Plaza de San Pedro y un tramo de muralla). El build de ese trozo se compara con una instantánea.
- **Contrato del JSON final**: `coria.city.json` se valida con el esquema de Zod.
- **Relieve con datos reales**: el build del GeoTIFF guardado da 263 ± 1 m en la Catedral y 223 ± 1 m en el Puente Medieval, y el suavizado no mueve ningún punto más de 1 m.
- **Reglas que deben cumplirse** en el JSON final:
  - Todo dentro del rectángulo de la maqueta.
  - Cada lugar destacado tiene su edificio o su punto, y su ficha en `content`.
  - La muralla rodea el recinto: sus tramos cierran el contorno con huecos solo en las puertas.
  - Alturas entre 2 y 40 m. Ningún edificio de OSM tiene la altura de la Catedral; su torre llega con su modelo propio en la Fase 3, y entonces la regla pasa a ser que es el edificio más alto.
  - El grafo de calles es conexo y llega a todo el recinto.
  - Ningún edificio queda flotando: su base está a la cota más baja del terreno bajo su planta, con 10 cm de margen.

### Textos

- TypeScript ya impide que falte un texto en inglés o portugués. Además, un test comprueba que ningún texto está vacío ni es igual al español, salvo una lista de excepciones (nombres propios).
- Cada lugar tiene ficha y fuentes en los tres idiomas.

## 3 · Escena

Sin navegador ni GPU, con el renderizador de pruebas de React Three Fiber:

- Cada lugar destacado monta su grupo con nombre y responde al clic actualizando el store.
- Los sistemas instanciados crean el número de instancias que indican los datos.
- Al cambiar el ambiente de luz cambian la intensidad y el color de las luces.
- Con un lugar resaltado, el resto de grupos recibe el material apagado.
- Hay tantas farolas, semáforos y tramos de barandilla como dicen los datos, y la luz de la Catedral sube con la noche.

## 4 · Interfaz

En Chromium real con el modo navegador de Vitest:

- La ficha muestra el contenido de cada lugar, y anterior y siguiente navegan.
- La leyenda filtra y lo anuncia al lector de pantalla.
- Toda la interfaz se maneja con teclado, con el foco visible y en orden.
- El aviso sin WebGL aparece cuando `platform/webgl` dice que no hay.
- En pantalla estrecha, la leyenda se desliza, muestra el degradado mientras hay más pastillas y desplaza la activa hasta verla entera.

## 5 · Recorridos

Contra el build de producción con `?prueba`:

- Abrir `/`, esperar a `data-scene-ready` y abrir la Catedral desde la lista: cambia la URL, aparece la ficha y la cámara termina en su encuadre.
- Con la ficha abierta, cambiar a inglés y a portugués: la URL pasa a `/en/place/cathedral` y a `/pt/local/catedral`, el atributo `lang` cambia y la cámara no se mueve.
- Cada recorrido principal se ejecuta en los tres idiomas.
- Entrar directamente a `/lugar/puente-medieval` y usar «Atrás» del navegador.
- Hacer clic sobre la maqueta en la posición proyectada de un lugar y comprobar que se abre su ficha.
- Cambiar a Noche y comprobar el estado de la escena.
- Un slug inexistente muestra la 404.
- El HTML de la portada, de una ficha y de «Acerca de», pedido sin JavaScript, trae su título, su descripción, su imagen y sus alternativas en los tres idiomas.
- «Acerca de» carga en los tres idiomas y enlaza al repositorio.
- En la página de un lugar, al bajar hasta Fotografías, Ubicación y Fuentes, el lugar sigue visible en la maqueta; «Desliza para explorar» lleva al siguiente capítulo.
- El Seminario Conciliar y la Cárcel Episcopal se abren desde la lista y desde su marcador, en los tres idiomas.
- Cada imagen de `public/og/` existe y mide 1200 × 630.
- Sin WebGL (Chromium con `--disable-gpu --disable-webgl`) se ve la imagen fija y las fichas funcionan.
- axe sin errores en todas las pantallas.
- La consola no muestra errores de compilación de shaders en ningún navegador.
- Con el rendimiento forzado a bajo, los materiales pasan al sombreado plano sin rayado.
- En la primera visita con el navegador en portugués o inglés se propone ese idioma, y la respuesta se recuerda.
- En el móvil emulado: tocar un marcador abre su lugar, arrastrar con un dedo gira la cámara y el doble toque la centra. En el Pixel 7, pellizcar con dos dedos acerca (los toques múltiples se envían por CDP, que solo tiene Chromium).
- Con el foco en la maqueta, las flechas y WASD mueven la cámara, y + y − acercan.
- En la vista general a 375 px, los marcadores que se solapan se agrupan, y tocar el grupo acerca la cámara hasta separarlos.
- Perder el contexto con `WEBGL_lose_context` y recuperarlo: la escena vuelve a estar lista con la misma cámara y sin errores en la consola. Si no se recupera, aparece el modo sin WebGL con el botón de reintentar.
- A 320 px de ancho y con el zoom al 200 % (una ventana de 1280 × 800 vista a 640 × 400), la página no se desplaza en horizontal y la barra superior no tapa «Coria» ni con un lugar abierto.
- Proyectos: escritorio Chromium, Firefox y WebKit; Pixel 7 y iPhone 15 emulados.
- Los móviles emulados se dibujan con densidad de píxeles 1. Con WebGL por software, la densidad real duplica el coste de cada fotograma y los tests del Pixel rozaban el tiempo límite en el CI. Las capturas del Pixel 7 sí usan su densidad real.

## 6 · Capturas

Con el tiempo congelado y la semilla fija (también la del ruido del papel), se guardan capturas de referencia de la vista general de día y de noche, del recinto amurallado de cerca, de la Catedral abierta y de la vista general en el Pixel 7. En el estilo «Plano antiguo» son la principal defensa: un cambio pequeño en un shader puede estropear el rayado sin que falle ningún otro test. Se generan y comparan **solo en el CI** (Linux), porque el dibujo de WebGL cambia un poco entre sistemas. Para actualizarlas, el CI tiene una ejecución manual que sube las capturas nuevas como artefacto.

## 7 · Rendimiento

- Un test E2E lee `window.__coria.renderer` en la vista general y falla si hay más de 150 llamadas de dibujo o más de 500.000 triángulos.
- Un script compara el peso del build con el presupuesto (1,5 MB con gzip): JavaScript, CSS y los datos de la ciudad y el relieve. Las fuentes y las fotos se cargan aparte y no cuentan.
- Un test mide cuánto tarda cada fotograma en el Pixel 7, con la Catedral abierta y WebGL por software, y lo escribe en el resumen del CI. Solo falla por encima de 1,5 s, el coste con el que los demás tests empiezan a agotar el tiempo; su función es avisar de una subida antes de llegar ahí. En el CI cada fotograma cuesta unas seis veces más que en un ordenador normal con el mismo WebGL por software.
- Lighthouse CI sobre el build: 90 o más en rendimiento, accesibilidad, buenas prácticas y SEO. El de rendimiento no basta: ha llegado a pasar en el CI con la web publicada en 70. Tras un cambio que afecte al arranque, hay que pasar Lighthouse también en un ordenador con tarjeta gráfica.

## Comandos

```
npm test              Niveles 1 a 3
npm run test:ui       Nivel 4
npm run test:e2e      Niveles 5 y 7 en local
npm run test:visual   Nivel 6 (pensado para el CI)
npm run check         Tipos, ESLint, Prettier y npm test
```

El CI ejecuta todo en cada pull request y en `main`.
