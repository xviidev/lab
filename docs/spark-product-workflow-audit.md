# Audit alur Produk Spark

> Catatan audit awal. Video Afiliasi dan Prompt Bebas kemudian dihapus, opsi model digeneralisasi menjadi Tanpa model, dan workflow pengganti dijelaskan di [Storyboard](spark-storyboard.md). Temuan video di bawah merupakan riwayat sebelum penghapusan.

## Sumber data

Mix & Match, Foto Produk, Atribut JSON, dan Video Afiliasi memilih produk yang berstatus aktif dari proyek Lab yang sama. Nama, merek, kategori, tag, deskripsi, catatan, atribut JSON, serta foto dibaca dari data produk. Impor Evetry tetap berupa salinan lokal; perubahan ini tidak membuat sinkronisasi dengan provider.

Formulir identitas, deskripsi, JSON masukan, dan unggahan foto produk di alat dihapus. Data tersebut dikelola melalui panel Produk. Isian yang khusus untuk hasil—pose, cara pemakaian, latar, pencahayaan, komposisi, penataan, dan arahan adegan—tetap tersedia.

## Temuan dan penyesuaian

| Temuan | Penyesuaian |
| --- | --- |
| Pemilih alat dapat mengambil katalog provider langsung, melewati pengayaan produk proyek. | Pemilih hanya memakai produk proyek. Kelola Produk membuka panel sumber sambil mempertahankan workflow aktif. |
| Pergantian produk dapat mempertahankan JSON/deskripsi produk sebelumnya dan menumpuk galeri. | Alat menyimpan ID sumber; memilih produk mengganti foto dan fakta sumber secara utuh. JSON kosong tetap kosong. |
| Draft outfit memuat data yang tertinggal dan pemulihannya membuang pengayaan produk. | Pemulihan memvalidasi draft, menyelesaikan ulang ID produk, mengambil fakta terbaru, dan mempertahankan pengaturan styling. Produk hilang/diarsipkan tidak dipakai diam-diam. |
| Prompt atau gambar referensi lama dapat terlihat masih cocok setelah sumber diedit. | Kunci sumber mencakup input yang dipakai; perubahan fakta/foto membatalkan hasil lama. Kunci yang disimpan ringkas, tanpa menyalin ulang seluruh gambar sebagai teks JSON. |
| Atribut JSON memiliki fungsi masukan dan keluaran yang tercampur. | Masukan analisis memakai Produk; kolom hasil AI tetap tersedia, divalidasi, dan dapat disimpan secara eksplisit ke produk yang dipilih. Menyimpan JSON hasil tidak menghapus hasil analisis tersebut. |
| Video dapat menggabungkan produk baru dengan foto dan metadata lama. | Video menyelesaikan ID produk ke sumber proyek. Pergantian produk mengganti referensi dan melepas pilihan frame/klip/final lama, tanpa menghapus berkas. Arahan adegan tetap perlu ditinjau ketika produk diganti. |
| Utilitas video dapat memulihkan draft alat lain. | Utilitas menggunakan konteks produk video dan pilihan fotonya; perubahan produk dengan ID yang sama tetap terbaca. |
| Video lama atau cadangan mandiri belum mempunyai produk dalam proyek tujuan. | Aksi “Pindahkan data lama ke Produk” memindahkan salinan foto/fakta dan menautkan video dalam satu transaksi. Produk yang sudah ada tidak ditimpa. Cadangan video tanpa sumber aktif tetap mengekspor data lama yang tersimpan. Jika foto lama tidak ada atau formatnya tidak valid, pengguna memilih produk melalui panel Produk. |
| Framing awal video selalu untuk celana. | Saat belum ada pengaturan presentasi, nama/kategori produk menentukan framing awal. Produk yang tidak dikenali menggunakan produk saja dan gerakan detail; pilihan kreatif yang sudah dibuat dipertahankan. |
| Rasio 4:5 tersedia di editor tetapi ditolak validator cadangan. | Format proyek menerima 4:5, dengan tes pemulihan untuk rasio tersebut. |

## Model dari Flow

Mix & Match dan Video Afiliasi menyediakan sumber model **Model dari Flow**. Mode ini menggunakan identitas yang sudah disediakan pengguna pada aplikasi tujuan. Spark tidak memasukkan panel foto model, nama/etnis/gender model bawaan, atau aset model Spark ke referensi yang dihasilkan. Prompt meminta aplikasi tujuan mempertahankan identitas yang sudah disediakan.

Ini berbeda dari Foto Produk: workflow Clean tetap menghasilkan produk tanpa orang. Penggunaan Flow tetap dilakukan pengguna dengan mengunggah referensi dan menempel prompt; tidak ada panggilan AI eksternal atau akses akun baru.

Mesin prompt, exporter, template, font, dan aset asli tetap dipertahankan. Dukungan model eksternal ditambahkan melalui ekstensi tersendiri, dengan pengujian integritas sumber asli tetap aktif.

## Batas dan tindak lanjut

- Mix & Match menggunakan foto utama setiap produk untuk menjaga pemetaan nomor produk pada lembar outfit. Foto Produk, Atribut JSON, dan Video menggunakan galeri, maksimal 12 foto per workflow. Pemilihan sudut tambahan pada lembar outfit dapat menjadi pengembangan berikutnya.
- Produk diarsipkan tidak tersedia untuk generasi baru. Data hasil dan aset video lama tetap tersimpan; hasil dari AI luar tidak berubah otomatis ketika Produk diedit.
- Penataan ulang atau pengurangan foto referensi adalah pilihan workflow, bukan perubahan foto dalam Produk. Foto yang dilepas dapat dipulihkan dari sumber.
- Prompt Bebas tetap komposer umum. Ia tidak dipaksa memilih produk karena dapat dipakai untuk subjek selain produk.
- Kolom hasil Atribut JSON dan unggahan hasil gambar/video tetap manual karena merupakan hasil pemrosesan di aplikasi lain, bukan pengisian ulang metadata produk.

## Validasi

Tes mencakup sumber aktif/hilang/arsip, penggantian produk tanpa JSON lama, konteks utilitas video, pemulihan draft, mode Flow, lembar tanpa foto model, validasi format proyek, pergantian aset video, kunci sumber, migrasi data lama, dan pembatalan transaksi saat penyimpanan gagal. Pemeriksaan browser menggunakan data uji lokal, tanpa memanggil AI eksternal.

