# @evetry/ui

Sumber tunggal komponen antarmuka Lab. Primitif shadcn berbasis `@base-ui/react` hanya diimpor di package ini.

- `components/ui/*`: komponen shadcn/Base UI. Impor melalui `@evetry/ui/components/ui/*`.
- `components/*`: komponen khusus Lab, seperti WorkspaceOverlay, PanelHeading, SearchField, IconPicker, dan EvetryLogo. Impor melalui `@evetry/ui/components/*`.
- `components/product-panel`: ProductPanel dan ProductRow untuk daftar Produk Forma/Spark, dengan pencarian, jumlah item, thumbnail, dan aksi yang konsisten.
- `components/workspace-document`, `components/workspace-dock`: judul dokumen dan navigasi alat bersama Forma, Spark, dan Reel. Dock mobile mempertahankan lebar alat dan menggulir ke alat aktif.
- `components/workflow`: WorkflowSteps dan WorkflowFooter, termasuk navigasi langkah mendatar dan aksi di alur formulir mobile. Spark mengaksesnya melalui `@evetry/spark/workflow`.
- `components/number-field`: input angka dengan draft lokal, validasi angka hingga, dan pembatasan rentang saat dikonfirmasi.
- `styles.css`: font UI lokal, semantic theme tokens, Tailwind, reset, dan pemindaian kelas workspace.
- `mobile`: SparkPanel, SparkChoice, SparkOptions, SparkTextField, SparkCounter, SparkUpload, SparkMediaTray, SparkSheet, SparkActionRow, dan SparkDisclosure.
- `mobile.css`: token/control mobile yang dibatasi ke Spark dan sheet katalog; tidak menata artwork Forma.
- `hooks/*`: hook antarmuka bersama.
- `lib/local-icons`: fallback ikon bawaan untuk rendering canvas offline. Picker katalog berada di `components/icon-picker`.
- `lib/utils`: `cn`, format harga asli, dan optimasi foto publik via wsrv.nl. Data URL dan aset model lokal selalu diteruskan tanpa proxy.

Gunakan API komponen shadcn langsung tanpa lapisan `compat`. Pasangkan `FieldLabel htmlFor` dengan `id` kontrol secara eksplisit; gunakan `useId` untuk ID unik per instance dan hubungkan deskripsi dengan `aria-describedby`. Gunakan variant komponen untuk status/aksi, semantic tokens untuk warna, dan Field/FieldGroup untuk formulir. Gunakan opsi visual untuk pilihan pendek dan sheet dengan pencarian untuk daftar panjang. Tampilkan label serta validasi yang diperlukan; hindari petunjuk berulang. Pertahankan ukuran sentuhan minimal 44 px, pemulihan fokus, keyboard navigation, dan reduced motion.

Jalankan CLI shadcn dari root workspace; alias `ui` mengarahkan berkas baru ke `packages/ui/src/components/ui`, sedangkan alias `components` menunjuk `packages/ui/src/components`. Tidak ada salinan komponen UI di aplikasi.

```sh
bunx --bun shadcn@latest info
bun run check:packages
bun run --filter '@evetry/ui' typecheck
```
