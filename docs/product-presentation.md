# Data penataan produk bersama

Foto Produk, Mix & Match dan Storyboard memakai satu katalog jenis produk, penyajian, interaksi dan detail dari `packages/core/src/product-presentation.ts`, serta komponen `ProductPresentationControls` yang sama. Pengaturan kreatif tidak mengubah nama, deskripsi, galeri atau JSON di Produk.

## Data dan pemakaian

- Jenis mencakup pakaian/aksesori, case HP, powerbank, charger/kabel, ponsel, audio, wearable, komputer, kamera, elektronik lain, tumbler/botol, peralatan dapur/rumah, furnitur, produk kecantikan, makanan, kemasan, mainan, perkakas, olahraga, alat tulis dan kategori lainnya.
- Jenis otomatis membaca kategori, slug dan nama produk. Kategori khusus diperiksa sebelum induknya. Pengguna dapat memilih jenis penataan sendiri untuk sumber yang belum jelas; data sumber tidak diubah.
- Penyajian disaring sesuai jenis: dipakai, digantung, flat lay, dipegang, berdiri/mendatar, pedestal, terpasang, sedang dipakai, komponen terbuka, atau kemasan asli. Case HP tidak dianggap sebagai perangkat yang dapat dinyalakan.
- Interaksi dan detail berasal dari katalog yang sama. Perangkat memiliki kondisi/koneksi, tumbler memiliki tutup/isi, pakaian memiliki lengan/bukaan. Setiap item memiliki sudut tampilan, jumlah unit dan catatan kreatif.
- Instruksi tidak boleh menciptakan port, konektor, kompatibilitas, layar/UI, kapasitas, wattage, sifat bahan, isi atau komponen tersembunyi yang tidak didukung sumber. Tulisan/merek asli dipertahankan; teks tambahan tetap diarahkan ke bahasa Inggris.

`ProductPresentation` divalidasi dengan Zod. Storyboard menyimpannya pada pengaturan per frame; Mix & Match pada tiap slot. Pemulihan draft mengisi nilai bawaan untuk field baru. Pergantian produk Mix & Match melepas penataan produk sebelumnya. Catatan pemakaian lama tetap tersedia sampai pengguna menggantinya melalui kontrol bersama.

## Komposisi

`packages/spark/src/magic/visual-options.ts` adalah data komposisi, pose, cahaya dan lokasi yang dibaca kedua alat, terpisah dari komponen UI. Komposisi mencakup produk mandiri, tabletop, overhead, tangan saja, detail hardware, kemasan, produk terpasang, serta crop tubuh untuk pakaian.

**Celana · Pinggang sampai Kaki** membatasi gambar dari pinggang ke kaki: seluruh celana, ujung dan kaki terlihat; kepala, wajah, bahu dan dada berada di luar gambar. Arahan pose tidak boleh memperlebar crop. Referensi model tidak mewajibkan seluruh tubuh atau wajah muncul. Pembatasan yang sama berlaku pada prompt gambar/klip Storyboard.

## Menambah jenis produk

1. Tambahkan ID stabil pada `PRODUCT_TYPE_IDS` dan definisi pada `PRODUCT_TYPE_DEFINITIONS`, termasuk label Indonesia, keluarga, kata kunci dan detail yang relevan.
2. Gunakan ID detail dan penyajian yang sudah ada atau tambahkan ke daftar bersama. Jika perlu, tambahkan interaksi khusus dalam `usageOptions`; instruksinya berbahasa Inggris.
3. UI ketiga alat membaca data ini secara langsung. Jangan membuat daftar kedua di dalam fitur. Field baru perlu ditambahkan ke skema dan renderer instruksi bersama, dengan nilai bawaan agar draft lama tetap dibaca.
4. Tambahkan tes deteksi kategori dan interaksi. Naikkan versi data bila instruksi yang tersimpan sebagai hasil perlu dibatalkan.


## Foto Produk dan slot Mix & Match

Foto Produk menggunakan kontrol bersama untuk jenis, penyajian, sudut, jumlah, detail dan kondisi produk. Mode mandiri menyaring pilihan yang memerlukan manusia, perangkat tambahan, dudukan atau pedestal. Prompt tetap mengekstraksi produk utuh tanpa model dengan latar putih atau transparan; tidak mengarang komponen atau spesifikasi. Pilihan hanger/spread/standalone pada draft lama dipetakan ke data bersama. Data penataan disimpan bersama identitas produk dan tidak dibawa ke produk lain.

Pada Mix & Match, jenis berasal dari slot awal (slot bebas mendeteksi Produk), sehingga tidak dipilih ulang di pengaturan. Kontrol, prompt dan label dokumen referensi membaca aturan slot yang sama. Pengaturan produk memakai Drawer dari sisi kanan pada desktop dan dari bawah pada layar sempit.

## Kesesuaian jenis dan penyajian

`PRODUCT_PRESENTATIONS` mendefinisikan penyajian per jenis, bukan otomatis memberikan semua opsi kepada satu keluarga produk. Celana memakai gantungan jepit pinggang; powerbank tidak mendapat berdiri tegak/komponen terbuka; tumbler memiliki berdiri tegak dan komponen terpisah; furnitur tidak mendapat dipegang/flat lay. Semua opsi tetap memerlukan dukungan foto sumber.

`normalizeProductPresentation` dipakai kontrol dan generator untuk menangani pilihan lama yang tidak sesuai. Opsi yang tidak tersedia kembali ke referensi (atau produk mandiri pada Foto Produk); pemakaian dan detail kategori yang tidak sesuai dibuang. Interaksi hanya ditampilkan untuk penyajian yang mendukungnya; mode dipegang mempunyai instruksi tangan tersendiri. Jenis slot awal Mix & Match tetap berlaku.

## Katalog penyajian dan kontrol rinci

Katalog versi 4 mencakup 48 jenis produk selain otomatis, 34 penyajian termasuk ikuti referensi, serta 8 susunan termasuk ikuti referensi. Semua pilihan disaring berdasarkan jenis dan mode alat; jumlah ini bukan daftar yang muncul sekaligus untuk setiap produk.

| Kelompok | Penyajian dan kontrol khusus |
| --- | --- |
| Pakaian / tekstil | Dipakai, hanger, flat lay, dilipat, digulung, disampirkan; lengan, bukaan dan pemakaian sesuai jenis |
| Sepatu / aksesori | Sepasang, dudukan, digantung pada bagian aslinya, satu set; hanya pasangan/komponen yang didukung sumber |
| Powerbank / charger | Mendatar, bersandar, penggunaan atau koneksi, satu set; port/indikator dan fungsi asli |
| Kabel | Dibentangkan, gulungan longgar, angka delapan; konektor dan koneksi asli |
| Case HP | Terpasang atau sisi dalam; sisi luar, bagian dalam atau tepi/ketebalan |
| Laptop | Layar terbuka/tertutup atau posisi engsel; keyboard, mouse dan monitor menjadi jenis tersendiri |
| Audio | Headphone, earbud, speaker dan mikrofon terpisah agar opsi pakai/dudukan/case pengisian sesuai produk |
| Tumbler / wadah | Posisi sedotan, tutup terbuka/tertutup/dilepas, isi, arah label; wadah penyimpanan dan piring terpisah |
| Buku / alat tulis | Buku terbuka/tertutup dan halaman sumber; pulpen tidak mendapat kontrol buku |
| Kecantikan / makanan | Swatch asli atau sajian hanya pada mode adegan; kemasan, label, tutup, isi dan aplikator dari sumber |
| Rumah / furnitur / alat | Posisi sesuai fungsi, gantung/dudukan/dinding hanya bila konstruksi didukung sumber |

Susunan berjajar, grid, bertingkat, ditumpuk, kipas, bersarang dan melingkar berlaku untuk beberapa unit; jumlah dikendalikan secara eksplisit. Tumpukan/kipas/bersarang disaring lagi menurut kategori. Saat jumlah kembali satu, susunan dan jarak kembali ke nilai bawaan. Satu set atau sepasang yang berasal dari katalog tetap satu unit, bukan izin menambah aksesori.

`PRODUCT_DISPLAY_FIELDS` menyimpan label serta instruksi kontrol kabel, sisi case, sedotan, engsel dan arah label. `PRODUCT_LAYOUTS` menyimpan instruksi susunan bersama. Penambahan field memakai nilai bawaan pada skema agar draft dan cadangan lama tetap valid. Normalisasi membuang field yang tidak relevan saat jenis atau penyajian berubah.

Foto Produk mempertahankan penataan utuh tanpa model. Jika pengguna secara eksplisit memilih lipatan/gulungan, instruksi tidak lagi memaksa membuka lipatan atau menggantinya dengan hanger. Pendekatan ini tidak membuka aturan pose orang, swatch, sajian, atau penataan dinding dalam alur ekstraksi bersih.

## Foto alami dan display fashion

Label pilihan tetap pendek: Digantung, Dilipat, Disampirkan, Torso, Manekin bawahan dan Manekin kepala. Label tidak mengandung uraian hanger atau konstruksi. Instruksi per kategori berada di data prompt: hanger bahu melengkung untuk atasan, bahu lebar untuk outerwear, penopang tali/bahu gaun, jepit berlapis pada pinggang bawahan, serta palang/ring halus untuk hijab.

Torso/dress form, manekin bawahan, manekin kepala, dudukan sepatu dan dudukan aksesori tersedia hanya pada jenis yang sesuai, termasuk di Foto Produk. Pilihan bahan display netral doff/gading/hitam/linen tersimpan di draft dan dinormalisasi saat jenis/display berubah. Display adalah benda mati; pilihan ini tidak mengaktifkan referensi model manusia atau memunculkan wajah, kulit, rambut, tangan maupun identitas model. Display hanya ditambahkan bila dipilih secara eksplisit.

`packages/spark/src/magic/clean-product/product-display-direction.ts` memiliki arahan fisik tersendiri untuk seluruh 48 jenis. Prompt Foto Produk hanya menyertakan arahan kategori aktif dan cara display yang dipilih. Arahan meliputi beban dan titik tumpu, gravitasi, lipatan, volume, ketebalan, pantulan bahan dan perspektif; produk kaku tidak menerima instruksi busana. Mode ikuti referensi mempertahankan display benda yang masuk akal, atau mengganti pemakai manusia dengan penopang yang sesuai kategori.

Latar putih mempertahankan putih polos di luar area kontak, dengan bayangan kontak lembut hanya di titik sentuh nyata. Latar transparan tetap meminta alpha asli tanpa bayangan luar. Cahaya lembut, pantulan sesuai bahan dan tekstur sumber diarahkan untuk menghindari bentuk melayang atau tampilan plastik/CGI; tidak ada pemanggilan generator AI di aplikasi.
