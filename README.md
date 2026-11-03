# Evetry Lab

Aplikasi pribadi yang berjalan di browser. **Forma** membuat banner, **Spark** menyusun prompt dan lembar referensi. React, TypeScript strict, Vite, TanStack Router, Tailwind v4, dan shadcn/ui berbasis Base UI. Seluruh build dapat disajikan sebagai berkas statis.

UI bersama memakai style komponen resmi shadcn **Rhea** dengan primitif Base UI (`base-rhea`) dan radius **small** (`--radius: 0.45rem`). Palet Indigo serta font lokal Figtree/Outfit dari tema sebelumnya dipertahankan. Seluruh komponen dan konfigurasi workspace memakai style yang sama. Font dan bentuk template artwork Forma tetap mengikuti template aslinya.

Forma dan seluruh workflow Spark memakai komponen bersama dari `packages/ui` dan shadcn Base UI. Layout menyesuaikan ruang layar: sidebar editor tetap di desktop, panel alat memakai Drawer pada layar sempit, dan picker memakai Dialog di desktop. Susun Dokumen mengikuti contoh resmi Drawer shadcn: dari kanan di desktop, dari bawah dengan handle usap di bawah 768px, serta ukuran bawaan komponen. Ukuran popup, header dan footer mengikuti komponen; penyesuaian hanya untuk tata letak isi dan gulir. Isian memakai Field/Input Group; pemilihan jamak memakai Checkbox, pilihan eksklusif panjang memakai Radio Group, dan format teks memakai Toggle/Toggle Group. Pencarian dibagi melalui SearchField di package UI. Bagian buka-tutup memakai Collapsible; form Spark dapat memakai dua kolom di layar lebar. Aturan desain berada di `packages/ui/DESIGN.md`; chrome editor di `packages/ui/src/workspace.css` dan pola media Spark di `packages/ui/src/mobile.css`. CSS aplikasi utama hanya mengatur shell, bukan menimpa kontrol editor.

## Struktur workspace

Mengikuti pola `apps/*` dan `packages/*`, menggunakan Bun dan `bun.lock`.

```text
apps/lab/          Aplikasi utama, launcher, route, dan public assets
packages/ui/       Primitif shadcn/Base UI, tema, logo, dan komponen mobile
packages/forma/    Studio: template, dokumen/history, canvas, layer, PNG/PDF
packages/spark/    Mix & Match, Foto Produk Clean, Atribut JSON, Storyboard
packages/core/     IndexedDB, proyek/cadangan, katalog Evetry, dan engine bersama
scripts/           Pemeriksaan batas package
```

Aplikasi mengomposisi package melalui `@evetry/*`. Package tidak mengimpor aplikasi. Dependensi Base UI hanya berada di `@evetry/ui`. Template asli mempertahankan alias kompatibilitas read-only untuk utilitas harga; engine outfit asli mempertahankan alias tipe. Alias tersebut tidak mengarahkan package ke kode aplikasi.

```sh
bun install --frozen-lockfile
bun run dev             # http://127.0.0.1:4100
bun run check:packages  # aturan dependensi dan kepemilikan UI
bun run typecheck
bun run test
bun run build           # hasil statis di dist/
bun run preview
```

Jalankan perintah dari root workspace. Konfigurasi shadcn ada pada root, aplikasi, dan package; sumber komponen shadcn berada di `packages/ui/src/components/ui` dengan impor `@evetry/ui/components/ui/*`. Komponen khusus Lab berada di `packages/ui/src/components` dengan impor `@evetry/ui/components/*`. Forma dan Spark memakai API shadcn langsung tanpa lapisan `compat`; label dan kontrol formulir dipasangkan secara eksplisit di komponen pemakai. Route dan origin development tetap sama, sehingga IndexedDB proyek sebelumnya tetap terbaca. Nama database dan versi format cadangan tidak diubah oleh perpindahan kode.

## Deploy Cloudflare

Produksi: https://evetry-lab.pages.dev, proyek Pages `evetry-lab` pada akun Evetry. Deploy langsung dari root workspace setelah login Wrangler:

```powershell
bun run build
$env:CLOUDFLARE_ACCOUNT_ID = 'e04d6e7404cc8a19d31e4cf98f06d780'
bunx wrangler pages deploy dist --project-name evetry-lab --branch main --commit-dirty=true
```

Perintah mengunggah hasil build lokal; perubahan sumber tidak otomatis dikirim ke GitHub.

## Katalog Evetry

Di Forma dan Spark, panel **Produk** memakai ikon paket dan komponen daftar bersama: jumlah item, pencarian, thumbnail, dan baris produk. Forma tetap menyediakan tab **Produk/Koleksi**. Tombol **Impor Evetry** mengganti isi panel dengan pencarian katalog; centang beberapa produk pada daftar lalu tekan **Impor (jumlah)**, tanpa membuka detail atau modal tambahan. Pilihan tetap tersimpan saat mencari atau memuat hasil berikutnya; **Pilih semua hasil** mencentang hasil yang sudah dimuat. Impor pilihan disimpan sekaligus, dan kegagalan foto tidak menyimpan sebagian produk. Tombol kembali tetap di panel yang sama. Panel mobile tetap memakai Drawer. Hasil impor langsung tersedia tanpa membuat halaman atau mengubah desain; **Susun dokumen** dibuka lewat header editor. Pemilih produk dalam workflow Spark memakai produk proyek; impor Evetry tersedia di panel Produk. Pencarian mengambil data terbit dari `https://evetry.com/api/lab/v1/products` dan `/collections`, tanpa cookie atau token. Koleksi membuka produk terkaitnya; impor mengambil seluruh halaman produk sebelum menyimpan koleksi dan anggotanya.

Gambar publik ditampilkan dan diambil melalui **wsrv.nl**, kemudian diproses menjadi foto lokal sebelum masuk IndexedDB. URL foto publik diteruskan ke layanan wsrv.nl; file unggahan pengguna dan gambar yang sudah lokal tidak dikirim ke sana. Browser perlu internet saat mencari atau mengimpor; kegagalan API/proxy menampilkan opsi coba lagi. Foto juga dapat dipilih dari perangkat. Tidak ada proxy server, sinkronisasi cloud, atau panggilan AI.

Impor mempertahankan nama, merek, kategori, harga, tag, rating yang memang tersedia, dan link marketplace. ID diberi namespace `evetry:` untuk mencegah benturan dengan produk lokal. Impor berulang tidak menggandakan atau menimpa foto produk yang sudah disimpan. Koleksi dan semua foto disimpan atomik: bila salah satu foto gagal, tidak ada koleksi setengah jadi. Batas pustaka per proyek: 200 produk dan 100 koleksi. Impor koleksi tidak mengikuti perubahan katalog secara otomatis.

API produk juga dapat mengirim `categoryIcon`, berupa SVG data URI dari kategori produk. Adaptor meneruskannya ke `FormaData.products[].category.icon` untuk ikon sampul dan halaman produk. Jika provider belum mengirim field ini, format lama tetap diterima. Impor ulang memperbarui ikon pustaka beserta referensi anggota koleksi, mempertahankan foto lokal dan draft, serta tidak menimpa halaman desain yang sudah tersimpan. Buat halaman baru dari pustaka untuk memakai metadata terbaru. Kategori tanpa ikon tetap memakai fallback editor.

## Forma dan Spark

Storyboard menyediakan templat baju (fokus atasan/seluruh badan), jaket, dress/gamis, sepatu/sandal, tas dan aksesori. Tambahkan adegan tampak belakang dengan memilih foto belakang yang benar dari pustaka; hanya foto terpilih yang ikut ditambahkan ke lembar referensi. Prompt mempertahankan batas crop dan memulai klip langsung dari pose belakang, tanpa mengarang sisi lain lewat putaran.

Forma menerima kontrak data netral `FormaData` versi 1, divalidasi dengan Zod. Pustaka Lab (termasuk impor Evetry) melewati `workspaceFormaAdapter`; sumber lain cukup menyediakan adaptor ke kontrak yang sama. Produk disimpan sekali dan koleksi merujuk ID produk, shortcode melekat pada entitas. Detail integrasi dan contoh adaptor: [docs/forma-data.md](docs/forma-data.md).

Forma adalah aplikasi editor banner mandiri; Evetry hanya salah satu sumber data opsional. Implementasi awal memakai mesin Studio Evetry sebagai fondasi: template asli, editor canvas interaktif, layer, riwayat undo/redo, halaman, ekspor PNG dan PDF. Alur kerja dan interaksi Forma dikembangkan sesuai kebutuhan Lab, tidak wajib mengikuti banner creator evetrystar. Mobile menggunakan dock bawah dan sheet kontekstual. Template, font lokal, serta aset model diperiksa melalui `apps/lab/src/template-integrity.json`; pengujian memverifikasi hash konten sumber asli dan nama font yang tepat.

Templat **Sampul TikTok** tersedia untuk jenis halaman Cover dengan kanvas 1080 × 1350 (4:5). Judul memakai Bricolage Grotesque lokal dan bertumpu di atas garis bawah: teks satu baris tetap dekat garis, tambahan baris tumbuh ke atas. Teks isi memakai Outfit lokal. Gaya Full Banner dari Fly: foto penuh, bingkai tipis inset 60 px, garis header, logo Evetry putih lokal, judul di atas gradasi bawah, dan subjudul opsional. Foto beserta posisi/perbesarannya, judul, dan warna dapat diedit; tidak memerlukan data katalog.

Templat **Cover Produk** tersedia pada jenis halaman **Cover**, juga 1080 × 1350 (4:5). Memakai foto penuh, bingkai dan logo Evetry, serta teks hook Bricolage hingga 180 karakter dengan sorotan dan emoji. Ukuran huruf menyesuaikan panjang kalimat, dengan tepi bawah tetap dan tambahan baris tumbuh ke atas. Keterangan, label atas dan kode produk bersifat opsional. Pemilihan produk mengisi foto dan kode tanpa menimpa hook yang sudah ditulis; seluruh konten tetap dapat diedit secara mandiri.

Panel **Desain** menyediakan jenis halaman **Cover, Content, List, Collection, Product, dan CTA**; hanya template yang sesuai jenis halaman ditampilkan. Mengubah jenis menerapkan template yang sesuai dalam satu transaksi riwayat, mempertahankan teks, foto, data produk dan layer manual. Jenis mengikuti template tersimpan, termasuk saat membuka cadangan lama; artwork koleksi asli tetap masuk Collection. List menampilkan **satu item per halaman**, dengan nomor item/total (misalnya 03 / 07), foto, judul dan penjelasan. Produk opsional mengisi judul dan foto secara eksplisit; nomor dan total diedit per halaman. Duplikasi halaman untuk item selanjutnya; CTA menyediakan judul, teks dan label aksi. **Terapkan ke semua halaman sejenis** hanya mengubah jenis yang sama.

Alat Forma diurutkan **Desain → Konten → Aset → Teks → Bentuk → Lapisan → Produk → Proyek**. Warna halaman, teks dan bentuk memakai pemilih warna bersama dengan area warna, HEX tervalidasi, swatch cepat, serta Terapkan/Batal. Enam palet bersama (Arang, Indigo, Hutan, Beri, Laut, Kertas) tersedia pada tab Tampilan, bersama palet asli template; setiap pilihan menerapkan pasangan warna sekaligus dan tetap mendukung undo.

Desain **Collection · Detail Look** menempatkan foto utama di kiri dan hingga **empat produk** di kanan, dengan foto produk utuh tanpa distorsi, nama, catatan, serta swatch yang dapat diedit. Memakai logo Evetry dan font lokal Bricolage Grotesque/Outfit. Produk tambahan tetap tersimpan dan jumlah sisanya ditampilkan. Koleksi, foto, urutan produk, catatan dan swatch merupakan snapshot dokumen yang dapat diedit, tanpa sinkronisasi otomatis.

Isian rich text dapat mengaktifkan format per field melalui `formats`: `highlight` (`==teks==`), `bold` (`**teks**`), `italic` (`*teks*`), dan `list` (`- item`). Judul Sampul TikTok hanya mengaktifkan sorotan; subjudul mendukung semuanya. Toolbar hanya menampilkan fitur yang aktif; format nonaktif tetap menjadi teks biasa. Format lama pada artwork asli tetap dipertahankan.

Pemilihan foto tersedia langsung dari tiap isian gambar pada **Konten**, termasuk foto tiap produk di halaman koleksi. Tombol **Pilih/Ganti foto** membuka galeri yang dapat dicari, berisi foto pustaka produk/koleksi dan aset lokal, serta unggahan perangkat. Pilihan hanya mengganti isian yang dibuka, tetap berada di panel Konten dan mendukung undo/redo. Pemilih memakai Dialog di desktop dan Drawer di layar kecil; panel Aset tetap tersedia untuk pengelolaan aset dan penambahan layer.

Pustaka produk Forma mendukung tambah produk lokal dan edit melalui tab **Detail, Foto, Atribut**, memakai editor produk yang sama dengan Spark. Nama, kategori, harga, catatan, sampai 12 foto berurutan dan atribut JSON disimpan di proyek Forma (maksimal 200 produk). Foto pertama menjadi foto utama. Galeri foto menyediakan pratinjau transparansi, thumbnail pilihan, ganti foto, jadikan utama, urutan, label dan tampak untuk foto terpilih. Unggahan JPG/PNG/WebP maksimal 10 MB; gambar hingga 1600 piksel dipertahankan dalam format aslinya. Gambar lebih besar diperkecil hingga 1600 piksel: PNG/WebP disimpan sebagai PNG dengan transparansi, JPEG tetap JPEG. Foto lama yang sudah diratakan ke latar putih perlu diunggah ulang dari sumber transparan. Perubahan pustaka tersedia langsung untuk penyusun dan pemilih data, sedangkan halaman yang sudah diedit tetap menjadi snapshot mandiri. Menutup panel atau berpindah saat produk belum disimpan meminta konfirmasi pembuangan perubahan.

Alur Forma adalah **Produk → Susun dokumen → Editor**. Seluruh produk dan koleksi di pustaka otomatis tersedia di editor; tidak ada tahap menambahkan sumber atau memilih ulang. Tombol **Susun dokumen** di header langsung membuka usulan halaman dari seluruh pustaka: sampul tiap koleksi dan satu halaman per produk yang terdeduplikasi. Pilih template dari registry asli, pindahkan halaman dengan tombol naik/turun, atau keluarkan halaman yang tidak diperlukan (termasuk sampul). Susunan mempertahankan urutan dan pengecualian yang sudah diedit; item pustaka baru ditambahkan otomatis ke draft saat dibuka. Halaman yang dikeluarkan dapat dipulihkan tanpa mengurutkan ulang halaman lain. Sampul hanya menampilkan anggota yang masih mempunyai halaman produk dalam susunan. Tidak ada perubahan bentuk, posisi elemen, dimensi, atau font template.

**Buat & buka editor** menerapkan susunan sekaligus. Judul, foto, merek, kategori, harga, dan shortcode mengikuti sumber. Draft pilihan, template, dan urutan tersimpan di proyek dan ikut cadangan; membuka penyusun atau mengimpor data tidak menerapkannya ke kanvas. Dokumen maksimal 100 halaman; bila penambahan melebihi batas, desain tetap utuh dan pesan ditampilkan. Pada sesi proyek baru, halaman awal yang belum diedit diganti; dokumen yang sudah tersimpan/diedit dipertahankan dan halaman baru ditambahkan. Undo/redo editor tetap tersedia.

**Isi data dari pustaka** di panel Konten mengisi judul, foto, dan kode dari koleksi atau produk yang dipilih dalam satu langkah. Daftar produk yang telah diracik dan pengaturan desain tetap dipertahankan. Sumber tanpa shortcode mengosongkan kode lama.

Shortcode disimpan bersama pustaka dan cadangan, dengan target yang dipetakan ke ID `evetry:`. API perlu mengirim `shortCodes` pada setiap produk/koleksi (kode terbaru per target); respons versi lama tetap dapat diimpor, tetapi Forma menampilkan pemberitahuan bahwa shortcode belum tersedia. Kode tidak dibuat-buat. Perubahan provider API di evetrystar harus diterbitkan agar metadata ini tersedia di produksi.

Spark memiliki route terpisah, dengan parameter `project` yang tetap dipertahankan ketika berpindah:

- `/spark/mix-match` — produk outfit, model, arah visual, prompt dan referensi HD.
- `/spark/foto-produk` — Foto Produk **Clean**, dengan referensi, penataan, latar dan lembar referensi. Alur Foto Studio basic sudah dihentikan.
- `/spark/atribut-json` — foto/deskripsi, prompt analisis dan validasi atribut JSON.
- `/spark/storyboard` — produk, urutan frame, prompt gambar tunggal dan prompt gerak per klip.

Package UI menyediakan panel, pilihan visual, sheet pencarian, field, counter, unggahan, dan tray foto bersama. Navigasi langkah/footer berada di package Spark. Animasi menghormati reduced motion; sheet tidak memunculkan keyboard otomatis. Editor dimuat secara lazy.

Picker ikon memakai SDK npm `@evetry/icon` untuk pencarian koleksi di `https://icon.evetry.com`, pengambilan SVG, dan pemrosesan warna. Pencarian ikon memerlukan internet, tanpa cookie atau kredensial. SVG yang dipilih disimpan sebagai data URI di dokumen dan cadangan sehingga pembukaan/ekspor ikon tersimpan tidak perlu menghubungi layanan ikon. Fallback bawaan tetap tersedia secara lokal.

Komponen bersama berada di `packages/ui/src/components/icon-picker.tsx`; fallback canvas berada di `packages/ui/src/lib/local-icons.ts`. Helper `packages/ui/src/lib/evetry-icons.ts` memakai cache memori per sesi: maksimal 100 hasil pencarian, 128 SVG mentah, dan 128 hasil warna. Permintaan identik yang masih berjalan dibagikan; indeks SDK dipakai ulang, hasil sebelumnya tetap terlihat saat mengetik, dan perubahan warna dilakukan lokal. Tidak menambah SWR atau layanan baru. Cache sesi hilang saat reload; ikon yang sudah disimpan dalam proyek tetap berupa SVG lokal. Pemuatan pertama atau ikon baru masih dapat memerlukan koneksi.

## Data lokal dan cadangan

Membuka editor baru menyiapkan draft sementara di memori, tanpa menambah proyek ke daftar. Proyek disimpan setelah perubahan isi, nama, atau pustaka pertama. Membuka panel, memilih teks, dan berpindah halaman tidak memicu penyimpanan.

Zustand mengelola dokumen aktif; Dexie/IndexedDB menyimpan proyek, dokumen Studio, pustaka produk/koleksi, draft tool, serta berkas gambar/video/audio. localStorage hanya untuk preferensi kecil. Draft dipisahkan per proyek dan workflow; Storyboard menyimpan urutan frame dan pengaturan di draft proyek.

Ekspor Lab memasukkan dokumen, pustaka, foto lokal, draft, dan proyek video/aset biner milik proyek. Impor memvalidasi format dengan Zod, memberi ID baru dan memperbarui relasi dalam transaksi. Cadangan Lab maksimal 100 MB; data video lama tetap disertakan saat mengekspor cadangan Lab; fitur produksi video lama sudah dihapus. Tidak menyimpan DOM/canvas dalam proyek.

Data mengikuti origin/perangkat/browser, bisa hilang jika data situs dibersihkan, dan tidak tersinkron ke cloud. Unduh cadangan untuk penyimpanan mandiri. Clipboard membutuhkan HTTPS atau localhost. Belum ada service worker/offline cache.

## Pengujian

Pengujian mencakup isolasi proyek/draft, transaksi impor, cadangan dengan aset biner dan relasi video, engine prompt, framing/presentasi, fidelitas template/font, respons/paginasi API Evetry, wsrv untuk foto publik, deduplikasi dan pemulihan koleksi lokal. `check:packages` mencegah package bergantung ke aplikasi dan memastikan primitif Base UI berasal dari package UI.


Produk Spark dibuka lewat menu **Produk** pada sidebar workspace (rail ikon di bawah pada layar sempit). Daftar produk, produk baru, dan editor produk memakai route `/spark/pustaka`, `/spark/pustaka/baru`, dan `/spark/pustaka/$productId`. Editor di panel mempunyai tab Detail, Foto, dan Atribut; perubahan yang belum disimpan dikonfirmasi saat meninggalkan halaman. Tombol kembali tetap berada di header utama. Produk lokal maupun impor Evetry bisa dilengkapi deskripsi (12.000 karakter), catatan (4.000), tag, objek atribut JSON (50.000), status, serta hingga 12 foto lokal berlabel dan berurutan. Foto pertama menjadi foto utama. Detail tersimpan bersama produk dan cadangan; impor ulang Evetry mempertahankan pengayaan lokal. Perubahan memperbarui referensi koleksi. Workflow produk menyimpan ID pilihan dan membaca data terbaru dari Produk dalam proyek yang sama; hasil lama dibatalkan bila sumbernya berubah. Impor provider tetap berupa salinan lokal.

Mix & Match, Foto Produk, Atribut JSON, dan Storyboard memilih sumber dari **Produk**. Nama, merek, kategori/tag, deskripsi/catatan, JSON, dan galeri tidak perlu diketik ulang di alat. Pemilih tidak mengimpor provider secara langsung. Mix & Match memakai foto utama; alat lain memakai foto produk yang tersimpan. Kolom hasil Atribut JSON tetap tersedia untuk menempel jawaban AI dan menyimpannya kembali ke Produk.

Navigasi Spark memakai rail ikon Alat/Produk/Proyek seperti Forma, melalui WorkspaceDock bersama dari package UI. Panel dapat ditutup lewat ikon aktif, tombol tutup, atau Escape. Daftar dan pengeditan produk berada di panel samping pada desktop dan Drawer pada layar sempit; workflow tetap terpasang di area utama. Produk memakai tab Detail/Foto/Atribut, informasi tambahan yang bisa dibuka, dan tombol simpan di bawah editor. Perubahan produk yang belum disimpan dikonfirmasi sebelum panel ditutup atau berpindah halaman. Navigasi langkah memakai Sebelumnya/Berikutnya, dengan ikon saja pada mobile; aksi hasil seperti salin tetap memiliki nama sesuai fungsinya. Forma menyediakan menu Proyek pada navigasi editornya. Kedua daftar hanya memuat proyek tersimpan milik aplikasinya, diurutkan dari yang terbaru, dengan pencarian, buka proyek, dan proyek baru tanpa membuat simpanan kosong.

Menu judul dokumen di Forma dan Spark memakai kontrol bersama: judul disimpan saat isian selesai diedit, dan Impor proyek membuka cadangan Lab (maksimal 100 MB) sebagai proyek baru. Produk dikelola dari panel Produk; ekspor cadangan tetap tersedia pada daftar proyek di beranda.

Mix & Match dan Storyboard menyediakan opsi **Tanpa model**: tidak menyertakan foto atau identitas model. Jika generator tujuan diberi model sendiri, identitas itu dipertahankan; jika tidak, prompt meminta produk tanpa orang. Model bawaan **Eva** (23 tahun, 165 cm, 52 kg) dan **Tori** (25 tahun, 178 cm, 68 kg) memakai profil karakter tetap dari `@evetry/spark/models` serta gabungan potret wajah (`/models/wanita.png` atau `/models/pria.png`) dan foto badan lengkap tiga sudut di `/models/model-wanita-tiga-sudut.png` dan `/models/model-pria-tiga-sudut.png`. Susunan referensi model menempatkan potret wajah di kolom kiri penuh, foto badan tiga sudut di kanan atas, serta panel teks deskripsi model di kanan bawah. Detail fisik, penampilan, dan karakteristik model tertulis langsung di dalam gambar referensi sehingga teks prompt tidak mendeskripsikan ulang profil karakter. Pilihan model memakai thumbnail potret, dan profil menampilkan foto badan tiga sisi di atas deskripsi. Referensi model mandiri, unduhan MODEL Storyboard, serta paket JSON memakai susunan tersebut. Profil bawaan tidak dapat diedit di formulir. Model kustom tetap tersedia. Tidak ada panggilan AI atau koneksi akun tambahan.

**Storyboard** menggantikan Video Afiliasi dan Prompt Bebas. Alurnya **Produk → Model → Pengaturan foto → Foto utama → Susun adegan → Storyboard → Gambar frame → Video**. Spark menyiapkan prompt foto utama, lembar bernomor dan gambar terpisah untuk 1–12 adegan, lalu prompt video ringkas. Foto utama, lembar dan gambar frame dapat tetap berada di Flow atau generator pilihan; unggahan ke Lab hanya arsip opsional. Tidak ada tombol persetujuan atau syarat unggah untuk lanjut ke tahap berikutnya. Dokumen referensi memakai model dan foto terpilih tiap produk (bawaan foto utama); foto utama adegan selalu disertakan sebagai gambar terpisah, baik dari arsip Lab maupun langsung di aplikasi tujuan. Mode awal/akhir, rel frame dan layout dua kolom tetap tersedia. Rasio 9:16/16:9/1:1/4:5, 1–12 produk, durasi 1–20 detik per klip (sesuaikan dengan generator; bawaan baru 6 detik). Draft dan arsip opsional tersimpan di IndexedDB serta cadangan Lab; TXT/JSON menyertakan prompt dan gambar yang diarsipkan. Lihat [alur Storyboard](docs/spark-storyboard.md).

Lembar referensi Mix & Match, Foto Produk, Atribut JSON, dan Storyboard menggunakan renderer dokumen bersama: margin halaman, jarak antarbagian, ruang dalam panel, dan kisi dua kolom. Baris identitas model hanya muncul bila model dipakai. Foto Produk dan Atribut JSON mengikuti urutan foto yang dipilih; Storyboard menyertakan foto utama tiap produk dengan label PRODUCT yang sama seperti prompt. Foto tambahan tetap tersedia terpisah dan di JSON. Storyboard menyediakan unduhan dokumen PNG, dan paket JSON menyertakan dokumen tersebut. Mix & Match mengikuti alur Produk → Model → Pengaturan → Hasil: tombol **Buat prompt** langsung menyiapkan prompt dan lembar referensi tanpa langkah review atau tombol generate tambahan. Hasil yang masih sesuai sumber dipakai kembali; perubahan sumber/pengaturan menyiapkan hasil baru.

Storyboard menyediakan pengaturan visual per adegan: framing/area tubuh, pose, sudut kamera, lensa, kedalaman fokus dan gaya foto. Templat **Celana · Pinggang ke Bawah** membatasi seluruh storyboard dan video ke bawah pinggang; tersedia versi **Celana · Seluruh Badan**. Semua petunjuk templat berbahasa Inggris. **Ugly to Glow Up** memakai pakaian rumahan Indonesia dengan warna tidak serasi dan rambut baru bangun pada Before, lalu outfit produk pilihan dan rambut rapi pada After. Transisi tutup lensa disambungkan antar-klip di editor; identitas tetap sama, dan pengecualian pakaian hanya berlaku pada Before. Background mengikuti foto utama; perubahan eksplisit dapat memakai arahan teks atau foto referensi per frame. Foto referensi latar juga tersedia untuk membuat foto utama, memakai aset langsung di generator atau arsip opsional di Lab; preset lokasi/cahaya tidak menimpa referensi foto. Pilihan bergambar Sudut dengan tirai, Sudut ruangan, Studio dan Ruang tamu berasal dari aset public app. Sudut ruangan memakai tembok netral tanpa dekorasi dan cahaya alami untuk latar video vertikal dengan model dekat tembok. Variasi Sudut dengan tirai menambahkan ujung tirai polos dan bayangan jendela lembut; saat dipilih, foto disimpan sebagai salinan lokal proyek. Setiap produk dapat diatur terlihat atau di luar frame, penyajian, pemakaian dan detailnya melalui kontrol bersama. Salin/terapkan visual tidak menyalin perubahan latar ke frame lain. Mode awal/akhir, preset gerakan dan cadangan draft lama tetap tersedia. Prompt video membatasi gerakan pada bagian produk yang jelas terlihat di acuan; gerakan dikurangi atau ditahan daripada mengarang sisi tersembunyi, detail buram atau geometri transisi. Rincian: [alur Storyboard](docs/spark-storyboard.md).

Teks baru pada gambar diarahkan konsisten ke bahasa Inggris di Spark. Storyboard menyediakan mode tanpa teks atau copy bahasa Inggris dengan posisi dan tipografi, konsisten pada gambar awal/akhir serta klip. UI tetap Indonesia; tulisan/merek asli dalam foto produk dipertahankan. Label yang ditambahkan pada dokumen PNG memakai bahasa Inggris. Tidak ada layanan penerjemahan atau AI eksternal yang dipanggil.

Prompt yang dipakai di UI bersifat umum: tanpa nama Evetry/lookbook dan tanpa nama atau deskripsi model. Data karakter tetap tersedia untuk pemilihan dan dokumen lokal; identitas pada prompt hanya mengikuti gambar. Foto produk pada seluruh dokumen referensi ditata dua per baris agar panel lebih lebar, dengan ruang tepi dan susunan identitas model tetap terjaga.

Foto Produk, Mix & Match dan Storyboard memakai katalog dan kontrol penataan bersama: 48 jenis produk selain otomatis, 34 bentuk penyajian, serta 8 pilihan susunan termasuk ikuti referensi. Jenis khusus mencakup laptop/monitor/keyboard/mouse, headphone/earbud/speaker/mikrofon, lensa, buku/pulpen, piring/alat makan dan wadah penyimpanan. Penyajian serta interaksi disaring per jenis. Kontrol rinci mencakup kabel, sisi case, engsel, sedotan, tutup/isi, arah label, jumlah unit, susunan dan jarak. Semua tersimpan dalam draft; kontrol dan prompt menormalkan pilihan yang tidak sesuai. Foto Produk tetap tanpa model manusia, mendukung torso/manekin display yang dipilih secara eksplisit, dan mengikuti pilihan lipatan/gulungan tekstil. Label display tetap pendek; prompt memakai hanger, penopang dan arahan fisik khusus kategori. Latar putih memakai bayangan kontak lembut, sedangkan transparan tetap tanpa bayangan luar. Mix & Match mengikuti jenis slot awal dan memakai drawer untuk pengaturan produk. Setup foto utama Storyboard memakai pola baris produk dan tombol opsi yang sama: pemakaian, penyajian dan rincian dibuka dalam drawer masing-masing produk dengan kontrol bersama. Rincian, aturan sumber dan cara memperluas katalog: [data penataan bersama](docs/product-presentation.md).

Mix & Match dan Storyboard juga memakai satu sumber data komposisi, pose dan cahaya. Pilihan **Celana · Pinggang sampai Kaki** membatasi area gambar dari pinggang ke kaki tanpa kepala/wajah/dada; referensi model tidak mewajibkan seluruh tubuh terlihat.

Penyimpanan aktif kembali memakai Dexie/IndexedDB (`evetry-lab`, skema versi 3). Turso, persyaratan header COOP/COEP, dan pembatasan satu tab dihapus dari aplikasi. Database IndexedDB lama digunakan kembali; berkas Turso di OPFS tidak dihapus. Perubahan yang hanya tersimpan saat memakai Turso tidak dipulihkan otomatis; impor cadangan JSON Lab untuk memindahkannya kembali.

Atur tampak setiap foto melalui Select di **Produk → Foto** (depan, belakang, samping, sudut 3/4, atas, bawah, detail atau referensi). Pengaturan ini disimpan bersama foto di pustaka produk dan diikuti oleh dokumen referensi. Pada Mix & Match dan Storyboard, opsi **Foto yang ditampilkan** hanya memilih foto; bawaan foto utama. Setiap foto terpilih mendapat panel sendiri pada kisi dua kolom dan tetap memakai nomor produk yang sama. Label dokumen berbahasa Inggris; beberapa foto tidak menambah jumlah unit produk. Pilihan disimpan per proyek/workflow dalam draft dan cadangan. Batas dokumen: 24 foto produk; foto belakang khusus adegan yang sudah dipilih tidak digandakan.

Prompt Mix & Match dan Storyboard memprioritaskan rasio serta crop subjek terhadap kelengkapan latar. Background hanya dipertahankan pada area yang masuk frame; ruangan, lantai atau properti di luar crop tidak wajib ditampilkan. Aturan berlaku untuk foto utama, lembar storyboard, gambar awal/akhir, video dan referensi latar khusus frame. Model tidak diarahkan memperlebar frame atau mengecilkan subjek demi menampilkan seluruh latar.

Before/Ugly hanya arahan prompt pada dua pembuka templat **Ugly to Glow Up**, bukan mode pakaian atau pengaturan umum storyboard. Adegan biasa tetap memakai outfit produk. Draft lama tetap dibaca; field mode pakaian lama diabaikan tanpa menghapus komposisi, arahan manual atau arsip gambar.
