import { Braces, Clapperboard, Film, ScanLine, Shirt } from "lucide-react";
export const sparkTools = [
  {
    id: "mix-match",
    path: "/spark/mix-match",
    slug: "mix-match",
    name: "Mix & Match",
    description: "Atur produk, model, komposisi dan referensi gambar.",
    icon: Shirt,
    detail: "Produk · model · pengaturan",
    steps: 4,
  },
  {
    id: "clean",
    path: "/spark/foto-produk",
    slug: "foto-produk",
    name: "Foto Produk",
    description:
      "Pisahkan produk dari model dan latar asalnya. Detail asli tetap terjaga.",
    icon: ScanLine,
    detail: "Foto Produk Clean",
    steps: 3,
  },
  {
    id: "attribute",
    path: "/spark/atribut-json",
    slug: "atribut-json",
    name: "Atribut JSON",
    description:
      "Siapkan analisis foto dan deskripsi menjadi atribut produk terstruktur.",
    icon: Braces,
    detail: "Referensi · analisis · atribut",
    steps: 3,
  },
  {
    id: "storyboard",
    path: "/spark/storyboard",
    slug: "storyboard",
    name: "Storyboard",
    description: "Siapkan foto utama, lalu atur pergerakan dan prompt video.",
    icon: Film,
    detail: "Siapkan · Susun · Hasil",
    steps: 3,
  },
  {
    id: "frame-interpolation",
    path: "/spark/interpolasi-frame",
    slug: "interpolasi-frame",
    name: "Interpolasi Frame",
    description: "Unggah gambar frame awal & akhir untuk panduan transisi video.",
    icon: Clapperboard,
    detail: "Bahan Frame · Prompt Transisi",
    steps: 2,
  },
] as const;
export type SparkTool = (typeof sparkTools)[number];
export function sparkToolForPath(pathname: string) {
  return sparkTools.find((tool) => tool.path === pathname.replace(/\/$/, ""));
}
