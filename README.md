# Coria, la ciudad amurallada, en miniatura

Maqueta 3D interactiva del recinto amurallado de Coria (Cáceres), dibujada como un plano antiguo y levantada en volumen con el plano real de OpenStreetMap y el relieve del Instituto Geográfico Nacional.

El proyecto está en construcción. El plan completo está en [`docs/`](docs/00-decisiones.md) y el avance por fases en [`docs/06-fases.md`](docs/06-fases.md).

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

Añadir `?prueba` a la URL en un build de desarrollo o de test congela la escena y expone `window.__coria` para los tests. Añadir `?sinwebgl` muestra la versión sin WebGL.

### Capturas de referencia

Las capturas solo se comparan en Linux, en el CI. La primera ejecución las crea y las sube como artefacto `visual-references`; para fijarlas, se descargan y se guardan en `e2e/__screenshots__/`. Para regenerarlas todas, se lanza el workflow a mano con `update_snapshots`.

## Licencias

- Código: [MIT](LICENSE).
- Datos del mapa: © colaboradores de OpenStreetMap, bajo ODbL (detalle en [src/data/LICENSE.md](src/data/LICENSE.md)).
- Relieve: MDT05 © Instituto Geográfico Nacional, bajo CC BY 4.0.
- Tipografías: IM Fell English y EB Garamond, bajo OFL.
