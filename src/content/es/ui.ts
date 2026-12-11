import { sheets } from "./sheets.ts";
export const ui = {
  appName: "Coria, la ciudad amurallada, en miniatura",
  shortName: "Coria en miniatura",
  tagline: "El recinto amurallado de Coria, dibujado a tinta y levantado en volumen.",
  description:
    "Maqueta 3D interactiva del recinto amurallado de Coria (Cáceres), hecha con el plano real de OpenStreetMap y el relieve del IGN.",
  sceneLabel: "Maqueta 3D del recinto amurallado de Coria",
  loading: "Dibujando Coria…",
  noWebgl: {
    title: "Tu navegador no puede mostrar la maqueta",
    body: "La maqueta necesita WebGL. Prueba con un navegador actualizado o activa la aceleración por hardware.",
  },
  notFound: {
    title: "Esta calle no aparece en el plano",
    body: "La página que buscas no existe.",
    back: "Volver a la maqueta",
  },
  map: {
    metres: "Metros",
    varas: "Varas castellanas",
    north: "N",
  },
  language: {
    label: "Idioma",
  },
  languageNotice: {
    text: "Esta maqueta también está en español.",
    accept: "Ver en español",
    dismiss: "Cerrar",
  },
  places: {
    title: "Lugares",
    toggle: "Lugares y leyenda",
    legend: "Leyenda",
    all: "Todos",
    showingAll: "Se ven los {count} lugares.",
    showing: "Se ven los lugares de la categoría {category}: {count}.",
    categories: {
      religious: "Religioso",
      defensive: "Defensivo",
      engineering: "Ingeniería",
      civil: "Civil",
      squares: "Plazas",
    },
    names: {
      cathedral: "Catedral de Santa María de la Asunción",
      castle: "Castillo de Coria",
      walls: "Muralla y puertas",
      "medieval-bridge": "Puente Medieval",
      "royal-jail": "Museo de la Cárcel Real",
      "san-pedro-square": "Plaza de San Pedro",
      "madre-de-dios-convent": "Convento de la Madre de Dios",
      "santiago-church": "Iglesia de Santiago",
    },
  },
  landmark: {
    close: "Cerrar la ficha",
    explore: "Explorar de cerca",
    directions: "Cómo llegar",
    newTab: "(se abre en una pestaña nueva)",
    tour: "Recorrido por los lugares",
    previous: "Anterior",
    next: "Siguiente",
    counter: "{current} / {total}",
    position: "Lugar {current} de {total}",
    facts: "Datos destacados",
    gallery: "Fotografías",
    photoBy: "Foto: {author}",
    original: "Original en Wikimedia Commons",
    sources: "Fuentes",
    era: "Época",
  },
  sheets,
  credits: "Datos del mapa © colaboradores de OpenStreetMap · MDT05 © Instituto Geográfico Nacional",
};

export type UiMessages = typeof ui;
