# Reel — video editor browser

Dokumen ini adalah pegangan kerja untuk membangun **Reel**, editor video di dalam Evetry Lab. Tujuannya agar pekerjaan bisa dilanjutkan siapa pun, termasuk model atau sesi lain, tanpa menebak keputusan yang sudah diambil.

Status: **Editor Reel telah diimplementasikan; kemampuan dan batas aktual tercatat di README.** Gerbang utama MP4 lulus di Edge/Windows; verifikasi unduhan Firefox belum tuntas. Proxy preview lokal, thumbnail dan gelombang audio tersedia. Dokumen ini mencatat implementasi, pengujian dan batasan yang masih terbuka.


Finalisasi November 2026: elemen komposisi fleksibel (palet, nomor, judul, logo), 16 transisi dengan preview lanskap, loop play, snapping, pengurutan video rapat dan panel resizable tersedia. Header, daftar media dan tab Proyek memakai pola bersama Forma/Spark. Draft baru berada di memori sampai perubahan pertama; navigasi dan impor tidak menyimpan dokumen kosong. Riwayat undo dibatasi 50 langkah, cache thumbnail dibuat malas oleh worker. Seluruh 338 tes dan build lulus; alur draft kosong, perpindahan proyek, media dan tampilan 320 px diperiksa di Edge. Rendering FFmpeg/Tauri serta penyempurnaan kualitas ekspor belum masuk lingkup browser ini.

## 1. Masalah dan batas realistis

Tidak ada editor video browser open-source yang setara CapCut sekaligus memenuhi batasan Lab. Ini temuan riset, bukan asumsi:

| Kandidat | Kenyataan | Lolos batasan Lab? |
| --- | --- | --- |
| OpenCut (MIT, ~97k★) | Sedang ditulis ulang total (Rust core). Versi lama `opencut-classic` **diarsipkan Mei 2026**, butuh Next.js + Postgres/Redis + Rust/WASM. | Tidak — bukan static, bukan client-only |
| Diffusion Studio Core | Engine komposisi bagus, **wajib `COOP: same-origin` + `COEP: credentialless`**, watermark kecuali beli lisensi | Tidak — Lab menghapus COOP/COEP |
| Remotion | Butuh Node/headless Chrome | Tidak — tidak bisa Cloudflare Pages statis |
| ffmpeg.wasm | Multithread butuh COOP/COEP; single-thread lambat, bundel besar | Hanya sebagai fallback |
| **Mediabunny** (MPL-2.0) | Pure TypeScript, zero-dependency, tree-shakable, 25 codec, decode/encode via WebCodecs, **tanpa COOP/COEP** | **Ya** |

**Keputusan: Mediabunny sebagai fondasi media, lapis komposisi ditulis sendiri.**

Catatan penting: Diffusion Studio Core ternyata berdiri di atas Mediabunny juga. `@diffusionstudio/core@4.0.3` punya tepat satu dependency runtime: `"mediabunny": "^1.25.0"`. Jadi yang ditolak bukan fondasi medianya, melainkan lapis komposisi yang menuntut SharedArrayBuffer dan watermark. Reel menulis lapis komposisi sendiri agar tetap tanpa header khusus.

### Yang secara sadar TIDAK dibangun

Jangan janjikan ini kepada pengguna:

- Keyframe curve kompleks, color grading, shader/efek GPU
- Multicam, auto-caption, speech-to-text (butuh AI eksternal — di luar scope)
- Sinkronisasi cloud, kolaborasi, render di server
- Preset CapCut, template komersial, library musik

Yang dibangun: impor klip → timeline → trim/split → teks → audio → ekspor MP4.

## 2. Batasan keras dari repo

Melanggar salah satu ini berarti pekerjaan harus diulang. Rujukan: `AGENTS.md` dan `README.md`.

1. **Sepenuhnya client-side**, deployable sebagai static files. Tanpa server function, auth, database service, atau panggilan AI eksternal.
2. **Tanpa header COOP/COEP.** README baris 142 menyatakan persyaratan header ini sudah dihapus. Jangan menambah `_headers` yang memaksanya kembali.
3. **Tanpa `SharedArrayBuffer`.** Konsekuensi langsung dari poin 2.
4. **React 19, TypeScript strict, Vite, TanStack Router, Tailwind v4, shadcn/ui di atas `@base-ui/react`.**
5. **Zustand** untuk dokumen aktif dan riwayat; **Dexie/IndexedDB** untuk proyek dan aset biner; `localStorage` hanya untuk preferensi kecil.
6. **Zod** untuk validasi format proyek portabel.
7. **Bun** dan `bun.lock`. Jangan pakai npm/yarn.
8. **Batas package** ditegakkan `bun run check:packages`. Feature package tidak boleh mengimpor `apps/`. Hanya `packages/ui` yang boleh mengimpor `@base-ui/react`.
9. **UI bahasa Indonesia**, copy faktual dan pendek. Tanpa slogan, tanpa onboarding berulang.
10. **Aset dan font lokal.** Jangan menyimpan objek DOM/canvas ke database — simpan gambar hasil dan data, bukan node.

## 3. Struktur package dan titik sentuh

```
packages/reel/src/
  document.ts        Tipe dokumen + skema Zod (sumber kebenaran)
  engine/
    clock.ts         Playback clock, seek, sinkronisasi
    renderer.ts      Gambar frame komposisi ke canvas
    media-pool.ts    Cache Input/VideoSampleSink per aset
  export/
    exporter.ts      Render loop -> CanvasSource -> Mp4OutputFormat
  store/
    use-reel.ts      Zustand: dokumen aktif, seleksi, undo/redo
  panels/            Media, Clip, Text, Audio, Export
  ui/                Timeline, Preview, Inspector
  index.tsx          Entry editor (lazy-loaded oleh app)
```

### Berkas yang harus diubah di luar package

**`scripts/check-packages.mjs`** — tambahkan `reel` agar batas dependensi berlaku sejak awal:

```js
const packageNames = ["ui", "forma", "core", "spark", "reel"];
const allowed = {
  ui: [],
  forma: ["ui"],
  core: ["ui", "forma"],
  spark: ["ui", "core", "forma"],
  reel: ["ui", "core"],
};
```

**`packages/core/src/projects.ts`** — tambah `app: "reel"` ke `projectSchema` (discriminatedUnion) dan naikkan skema Dexie. Dexie mewajibkan **semua** store dideklarasikan ulang di setiap versi; kalau tidak, store lama hilang:

```ts
db.version(4).stores({
  projects: "id, app, updatedAt",
  assets: "projectId",
  workspaces: "projectId",
  videos: "id, ownerId",
  videoAssets: "id, projectId",
  reelProjects: "id, ownerId",
  reelAssets: "id, projectId",
});
```

**`apps/lab/src/router.tsx`** — route `/reel` memakai `lazyRouteComponent` (aturan repo: editor dimuat lazy) plus ikon di rail samping.

**`apps/lab/src/features/launcher.tsx`** — ikon dan label untuk `app === "reel"` pada daftar proyek, termasuk target navigasi setelah impor cadangan. Saat ini navigasi impor masih bercabang dua (`forma` atau `spark`); tambahkan cabang ketiga.

## 4. Model dokumen

Semua waktu dalam **detik** (float), bukan milidetik, agar langsung cocok dengan API Mediabunny yang memakai detik.

Catatan versi: blok berikut mendokumentasikan model awal versi 1. Skema aktif berada di packages/core/src/reel-document.ts, kini versi 2 dengan migrasi versi 1; tambahan elemen, gambar dan transisi dijelaskan pada Fase 9. Dokumen lama tidak diubah waktunya saat migrasi.

```ts
export type ReelProject = {
  version: 1;
  id: string;
  title: string;
  width: number;   // mis. 1080
  height: number;  // mis. 1920
  fps: number;     // 24 | 30 | 60
  updatedAt: number;
  tracks: ReelTrack[];
};

export type ReelTrack = {
  id: string;
  kind: "video" | "audio" | "text";
  name: string;
  muted: boolean;
  hidden: boolean;
  clips: ReelClip[];
};

export type ReelClip = {
  id: string;
  assetId: string | null; // null untuk clip teks
  start: number;          // posisi di timeline
  duration: number;       // lama tampil
  in: number;             // offset di dalam sumber
  volume: number;         // 0..1
  transform: {
    x: number; y: number; scale: number; rotation: number; opacity: number;
  };
  text?: {
    value: string; fontSize: number; color: string;
    align: "left" | "center" | "right";
  };
};
```

Aturan yang harus dijaga:

- Durasi timeline adalah **turunan** (`max(start + duration)`). Jangan simpan sebagai field terpisah yang bisa melenceng.
- `in + duration` tidak boleh melebihi durasi sumber. Validasi saat load, koreksi saat simpan.
- `duration` harus `> 0`.
- Aset disimpan terpisah di `reelAssets` sebagai `Blob`; dokumen hanya menyimpan `assetId`. Jangan pernah menaruh data biner di dalam dokumen.

Skema Zod mencerminkan tipe di atas. Validasi dijalankan saat membaca dari IndexedDB **dan** saat impor cadangan — pola yang sudah dipakai `validateVideoProject` di `packages/core/src/video/video-project.ts`.

## 5. API Mediabunny yang terverifikasi

Bagian ini **jangan dikarang ulang dari ingatan**. Semua di bawah dikutip dari dokumentasi resmi (mediabunny.dev, MPL-2.0). Jika ragu, buka dokumentasinya lagi sebelum menulis kode.

### Membaca berkas

```ts
import { Input, ALL_FORMATS, BlobSource, VideoSampleSink } from "mediabunny";

const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
const duration = await input.computeDuration();        // detik
const videoTrack = await input.getPrimaryVideoTrack();

if (videoTrack) {
  const decodable = await videoTrack.canDecode();
  if (decodable) {
    const sink = new VideoSampleSink(videoTrack);
    const sample = await sink.getSample(5);            // frame pada detik ke-5
    sample.timestamp;                                  // detik
    sample.draw(ctx, 0, 0);                            // gambar ke canvas
    for await (const s of sink.samples(0, 30)) { /* ... */ }
  }
}
```

`ALL_FORMATS` memuat parser semua format (bundel besar). Jika hanya butuh MP4/WebM, impor format spesifik saja untuk memangkas bundel.

### Menulis MP4 (inti ekspor)

```ts
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource } from "mediabunny";

const output = new Output({
  format: new Mp4OutputFormat(),
  target: new BufferTarget(),
});
const source = new CanvasSource(canvas, {
  codec: "avc",                 // H.264
  quality: /* Quality */,
  keyFrameInterval: 2,
});
output.addVideoTrack(source, { frameRate: 30 });

await output.start();
// loop: gambar frame ke canvas, lalu
await source.add(timestamp, duration);   // SELALU await (backpressure)
source.close();
await output.finalize();
const mp4 = output.target.buffer;        // ArrayBuffer
```

### Jebakan yang sudah diketahui

1. **`await` pada setiap `add()`.** Tidak menunggu akan menumpuk memori dan merusak output. Ini kesalahan paling umum.
2. **Interleaving multi-track.** Output menulis berurutan menurut waktu. Menambahkan seluruh video dulu lalu seluruh audio membuat semua frame video tertahan di memori. Untuk ekspor panjang, tambahkan per potongan (mis. 10 detik video, 10 detik audio, ulangi).
3. **`output.getMimeType()` bisa deadlock.** Promise-nya baru selesai setelah semua encoder terinisialisasi. Jangan `await` sebelum menambahkan data. Jika hanya butuh MIME kasar, pakai `output.format.mimeType`.
4. **`close()` sedini mungkin** pada setiap source. Ini melepas encoder dan menurunkan memori puncak.
5. **`CanvasSource` butuh `Quality`** dari Mediabunny, bukan angka bitrate mentah. Periksa bagian "Encoding quality" di dokumentasi sebelum mengatur kualitas ekspor.

## 6. Fase kerja

Urutan ini sengaja menaruh risiko terbesar lebih dulu. Jika ekspor gagal di perangkat pengguna, UI belum banyak dibangun sehingga kerugiannya kecil.

### Fase 1 — Fondasi (tanpa video sungguhan)

1. `packages/reel/package.json` dengan dependency `mediabunny`, peer `react`/`react-dom`, dan dependency workspace `@evetry/ui`, `@evetry/core`.
2. `src/document.ts`: tipe + skema Zod + helper murni (`timelineDuration`, `clampClip`).
3. Unit test Vitest untuk helper murni — tidak butuh browser.
4. `db.version(4)` + `app: "reel"` di `projects.ts`.
5. Route `/reel` + ikon rail, memuat editor kosong.
6. `check-packages.mjs` diperbarui.

**Selesai bila:** `bun run build`, `bun run typecheck`, `bun run test`, `bun run check:packages` semuanya lolos, dan `/reel` terbuka tanpa error.

**Status: SELESAI.** Yang benar-benar mendarat:

- `packages/core/src/reel-document.ts` — tipe, skema Zod, helper murni (`timelineDuration`, `trackEnd`, `clampClip`, `clipAt`, `sortedClips`).
- `packages/core/src/reel-document.test.ts` — 14 tes.
- `packages/core/src/reel-storage.ts` — muat/simpan proyek, aset, hapus.
- `packages/core/src/projects.ts` — `app: "reel"`, `reelSchema`, `db.version(4)` dengan `reelProjects`/`reelAssets`, `defaultReel`.
- `packages/reel/` — `package.json`, `tsconfig.json`, `src/index.tsx`, `src/document.ts`, `src/store/use-reel.ts`.
- `apps/lab/src/features/reel.tsx` + route `/reel` + ikon rail + entri launcher.
- `scripts/check-packages.mjs` diperbarui.
- `apps/lab/src/features/use-project.ts` menerima `reel`.

Hasil pemeriksaan: typecheck lolos, 45 berkas tes / 249 tes lolos, `check:packages` lolos, build lolos (`reel` menjadi chunk lazy 7,77 kB). Uji asap Playwright di Chromium: route membuka proyek, menulis URL `?project=`, 3 track, status tersimpan, tanpa error konsol; setelah reload proyek yang sama terbuka kembali, dan judul yang diubah tetap tersimpan setelah reload.

Catatan fondasi: kemampuan preview dan timeline kini ditambahkan di Fase 2. Ekspor ditambahkan pada Fase 3.

### Fase 2 — Timeline dan preview

1. `engine/clock.ts`: clock playback dengan `requestAnimationFrame`, akumulasi waktu dari `performance.now()`, dan `seek`.
2. `engine/media-pool.ts`: cache `Input` + `VideoSampleSink` per `assetId` agar tidak membuka berkas berulang.
3. `engine/renderer.ts`: gambar frame komposisi (video + teks) pada waktu `t`.
4. `ui/Timeline.tsx`: ruler, track, clip, playhead, trim handle, zoom, snapping.
5. `ui/Preview.tsx`: canvas + kontrol play/pause/seek.
6. `store/use-reel.ts`: Zustand + undo/redo.

**Selesai bila:** klip bisa ditambahkan, digeser, di-trim, di-split; preview mengikuti playhead; undo/redo berfungsi.

**Status: SELESAI.** Implementasi:

- Clock memakai requestAnimationFrame dan sumber waktu yang bisa dipasok. Preview kini memakai waktu AudioContext untuk menyamakan audio/video, termasuk proyek tanpa audio; performance.now tetap default helper clock.
- MediaPool menyimpan Input per aset. PreviewMediaPool membaca CanvasSink secara berurutan lewat FrameCursor dan memakai dua canvas per klip aktif/pramuat. Input, iterator, audio node dan URL dilepas saat editor ditutup.
- Renderer canvas untuk video dan teks, transform dokumen, track tersembunyi, serta frame kosong di sela klip. Decode diserialkan agar seek tidak menggambar frame lama di atas frame terbaru.
- Impor video/audio lokal dengan pemeriksaan durasi dan dukungan decode video. Blob disimpan di IndexedDB sebelum aset dan klip dimasukkan dalam satu langkah riwayat. Impor langsung menambah klip ke akhir track yang sesuai; aset pustaka dapat dipakai lagi.
- Timeline: ruler, track, clip, playhead, zoom, snap batas klip/playhead (Alt melewati snap), geser, trim kedua ujung, split dan hapus. Drag/trim menghasilkan satu langkah undo. Isian posisi/awal sumber/durasi menyediakan alternatif keyboard; panah pada klip menggeser satu frame.
- Audio preview awalnya memakai elemen audio lokal dan koreksi waktu. Jalur ini telah diganti dengan AudioBufferSink dan AudioBufferSourceNode yang dijadwalkan sekitar satu detik ke depan pada AudioContext bersama. Batas trim, volume, mute dan hidden tetap diikuti.
- Sidebar desktop dan WorkspaceOverlay/Drawer pada lebar <768px; komponen Base UI yang sudah ada dipakai langsung. Sumber Tailwind Reel ditambahkan ke packages/ui.
- Riwayat tetap 50 snapshot dokumen, tanpa data biner. Trim dibatasi durasi sumber; playhead dibatasi lagi setelah edit/undo/redo.

Verifikasi: 46 berkas tes / 254 tes lolos; typecheck, check:packages dan build produksi lolos. Uji Chromium (Edge headless): tambah/edit teks, split, undo/redo, playback, reload, Drawer ponsel tanpa error konsol. Berkas WebM VP8 dibuat lewat MediaRecorder lalu diimpor: pixel tengah preview sesuai frame merah, geser ke 2 detik, trim dan undo mengembalikan durasi, serta aset/klip tetap ada setelah reload. Ekspor MP4, drift audio panjang, Firefox dan pengujian memori panjang belum diuji; tetap bagian gerbang Fase 3.


### Fase 3 — Ekspor MP4 (gerbang keputusan)

1. `export/exporter.ts` mengikuti pola di bagian 5.
2. Progres ekspor ditampilkan (`frame / totalFrame`).
3. Tombol unduh menghasilkan berkas `.mp4`.

**Selesai bila:** berkas MP4 hasil ekspor bisa diputar di pemutar sistem, durasinya benar, dan audio-video tidak melenceng. **Ini wajib diuji manual di browser** (lihat bagian 8). Jika fase ini gagal, hentikan dan evaluasi ulang sebelum melanjutkan.

**Status Fase 3: implementasi selesai, gerbang utama MP4 lulus.** Kompatibilitas unduhan Firefox masih perlu dilanjutkan sebelum dianggap terverifikasi lintas browser.

**Implementasi Fase 3:**

- export/exporter.ts memakai renderer komposisi yang sama dengan preview; snapshot divalidasi Zod ketika ekspor dimulai. Ekspor dimuat dinamis dari dialog, terpisah dari editor awal.
- Pemeriksaan encoder pada ukuran/fps proyek: MP4 H.264 + AAC stereo 48 kHz sebagai pilihan utama. Jika pasangan tersebut tidak tersedia, coba WebM VP9 + Opus. Format aktual ditampilkan sebelum unduhan; kegagalan codec atau media sumber tampil sebagai error dan tidak menghasilkan unduhan parsial.
- export/audio-mixer.ts membaca AudioBufferSink per aset, memotong sesuai in/duration/start dan mencampur volume melalui OfflineAudioContext stereo per satu detik. Track mute/hidden dan klip volume nol tidak ikut audio. Aset video tanpa audio tidak memaksa track audio kosong.
- Video dan audio ditambahkan bergantian setiap satu detik, selalu await add untuk backpressure. Source ditutup sebelum finalize. Tidak ada seluruh PCM timeline di memori; berkas terkompresi akhir tetap memakai BufferTarget, sehingga memori perangkat tetap membatasi ekspor besar.
- Dialog/Drawer Ekspor video: progres frame/total, pembatalan aktif, percobaan ulang dan unduh format aktual. Pembatalan/error/unmount melepas input/URL/encoder; hasil sebelumnya dilepas saat ekspor baru atau berpindah proyek.

**Bukti uji 4 November 2026:**

- Build produksi (termasuk typecheck dan check:packages) lolos; 47 berkas tes / 259 tes lolos. Editor Reel ~452,8 kB dan chunk ekspor terpisah ~143,4 kB.
- Edge Chromium headless, 1080×1920/30 fps: impor sumber MP4 enam detik dengan kilatan + ketukan tiap detik, ekspor, unduh MP4 berhasil tanpa error konsol. ffprobe: H.264, AAC 48 kHz, 180 frame, video 6,000 detik; padding audio menghasilkan kontainer 6,016 detik. Keenam onset audio dan kilatan sejajar sampai akhir pada analisis 10 ms audio / satu frame video.
- Pemutar Media Windows membuka MP4 tersebut, memainkan timeline sampai akhir dan menampilkan frame tanpa error decoder. Pemeriksaan suara dilakukan melalui analisis PCM; tidak mengklaim penilaian pendengaran manusia.
- Trim sumber 0,27 detik, posisi timeline 0,7 detik, durasi 4,5 detik: empat pasangan ketukan/kilatan berjarak tetap ~3,3 ms; tidak ada drift antar potongan audio.
- Ekspor dua menit pada 320×180/30 fps (20 klip × 6 detik): 3.600 frame, audio 120 detik, 120 onset audio/kilatan sejajar. Render ~30,3 detik. Heap JavaScript sampel ~49–87 MB, naik-turun sepanjang render, tab tidak crash; ini bukan pembuktian total memori native atau seluruh perangkat.
- Pembatalan saat render aktif dan percobaan ulang berhasil. Drawer ponsel serta unduhan MP4 diuji. Fallback dengan kapabilitas H.264 dimatikan menghasilkan WebM VP9/Opus enam detik pada 320×180, serta WebM teks tanpa audio. Percobaan VP9 1080×1920 melewati timeout QA 120 detik; kecepatan software encoder resolusi tinggi belum dapat dijanjikan.

- Preview tiga menit di Edge pada 320×180: playhead selesai tepat di 180 detik setelah ~180,15 detik waktu pengujian. Sampel selisih audio pada pergantian klip sekitar -0,17 sampai +0,02 detik; tidak terakumulasi sepanjang timeline.
- Firefox Playwright 157: percobaan teks berhasil mencapai MP4 siap diunduh, dan percobaan dengan audio memilih WebM serta mencapai render. Percobaan unduh pertama timeout. Anchor unduhan kini dipasang ke document.body sebelum click, lalu dilepas untuk interoperabilitas. Sesi berikutnya tidak menyelesaikan pemeriksaan UI secara konsisten (timeout pada pembacaan dialog, input media, atau body). Mode headless, software rendering dan jendela biasa dicoba. **Unduhan/berkas hasil Firefox belum terverifikasi**, sehingga hasil ini tidak boleh disebut lulus Firefox. Tidak ada perubahan pengaturan keamanan atau profil Firefox pengguna.

### Fase 4 — Panel dan penyempurnaan

1. Panel Media (impor, daftar aset, durasi), Clip (transform, volume), Teks, Audio, Export.
2. Rakit dari komponen yang sudah ada — lihat bagian 7.
3. Shortcut keyboard (spasi, panah, `S` untuk split), `aria-label` pada tombol ikon.
4. Reduced motion, layout adaptif (Drawer di layar sempit).
5. Cadangan proyek portabel (Zod) mengikuti pola cadangan Lab.

**Status Fase 4: SELESAI.** Implementasi:

- Panel Media: impor, pencarian pustaka lokal, durasi, pakai ulang aset. Panel Klip: waktu/trim sumber, volume, posisi X/Y, skala, rotasi, opasitas. Nilai angka diterapkan saat selesai mengisi agar satu edit menjadi satu langkah undo.
- Panel Teks: isi beberapa baris, ukuran, pemilih warna lokal yang dipakai bersama, perataan dan transformasi. Panel Audio: impor/pustaka audio, volume klip, mute/hidden track. Panel Dokumen: empat rasio dan 24/30/60 fps. Semua perubahan dokumen memakai riwayat yang sama; artwork Forma tidak berubah.
- Shortcut terlingkup editor: Spasi, panah (Shift = 10 frame), S, Delete/Backspace, Ctrl/⌘ Z dan Shift Z. Shortcut tidak mengambil input dari isian, kontrol primitif atau dialog. Klip memilih dirinya saat fokus; trim handle juga bisa memakai panah. Klip sangat pendek mengikuti lebar waktunya agar tidak menutupi tetangga; trim tetap tersedia lewat isian waktu.
- Sidebar desktop; Drawer alat pada lebar <1024px, pemilih warna bertingkat dan dialog cadangan/ekspor memakai WorkspaceOverlay. Kontrol mobile 44px/16px dan reduced motion mengikuti packages/ui/workspace.css.
- Cadangan JSON Lab version 1 kini memuat payload reel.version 1: dokumen Zod dan seluruh aset pustaka (termasuk yang tidak sedang dipakai), size/MIME/base64. Maksimal 100 MiB pada berkas akhir, termasuk overhead JSON/base64; batas ini tidak membatasi ukuran media editor. Ekspor menolak aset lokal yang hilang. Impor memvalidasi ID unik, kelengkapan biner, ukuran serta referensi dan rentang klip, lalu meremap ID proyek/track/klip/aset. Penyimpanan launcher + dokumen + aset berlangsung dalam satu transaksi; kesalahan tidak meninggalkan sebagian data. Riwayat undo tidak dimasukkan ke cadangan; proyek asli tetap tersedia.
- Cadangan dapat diunduh/diimpor melalui editor dan launcher. Ekspor memakai dokumen aktif, termasuk perubahan yang belum melewati jeda autosave. Batas memori browser dan kemungkinan penyimpanan browser terhapus tetap berlaku.
- Dexie version 5 mengisi launcher untuk dokumen Reel lama dan ownerId root tanpa menghapus store lain. Simpan Reel menyelaraskan nama, rasio/fps ringkas dan waktu perubahan di launcher. Hapus dari launcher menghapus dokumen dan seluruh aset Reel. Launcher kini memiliki tiga aplikasi.
- Inisialisasi URL tidak mereset dokumen aktif/undo; callback navigasi dibuat stabil melalui ref. Perubahan terakhir disimpan saat editor dilepas. Kesalahan autosave ditampilkan tanpa menutup editor, sehingga pengguna masih dapat membuat cadangan.

**Verifikasi Fase 4 (4 November 2026):**

- Build produksi, typecheck, check:packages dan 49 berkas tes / 268 tes lolos. Tes mencakup round-trip media 2 MiB, sumber pustaka yang tidak dipakai, ID baru, cadangan rusak/tidak lengkap, batas berkas, rollback kegagalan penyimpanan, pendaftaran launcher dan migrasi versi 4 → 5 yang mempertahankan store lain.
- Edge Chromium, desktop 1440px: edit transform/volume, mute, rasio/fps, teks multiline/warna/perataan; split/undo/redo dan putar/jeda dengan keyboard; mengetik S/spasi di teks tidak memicu shortcut.
- Cadangan media MP4 nyata diunduh, diimpor ke ID baru, dibuka ulang setelah reload, dan diekspor dari launcher. Pemulihan menjaga media lokal dan pengaturan. Ekspor video dari proyek hasil pemulihan menghasilkan H.264/AAC 1080×1080, durasi 6,016 detik.
- Mobile 390px dan tablet 900px, reduced motion: Drawer serta pemilih warna bertingkat bekerja, tanpa overflow horizontal atau error konsol. Penghapusan dari launcher terverifikasi mengosongkan root proyek, dokumen Reel dan aset terkait dalam browser uji.
- Catatan kompatibilitas Firefox dan kecepatan VP9 resolusi tinggi pada Fase 3 tetap berlaku; Fase 4 tidak menandainya lulus.

### Perbaikan preview — 4 November 2026

Masukan pengguna: player terasa tertinggal, sementara contoh resmi Mediabunny lancar. Rujukan implementasi: https://github.com/Vanilagy/mediabunny/blob/main/examples/media-player/media-player.ts (dibaca 4 November 2026). Pola yang diadaptasi: iterator video berurutan, pool canvas kecil, audio dijadwalkan lebih awal dan waktu AudioContext sebagai jam bersama. UI contoh tidak disalin; Reel tetap menggambar komposisi multi-klip/teks dengan transformasi dokumen.

- Penyebab utama: getSample(time) dipanggil pada setiap frame. Sink memang tersimpan, tetapi setiap permintaan acak membuat pipeline decode baru dari keyframe. Canvas kerja juga dibuat/diubah ukurannya setiap frame, dan langganan seluruh Zustand state membuat panel/timeline ikut dirender pada setiap tick.
- engine/frame-cursor.ts dan preview-media.ts: CanvasSink.canvases() berurutan dengan poolSize 2; frame sekarang dan berikutnya ditahan, frame yang sudah siap tidak menunggu decode frame sesudahnya. Seek mundur atau lompatan jauh membuat ulang iterator, dan tugas usang tidak boleh tampil. Klip berikutnya dipramuat sekitar 0,5 detik sebelum mulai; cursor di luar jendela aktif/pramuat dilepas.
- engine/audio-preview.ts: AudioBufferSink per klip, buffer dipotong sesuai waktu sumber/timeline dan dijadwalkan lewat AudioBufferSourceNode sekitar satu detik ke depan. Gain menangani mute/volume tanpa memulai ulang stream. Pause/seek menghentikan node dan iterator antrean; hasil persiapan lama dibatalkan lewat nomor generasi. Tidak ada lagi seek korektif berkala pada elemen audio.
- Clock rAF mengikuti AudioContext; kesiapan video dan potongan audio awal ditunggu sebelum jam berjalan. Permintaan AudioContext.resume dilakukan langsung dari gesture pemutaran. Saat seek, frame usang dibuang dan pemutaran dilanjutkan setelah sumber siap.
- Canvas kerja dan presentasi dipakai ulang; ukurannya berubah hanya jika dimensi berubah. Preview otomatis membatasi sisi terpanjang 1280 px dan tetap memakai koordinat/transformasi dokumen. Transparansi sumber tetap dipertahankan. Ekspor memakai MediaPool biasa dan resolusi asli; format proyek/aset tidak berubah.
- Tools dan isi timeline memakai selector Zustand sempit. Playhead dan kontrol pemutaran diperbarui terpisah dari panel; UI waktu mengikuti fps dokumen, sementara presentasi mengikuti rAF/jam audio.
- Tidak ada WASM, server, SharedArrayBuffer atau header isolasi baru. WASM tidak diperlukan untuk mengatasi pembacaan frame acak berulang ini.

Verifikasi:

- Video sintetis H.264 1920×1080, 30 fps, GOP 240: 30 render pada detik 3–4. Jalur lama rata-rata 310,6 ms/frame; jalur streaming terbaru rata-rata 25,3 ms/frame termasuk seek pertama 518 ms, lalu rata-rata 8,3 ms/frame setelahnya. Angka ini pengukuran Edge headless pada mesin uji, bukan jaminan seluruh codec/perangkat. Seek awal tetap bergantung pada jarak keyframe.
- Playback nyata pada video uji tersebut: ~30,08 update canvas/detik antara playhead 1–5 detik, p95 jeda 38,5 ms, tanpa error konsol; preview 720×1280 untuk dokumen 1080×1920.
- Sumber kilatan + bunyi ketukan enam detik dipisah menjadi tiga klip. Enam onset audio dijadwalkan pada interval satu detik, dan enam kilatan tampil; selisih presentasi gambar terhadap jadwal audio pada detik 1–5 sekitar 24–51 ms. Pengukuran menangkap canvas dengan readback dan jadwal Web Audio; ini bukan pengukuran latensi speaker fisik. Seek saat berjalan, replay dari akhir, serta pause cepat selama persiapan lolos.
- Regresi browser: panel transform/teks/audio, shortcut, undo/redo, cadangan media dan reload, nested Drawer ponsel, launcher, penghapusan lengkap, serta ekspor MP4 tetap lolos. Ekspor diuji pada resolusi dokumen asli.
- Build produksi (termasuk typecheck dan check:packages), 51 berkas tes / 275 tes lolos. Tes baru mencakup penggunaan ulang decoder, seek, frame siap tanpa menunggu decode berikutnya, disposal ketika decode masih berjalan, jadwal/trim audio, mute/gain dan pembatalan saat sumber masih dibuka.
- Catatan verifikasi Firefox Fase 3 tetap berlaku; pengujian perbaikan ini dilakukan di Edge. Pengukuran preview tiga menit pada bagian Fase 3 berasal dari implementasi sebelum perbaikan ini.

### Fase 5 — Seek, sambungan klip dan ketahanan preview

**Implementasi perbaikan tersedia; gerbang kompatibilitas Firefox masih terbuka.**

- FrameCursor menyimpan tiga frame terakhir untuk langkah mundur tanpa membuka decoder lagi. Pool canvas preview berisi lima slot: tiga frame sebelumnya, frame sekarang dan satu lookahead. Permintaan seek yang masih mengantre dan sudah digantikan dilewati; permintaan identik berbagi pekerjaan. Iterator yang sedang bekerja tetap perlu selesai sebelum ditutup. Preview memeriksa versi dokumen/seek kembali setelah persiapan agar render lama tidak mengantrekan seek tambahan.
- Potongan berurutan pada track dan sumber yang sama berbagi satu stream bila posisi timeline dan waktu sumber bersambung. Track/lapisan yang berbeda, overlap, lompatan sumber dan celah tetap memakai stream terpisah. Pramuat hanya menyentuh potongan terdekat dan tidak memajukan stream aktif ke waktu potongan berikutnya.
- Input media dan object URL preview dilepas setelah keluar dari jendela aktif/pramuat sekitar satu detik; iterator video ditutup sebelum input dilepas. Audio yang persiapannya selesai setelah klip berlalu dibuang. Input ekspor tetap dimiliki sampai ekspor selesai. Tidak ada perubahan format dokumen, media tersimpan, atau kebutuhan WASM.

Verifikasi 4 November 2026:

- Edge headless, H.264 1920×1080/30 fps/GOP 240: playback sekitar 30,04 update canvas/detik. Langkah mundur pada frame tersimpan <1 ms; seek mundur jauh sekitar 491 ms. Rangkaian seek cepat menyelesaikan permintaan terakhir sekitar 992 ms pada pengujian ini; decoder yang sudah bekerja tidak bisa dibatalkan seketika.
- Sumber kilatan/ketukan dipotong menjadi tiga klip: enam onset audio tetap berjarak satu detik dan enam kilatan tampil. Selisih presentasi canvas terhadap jadwal audio sekitar 27–83 ms pada detik 1–5; ini bukan pengukuran latensi speaker fisik. Seek saat berjalan, jeda cepat dan replay lolos.
- Preview 180 detik: 90 klip dari 30 ID aset berbeda, masing-masing berisi salinan berkas uji enam detik. Pada sampel setiap 30 detik, input/cursor aktif 1–2, pekerjaan audio 1–2, dan node audio yang dijadwalkan sekitar 47–48. Selisih playhead terhadap jam audio sekitar 11–32 ms selama berjalan. Proyek mencapai akhir tanpa error; input, cursor, pekerjaan dan node menjadi nol. Heap JS tanpa memaksa GC bertambah dari sekitar 54 menjadi 72 MB; ini membuktikan pelepasan sumber aktif, bukan bukti tidak ada kebocoran memori browser/GPU.
- Regresi unduh MP4 melalui UI: berkas H.264 1080×1920 + AAC, 180 frame, durasi 6,016 detik. Decode ulang memvalidasi enam kilatan dan ketukan pada detik 0–5 dengan selisih nol.
- Tes meliputi antrean seek cepat, pembatalan ketika decode awal berlangsung, riwayat frame terbatas, sambungan sumber, pramuat potongan pendek, serta pelepasan input/URL saat masih dibuka. Build produksi, typecheck, check:packages dan 54 berkas / 282 tes lolos.

Batasan yang masih terbuka:

- Firefox Playwright 157 pada server produksi diuji ulang dengan sumber audio/video dan sumber video saja. Sesi kembali timeout ketika membaca UI atau mengimpor media; percobaan audio sempat memutar sekitar dua detik. Tidak ada unduhan Firefox yang berhasil diverifikasi. Penyebab belum terisolasi, sehingga Firefox **belum dinyatakan lulus**, dan profil/pengaturan Firefox pengguna tidak diubah.
- Sumber sintetis H.264 3840×2160/30 fps tiga detik dapat diimpor tetapi preview tersendat berat pada Edge headless mesin ini; resolusi canvas 1280 px tidak mengurangi beban decode sumber 4K. Temuan ini mendasari proxy preview yang diimplementasikan pada Fase 6 di bawah.

### Fase 6 — Proxy preview lokal

**Implementasi tersedia dan diuji di Edge.** Batasan Firefox pada Fase 5 tetap terbuka.

- Video dengan sisi terpanjang di atas 1920 px otomatis masuk antrean proxy ketika proyek dibuka atau media diimpor. Satu worker konversi berjalan pada satu waktu. Preview maksimal 960 px / 30 fps, H.264 atau VP9 bila H.264 tidak tersedia, dengan keyframe sekitar 0,25 detik agar seek lebih pendek. Transparansi meminta VP9 dengan alpha; jika encoder tidak mendukungnya, sumber asli tetap tersedia. Sumber 60 fps dapat tampil pada 30 fps di proxy; fps ekspor tetap mengikuti dokumen.
- Worker memakai Conversion pada Mediabunny 1.25 yang terpasang, dengan resize, transcode paksa, audio dibuang dan trim mulai nol untuk mempertahankan posisi waktu sumber. Transformasi metadata dibakukan pada frame proxy. Rujukan API: https://mediabunny.dev/guide/converting-media-files dan src/conversion.ts versi lokal; API lokal yang dipakai menjadi acuan ketika dokumentasi terbaru berbeda.
- UI menampilkan progres, Batalkan dan Coba lagi. Konversi dibatalkan dengan menghentikan worker; hasil sebagian tidak disimpan. Pergantian/penutupan proyek membatalkan pekerjaan. Pemutaran, termasuk Spasi, ditahan selama persiapan; penyuntingan tetap tersedia. Jika konversi gagal atau dibatalkan, preview kembali memakai sumber asli.
- Cache turunan versi 1 disimpan sebagai field opsional preview pada baris reelAssets yang sama. Tidak perlu migrasi store atau format dokumen. Hasil hanya ditulis jika aset masih ada dan dimiliki proyek tersebut. Hapus proyek menghapus sumber dan proxy sekaligus. Cadangan hanya menyertakan sumber asli; cache dibuat ulang setelah impor cadangan.
- PreviewMediaPool memiliki input video khusus yang memilih cache, sedangkan Web Audio dan MediaPool ekspor tetap membaca blob asli. Dimensi tampilan asli dipakai untuk menjaga penempatan klip. Cache yang gagal dibaca dicoba ulang melalui decoder asli sekali; kegagalan sumber tetap ditampilkan. Input proxy mengikuti pelepasan jendela aktif/pramuat yang sama.
- Hasil konversi terkompresi dirakit di memori worker sebelum disimpan di IndexedDB. Media panjang tetap membutuhkan waktu, RAM dan ruang penyimpanan perangkat; konversi bukan proses instan. Cache dapat terhapus bersama penyimpanan browser. Tidak ada server, upload, WASM atau header isolasi baru.

Verifikasi 4 November 2026:

- Video sintetis H.264 3840×2160 / 30 fps tiga detik yang tersendat pada Fase 5 menghasilkan proxy H.264 960×540 / 30 fps, durasi tiga detik, 143.363 byte. Pada mesin uji, pembuatan ulang setelah pembatalan sekitar 23,4 detik; interval heartbeat UI 100 ms memiliki jeda terbesar sekitar 114 ms. Angka ini khusus mesin/browser/sumber uji.
- Playback proxy sekitar 30,04 update canvas/detik, tanpa error. Pembatalan menghentikan worker, retry selesai, dan reload memakai cache tanpa worker baru. Hash SHA-256 berkas asli tidak berubah. Versi produksi memuat worker dari dist/assets dan menyelesaikan playback sampai akhir.
- Sumber kilatan/ketukan 4K enam detik dipotong menjadi tiga klip: enam onset audio berinterval satu detik dan enam kilatan tampil. Selisih presentasi canvas terhadap jadwal audio sekitar 27–83 ms pada detik 1–5; bukan pengukuran speaker fisik. Seek, pause dan replay lolos. Pengelompokan onset audio mengurutkan waktu jadwal terlebih dahulu karena dua pekerjaan audio dapat menjadwalkan buffer tidak berurutan.
- Dengan cache video yang sengaja memiliki isi berbeda, preview membaca stream 960 px tanpa audio, sementara MediaPool asli membaca video 320 px beserta audionya. Ekspor satu detik tetap menghasilkan sumber asli: 30 frame H.264 320×180 + AAC, durasi sekitar 1,003 detik, kilatan/ketukan sama-sama pada detik nol.
- Tes mencakup antrean serial, cache hit, cancel/retry, hasil lookup terlambat, dimensi genap, cache terpisah dari backup/sumber, pemilik aset, penghapusan proyek, versi cache tidak dikenal, fallback decoder dan pembatalan saat input masih dibuka.
- Pada viewport 390 px dengan reduced motion, simulasi kegagalan encoder, cancel/retry, penjagaan Spasi saat persiapan dan penghentian worker ketika keluar dari editor lolos tanpa error atau overflow horizontal. Build produksi, typecheck, check:packages dan 57 berkas / 292 tes lolos.

### Fase 7 — Thumbnail, gelombang audio dan scrubbing

**Implementasi tersedia; pengujian browser dilakukan di Edge.**

- Timeline menampilkan strip thumbnail dan gelombang audio pada video maupun media audio. Thumbnail diambil menurut waktu sumber sehingga klip yang dipotong/pisah menampilkan bagian yang sesuai. Gelombang menggabungkan peak semua kanal, mengikuti in-point/durasi, volume dan status mute/hidden. Tinggi gambar gelombang dinormalisasi relatif terhadap peak aset; bukan pengukur dB atau loudness.
- Worker analisis terpisah memakai CanvasSink.canvasesAtTimestamps dan AudioSampleSink.samples pada Mediabunny lokal. Audio disalin sebagai f32-planar per blok dan langsung dilepas; tidak menahan PCM seluruh sumber. Thumbnail memakai proxy jika tersedia, dengan percobaan sumber asli jika proxy gagal dibaca. Rujukan API: https://mediabunny.dev/guide/media-sinks dan https://mediabunny.dev/guide/packets-and-samples.
- Cache turunan versi 1 pada reelAssets.timeline menyimpan maksimal 64 thumbnail 160×90 WebP dan 20.000 peak Float32Array. Untuk sumber pendek, sampling thumbnail sekitar satu detik dan waveform sekitar 50 bin/detik. Sumber panjang memakai resolusi temporal yang lebih jarang agar ukuran tetap terbatas. Cache tidak berisi DOM/canvas dan tidak ikut cadangan portabel; penghapusan proyek menghapusnya bersama media asli.
- Analisis hanya diminta untuk aset klip di viewport timeline beserta margin 128 px. Satu tugas analisis berjalan; keluar viewport, ganti/tutup proyek atau mulai playback menghentikan worker. Antrean dilanjutkan setelah jeda. Konversi proxy mendapat prioritas. Blob URL thumbnail dialokasikan setelah commit React, dilepas saat viewport/cache berubah dan saat editor ditutup; cache baru tetap dipakai bersama oleh beberapa klip dari aset yang sama.
- Penggaris mendukung drag mouse/sentuh, panah satu frame, Shift+panah sepuluh frame, Home dan End. Seek dibulatkan ke fps dokumen dan dijepit ke durasi proyek. Fokus tidak menggulung penggaris kembali ke awal. Label penggaris dirender hanya pada viewport; jarak label menyesuaikan zoom.
- Media → Cache preview ringan menyediakan Buat ulang dan Hapus cache per media berat. Hapus berpindah ke sumber asli selama sesi; Buat ulang masuk antrean konversi. Cache timeline dipertahankan karena media asli sama. Dokumen, aset asli dan riwayat undo tidak diubah. Membuka ulang proyek tanpa proxy dapat membuat proxy otomatis lagi sesuai aturan Fase 6.
- Jika analisis gagal, klip tetap bisa diedit dan Coba lagi menjalankan ulang tugas; kegagalan membaca cache juga dapat dicoba ulang. Codec yang tidak didukung worker tetap membatasi pembuatan tampilan media. Belum ada verifikasi Firefox baru pada fase ini.

Verifikasi 4 November 2026:

- Sumber kilatan/ketukan enam detik menghasilkan enam thumbnail dan 300 peak; waveform video dan audio-only tampil. Drag penggaris, keyboard, split, trim satu frame dan undo lolos. Reload memakai cache tanpa worker analisis tambahan.
- Proyek 180 detik dengan 90 klip dari 30 aset: setelah menggulir ke sekitar detik 136, DOM hanya memiliki 19 gambar thumbnail dan 20 label penggaris, dengan 25 Blob URL aktif. Semua URL menjadi nol setelah keluar editor. Uji ini juga menemukan dan memperbaiki alokasi URL pada render ulang StrictMode. Tampilan 390 px tidak overflow horizontal.
- Sumber 4K: proxy pertama dan thumbnail selesai berurutan; Hapus cache lalu Buat ulang menghasilkan dua worker konversi total dan tetap satu worker analisis, karena cache timeline dipakai kembali. Dokumen dan panjang undo tidak berubah. Simulasi kegagalan analisis dan retry lolos.
- Regresi playback H.264 1080p sekitar 30,04 update canvas/detik; enam kilatan dan ketukan tetap tampil, selisih canvas terhadap jadwal audio sekitar 13–48 ms pada detik 1–5, tanpa error konsol. Pengukuran bukan latensi speaker fisik.
- Build produksi, typecheck, check:packages dan 59 berkas / 298 tes lolos. Tes baru meliputi akumulasi kanal/negative timestamp, batas thumbnail/peak, pemilihan waktu hasil trim, cache terpisah dari sumber/backup, kepemilikan/penghapusan aset, pause/resume antrean dan pelepasan tugas di luar viewport.
- Server produksi statis berhasil memuat worker timeline dari dist/assets: video gerak delapan detik menghasilkan delapan thumbnail dengan delapan hash berbeda, lalu media audio-only menghasilkan waveform. Regresi unduh MP4 menghasilkan 180 frame / 6,016 detik dengan enam kilatan dan ketukan pada waktu yang sama setelah decode ulang.

### Fase 8 — Penguatan kompatibilitas codec

**Perbaikan mesin tersedia; gerbang Firefox belum lulus.** Tanggal pemeriksaan: 5 November 2026.

- probeCodecSupport menangani DOMException NotSupportedError sebagai konfigurasi yang tidak didukung. Sebelumnya penolakan dengan exception dapat menghentikan pemilihan codec sebelum fallback dicoba. Penolakan izin dan error konfigurasi lain tetap ditampilkan. AbortSignal diperiksa sebelum dan setelah probe sehingga pembatalan tidak melanjutkan ke encoder berikutnya.
- selectExportFormat memeriksa konfigurasi video/audio yang benar-benar akan dipakai: H.264/AAC untuk MP4, lalu VP9/Opus untuk WebM. Proyek tanpa audio tidak meminta encoder audio. Proxy memakai penanganan penolakan konfigurasi yang sama; permintaan alpha tetap mengikuti aturan Fase 6.
- Impor audio-only kini memeriksa canDecode sebelum menyimpan atau menambahkan klip. Berkas yang codec audionya tidak didukung ditolak dengan pesan Indonesia dan input inspeksi tetap ditutup. Video yang bisa dibaca tidak ditolak hanya karena pasangan audio sumber berbeda; aturan mute dan error audio sumber tetap berlaku.

Verifikasi:

- 60 berkas / 310 tes, build produksi, typecheck dan check:packages lolos. Tes mencakup pasangan codec, AAC tidak tersedia, H.264 ditolak dengan NotSupportedError, ekspor bisu tanpa encoder audio, tidak ada encoder, error izin, pembatalan ketika probe masih berlangsung, dan impor audio-only yang tidak dapat dibaca.
- Edge dengan simulasi penolakan H.264: UI menyelesaikan dan mengunduh WebM VP9/Opus 320×180, durasi 6,020 detik, 81.904 byte. Decode ulang menghasilkan 180 frame; enam kilatan dan ketukan sama-sama pada detik 0–5.
- Edge dengan seluruh encoder audio dinonaktifkan: proyek sumber yang dibisukan tetap mengunduh MP4 H.264 320×180 tanpa stream audio, durasi enam detik, 4.567 byte; decode ulang tanpa error. Jika encoder video juga tidak tersedia, UI menampilkan error dan tombol Mulai ekspor tetap dapat dicoba ulang.
- Firefox 159.0.1 terpasang dan Firefox uji 157 dicoba lewat Puppeteer 25.16 / WebDriver BiDi dengan profil terpisah. Headless mengalami timeout browser.getUserContexts atau browsingContext.create; jendela uji tersembunyi sempat membuka halaman tetapi pembacaan lanjutan script.callFunction timeout. Ini belum mengisolasi penyebab macet dan belum membuktikan playback atau unduhan Firefox berhasil. Rujukan alat uji: https://pptr.dev/webdriver-bidi.
- Peluncuran profil uji berikutnya ditolak pemeriksaan persetujuan otomatis dengan alasan literal "blocked by policy". Jalur Firefox dihentikan setelah penolakan; profil pengguna tidak diubah. Hasil ekspor Firefox tetap belum terverifikasi. Dependency Puppeteer hanya dipasang pada artifacts/browser-qa yang diabaikan Git, bukan dependency aplikasi.

### Fase 9 — Elemen, transisi dan UI editor

**Fitur tersedia.** Penyesuaian kontrol putar/jeda dan timeline dilanjutkan dengan komposisi elemen dan track video rapat, dijelaskan pada Fase 10.

- Skema dokumen versi 2 menambah track elemen, aset image, bentuk/image, nama klip, transisi masuk serta font/ketebalan teks. Versi 1 dimigrasi dengan mempertahankan ID, waktu, transformasi dan teks. Wrapper cadangan Lab tetap versi 1; dokumen di dalamnya versi 2. Cadangan baru memerlukan Reel yang memahami versi 2.
- Elemen: persegi panjang bersudut, lingkaran/elips, segitiga, bintang dan panah; isi, garis, dimensi, opasitas dan transformasi dapat diedit. PNG/JPEG/WebP lokal dibatasi 20 MB / 40 megapiksel. Katalog ikon tetap memakai IconPicker dan SDK resmi Evetry; pilihan disimpan sebagai Blob SVG mandiri di IndexedDB, bukan URL katalog. SVG dengan script atau referensi luar ditolak. Semua gambar dan ikon ikut cadangan.
- Daftar lapisan elemen memilih objek yang bertumpuk dan mendukung Ke depan/Ke belakang. Objek dapat dipilih, digeser, dan diskalakan dengan handle sudut pada kanvas. Draft gerakan tidak masuk store atau autosave; pelepasan pointer menghasilkan satu entri undo, sedangkan Escape/pointercancel membatalkan. Selection outline hanya digambar pada preview. Gandakan tersedia pada toolbar timeline; undo mempertahankan pilihan jika objek tersebut masih ada.
- Transisi Larut, Usap dan Geser diterapkan pada klip video setelah klip pertama. Aksi menerapkan overlap dan menggeser klip video berikutnya sekaligus; track teks/elemen/audio independen tidak digeser. Durasi dibatasi tiga detik dan maksimal separuh masing-masing klip tetangga agar overlap tidak menumpuk tiga arah. Fase 10 mengganti posisi video bebas dengan urutan rapat, sehingga overlap dipertahankan otomatis. Audio video memakai fade yang saling melengkapi; preview memakai gain yang diperbarui pada jam audio dan ekspor memakai kurva gain offline. Preview dan ekspor memakai renderer transisi yang sama.
- Teks mendukung Figtree/Outfit lokal, 400/600/700 dan perataan. UI memakai ikon pada aksi penting, empty state singkat, label aksesibilitas dan target sentuh 44 px. Panel alat panjang bergulir sendiri dalam workspace setinggi viewport; header/footer Lab yang berulang disembunyikan khusus Reel, navigasi aplikasi tetap tersedia. Panel alat dan panel elemen dimuat lazy. Tidak ada perubahan tema, radius atau font artwork Forma.
- Putar/jeda cukup ikon dengan aria-label/title. Timeline memakai bar kontrol tetap dan penggaris sticky dalam satu area scroll dua arah, row track 44 px dan klip 36 px. Pembatas shadcn Resizable antara preview dan timeline dapat ditarik atau diatur lewat keyboard; tinggi awal timeline 30% dari area editor, minimum 100 px dan maksimum 70%, dengan preview minimum 150 px. Status persiapan pemutaran berupa overlay pada preview sehingga kontrol tidak berpindah. Header track tetap di kiri. Timeline panjang dapat digeser lewat scrollbar/trackpad, Shift+roda mouse, atau drag area kosong dengan mouse; drag klip dan scrubbing tetap memiliki fungsi sendiri.

Verifikasi:

- Ketiga transisi diuji pada dua sumber warna/ketukan berbeda: Larut menghasilkan campuran di tengah overlap; Usap dan Geser menampilkan sisi yang sesuai. Drag kanvas menghasilkan satu langkah undo; resize, Escape, urutan lapisan, duplikasi, perubahan font, gambar lokal, SVG katalog, reload, cadangan dan impor ke proyek baru diuji di Edge. Mobile 390 px dan Drawer bertingkat tanpa overflow horizontal.
- Ekspor kaya elemen: H.264/AAC 320×180, 3,520 detik, 99.809 byte. Decode ulang mempertahankan bentuk, foto dan SVG. Analisis tone 440/880 Hz pada pertengahan crossfade menghasilkan rasio amplitudo sekitar 0,497, mendekati seimbang. Ikon tetap diekspor setelah akses katalog diblokir. Berkas MP4 terpisah juga dihasilkan untuk Usap dan Geser.
- Uji timeline dengan 30 klip dan beberapa track tambahan: toolbar/penggaris tetap pada posisi saat scroll vertikal; pan horizontal mengubah scrollLeft 400 → 500 tanpa mengedit klip. Tombol Putar/Jeda tidak memiliki teks visual, label aksesibilitas tetap tersedia. Uji pembatas berikutnya mengubah tinggi timeline desktop 255 → 375,5 px dan mobile 245 → 170 px; keyboard berfungsi, ukuran preview/timeline tetap sama ketika status persiapan pemutaran muncul, tanpa overflow horizontal atau page error.
- Build produksi, typecheck, check:packages dan 63 berkas / 318 tes lolos. Tes tambahan mencakup migrasi versi 1, cadangan gambar/SVG, referensi mandiri, overlap/ripple, envelope audio, batas transisi, duplikasi/lapisan/undo dan durasi gambar statis. Kompatibilitas Firefox tetap mengikuti catatan Fase 8; tidak diuji ulang melalui jalur yang ditolak alat.

### Fase 10 — Komposisi elemen, urutan video dan pipet bersama

- Kontrak `composition` versi 1 di Core berisi scene JSON mandiri dengan 1–100 bagian shape/text/logo, ID unik, geometri, tipografi dan animasi. Factory lokal menyediakan palet fashion, nomor, judul/subjudul dan logo Evetry asli. Daftar template menjadi titik awal, bukan sumber sinkronisasi. Bagian bisa ditambah, digandakan, dihapus, disusun lapisannya dan diedit melalui Konten/Tampilan/Animasi. Palet memiliki color picker tiap lingkaran, ukuran, jarak dan susunan; tidak ada pilihan preset palet. Kontrak dan bahasa desain lengkap ada di `packages/reel/DESIGN.md`.
- Animasi masuk tanpa/muncul/naik/membesar dan loop tanpa/denyut/mengambang dihitung dari waktu lokal klip oleh renderer bersama. Font canvas memakai nama face lokal yang benar (`Figtree Variable`/`Outfit Variable`) dan ditunggu sebelum preview/ekspor; label font di dokumen tetap Figtree/Outfit.
- Panel elemen langsung menampilkan daftar pilihan. Menambahkan tidak membuka pengaturan otomatis. Klik badan klip elemen pada timeline membuka inspector; tombol Daftar elemen mengembalikan pustaka. Elemen bertumpuk mempunyai lane berbeda agar semua dapat dipilih.
- Track video magnetik mulai dari nol; setiap klip tersambung ke akhir sebelumnya, dikurangi overlap transisi. Load dokumen lama, tambah, trim, hapus, pisah, pengurutan dan perubahan transisi dinormalisasi melalui store. Audio/teks/elemen tetap pada waktunya sendiri. Posisi Mulai video tidak lagi diedit sebagai celah bebas. Tombol sambungan membuka inspector transisi.
- Drag video melewati ambang gerakan menampilkan cover 40 × 40 px, slot putus-putus dan cover 48 × 48 px yang mengikuti pointer di luar baris. Urutan sementara tidak menulis dokumen. Lepas menerapkan satu entri undo; Escape/pointercancel/perubahan dokumen lain membatalkan. Panah pada badan klip mengubah urutan satu posisi. Tampilan durasi normal kembali setelah drag.
- Pipet diperbaiki pada ColorPicker bersama di `packages/ui`, sebagai satu ikon pada input HEX. EyeDropper bawaan browser memilih piksel seluruh layar, termasuk teks/gambar/gradien/UI/video. Tidak ada selector frame video terpisah. Dialog/Drawer/backdrop disembunyikan tanpa transisi dan diberi waktu paint sebelum pipet dibuka, lalu dikembalikan pada sukses/batal/error/unmount. Reel menjeda pemutaran. Hasil hanya draft sampai Terapkan warna. Ketersediaan memerlukan browser yang mendukung dan HTTPS/localhost; jika tidak tersedia, ikon cukup dinonaktifkan tanpa teks keterangan atau tooltip, kontrol manual tetap berfungsi.

Verifikasi mencakup pengurutan cover, normalisasi gap, transisi pada sambungan, pengaturan empat template, warna mandiri, animasi, undo, reload, cadangan dan impor ke ID baru, serta ekspor MP4 H.264/AAC 320 × 180 sepanjang 7,5 detik. Lifecycle pipet layar diuji dengan pengganti API browser (hasil warna, pembatalan, penutupan/restorasi panel dan draft), termasuk memastikan aktivasi pengguna tetap aktif ketika API dibuka setelah paint; pengambilan piksel OS secara native tidak diklaim terotomasi. Tampilan desktop 1440 px dan mobile 390 px diperiksa tanpa page error/overflow. Suite 66 berkas / 325 tes lolos dengan dua worker; build, typecheck dan batas paket lolos. Build masih memberi peringatan chunk Reel sekitar 548 kB (minified). Batas kompatibilitas Firefox tetap mengikuti Fase 8.

### Fase 11 — Posisi awal elemen dan transisi bergambar

- `element-placement.ts` menentukan posisi/ukuran awal berdasarkan bingkai: nomor di tengah, logo Evetry dan Caseflip di tengah atas, judul di 72% tinggi, palet bawah tengah, teks bebas di sepertiga tinggi, ikon sisi kanan, bentuk/gambar tengah. Margin aman memakai 6% sisi pendek. Komposisi diskalakan proporsional, gambar mempertahankan rasio, dan jalur impor/pustaka memakai aturan yang sama. Bagian baru dipusatkan di dalam komposisi. Posisi yang sudah diedit tidak dimigrasi ulang.
- Pilihan transisi bertambah menjadi 16 efek plus Langsung: Larut, Usap/Geser empat arah, Lingkaran, Berlian, Tirai, Perbesar, Lompat, Zoom sentak dan Sentak samping. Tiga efek cepat menginisialisasi durasi masing-masing 0,18 / 0,14 / 0,16 detik. Lompat memakai pergeseran vertikal yang memantul dan overscan, Zoom sentak memakai overshoot skala, Sentak samping memakai gerakan horizontal yang cepat mereda. Semuanya memakai overlap video/audio yang sama dan dapat diekspor.
- Pemilih memakai kartu radio shadcn berisi GIF lokal, bukan ikon efek. Generator memakai `transitionVisual` yang juga dipanggil renderer video. Dua gambar pemandangan (danau pegunungan/pantai tropis) dibuat dengan imagegen bawaan, disimpan di workspace, lalu menjadi sumber GIF 192 × 108 px dan poster WebP. GIF normal 18 fps; efek cepat 40 fps agar lompatan singkat tetap terlihat. Hover/fokus/seleksi mengaktifkan satu animasi; reduced motion memakai poster. Grid bergulir sendiri agar durasi dan Terapkan tetap mudah dijangkau. Tidak ada API AI atau permintaan gambar jauh di aplikasi.
- Sumber, prompt dan langkah regenerasi aset: `packages/reel/src/assets/transition-sources/README.md`. Generator membutuhkan Playwright uji di artifacts dan ffmpeg hanya pada tahap authoring; deploy tetap berkas statis.

Verifikasi: build/typecheck/batas paket dan 69 berkas / 334 tes lolos. Uji browser menambahkan sembilan bentuk/template serta teks dan memeriksa penempatan dalam bingkai; 16 efek diterapkan lewat kartu radio dengan nilai durasi default yang sesuai, tanpa ikon efek. Reduced motion mengganti GIF dengan poster. Ekspor H.264/AAC 320 × 180 berisi semua efek selama 27,033 detik didekode ulang; pola sisi/arah, mask, campuran warna dan efek cepat sesuai renderer. Semua 17 GIF terdeko dan memiliki beberapa frame visual berbeda. Desktop 1440 px dan mobile 390 px tanpa page error/overflow horizontal.

### Fase 12 — Loop preview dan nomor animasi

- Toggle ikon Putar berulang memulai ulang timeline dari nol saat mencapai akhir, dengan video/audio dimulai lewat jalur persiapan dan pembatalan yang sama. Tidak ada audio scheduler yang ditumpuk. Jeda menghentikan loop; menonaktifkan loop membiarkan putaran saat ini selesai lalu berhenti. State hanya berada pada sesi Zustand, bukan dokumen, undo, cadangan atau ekspor. UI mobile mempertahankan target sentuh 44 px dan menyingkat waktu visual tanpa kehilangan label durasi lengkap.
- Nomor bawaan memakai lingkaran hitam, garis putih dan angka putih. Latar membesar 0,24 detik; angka naik/muncul 0,22 detik setelah jeda 0,06 detik. Factory dan animasi tetap memakai scene mandiri serta renderer berbasis waktu media yang sama untuk preview dan ekspor.
- Build/typecheck/batas paket dan 69 berkas / 336 tes lolos. Uji browser memutar video/audio selama tiga putaran, memeriksa jeda stabil, berhenti tanpa loop dan riwayat yang tidak berubah. Nomor baru diverifikasi warna/animasi dan diekspor ke MP4. Lebar 390/320 px diperiksa tanpa overflow dan tombol loop tetap 44 px; tidak ada page error.

### Fase 13 — Lompat halus dan nomor tengah

- Rencana peningkatan bitrate/kontrol kualitas ekspor ditunda atas permintaan pengguna. Percobaan UI/preset bitrate dikembalikan; jalur ekspor tetap memakai konfigurasi QUALITY_HIGH sebelumnya. Integrasi FFmpeg native/Tauri belum dibuat. FFmpeg berpotensi memberi kontrol encoding CRF/preset dan filter scaling yang lebih luas, tetapi peningkatan ketajaman harus dibandingkan dengan sumber/pipeline yang sama; tidak dianggap otomatis terselesaikan hanya dengan mengganti backend.
- Lompat kini menggunakan satu gerakan sine-squared pendek (maksimum 1,8% tinggi bingkai), opacity quintic smoothstep dan overscan kontinu. Rumus skala berbasis nilai absolut serta lonjakan alpha awal dihapus. Durasi preset baru 0,28 detik memberi lebih banyak frame gerakan pada 24 fps; durasi yang sudah disimpan tetap dapat diedit. GIF/poster Lompat dibuat ulang dengan renderer yang sama.
- Nomor baru berada di pusat bingkai (X/Y = 0), dengan scene 256 × 192 yang dipaskan ke 24% sisi pendek video. Tampilan berupa kartu hitam bersudut halus, tanpa garis, dengan angka putih besar Outfit 700. Latar dan angka masuk bersama melalui soft-pop 0,28 detik (skala 92–100%, opacity smoothstep) sehingga tidak terpisah atau bergerak terlalu jauh. Animasi Halus juga tersedia di inspector bagian. Scene/posisi yang sudah diedit tetap merupakan milik dokumen.
- Build/typecheck/batas paket dan 69 berkas / 337 tes lolos. Uji browser memakai dua sumber pemandangan 720p 24 fps dengan audio; transisi baru, nomor di tengah, animasi, pemutaran dan ekspor diverifikasi tanpa page error. MP4 didekode ulang sebagai H.264/AAC 1280 × 720, 24 fps, 42 frame. Tidak ada kontrol kualitas percobaan yang tertinggal.

### Fase 14 — Nomor tanpa wadah

- Nomor bawaan disederhanakan menjadi satu node teks putih besar, tanpa kartu atau lingkaran. Nilai awal `1`, font Outfit 700 ukuran 160, garis hitam tipis 3 px. Penempatan pusat dan soft-pop 0,28 detik dipertahankan. Scene/klip yang sudah diedit tidak ditulis ulang oleh perubahan factory.
- Renderer teks kini menggambar stroke sebelum fill dengan sambungan bulat; thumbnail SVG memakai urutan yang sama. Inspector Tampilan menyediakan warna/tebal garis untuk teks dan angka, dengan 0 untuk menonaktifkan. Field stroke sebelumnya sudah merupakan bagian kontrak node, sehingga tidak membutuhkan migrasi skema.
- Build/typecheck/batas paket dan 69 berkas / 337 tes lolos. Uji browser memeriksa satu node tanpa latar, posisi X/Y nol, perubahan tebal garis, undo dan ekspor MP4.

Penyesuaian berikutnya menghapus garis tepi bawaan (tebal 0), mempersingkat animasi masuk nomor menjadi 0,12 detik dan durasi tampil awal menjadi 1 detik. Sisa timeline yang lebih singkat tetap dihormati; durasi elemen lain tetap 5 detik. Build serta 69 berkas / 338 tes lolos. Uji pixel pada sumber merah memeriksa angka putih tampil tanpa pixel garis hitam lalu hilang setelah satu detik.

Palet selanjutnya mendapat ColorPicker warna border dan isian ketebalan langsung pada Konten. Keduanya mengubah border semua lingkaran tanpa mengubah isi; tebal 0 menonaktifkan border. Warna baru yang ditambahkan mewarisi pengaturan border saat ini. Pengaturan per bagian di Tampilan tetap tersedia. Build dan suite 338 tes lolos; uji browser memeriksa perubahan warna, ketebalan, penghapusan border, undo, pewarisan lingkaran baru dan reload.

## 7. Komponen UI yang bisa dipakai ulang

Inventaris nyata di `packages/ui` (terverifikasi ada):

**Primitif `@evetry/ui/components/ui/*`** — `button`, `slider`, `tabs`, `toggle`, `toggle-group`, `dropdown-menu`, `dialog`, `drawer`, `sheet`, `alert-dialog`, `sidebar`, `tooltip`, `collapsible`, `card`, `field`, `input`, `input-group`, `empty`, `badge`, `alert`, `separator`, `skeleton`, `checkbox`, `radio-group`, `select`, `native-select`, `label`, `textarea`.

**Komponen Lab `@evetry/ui/components/*`** — `WorkspaceDock`, `PanelHeading`, `SelectionCard`, `PanelSection`, `WorkspaceOverlay`, `Inspector`, `color-picker`, `EvetryLogo`.

**Mobile `@evetry/ui/mobile`** — `SparkPanel`, `SparkSheet`, `SparkChoice`, `SparkMediaTray`, `SparkUpload`, `SparkCounter`, `SparkDisclosure`, `SparkActionRow`.

Yang **tidak** tersedia dan harus ditulis sendiri: **timeline**, **preview player**, **waveform audio**. Jangan mencari primitif untuk ini — tidak ada.

Patuhi `packages/ui/DESIGN.md`: jangan menimpa border, warna, font, atau radius komponen. `WorkspaceOverlay` sudah otomatis menjadi Drawer di layar sempit dan Dialog di desktop.

## 8. Verifikasi: apa yang bisa dan tidak bisa dibuktikan otomatis

Bagian ini yang paling sering dilanggar. **Jangan mengklaim ekspor video sudah terverifikasi jika belum diuji di browser sungguhan.**

### Bisa dibuktikan di terminal

```sh
bun run check:packages
bun run typecheck
bun run test
bun run build
```

Semua harus lolos sebelum pekerjaan dianggap selesai.

### Tidak bisa dibuktikan di terminal

`VideoEncoder` membutuhkan browser. Playwright tersedia di `artifacts/browser-qa` (dependency `playwright@^1.64.1`), tetapi **Chromium headless sering tidak menyediakan encoder H.264 hardware**. Jadi tes otomatis tidak membuktikan MP4 valid.

### Wajib diuji manual

| Yang diuji | Cara | Kriteria lulus |
| --- | --- | --- |
| Ekspor MP4 | Buka `bun run dev`, buat proyek, ekspor | Berkas terunduh, ukuran wajar (>0 byte) |
| Validitas berkas | Putar di VLC / pemutar sistem | Durasi benar, gambar bergerak, tidak korup |
| Sinkronisasi A/V | Klip dengan bunyi ketukan | Bunyi tetap sejajar sampai akhir klip |
| Drift playback | Putar preview 3 menit | Playhead tidak melenceng jauh dari audio |
| Kebocoran memori | Ekspor klip 2 menit | Tab tidak crash, memori tidak terus naik |
| Firefox | Ulangi ekspor | Jika H.264 gagal, fallback WebM/VP9 berjalan |

Jika ada yang gagal, catat di bagian 9 — jangan dihapus.

## 9. Keputusan yang masih terbuka

Perlu diputuskan saat fase terkait dimulai, bukan sekarang:

1. **Codec ekspor (diputuskan Fase 3).** MP4 H.264/AAC utama; WebM VP9/Opus dipilih otomatis jika pasangan encoder MP4 tidak tersedia. UI dan ekstensi mengikuti hasil sebenarnya.
2. **Audio mixing (diputuskan Fase 3).** OfflineAudioContext stereo 48 kHz per satu detik, mengikuti potongan sumber dan timeline. Video/audio dikirim bergantian setiap satu detik.
3. **Batas durasi/ukuran proyek.** Cadangan Lab dibatasi 100 MB. Video jauh lebih besar; perlu keputusan apakah Reel punya batas sendiri dan bagaimana memberi peringatan kuota IndexedDB.
4. **Riwayat undo.** Berapa langkah, dan apakah menyimpan snapshot dokumen penuh atau patch.
5. **Thumbnail klip.** Dibuat saat impor (lambat) atau malas saat clip pertama kali tampil.

## 10. Cara melanjutkan

Jika Anda model atau sesi baru yang membuka dokumen ini:

1. Baca bagian 2 lebih dulu. Batasan di sana tidak bisa dinegosiasikan.
2. Periksa apakah Fase 1 sudah ada: `Test-Path packages/reel`.
3. Jika belum ada, mulai dari Fase 1. Jangan melompat ke timeline sebelum model dokumen dan tesnya ada.
4. Jangan menulis ulang bagian 5 dari ingatan — buka dokumentasi Mediabunny untuk memastikan signature.
5. Setelah setiap fase, jalankan keempat perintah verifikasi di bagian 8.
6. Perbarui dokumen ini bila ada keputusan baru, termasuk kegagalan yang ditemukan.

**`README.md`** — perbarui hanya setelah Fase 1 benar-benar mendarat. README mendokumentasikan kemampuan nyata, bukan rencana.
