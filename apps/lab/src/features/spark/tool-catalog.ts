import { Braces, Film, ScanLine, Shirt } from "lucide-react";
export const sparkTools = [
  {
    id: "mix-match",
    path: "/spark/mix-match",
    slug: "mix-match",
    name: "Mix & Match",
    description:
      "Padukan outfit, model, dan arah visual menjadi foto lookbook.",
    icon: Shirt,
    detail: "Outfit · model · pengaturan",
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
    description: "Susun frame gambar dan prompt gerak untuk setiap klip video.",
    icon: Film,
    detail: "Produk · frame · prompt",
    steps: 3,
  },
] as const;
export type SparkTool = (typeof sparkTools)[number];
export function sparkToolForPath(pathname: string) {
  return sparkTools.find((tool) => tool.path === pathname.replace(/\/$/, ""));
}
