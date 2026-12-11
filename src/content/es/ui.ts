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
  credits: "Datos del mapa © colaboradores de OpenStreetMap · MDT05 © Instituto Geográfico Nacional",
};

export type UiMessages = typeof ui;
