# Coria, la ciudad amurallada, en miniatura

[English](README.md) | **Español**

![La maqueta de Coria girando](docs/media/turn.gif)

Maqueta 3D interactiva del recinto amurallado de Coria (Cáceres), dibujada como un plano antiguo y levantada en volumen con el plano real de OpenStreetMap y el relieve del Instituto Geográfico Nacional.

**[Ver la maqueta](https://coria-miniatura.vercel.app)** · en español, [English](https://coria-miniatura.vercel.app/en) y [português](https://coria-miniatura.vercel.app/pt).

| De día                                               | De noche                                        |
| ---------------------------------------------------- | ----------------------------------------------- |
| ![La maqueta de día](docs/media/day.jpg)             | ![La maqueta de noche](docs/media/night.jpg)    |
| ![La ficha de la Catedral](docs/media/cathedral.jpg) | ![La maqueta en el móvil](docs/media/phone.jpg) |

## Qué se puede hacer

- Girar, acercar y recorrer la maqueta con el ratón, con los dedos o con el teclado.
- Abrir los diez lugares (la Catedral, el Castillo, la muralla, el Puente Medieval…) en una ficha con su historia, sus datos, fotos, su ubicación y sus fuentes.
- Ver la ciudad de día o de noche. Cambia sola con el amanecer y el anochecer reales de Coria, y de noche se encienden las farolas y se iluminan los monumentos.
- Mirar la vida de la ciudad: gente paseando, coches, cigüeñas y nubes, con un botón para pausarla.
- Escucharla: las campanas de la Catedral dan las horas de 8:00 a 22:00 y repican a mediodía, el río suena en el borde sur y las cigüeñas crotoran en sus nidos.
- Vivir los Sanjuanes (del 23 al 29 de junio): pañuelos rojos cruzando las calles, las talanqueras y los tendidos de la plaza de España con su gente, y el encierro siguiendo su recorrido real hasta el toril dos veces al día, a las 3:30 y a las 13:30. Se activa solo en esas fechas y se puede encender cualquier otro día.
- Usarla en español, inglés o portugués, en el móvil o en el ordenador, y con lector de pantalla (WCAG 2.2 AA).

## Cómo se hizo

- **Plano y relieve**: las calles, los edificios y la muralla salen de OpenStreetMap, y el relieve, del MDT05 del IGN. Los pasos de peatones se han situado a mano sobre la ortofoto PNOA del IGN. Se descargan y se procesan con los scripts de `scripts/data/`, así que la web no depende de ningún servicio externo.
- **Lugares**: los diez están modelados a mano en código, a partir de fotografías y planos.
- **Estilo**: papel, tinta sepia y un rayado que sigue la luz, hechos con shaders propios sobre los materiales de Three.js y sin posprocesado.
- **Sonido**: grabaciones cortas de Wikimedia Commons, mezcladas en el navegador con la Web Audio API. Su volumen depende de adónde se mire: el río sube cerca del puente y el bullicio de San Juan cerca de las talanqueras.
- **Arquitectura por capas**: `domain` (TypeScript puro, con el 100 % de cobertura), `scene` (React Three Fiber), `ui`, `content` y `routes`, con las dependencias entre ellas vigiladas por ESLint.
- **Especificación**: las decisiones, el alcance, la arquitectura, el estilo, los tests y las fases están en [`docs/`](docs/00-decisiones.md).

## Stack

Vite, React 19, React Three Fiber y drei, React Router, Zustand, Zod y TypeScript estricto. Tests con Vitest (Node y modo navegador), @react-three/test-renderer, Playwright con axe y Lighthouse CI.

## Puesta en marcha

Requiere Node 24.

```bash
npm install
npm run e2e:install
npm run dev
```

La web se abre en http://localhost:5190.

## Comandos

| Comando                   | Qué hace                                                              |
| ------------------------- | --------------------------------------------------------------------- |
| `npm run dev`             | Servidor de desarrollo                                                |
| `npm run build`           | Build de producción en `dist/`                                        |
| `npm run check`           | Tipos, ESLint, Prettier y tests de lógica y escena                    |
| `npm test`                | Tests de lógica, datos y escena 3D                                    |
| `npm run test:coverage`   | Cobertura de `src/domain`, que debe ser del 100 %                     |
| `npm run test:ui`         | Tests de interfaz en Chromium real                                    |
| `npm run test:e2e`        | Recorridos en Chromium, Firefox, WebKit, Pixel 7 e iPhone 15          |
| `npm run test:visual`     | Capturas de referencia (las válidas son las generadas en el CI)       |
| `npm run size`            | Peso del build con gzip frente al presupuesto de 1,5 MB               |
| `npm run test:lighthouse` | Lighthouse CI sobre `dist/`                                           |
| `npm run data:fetch`      | Descarga el plano de OpenStreetMap y el relieve del IGN a `data/raw/` |
| `npm run data:build`      | Genera `src/data/` a partir de `data/raw/`, sin conexión              |
| `npm run media`           | Imágenes para compartir de `public/og/` y capturas del README         |

Añadir `?prueba` a la URL en un build de desarrollo o de test congela la escena y expone `window.__coria` para los tests. Añadir `?sinwebgl` muestra la versión sin WebGL.

### Capturas de referencia

Las capturas solo se comparan en Linux, en el CI. La primera ejecución las crea y las sube como artefacto `visual-references`; para fijarlas, se descargan y se guardan en `e2e/__screenshots__/`. Para regenerarlas todas, se lanza el workflow a mano con `update_snapshots`.

## Publicación

Vercel publica `main` en https://coria-miniatura.vercel.app. Tras el build, `scripts/prerender.ts` escribe un HTML por ruta (tres idiomas × la maqueta, «Acerca de» y los diez lugares) con su título, descripción, enlaces `hreflang` y etiquetas Open Graph, para que el enlace se vea bien al compartirlo. También genera `sitemap.xml` y `robots.txt`.

Las visitas se cuentan con Vercel Web Analytics, sin cookies y solo en la web publicada (`VERCEL_ENV=production`).

Las imágenes para compartir y las capturas de este README se generan a mano con `npm run media` cuando cambia la maqueta, y se guardan en el repositorio.

## Licencias

- Código: [MIT](LICENSE).
- Datos del mapa: © colaboradores de OpenStreetMap, bajo ODbL (detalle en [src/data/LICENSE.md](src/data/LICENSE.md)).
- Relieve y pasos de peatones: MDT05 y PNOA © Instituto Geográfico Nacional, bajo CC BY 4.0.
- Fotos: de Wikimedia Commons, con su autor y su licencia en cada ficha y en «Acerca de».
- Sonidos: de Wikimedia Commons, con licencia CC0, de dominio público o CC BY-SA 3.0, con sus autores en [src/data/sounds/sounds.json](src/data/sounds/sounds.json).
- Tipografías: Newsreader, Atkinson Hyperlegible Next e IBM Plex Mono, bajo SIL Open Font License.
