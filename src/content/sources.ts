import type { LandmarkId } from "../domain/landmarks/catalogue.ts";

export type Source = {
  readonly title: string;
  readonly language: "es" | "en";
  readonly publisher: string;
  readonly url: string;
};

const wikipedia = (title: string, language: Source["language"] = "es"): Source => ({
  title,
  language,
  publisher: "Wikipedia",
  url: `https://${language}.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`,
});

const CORIA_ARTICLE = wikipedia("Coria (Cáceres)");

const SPAIN_INFO: Source = {
  title: "Coria",
  language: "es",
  publisher: "Spain.info, Turespaña",
  url: "https://www.spain.info/es/destino/coria/",
};

const HOLA: Source = {
  title: "El histórico pueblo extremeño ligado a los Duques de Alba que te dejará sin palabras",
  language: "es",
  publisher: "¡Hola! Viajes",
  url: "https://www.hola.com/viajes/20250331823204/pueblo-extremadura-caceres-duques-de-alba/",
};

const SENDITUR: Source = {
  title: "Coria",
  language: "es",
  publisher: "Senditur",
  url: "https://www.senditur.com/es/poblacion/coria/",
};

export const SOURCES: Readonly<Record<LandmarkId, readonly Source[]>> = {
  cathedral: [wikipedia("Catedral de Coria"), wikipedia("Coria Cathedral", "en"), SPAIN_INFO],
  castle: [wikipedia("Castillo de Coria"), SPAIN_INFO, HOLA],
  walls: [CORIA_ARTICLE, SPAIN_INFO, HOLA],
  "medieval-bridge": [
    {
      title: "Un thomasson en mitad de Extremadura: la ciudad que construyó un puente y se le movió el río",
      language: "es",
      publisher: "Xataka",
      url: "https://www.xataka.com/ecologia-y-naturaleza/thomasson-mitad-extremadura-ciudad-que-construyo-puente-se-le-movio-rio",
    },
    CORIA_ARTICLE,
    SPAIN_INFO,
  ],
  "royal-jail": [wikipedia("Museo de la Cárcel Real"), CORIA_ARTICLE, HOLA],
  "san-pedro-square": [
    CORIA_ARTICLE,
    {
      title: "Plaza de San Pedro",
      language: "es",
      publisher: "OpenStreetMap",
      url: "https://www.openstreetmap.org/way/50547714",
    },
  ],
  "madre-de-dios-convent": [
    {
      title: "Convent of Madre de Dios",
      language: "en",
      publisher: "Turismo de Extremadura, Junta de Extremadura",
      url: "https://turismoextremadura.juntaex.es/en/explora/Convent-of-Madre-de-Dios",
    },
    {
      title: "El convento de la Madre de Dios de Coria, donde el silencio se hace dulce",
      language: "es",
      publisher: "Vinetur",
      url: "https://www.vinetur.com/es/20260928107838/el-convento-de-la-madre-de-dios-de-coria-donde-el-silencio-se-hace-dulce.html",
    },
    CORIA_ARTICLE,
  ],
  "santiago-church": [CORIA_ARTICLE, SPAIN_INFO],
  "conciliar-seminary": [
    {
      title: "Colegio Seminario Conciliar (s. XVII–XIX), cartel del Ayuntamiento de Coria",
      language: "es",
      publisher: "Wikimedia Commons",
      url: "https://commons.wikimedia.org/wiki/File:20221106_155938_Seminario_Conciliar_Coria.jpg",
    },
    SENDITUR,
    CORIA_ARTICLE,
  ],
  "episcopal-jail": [
    {
      title: "Cárcel eclesiástica (Q63928877)",
      language: "es",
      publisher: "Wikidata",
      url: "https://www.wikidata.org/wiki/Q63928877",
    },
    {
      title: "Coria, la ciudad que el río abandonó y el tiempo no se atrevió a olvidar",
      language: "es",
      publisher: "Vinetur",
      url: "https://www.vinetur.com/20260518100807/coria-la-ciudad-que-el-rio-abandono-y-el-tiempo-no-se-atrevio-a-olvidar.html",
    },
    SENDITUR,
  ],
};

export const FIESTA_SOURCES: readonly Source[] = [
  {
    title: "Fiestas de San Juan",
    language: "es",
    publisher: "Ayuntamiento de Coria",
    url: "https://turismocoria.es/sanjuan",
  },
  {
    title: "Recorrido del encierro",
    language: "es",
    publisher: "Ayuntamiento de Coria",
    url: "https://turismocoria.es/sanjuan/recorrido-del-encierro/",
  },
  {
    title: "Encierros",
    language: "es",
    publisher: "Ayuntamiento de Coria",
    url: "https://turismocoria.es/sanjuan/encierros/",
  },
];
