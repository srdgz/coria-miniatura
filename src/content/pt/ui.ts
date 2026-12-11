import { sheets } from "./sheets.ts";
import type { UiMessages } from "../es/ui.ts";

export const ui: UiMessages = {
  appName: "Coria, a cidade amuralhada, em miniatura",
  shortName: "Coria em miniatura",
  tagline: "A cidade amuralhada de Coria, desenhada a tinta e erguida em relevo.",
  description:
    "Maqueta 3D interativa da cidade amuralhada de Coria (Cáceres, Espanha), feita com a planta real do OpenStreetMap e o relevo do IGN.",
  sceneLabel: "Maqueta 3D da cidade amuralhada de Coria",
  loading: "A desenhar Coria…",
  noWebgl: {
    title: "O seu navegador não consegue mostrar a maqueta",
    body: "A maqueta precisa de WebGL. Experimente um navegador atualizado ou ative a aceleração por hardware.",
  },
  notFound: {
    title: "Esta rua não aparece na planta",
    body: "A página que procura não existe.",
    back: "Voltar à maqueta",
  },
  map: {
    metres: "Metros",
    varas: "Varas castelhanas",
    north: "N",
  },
  language: {
    label: "Idioma",
  },
  languageNotice: {
    text: "Esta maqueta também está disponível em português.",
    accept: "Ver em português",
    dismiss: "Fechar",
  },
  places: {
    title: "Lugares",
    toggle: "Lugares e legenda",
    legend: "Legenda",
    all: "Todos",
    showingAll: "Veem-se os {count} lugares.",
    showing: "Veem-se os lugares da categoria {category}: {count}.",
    categories: {
      religious: "Religioso",
      defensive: "Defensivo",
      engineering: "Engenharia",
      civil: "Civil",
      squares: "Praças",
    },
    names: {
      cathedral: "Catedral de Santa María de la Asunción",
      castle: "Castelo de Coria",
      walls: "Muralha e portas",
      "medieval-bridge": "Ponte Medieval",
      "royal-jail": "Museu da Cadeia Real",
      "san-pedro-square": "Praça de San Pedro",
      "madre-de-dios-convent": "Convento da Madre de Dios",
      "santiago-church": "Igreja de Santiago",
    },
  },
  landmark: {
    close: "Fechar a ficha",
    explore: "Explorar de perto",
    directions: "Como chegar",
    newTab: "(abre num novo separador)",
    tour: "Percurso pelos locais",
    previous: "Anterior",
    next: "Seguinte",
    counter: "{current} / {total}",
    position: "Local {current} de {total}",
    facts: "Dados em destaque",
    gallery: "Fotografias",
    photoBy: "Foto: {author}",
    original: "Original na Wikimedia Commons",
    sources: "Fontes",
    era: "Época",
  },
  sheets,
  credits: "Dados do mapa © colaboradores do OpenStreetMap · MDT05 © Instituto Geográfico Nacional",
};
