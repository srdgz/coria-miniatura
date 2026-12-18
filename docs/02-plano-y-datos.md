# 02 · Plano y datos

Documentos relacionados: [00 · Decisiones](00-decisiones.md) · [01 · Alcance](01-alcance.md) · [03 · Arquitectura](03-arquitectura.md) · [04 · Estilo](04-estilo.md) · [05 · Tests](05-tests.md) · [06 · Fases](06-fases.md)

## Qué hay en OpenStreetMap

Consulta hecha con Overpass el 10/12/2026 sobre el recinto amurallado y su borde:

| Dato                                    | Cantidad                                                                                |
| --------------------------------------- | --------------------------------------------------------------------------------------- |
| Tramos de muralla (`barrier=city_wall`) | 11, siete de ellos con planta de edificio                                               |
| Edificios                               | 366, de los que 86 tienen altura y 89 número de plantas                                 |
| Tramos de calle                         | 154, con 74 nombres distintos                                                           |
| Tipos de calle                          | 53 de convivencia, 38 residenciales, 33 peatonales, 11 escaleras, 7 principales y otras |
| Árboles sueltos                         | 71, más 9 hileras de árboles                                                            |
| Zonas verdes                            | 33 de césped, huertos, monte bajo y una arboleda                                        |
| Agua                                    | El río Alagón, 5 arroyos y 4 superficies de agua                                        |
| Portales (`entrance`)                   | 120                                                                                     |

La muralla ocupa de 39,9814° a 39,9846° de latitud y de −6,5386° a −6,5342° de longitud: unos **375 × 355 m**.

Hay datos de sobra para que el plano se reconozca. Las alturas que faltan se estiman (ver más abajo).

## Zona de la maqueta

| Límite | Valor    |
| ------ | -------- |
| Sur    | 39,9755° |
| Norte  | 39,9855° |
| Oeste  | −6,5410° |
| Este   | −6,5320° |

Unos 1.110 m de norte a sur y 770 m de este a oeste. El borde sur pasa la otra orilla del Alagón, que hoy corre entre 100 y 200 m al sur del Puente Medieval. Dentro de la muralla se usa todo el detalle. Fuera, las plantas se simplifican un poco más y se recortan en el borde de la base de la maqueta.

## Proceso

```
npm run data:fetch   Overpass → data/raw/coria.osm.json
                     WCS del IGN → data/raw/coria.mdt05.tif
npm run data:build   data/raw → src/data/city/coria.city.json + src/data/terrain/coria.terrain.bin
npm run data:photos  Commons → src/data/photos/*.webp + photos.json
```

La consulta a Overpass pide también los semáforos (`highway=traffic_signals` y `crossing=traffic_signals`); los miradores ya llegan con `tourism`. `data:build` los guarda en `coria.city.json` como dos listas de puntos, `signals` y `viewpoints`.

Los datos en bruto se guardan en el repositorio para que `data:build` sea reproducible sin conexión y para que los tests trabajen con datos reales. El GeoTIFF del relieve pesa unos 64 KB.

### Pasos de `data:build`

1. **Leer** el JSON de Overpass, pedido con `out geom` para que cada vía traiga ya sus coordenadas. Los multipolígonos (edificios con patio) se montan con un conversor propio y probado. Se descarta `osmtogeojson` porque lleva desde 2022 en beta sin cambios.
2. **Proyectar** cada coordenada a metros en un plano local con origen en el centro del recinto. A esta escala basta una proyección equirectangular centrada (error por debajo de 1 cm). Eje X hacia el este y eje Z hacia el sur, como en Three.js.
3. **Recortar** al rectángulo de la maqueta.
4. **Simplificar** las plantas con tolerancia de 0,3 m y quitar los puntos repetidos y los polígonos degenerados.
5. **Clasificar**:
   - Edificios: normales, lugar destacado (por id de OSM), tramo de muralla.
   - Calles: ancho según el tipo, con el pavimento según sea peatonal, de convivencia o con tráfico.
   - Naturaleza: árboles, hileras, zonas verdes, agua.
6. **Estimar alturas**:
   - Con `height`, se usa tal cual.
   - Con `building:levels`, 3,2 m por planta más 1 m de cubierta.
   - Los templos sin datos (`building` = `cathedral`, `church` o `chapel`) se estiman en 20, 14 y 8 m. Se marcan con `worship: true` para que no lleven ventanas de vivienda.
   - Sin nada, según la superficie de la planta: de 2 a 3 plantas dentro de la muralla y de 1 a 4 fuera. La elección es determinista (se basa en el id de OSM), así que el resultado es siempre el mismo.
7. **Tejados**: a dos, tres o cuatro aguas, salvo que OSM indique otra cosa en `roof:shape` (`side_hipped` es el de tres aguas). Las plantas casi cuadradas llevan cuatro aguas. En las alargadas se reparte de forma determinista por el id de OSM: un 45 % a dos aguas, un 30 % a tres y un 25 % a cuatro. Al montar la escena, los faldones se calculan sobre el rectángulo mínimo que contiene la planta, con la cumbrera a lo largo del lado largo, una pendiente de 25° y como mucho 3,5 m de altura de cumbrera sobre el alero. El alero queda 1 m por debajo de la altura del edificio.
8. **Grafo de calles** para las rutas de personas y coches: nodos en los cruces y aristas con longitud y tipo. Solo entra la red principal: los trozos que en OpenStreetMap no se unen a ninguna calle (cinco dentro de la muralla, a entre 10 y 33 m de la red) se dibujan, pero no sirven para las rutas.
9. **Asentar en el terreno** (ver [Terreno](#terreno)): cada edificio guarda la cota de su base. Las calles y la muralla se guardan simplificadas y se densifican cada 2 m al montar la escena, para que el JSON no crezca.
10. **Validar** con un esquema de Zod y escribir el JSON con 2 decimales en las coordenadas.

### Formato de salida

```ts
type CityData = {
  meta: { source: "OpenStreetMap"; fetchedAt: string; bbox: Bbox; origin: LatLon };
  walledArea: Ring;
  buildings: {
    id: number;
    footprint: Ring;
    holes: Ring[];
    base: number;
    height: number;
    roof: "flat" | "gabled" | "side-hipped" | "hipped" | "pyramidal";
    zone: "intramuros" | "extramuros";
    worship?: true;
  }[];
  walls: {
    id: number;
    outline: { type: "ring"; points: Ring } | { type: "line"; points: Line };
    height: number;
    thickness: number;
  }[];
  streets: { id: number; name?: string; kind: StreetKind; line: Line; width: number; bridge?: true }[];
  streetGraph: { nodes: Point[]; edges: [from: number, to: number, length: number, kind: StreetKind][] };
  nature: {
    trees: Point[];
    treeRows: Line[];
    green: { kind: GreenKind; ring: Ring }[];
    water: Ring[];
    river: Line[];
  };
};
```

- `walledArea` es el contorno del recinto, sacado de los tramos de muralla. Decide qué edificios están dentro.
- Cada calle se parte en los cruces, así que un mismo id de OSM puede aparecer en varios tramos.
- Los lugares destacados se enlazan con sus edificios en la Fase 3.

El JSON pesa 165 KB sin comprimir y 40 KB con gzip.

## Terreno

Relieve real, según D-14.

### Origen

El servicio WCS de elevaciones del IGN (`servicios.idee.es/wcs-inspire/mdt`), cobertura `Elevacion4258_5`: el MDT de 5 m en coordenadas geográficas ETRS89. Se pide justo el rectángulo de la maqueta en GeoTIFF, sin claves ni registro. Prueba del 10/12/2026:

- Respuesta de **200 × 222 celdas** para la zona de la maqueta (unos 4 × 5 m cada una), en enteros de 16 bits.
- Altitudes entre **218 y 268 m**: 263 m en la Catedral, 264 m en la Plaza de San Pedro y 223 m en el Puente Medieval.

### Proceso

1. **Leer** el GeoTIFF con la librería `geotiff` (solo en el script, no en la web).
2. **Suavizar**: el servicio da metros enteros, así que un desenfoque gaussiano de una celda quita los escalones sin cambiar la forma del cerro. El cambio se limita a 1 m por punto, para no rebajar los taludes.
3. **Guardar** en `coria.terrain.bin`: las alturas en decímetros como `Uint16`, más una cabecera de 32 bytes con el tamaño y los límites en metros (89 KB, 25 KB con gzip).
4. **Consultar**: `domain/terrain` da la altura de cualquier punto con interpolación bilineal. La usan el script (para asentar edificios y calles) y la web (para personas, coches y la cámara), así que siempre coinciden.

### Cómo se apoya la ciudad

- **Edificios**: la base va a la cota más baja de su planta, y en las pendientes se ve un zócalo de piedra hasta el suelo, como en las casas reales del cerro.
- **Calles y escaleras**: siguen el terreno punto a punto.
- **Muralla**: su coronación sigue la pendiente y la base se apoya en el terreno, que es lo que hace que se vea como un recinto sobre un cerro.
- **Río, agua y zonas verdes**: se pintan en una textura sobre el propio terreno, así quedan a su cota real sin triángulos de más.
- **Borde de la maqueta**: el terreno se corta en vertical y deja ver su sección con estratos dibujados a tinta.

### Si hiciera falta más detalle

El CNIG publica un MDT de 2 m obtenido con LiDAR, pero solo en descarga manual por hojas. Se valora solo si en la Fase 1 los 5 m no bastan para las escaleras y taludes del casco antiguo.

## Fotos

`data:photos` lee una lista elegida a mano (`src/content/photos.ts`, con el nombre de archivo de Commons de cada foto) y por cada foto guarda:

- Una miniatura WebP de 800 px en `src/data/photos/`.
- El autor, la licencia y el enlace original en `photos.json`.

Solo se usan fotos con licencias que permiten reutilizarlas (CC0, CC BY, CC BY-SA o dominio público). El script consulta la licencia en la API de Commons y se detiene si alguna no lo permite; las miniaturas se generan con `sharp`.

Las fuentes de los textos de cada ficha están en `src/content/sources.ts`, compartidas por los tres idiomas.

## Licencias de los datos

- **OpenStreetMap** (ODbL): se muestra «© Colaboradores de OpenStreetMap» en la maqueta y en `/acerca`. `coria.city.json` es una base de datos derivada y queda bajo ODbL; se indica en `src/data/LICENSE.md`, aparte de la licencia MIT del código.
- **IGN** (CC BY 4.0): «MDT05 y PNOA © Instituto Geográfico Nacional», junto a la de OpenStreetMap y en `/acerca`. La ortofoto PNOA solo se ha usado para situar los pasos de peatones.
- **Fotos de Commons**: autor y licencia de cada una en la galería y en `/acerca`.
