/** App-owned static assets; Spark receives the available photos as data. */
export const SPARK_BACKGROUND_PHOTOS = [
  {
    id: "sudut-tirai",
    label: "Sudut dengan tirai",
    src: "/bg/sudut-tirai.png",
    roomHeight: "standard",
  },
  {
    id: "sudut-ruangan",
    label: "Sudut ruangan",
    src: "/bg/sudut-ruangan.png",
    roomHeight: "standard",
  },
  {
    id: "studio",
    label: "Studio",
    src: "/bg/studio.jpeg",
    roomHeight: "standard",
  },
  {
    id: "ruang-tamu",
    label: "Ruang tamu",
    src: "/bg/ruang-tamu.jpeg",
    roomHeight: "standard",
  },
  {
    id: "panel-kayu",
    label: "Panel kayu",
    src: "/bg/panel-kayu.jpg",
    roomHeight: "tall",
  },
  {
    id: "meja-case",
    label: "Meja minimalis",
    src: "/bg/meja-case.jpg",
    roomHeight: "standard",
  },
] as const;
