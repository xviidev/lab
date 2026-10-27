# Paket template banner

Setiap subfolder adalah paket mandiri untuk satu peran halaman. Paket berisi
`manifest.json`, `layout.json`, dan bila perlu file TSX di `components/`.
Registry studio menemukan paket melalui glob Vite; menambahkan template tidak
membutuhkan perubahan daftar import atau renderer.

```text
templates/
  nama-template/
    manifest.json       # identitas, ukuran, font, aset, dan isian template
    layout.json         # urutan layer dan node Konva
    components/         # komposisi Konva khusus untuk template ini
      title.tsx
```

## Bahasa layout

Stage dan Layer Konva terluar dibuat oleh studio. `layout.json` mengatur layer
berurutan dan node di dalamnya. Node `Rect`, `Text`, `Image`, `Line`, dan
`Group` dipetakan langsung ke bentuk Konva yang sama; properti di `attrs`
mengikuti atribut Konva. Gunakan `Component` untuk memanggil komponen TSX paket yang
memerlukan susunan atau perilaku khusus.

```json
{
  "layers": [
    {
      "id": "background",
      "nodes": [
        {
          "id": "paper",
          "type": "Rect",
          "attrs": {
            "width": 1080,
            "height": 1350,
            "fill": { "bind": "asset.background" }
          }
        }
      ]
    },
    {
      "id": "title",
      "nodes": [
        {
          "id": "headline",
          "type": "Component",
          "component": "title",
          "props": { "x": 80, "y": 200, "width": 904 }
        }
      ]
    }
  ]
}
```

`type: "Component"` mencari `components/title.tsx` (atau `.ts`) pada paket yang sama.
File itu mengekspor fungsi murni (`TemplateComponent`) default:
```ts
export default function title(ctx: TemplateContext): SceneNode[]
```
Komponen template mengembalikan array `SceneNode` murni tanpa import langsung dari
`react-konva` atau manipulasi DOM langsung. Studio/Renderer menerjemahkan node tersebut
ke bentuk Konva. Preview dan ekspor PNG/PDF menggunakan komponen artwork yang sama,
setelah font dan aset selesai dimuat, sehingga posisi, rotasi, transparansi,
dan pembungkusan teks tetap konsisten pada semua resolusi.
Gunakan node Konva biasa di `layout.json` untuk elemen statis; gunakan `Component`
untuk komposisi kaya seperti judul dengan highlight, daftar repeater produk berhitung dinamis,
atau ornamen kompleks.

## Data dan aset

- Binding `{ "bind": "page.title" }` mengambil data dari model halaman studio.
- `product.*` mengambil produk halaman produk; di dalam node berulang, alias
  ditentukan oleh `each.as`.
- `templateValues.*` mengambil isian manual tambahan milik template.
- `assets.*` mengambil URL aset dalam manifest; `asset.logo` adalah logo dari
  studio.
- Nilai teks dapat memakai format `uppercase`, `price`, `compact-price`,
  `counter`, `product-counter`, `rating`, atau `reviews`, dengan `fallback`.
- `Group` dapat mengulang array melalui `each: { bind, as, limit, stepY }`.

Sumber adalah pustaka data dokumen. Memilih atau melepas sumber tidak membuat,
mengganti, atau menghapus halaman. Koleksi menyertakan produknya dalam pilihan
data; produk tambahan dapat berasal dari koleksi lain atau dipilih sendiri.
Tab Konten mengikat data tersebut ke input template per halaman, sebagai salinan
yang tetap tersimpan ketika sumber dilepas. Judul dan foto halaman berdiri sendiri.
Isian template hanya memakai sumber yang sudah dimuat. Rute Studio mengambil
metadata ringan untuk pemilih sumber; detail dimuat saat sumber dipilih dan
digunakan kembali ketika pilihan itu dilepas lalu dipilih lagi. Koleksi dimuat
beserta seluruh produknya tanpa permintaan terpisah untuk setiap produk.
Tombol pengisian judul/foto/kode merupakan tindakan eksplisit.
Template mengatur sendiri komposisi visual, font Google Fonts, warna, ukuran kanvas,
aset, dan komponen khususnya melalui manifest, layout, serta file paketnya.

## Manifest

Manifest menyimpan identitas (`id`, `name`, `description`, `category`,
`version`, `role`, `pageLabel`), `canvas`, `fonts`, `assets`, `inputs`, dan metadata editor
seperti `layouts`, `components`, `layers`, `pageLayouts`, serta
`supportedTargets` (metadata lama, tidak lagi menyaring template). `role` adalah
`cover`, `product`, atau `content` dan hanya menentukan peran visual halaman.
Semua template dapat dipilih dari halaman apa pun. Template editorial tidak
memerlukan data katalog; sampul tidak harus terhubung dengan koleksi atau produk.

Setiap objek di `inputs` sepenuhnya mendeklarasikan field yang akan ditampilkan:
`id`, `label`, `type`, `source`, dan `section` beserta label section berasal
dari manifest. Properti seperti `description`, `placeholder`, `defaultValue`,
batas karakter, rentang nilai, tombol aksi, preset warna, serta field repeater
produk juga didefinisikan di sana. Studio hanya menyediakan renderer generik
untuk tipe seperti `text`, `textarea`, `color`, `range`, `image`, `icon`,
`product-list`, `product`, dan `collection`. Input data dapat digabung dalam template
apa pun. `product-list` menyediakan pemilih, penghapusan, dan urutan produk;
`maxVisible` membatasi pratinjau visual, bukan jumlah produk yang dapat dipilih.

```json
{
  "id": "collection",
  "label": "Koleksi acuan (opsional)",
  "type": "collection",
  "source": "page.collection",
  "section": { "id": "data", "label": "Data template" }
}
```

Pemilih `product-list` menampilkan produk yang digunakan sebagai kartu edit langsung.
Teks, ikon, urutan, dan penghapusan berada pada kartu yang sama, tanpa lipatan.
"Tambah produk" membuka daftar ringkas untuk memilih beberapa produk dari sumber.
Di dalamnya tersedia pilihan menambahkan semua produk
dari koleksi yang sudah dimuat, dengan deduplikasi berdasarkan ID. Input `product`
dapat memakai `page.product`; `product-list` dapat memakai `page.featuredProducts`.
Untuk beberapa slot terpisah, gunakan `page.data.namaSlot`; binding layout juga
mendukung `data.namaSlot`, `page.data.namaSlot`, dan `collection.*`.

Panel Konten memisahkan isian data dari pengaturan tampilan melalui tab Data
dan Tampilan. Warna serta penempatan foto berada di Tampilan; produk, koleksi,
teks, dan gambar tetap di Data. Section ditampilkan dengan hierarki tipografi,
bukan accordion.

Panel Sumber selalu memperlihatkan daftar Digunakan, beserta hapus dan coba lagi
untuk setiap sumber. Pemilih Tambah sumber ada di bawahnya dengan filter jenis,
pencarian, dan tombol tambah. Produk bawaan koleksi ditandai sudah tersedia.

Kontrol `image` membuka pustaka aset untuk memilih foto. Input template tidak
mengunggah file sendiri; pengelolaan dan pengunggahan aset dilakukan dari panel
pustaka aset studio.

```json
{
  "id": "title",
  "label": "Judul",
  "type": "textarea",
  "source": "page.title",
  "section": { "id": "content", "label": "Konten halaman" },
  "maxLength": 100,
  "rows": 3,
  "actions": ["highlight"],
  "actionLabels": { "highlight": "Highlight teks pilihan" }
}
```
