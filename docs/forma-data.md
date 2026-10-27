# Kontrak data Forma

Forma menerima satu `FormaData` versi 1 melalui prop `Studio.data`. Kontrak dan validasinya berada di `packages/forma/src/data.ts`, diekspor sebagai `@evetry/forma/data`. Kontrak tidak mengenal API Evetry, marketplace, status publikasi, kredensial, IndexedDB, atau React.

Forma adalah aplikasi mandiri. Evetry menyediakan data; Forma menentukan cara pengguna memilih sumber, menyusun dan mengedit halaman, mengelola riwayat, serta mengekspor dokumen. Mesin Studio yang dipakai sebagai fondasi bukan kewajiban meniru UI atau urutan kerja banner creator evetrystar. Template dan font asli tetap dipertahankan sesuai kesepakatan. Impor menghasilkan snapshot lokal; perubahan sumber tidak otomatis menimpa desain pengguna. Penyedia baru tidak boleh memerlukan perubahan mesin editor untuk sekadar memasukkan data ke kontrak ini.

Alur yang dipakai Lab:

```text
API Evetry → impor foto dan pustaka lokal → workspaceFormaAdapter
                                              ↓
                                   FormaData (validasi Zod)
                                              ↓
                            mesin halaman dan template Forma
```

`products` adalah tabel produk tunggal. Setiap produk mempunyai `id`, `name`, `image`, `price: { min, max }` dalam rupiah; merek, kategori, rating, jumlah ulasan, dan shortcode opsional. `collections` menyimpan `productIds` berurutan, bukan salinan produk. Shortcode melekat pada produk/koleksi: `{ value: "0012", year?: 2026 }`. Kode dipertahankan sebagai teks, termasuk nol awal. Adaptor Evetry/pustaka memilih kode terbaru per target sebelum melewati batas ini.

ID harus stabil dan unik per jenis entitas. Adaptor bertanggung jawab memberi namespace seperti `evetry:...` atau `sheet:...`, menjaga urutan anggota, dan menyelesaikan gambar menjadi data image lokal atau aset `/models/`. URL foto jarak jauh ditolak; pengambilan foto terjadi sebelum adaptasi, sehingga desain dapat disimpan dan diekspor secara lokal. Produk hilang, anggota ganda, ID ganda, versi tidak didukung, harga tidak valid, dan gambar jarak jauh ditolak. Metadata tambahan dibuang oleh schema.

## Menambah sumber

Implementasikan `FormaDataAdapter<Input>` di package integrasi (misalnya `packages/core/src/adapters/`). Adaptor berupa fungsi murni yang menerjemahkan format sumber; jangan melakukan fetch atau menyimpan data di dalamnya. Contoh sumber baris spreadsheet:

```ts
import { adaptFormaData, type FormaDataAdapter } from "@evetry/forma/data";

type Row = { sku: string; title: string; localPhoto: string; price: number };
const adapter: FormaDataAdapter<Row[]> = {
  id: "spreadsheet",
  adapt(rows) {
    return {
      version: 1,
      products: rows.map(row => ({
        id: `sheet:${row.sku}`,
        name: row.title,
        image: row.localPhoto,
        price: { min: row.price, max: row.price },
      })),
      collections: [],
    };
  },
};
const data = adaptFormaData(adapter, rows); // memvalidasi hasil adaptor
// <Studio data={data} ... />
```

Untuk membuat halaman sekali dari sebuah pilihan, kirim `sourceRequest: { id: requestIdUnik, data, sources: [{ type: "product", id: "sheet:sku-1" }] }`. Pilihan koleksi menggunakan `type: "collection"`. ID pilihan harus ada dalam data permintaan. Mengirim ulang request ID yang sama tidak menggandakan halaman pada instance editor yang sama.

`resolveFormaData` adalah proyeksi internal ke tipe mesin Studio yang dipertahankan agar template/font asli tidak berubah. Adaptor baru tidak perlu membuat `BannerPage`, mengetahui struktur template, atau mengirim daftar shortcode terpisah. Props lama `products`, `collections`, dan `shortCodes` hanya jembatan kompatibilitas. Snapshot dokumen lama tetap dibaca tanpa migrasi atau perubahan gambar/desain.

## Penyusunan dokumen

Integrasi Lab mengimpor sumber ke pustaka terlebih dahulu. Seluruh pustaka otomatis tersedia pada editor, dan penyusun langsung menggunakan semua produk/koleksi tanpa pilihan ulang. `syncPlanWithLibrary` menambahkan item baru ke draft sambil mempertahankan urutan dan halaman yang sengaja dikeluarkan. Pengguna cukup mengatur template, menghapus sampul/produk opsional, dan mengubah urutan sebelum menerapkan hasil. `packages/forma/src/document-plan.ts` memiliki schema draft versi 1, pembentukan usulan halaman yang terdeduplikasi, serta komposisi murni melalui template asli. Draft disimpan sebagai `studio.composition` di IndexedDB dan cadangan. Koleksi menyertakan hanya anggota yang masih ada dalam susunan produk pada sampul hasil.

Permintaan `sourceRequest` tetap tersedia bagi host yang secara eksplisit ingin membuat halaman sekaligus. Alur impor katalog Lab tidak memakainya: impor tidak mengubah dokumen. Semua penerapan susunan menambah halaman dan mempertahankan edit sebelumnya, kecuali halaman awal proyek baru yang belum diubah. Pengaturan penyusun tidak mengubah manifest, layout, font, atau aset template.

Kontrak ini membatasi 200 produk, 100 koleksi, dan 200 anggota per koleksi. Dokumen hasil tetap maksimal 100 halaman. Menambah sumber melalui adaptor belum membuat UI impor, dukungan spreadsheet, atau sinkronisasi baru; hal-hal tersebut diimplementasikan terpisah jika diperlukan.
