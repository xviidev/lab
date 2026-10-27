# Storyboard Spark

Storyboard menggantikan Video Afiliasi dan Prompt Bebas. Kedua route lama tidak lagi tersedia. Data video/draft lama tidak dihapus dari IndexedDB dan tetap ikut cadangan Lab; tidak dikonversi diam-diam menjadi storyboard.

## Alur

1. Pilih hingga 12 produk aktif dari proyek. Fakta, JSON dan foto tetap dikelola di Produk.
2. Pilih **Eva** (23 tahun, 165 cm, 52 kg) atau **Tori** (25 tahun, 178 cm, 68 kg), unggah model sendiri, atau gunakan **Tanpa model**. Kedua karakter memakai profil tetap dan referensi wajah/badan tiga sudut: depan, samping, belakang. Profil lengkap penampilan dan kepribadian disimpan dalam konstanta bersama `@evetry/spark/models`, dipakai juga oleh Mix & Match, dan disertakan di setiap prompt gambar. Draft menyimpan ID karakter; profil bawaan selalu diselesaikan ulang ke konstanta. Foto tetap menjadi acuan visual utama untuk satu orang yang sama. Opsi Tanpa model menghilangkan referensi identitas Spark, berlaku untuk generator apa pun. Bila pengguna memasukkan referensi orang di generator tujuan, prompt mempertahankannya; bila tidak, produk ditampilkan tanpa orang.
3. Atur latar, cahaya, rasio dan konsistensi bersama. Susun 1–12 frame dengan judul, komposisi gambar, gerakan, dan durasi klip 1–20 detik. Urutan bisa diubah tanpa menghapus pengaturan frame.
4. Setiap frame mendapat prompt gambar tunggal dan prompt animasi dari gambar tersebut. Buat gambar satu per satu; gunakan frame sebelumnya sebagai referensi tambahan bila perlu. Lalu masukkan setiap gambar sebagai frame awal pada generator video. Gabungkan klip hasilnya di editor pilihan pengguna.

Prompt tidak meminta grid atau gambar storyboard gabungan. Data foto menjadi acuan utama; JSON tidak dianggap sebagai instruksi. Detail/sisi produk yang tidak terlihat tidak boleh direka. Perubahan Produk langsung dibaca saat menampilkan/mengekspor prompt. Produk hilang/arsip atau tanpa foto menghalangi hasil baru.

## Simpan dan ekspor

Draft versi 1 menyimpan ID produk, model lokal, frame dan pengaturan di IndexedDB melalui scope proyek. Format divalidasi dengan Zod. Foto produk ikut cadangan proyek; foto model bawaan tersedia sebagai aset statis lokal. Ekspor hasil tersedia sebagai TXT atau JSON berisi prompt dan foto referensi yang tertanam, termasuk model jika dipilih. JSON hasil adalah paket untuk dipakai di luar Spark, bukan format impor draft.

Spark tidak membuat gambar/video melalui layanan AI, tidak mengunggah aset, dan tidak merakit video. Kontinuitas merupakan arahan prompt; hasil generator tetap perlu diperiksa pengguna. Foto model tiga sudut merupakan satu identitas, bukan tiga orang. Berkas asli tidak diubah, hanya diberi nama slug dan digunakan dalam pemilih model.

## Analisis

- Pengaturan adegan, narasi, aset final, dan penyuntingan video lama tidak lagi sesuai dengan alur satu gambar menjadi satu klip; antarmuka lama dihapus.
- Fakta produk dipusatkan agar tidak tertinggal di draft; pengaturan kreatif per frame tetap terpisah dari fakta.
- Prompt gambar dan gerak dipisahkan agar generator gambar tidak menghasilkan beberapa panel sekaligus dan generator video tidak membuat seluruh urutan di dalam satu klip.
- Identitas model tidak bergantung pada Google Flow. Tanpa model menghilangkan referensi Spark, sementara generator tujuan tetap bisa menerima model sendiri.
- Frame, produk, dan durasi dibatasi untuk menjaga ukuran draft dan keluaran. Galeri produk maksimal 12 foto per produk; tidak ada penyimpanan objek DOM/canvas.
