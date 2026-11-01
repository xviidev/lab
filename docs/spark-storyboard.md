# Storyboard Spark

Alur: **Produk → Model → Pengaturan foto → Foto utama → Susun adegan → Storyboard → Gambar frame → Video**. Spark menyiapkan referensi, prompt dan menyimpan hasil yang diunggah. Pembuatan gambar/video dilakukan di generator pilihan pengguna.

## Setup dan foto utama

Templat produk tersedia untuk baju fokus atasan/seluruh badan, jaket/outerwear, dress/gamis, sepatu/sandal, tas dan aksesori, selain celana dan urutan umum. Masing-masing menyediakan tampilan produk, bentuk/pemakaian, detail yang terlihat dan penutup. Petunjuk memakai bahasa Inggris dan tidak meminta sisi atau konstruksi yang tidak didukung foto.

Di **Susun adegan → Tambah adegan tampak belakang**, pilih foto yang benar-benar memperlihatkan belakang produk dari pustaka. Pemilihan ini menambah klip terpisah dengan referensi foto yang tersimpan menurut produk dan ID foto; jumlah foto tidak dianggap bukti adanya tampak belakang. Klip celana pinggang ke bawah tetap mengikuti batas crop tersebut. Video dimulai dalam pose belakang, tanpa memaksa putaran dari depan. Lembar referensi menyertakan foto utama tiap produk serta hanya foto belakang yang secara eksplisit dipilih, terdeduplikasi; foto utama adegan tetap terpisah. Jika sumber dihapus/diganti, pilih ulang referensi belakang yang valid sebelum membuat prompt.

Pilih 1–12 produk aktif dengan foto dari pustaka proyek. Pengaturan pemakaian, penyajian dan rincian tiap produk memakai drawer dan kontrol bersama seperti Mix & Match. Ganti/lepas produk memperbarui fokus dan penataan terkait. Nama, fakta, JSON dan galeri dikelola di Produk.

Pilih Eva, Tori, model kustom atau Tanpa model. Model bawaan memakai potret, badan tiga sudut dan deskripsi pada dokumen referensi. Tanpa model tidak menyertakan identitas baru. Atur rasio 9:16/16:9/1:1/4:5, latar, cahaya, komposisi, pose, gaya foto, crop dan kamera. Teks tambahan opsional diarahkan ke bahasa Inggris; tulisan asli produk tetap dipertahankan.

Langkah Foto utama menyediakan prompt lengkap tersendiri dan dokumen sumber. Buat foto langsung di aplikasi tujuan; tidak perlu mengunduh lalu mengunggahnya ke Lab untuk melanjutkan. Arsip PNG/JPG/WebP bersifat opsional dan tampil selebar area di bawah produk bila diunggah. Perubahan sumber/pengaturan dapat ditandai pada arsip lama sebagai informasi, tanpa mengunci langkah berikutnya. Mengatur klip tidak mengubah foto utama.

## Susun adegan

Susun 1–12 frame melalui rel horizontal: tambah, pindah, hapus dan pilih templat urutan. Atur komposisi gambar awal, judul, gerakan dan durasi 1–20 detik. Bawaan draft dan templat baru menggunakan 6 detik; sesuaikan dengan model video tujuan. Nilai draft lama dipertahankan.

Petunjuk komposisi, gerakan dan pose akhir semua templat memakai bahasa Inggris; nama pilihan dan kontrol tetap Indonesia. **Celana · Pinggang ke Bawah** membatasi seluruh panel, gambar awal/akhir dan video ke area di bawah pinggang. Batas crop mengalahkan pose/model seluruh badan; close-up tetap di bawah pinggang. **Celana · Seluruh Badan** menyediakan pembuka, fit dan penutup kepala sampai kaki, serta satu detail bahan. Batas area tubuh bisa disesuaikan per frame. **Ugly to Glow Up** memakai pakaian rumahan khas Indonesia yang sengaja tidak serasi dan rambut acak seperti baru bangun tidur pada frame Before. Prompt pembuka templat ini sendiri memberi pengecualian pakaian generik non-katalog, tanpa mode pakaian umum; identitas, proporsi tubuh, potongan, panjang dan warna rambut tetap sama. Klip transisi mempertahankan tampilan Before lalu menutup lensa dengan telapak tangan. Sambungkan klip After terpisah di editor video: outfit produk pilihan dan rambut rapi, tanpa morph pakaian/tubuh di depan kamera. **Transformasi · 1 Produk Multi-Gaya** menyediakan alur transformasi serbaguna untuk celana, baju, outer, atau produk fokus lainnya: frame 1 (8 detik) hook Ugly mode pakaian rumahan acak, diikuti 4 switch look (masing-masing 4 detik) tetap memakai produk fokus yang sama dengan padanan gaya 1, gaya 2, gaya 3, dan gaya 4 penutup. Aturan kesetiaan produk tetap penuh pada frame After. Teks bawaan lama yang masih cocok dengan templat diterjemahkan saat dibaca; teks kustom pengguna dipertahankan.

Secara bawaan tiap frame menyiapkan gambar terpisah dari foto utama. Opsi Pakai foto utama tetap tersedia bila komposisinya sudah sesuai. Mode awal/akhir menambahkan komposisi dan unggahan gambar akhir. Pengaturan visual rinci tetap berada di Collapsible: crop, pose, kamera, produk terlihat, penataan dan teks. Bisa disalin dari frame sebelumnya atau diterapkan ke semua frame. Latar dan cahaya mengikuti foto utama.

Background tiap frame wajib mengikuti foto utama: lokasi, lantai, objek, warna, arah cahaya, bayangan dan fokus latar. Templat bawaan tidak menambahkan backdrop studio, latar blur atau pencahayaan baru. Teks bawaan lama yang masih persis sama dinetralkan saat dibaca; arahan komposisi buatan pengguna tidak ditulis ulang. Fokus Seimbang mengikuti latar foto utama; pilihan fokus tajam/kabur yang dipilih eksplisit pada frame hanya mengubah optik, bukan mengganti lokasi.

Untuk mengubah latar, isi **Perubahan latar frame ini (opsional)** atau pilih **Sumber latar → Foto referensi** pada Pengaturan visual klip. Tanpa keduanya, latar mengikuti foto utama. Perubahan hanya berlaku pada frame tersebut, tidak ikut salin/terapkan visual ke semua frame. Frame dengan perubahan latar memakai gambar awal tersendiri. Batasan background mengalahkan judul, templat, gaya foto dan arahan komposisi. Jika panel lembar storyboard telanjur memiliki background berbeda, prompt gambar frame memerintahkan kembali ke latar foto utama, kecuali ada perubahan eksplisit. Video mempertahankan latar gambar awal yang dipilih.

Foto referensi latar tersedia pada **Pengaturan foto → Background** untuk foto utama dan pada pengaturan visual setiap frame. Pilihan ini tidak memerlukan unggahan ke Lab: sertakan foto langsung di generator sebagai **BACKGROUND REFERENCE** atau **FRAME N BACKGROUND**. Prompt mengambil lingkungan, perspektif, permukaan dan cahaya, tanpa menyalin orang/produk/tulisan dari foto latar. Saat memakai referensi foto untuk foto utama, preset lokasi dan cahaya umum tidak diteruskan agar tidak bertentangan. Catatan latar tetap bisa ditambahkan. Foto dapat diarsipkan sebagai PNG/JPG/WebP; arsip disediakan terpisah dari dokumen produk/model dan ikut cadangan/JSON. Referensi latar khusus frame tidak mengubah foto utama maupun frame lain.

Pilihan foto bawaan app mencakup **Studio** (`/bg/studio.jpeg`) dan **Ruang tamu** (`/bg/ruang-tamu.jpeg`). Pilih Foto referensi lalu kartu gambarnya untuk menyalin foto ke draft sebagai data gambar lokal. Pilihan yang tersimpan tidak bergantung pada path public dan ikut cadangan; mengganti file public tidak memperbarui salinan proyek secara diam-diam. Daftar aset dimiliki app pada `apps/lab/src/features/spark/background-photos.ts` dan diteruskan ke Spark sebagai data; daftarkan foto baru di sana setelah menambahkannya ke `apps/lab/public/bg/`.

## Lembar storyboard

Prompt lembar storyboard menjabarkan satu komposisi awal untuk setiap frame, diberi nomor FRAME 1 dan seterusnya sesuai urutan manual. Nomor diletakkan di margin, bukan di dalam foto. Lembar ini membantu memeriksa kesinambungan produk, identitas, lokasi dan cahaya.

Aturan background ditulis sekali di awal prompt lembar untuk seluruh panel. Bagian setiap frame hanya memuat komposisi dan pengaturan khususnya; instruksi latar tambahan muncul jika frame itu memiliki perubahan eksplisit.

Komposisi setiap adegan wajib diisi dan selalu masuk ke prompt, termasuk pada draft lama yang memakai foto utama sebagai gambar awal video. Foto utama menjadi acuan kesinambungan, bukan perintah mengulang crop dan pose pada semua panel. Sudut, framing, fokus dan pose mengikuti brief masing-masing adegan. Perubahan aturan prompt menandai lembar lama perlu diperiksa kembali tanpa menghapus gambarnya.

Dokumen referensi memuat model bila dipakai dan **satu foto utama tiap produk**. Foto utama adegan selalu terpisah dari PNG referensi agar lembar tidak membesar. Jika diarsipkan di Lab, foto bisa disalin/diunduh sendiri; jika belum, gunakan langsung dari aplikasi tujuan. JSON menyimpan foto utama sebagai data tersendiri, tanpa menggandakannya di PNG dokumen referensi. Galeri produk lainnya tidak dimuat. Unggah hasil lembar storyboard hanya jika ingin menyimpan salinan di Lab. Tidak ada tombol persetujuan atau syarat unggah untuk membuka Gambar frame.

## Gambar frame

Rel yang sama dipakai untuk memilih frame, dengan thumbnail bila hasil diarsipkan. Prompt meminta satu gambar berkualitas penuh berdasarkan panel bernomor, foto utama dan sumber asli; bukan memperbesar potongan kecil lembar. Gunakan foto utama dan lembar storyboard langsung di aplikasi tujuan. Bagian referensi menyediakan arsip lembar jika ada serta dokumen sumber produk/model.

Gambar awal dan akhir dapat tetap berada di aplikasi tujuan. Tidak ada tombol Setujui frame ini, penghitung persetujuan, atau syarat unggah sebelum Video. Panel arsip gambar awal/akhir hanya untuk menyimpan salinan opsional di Lab. Frame yang memakai foto utama langsung menggunakan aset tersebut di aplikasi tujuan.

Navigasi hanya memerlukan sumber produk/model dan pengaturan prompt yang valid. Foto utama, lembar storyboard serta gambar awal/akhir tidak harus diunggah ke Lab. Arsip dan draft lama tetap dibaca; penanda persetujuan lama dipertahankan dalam cadangan untuk kompatibilitas tetapi tidak digunakan untuk mengunci alur.

## Video dan penyimpanan

Pilih frame pada rel Video. Kolom gambar menampilkan arsip awal/akhir bila ada, atau petunjuk memilih aset yang sudah dibuat di aplikasi tujuan. Kolom prompt berisi arahan gerakan ringkas. Di Google Flow, gunakan Video → Frames, pilih gambar awal ke Add start frame dan gambar akhir bila dipilih. Tidak perlu memindahkan gambar ke Lab. Klip dibuat terpisah dan dirakit di editor video pilihan pengguna.

Prompt video memprioritaskan bukti visual di atas preset dan arahan gerak manual: hanya bagian produk yang jelas terlihat pada gambar acuan boleh ditampilkan. Bagian tersembunyi, terpotong, tertutup atau buram tidak boleh dilengkapi dengan rekaan bentuk, tekstur, logo, jahitan, pengait, bagian dalam atau sisi belakang. Gerakan dikurangi atau ditahan bila akan membuka bagian yang tidak didukung; mode awal/akhir juga melarang rekaan geometri di antara dua gambar. Preset orbit tidak memaksa putaran 30°, tilt/pan dibatasi area terlihat, kamera mundur tidak melengkapi bagian terpotong, dan kamera mendekat berhenti sebelum detail tidak terbaca. Aturan ini berupa instruksi prompt; Lab tidak menganalisis atau memvalidasi gambar/video hasil generator.

Layout mengikuti Mix & Match. Rel tetap selebar area. Pengaturan, prompt dan hasil disusun dua kolom pada ruang kerja lebar, satu kolom pada ruang sempit. Navigasi delapan langkah menyesuaikan menjadi beberapa baris. Keyboard dan reduced motion tetap didukung.

TXT memuat prompt foto utama, lembar storyboard, gambar frame dan video, serta petunjuk penggunaan langsung di aplikasi tujuan. JSON hasil memuat prompt, model, sumber produk, dokumen referensi dan gambar yang memang diarsipkan; ini paket hasil, bukan format impor draft. Draft versi 1 dan arsip lama tetap dibaca tanpa menghapus data. Draft serta unggahan opsional disimpan di IndexedDB sesuai proyek/workflow dan ikut cadangan Lab.

Tidak ada panggilan AI, unggahan layanan luar, sinkronisasi cloud atau objek DOM/canvas yang disimpan. Konsistensi hasil generator tetap perlu diperiksa. Penyimpanan browser tidak dijamin permanen; gunakan cadangan Lab. Storyboard menggantikan Video Afiliasi dan Prompt Bebas; data lama tidak dikonversi diam-diam.

Pengaturan produk pada setup foto utama menyediakan pilihan foto referensi, bawaan foto utama saja. Pilihan foto disimpan sebagai `photoId` di `primaryShot.direction.productStyles[].referencePhotos`; tampaknya diatur di editor Produk tab Foto dan disimpan di `products[].photos[].view`. Label workflow lama masih dibaca sebagai fallback jika foto Produk belum mempunyai pengaturan tampak. Setiap foto menempati satu panel pada kisi dua kolom, dengan nomor PRODUCT yang sama. Pilihan tampak foto menerangkan sumber, terpisah dari sudut hasil. Dokumen maksimal 24 foto produk, termasuk referensi belakang tambahan dari adegan; foto yang sudah masuk tidak digandakan. Draft lama tanpa pilihan foto tetap memakai foto utama.

Kontinuitas background menjaga lingkungan pada bagian yang masuk crop tiap shot, bukan menyalin seluruh bidang pandang foto utama. Rasio dan crop subjek tetap membatasi frame, termasuk saat memakai foto background atau override latar. Pergeseran framing boleh mengeluarkan lantai, dinding atau objek latar dari gambar tanpa memindahkan objek atau mengganti adegan. Gerakan video dikurangi bila menuntut pelebaran crop atau pengungkapan latar yang tidak didukung sumber.

Ugly to Glow Up mengatur pakaian tidak serasi/rambut berantakan melalui prompt pembuka templatnya. Tidak ada kontrol Tampilan pakaian atau field `lookPhase` di format draft aktif. Brief pembuka templat yang masih asli mendapat arahan wardrobe khusus; shot After dan templat lain tetap mengikuti outfit produk. Brief kustom tetap milik pengguna dan tidak diklasifikasikan dari judul atau flag Before lama.
