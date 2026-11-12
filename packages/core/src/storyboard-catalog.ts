export const storyboardCatalog = {
  "transform-multi-style": { templateTitle: "One Garment, Four Looks", musicTitle: "Ganti Gaya", duration: 20.88, source: "original" },
  "hold-cover-multi-style": { templateTitle: "Lens Cover Reveal", musicTitle: "Tutup Lensa", duration: 18.864, source: "original" },
  "flat-lay-zoom": { templateTitle: "Flat Lay to Lookbook", musicTitle: "Dari Meja ke Kamera", duration: 17.52, source: "original" },
  "fashion-walk": { templateTitle: "Peragaan Busana", musicTitle: "Langkah Panggung", duration: 23.16 },
  "product-feature": { templateTitle: "Sorotan Produk", musicTitle: "Denyut Produk", duration: 17.44 },
  "pants-studio": { templateTitle: "Celana · Pinggang ke Bawah", musicTitle: "Jatuh Kain", duration: 28.88 },
  "pants-full-body": { templateTitle: "Celana · Seluruh Badan", musicTitle: "Langkah Rapi", duration: 23.16 },
  "glow-up": { templateTitle: "Transformasi Penampilan", musicTitle: "Di Balik Cermin", duration: 23.16 },
  reveal: { templateTitle: "Ungkap Produk", musicTitle: "Pandangan Pertama", duration: 17.44 },
  "tops-detail": { templateTitle: "Baju · Fokus Atasan", musicTitle: "Jahit Halus", duration: 23.16 },
  "tops-full-body": { templateTitle: "Baju · Seluruh Badan", musicTitle: "Dari Kepala ke Kaki", duration: 23.16 },
  outerwear: { templateTitle: "Jaket dan Luaran", musicTitle: "Berpadu Lapis", duration: 23.16 },
  "dress-full-body": { templateTitle: "Gaun dan Gamis", musicTitle: "Siluet", duration: 23.16 },
  footwear: { templateTitle: "Sepatu dan Sandal", musicTitle: "Irama Langkah", duration: 23.16 },
  bag: { templateTitle: "Tas", musicTitle: "Ayun Bahu", duration: 23.16 },
  accessories: { templateTitle: "Aksesori", musicTitle: "Detail Kecil", duration: 23.16 },
  "phone-case": { templateTitle: "Case HP · Dipegang", musicTitle: "Genggaman Ringan", duration: 17.44, audioId: "product-feature" },
} as const;

export type StoryboardTemplateId = keyof typeof storyboardCatalog;
