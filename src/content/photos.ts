import type { LandmarkId } from "../domain/landmarks/catalogue.ts";

export const PHOTOS: Readonly<Record<LandmarkId, readonly string[]>> = {
  cathedral: ["Coria - Catedral, exteriores 16.jpg", "Vista de la torre de la Catedral de Coria.JPG"],
  castle: ["Coria - Castillo Ducal de Alba 1.jpg", "Coria - Castillo Ducal de Alba 2.jpg"],
  walls: ["Coria - Murallas 1.jpg", "Coria - Puerta de San Francisco.jpg"],
  "medieval-bridge": ["Coria - Puente Viejo 2.jpg", "Río Alagón, puente seco.jpg"],
  "royal-jail": [
    "Coria - Museo de Historia, Arqueología y Etnografía de la Ciudad de Coria (antigua Cárcel Real) 1.jpg",
    "Coria - Museo de Historia, Arqueología y Etnografía de la Ciudad de Coria (antigua Cárcel Real) 2.jpg",
  ],
  "san-pedro-square": [
    "Coria - Plaza de San Pedro, Ayuntamiento Nuevo.jpg",
    "Coria - Puerta de San Pedro o del Sol.jpg",
  ],
  "madre-de-dios-convent": [
    "Coria - Convento de la Madre de Dios 2.jpg",
    "Coria - Convento de la Madre de Dios 1.jpg",
  ],
  "santiago-church": [
    "Coria - Iglesia de Santiago Apóstol.jpg",
    "Interior de la iglesia de Santiago, Coria.jpg",
  ],
  "conciliar-seminary": [
    "Coria - Colegio Seminario Conciliar 2.jpg",
    "Coria - Colegio Seminario Conciliar 3.jpg",
  ],
  "episcopal-jail": ["Coria - Cárcel Eclesiástica 1.jpg", "Coria - Cárcel Eclesiástica 2.jpg"],
};
