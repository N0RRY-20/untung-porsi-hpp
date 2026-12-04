# PRD — UntungPorsi

**Kalkulator HPP & untung per porsi untuk usaha makanan/minuman (F&B UMKM)**  
Versi 1.1 · 2026-12-04 · Penulis: sosmed-operator · Status: revisi arsitektur, menunggu review pemilik  
Episode 2 dari seri konten "Usaha kecil bisa punya aplikasi sendiri, gratis" (@norrydev).

> **Perubahan v1.1:** resep tersimpan di Neon Postgres (bukan localStorage). Auth/Clerk ditunda ke P1; P0 fokus pada fitur kalkulator dan CRUD resep dalam mode single-tenant privat. Kalkulator tetap bisa dipakai pengunjung tanpa login.

---

## 1. Latar belakang & bukti masalah

- Post Threads fiona.florensia (19/11/2026): "warga threads yang punya UMKM f&b, kalian pake aplikasi apa buat raw material inventory, recipe inventory dan HPP" → **77 suka / 115 balasan** (permintaan terukur terbesar di niche ini).
- Survei Viva.co.id (19/11/2025): **77% UMKM Indonesia masih mencatat keuangan manual**; blog.karts.id (12/2/2026): input manual rawan salah & telat.
- Insight audiens @norrydev: minat pemirsa Food Threads 50, Baking Threads 35, UMKM Threads 20, Business Threads 64 → produk ini tepat sasaran audiens yang sudah ada.
- Masalah inti: penjual makanan tahu harga jual, tapi **tidak tahu modal per porsi (HPP)** → jualan ramai tapi untung tipis/rugi tanpa sadar; menghitung manual di Excel ribet dan "ketelingsut".
- Janji bio akun: aplikasi gratis untuk usaha kecil, prosesnya diceritakan pakai bahasa manusia → kalkulator harus gratis dan bisa dicoba &lt;30 detik tanpa login. Login nanti hanya untuk pemilik yang menyimpan/mengelola resep; pengunjung tetap bisa menghitung tanpa akun.

## 2. Tujuan (goals)

1. Pemilik usaha F&B bisa tahu **modal per porsi, untung per porsi, dan margin %** dari resepnya dalam &lt;2 menit pertama pemakaian.
2. Memberi "reveal" yang jujur: untung tipis/rugi terlihat jelas (warna + angka besar), termasuk saran harga jual sehat.
3. Menyimpan resep ke database agar data tetap ada setelah refresh/ganti perangkat dan bisa dibuka kembali.
4. Gratis dipakai: kalkulator bisa dipakai tanpa akun; operasional memakai free tier Vercel + Neon; tanpa iklan/upsell.
5. Menjadi episode 2 seri build-in-public: demo visual yang shareable, proses build tercerita harian.
6. Merekrut beta tester nyata dari post permintaan di Threads (fiona.florensia dkk).

## 3. Non-goals (v1 TIDAK termasuk)

- Inventory stok lengkap / tracking expired (itu episode terpisah, ide #5).
- Kasir/POS, pembayaran, QRIS, cetak struk.
- Multi-user, role/permissions, kolaborasi, sinkronisasi real-time antar perangkat.
- **Ditunda ke P1:** auth/Clerk dan guard single-owner. P0 fokus fitur; selama auth belum aktif, aplikasi dianggap single-tenant privat dan URL CRUD tidak dipublikasikan.
- Aplikasi native mobile (web mobile-first dulu; PWA opsional P2).
- Akuntansi lengkap (laba-rugi usaha, pajak, neraca).

## 4. Target pengguna

- **Primer:** pemilik bakery/rumahan/cafe kecil, gaptek-ringan, pakai HP, catat manual atau Excel seadanya. Bahasa antarmuka: manusia, bukan akuntan.
- **Sekunder:** penonton Threads yang penasaran dan mencoba demo (audiens awam) → harus ada contoh siap pakai tanpa input apa pun.
- **Tersier:** sesama developer yang melihat proses build (konten), bukan pengguna utama.
- **Fase fitur:** pemilik + tester terbatas. Tester mencoba kalkulator dan memberi feedback; mereka tidak menyimpan resep sendiri sampai ada keputusan multi-user.

## 5. Proposisi nilai (satu kalimat)

"Tempel resepnya, tahu untung per porsinya — sebelum jualan, bukan sesudah rugi."

## 6. Fitur

### P0 (MVP, wajib rilis)

- **F1 Contoh siap pakai.** Buka app langsung melihat kartu contoh "Croissant Mentega" dengan hasil terhitung (reveal instan, nol input). Minimal 2 contoh (croissant + es kopi susu).
- **F2 Input resep.** Nama resep; jumlah porsi jadi (yield); daftar bahan: nama, jumlah dipakai, satuan, harga beli, jumlah beli → harga satuan otomatis. Tambah/hapus baris bahan. Satuan P0: **g, kg, ml, l, pcs**; sdm/sdt ditunda karena konversi tidak konsisten antar bahan.
- **F3 Hitung HPP & breakdown.** HPP/porsi = total biaya bahan ÷ jumlah porsi; tampilkan rincian per bahan (biaya kontribusi) supaya angka bisa dipercaya; ditambah baris-baris **biaya lain per porsi** (tenaga kerja, gas/listrik, kemasan, dll.) sebagai daftar nominal per porsi — pelajaran penting: tenaga kerja sering lupa dihitung.
- **F4 Harga jual & reveal untung.** Input harga jual → untung/porsi (Rp), margin (%), status warna: hijau (margin ≥30%), kuning (10–29%), merah (&lt;10% atau rugi) + kalimat manusia ("Untung tipis: dari Rp22.000 kamu cuma pegang Rp1.800"). Saran harga jual untuk target margin (default 30%, bisa diubah), dibulatkan ke atas ke kelipatan Rp100.
- **F5 Simpan & bandingkan.** Simpan resep ke Neon Postgres; daftar resep tersimpan; buka/edit/hapus; bandingkan 2 resep berdampingan (untung/porsi & margin). Selama auth belum aktif, data bersifat single-tenant dan hanya untuk pemakaian owner/private beta. localStorage hanya untuk draft form yang belum disimpan.
- **F6 Bagikan hasil.** Tombol salin ringkasan teks (nama resep, HPP, harga jual, untung, margin) untuk tempel ke WA/Threads; tampilan kartu ringkasan yang rapi di-screenshot.

### P1 (episode "wow", setelah MVP stabil)

- **F7 Foto struk → bahan terisi (AI).** Foto struk belanja → ekstrak nama barang + harga → usulkan baris bahan (pengguna konfirmasi sebelum masuk hitungan). Kebijakan kunci API: lihat §10. Fallback manual selalu ada.
- **F8 Ekspor CSV** daftar resep & breakdown (buat yang mau lanjut ke Excel).
- **F9 Auth owner (Clerk).** Login hanya untuk pemilik; guard di server sebelum simpan/edit/hapus. Pengunjung tetap bisa memakai kalkulator tanpa login. Wajib selesai sebelum link publik yang membuka CRUD.

### P2 (nanti, jangan sekarang)

- PWA offline penuh; modul stok/expired; multi-user; multi-bahasa; cetak PDF kartu resep.

## 7. Alur pengguna utama

1. Buka link → langsung lihat kartu contoh dengan angka reveal (tanpa login, tanpa onboarding panjang).
2. Tap "Buat resepku" → isi nama + porsi → tambah bahan (atau mulai dari duplikat contoh).
3. Lihat HPP/porsi live-update → isi harga jual → reveal untung/margin + saran harga.
4. Simpan → tersimpan di database → bagikan ringkasan / screenshot → kembali lain hari lewat daftar resep.  
   Target: hasil pertama terlihat ≤3 tap dari halaman utama (lewat contoh), resep sendiri ≤2 menit.

**Catatan fase fitur:** selama F9 belum aktif, simpan/edit/hapus hanya untuk owner atau private beta. Jangan membagikan URL yang membuka CRUD ke publik. Setelah F9 aktif: pengunjung tetap bisa menghitung tanpa login; simpan/edit/hapus hanya untuk owner yang login.

## 8. UX / UI

- Mobile-first (mayoritas pengguna HP); layout satu kolom; tombol besar; font angka besar untuk reveal.
- Bahasa manusia: label "Modal per porsi (HPP)" dengan penjelasan sekali ("total biaya bahan untuk satu porsi"), bukan jargon tanpa penjelasan; hindari istilah akuntansi lain.
- Warna reveal: hijau/kuning/merah + teks (jangan warna saja, aksesibilitas).
- Format Rupiah konsisten (Rp22.000); hitungan internal presisi 2 desimal. HPP/untung/harga jual tampil ke rupiah terdekat; **saran harga dibulatkan ke atas ke kelipatan Rp100** (Rp28.857 → Rp28.900).
- Empty state daftar resep: ajakan mulai dari contoh; error state input: pesan spesifik ("Jumlah porsi harus lebih dari 0").
- Status server: tampilkan "Menyimpan…", "Tersimpan", atau "Gagal menyimpan, coba lagi"; jangan menampilkan data palsu saat gagal.
- Tanpa iklan, tanpa upsell, tanpa modal nag ("gratis" adalah janji bio).
- Branding selaras roti-hangat: hangat, krem/coklat, playful tapi bersih. Nama utama: **UntungPorsi** (alternatif: ModalPorsi, HitungPorsi — keputusan pemilik).

## 9. Spesifikasi teknis

### Stack

- TanStack Start (React 19, TypeScript, Vite, Nitro) + Tailwind CSS 4.
- Database: **Neon Postgres**; ORM: **Drizzle ORM**; migration: `drizzle-kit`.
- Deploy: Vercel (free tier); akses database lewat server function TanStack Start.
- Auth: **belum di P0**. P1: Clerk (`@clerk/tanstack-react-start`), single owner, guard di server.

### Model data

- `satuan`: `kode` (g/kg/ml/l/pcs), `keluarga` (massa/volume/hitung), `faktor_ke_dasar`.
- `resep`: `id`, `nama`, `jumlah_porsi`, `harga_jual` (nullable), `target_margin`, `dibuat_pada`, `diubah_pada`.
- `bahan_resep`: `id`, `resep_id`, `nama`, `dipakai`, `satuan_dipakai`, `harga_beli`, `jumlah_beli`, `satuan_beli`, `urutan`.
- `biaya_lain_resep`: `id`, `resep_id`, `nama`, `nominal_per_porsi`, `urutan`.
- Uang disimpan sebagai integer rupiah; kuantitas `NUMERIC`; ID UUID; waktu `TIMESTAMPTZ`.
- HPP, untung, margin, dan saran harga **tidak disimpan**; selalu dihitung dari input.
- Seed satuan wajib: g, kg, ml, l, pcs.
- `diubah_pada` diperbarui setiap resep atau komponennya berubah.
- Validasi: satuan dipakai dan satuan beli harus satu keluarga; selain itu tolak.
- Single-owner: belum ada `pemilik_id`; auth guard ditambahkan di P1. Jika nanti multi-user, tambahkan kolom pemilik.

### Server & API

- Semua akses database lewat server function/API TanStack Start; `DATABASE_URL` tidak pernah dikirim ke client.
- Operasi: list, get, create, update, delete resep beserta bahan/biaya.
- Validasi server: nama tidak kosong, jumlah porsi > 0, harga beli ≥ 0, jumlah beli > 0, target margin 0–&lt;100, satuan valid, keluarga satuan cocok.
- Sebelum F9: jangan publikasikan URL CRUD; gunakan preview terbatas. Setelah F9: hanya owner yang login bisa simpan/edit/hapus; kalkulator publik tetap terbuka.

### Rumus inti

- Normalisasi ke satuan dasar:
  - `jumlahBeliDasar = jumlahBeli × faktor(satuanBeli)`
  - `dipakaiDasar = dipakai × faktor(satuanDipakai)`
- `hargaSatuanDasar = hargaBeli / jumlahBeliDasar`
- `biayaBahan = hargaSatuanDasar × dipakaiDasar`
- `totalBahan = Σ biayaBahan`
- `HPP = (totalBahan + Σ nominalPerPorsi × jumlahPorsi) / jumlahPorsi`
  - setara dengan `totalBahan / jumlahPorsi + Σ nominalPerPorsi`
- `untung = hargaJual − HPP`
- `margin = untung / hargaJual × 100` (hanya jika hargaJual > 0)
- `saranHarga = HPP / (1 − targetMargin/100)`; tampil dibulatkan ke atas ke kelipatan Rp100.

### Edge case

- `jumlahPorsi ≤ 0` → tolak dengan pesan spesifik.
- `jumlahBeli ≤ 0` → tolak.
- `hargaJual` kosong → tampilkan HPP saja, tanpa untung/margin.
- `hargaJual ≤ 0` → tolak jika diisi.
- Satuan tidak dikenal → tolak; jangan diam-diam menganggap pcs.
- Satuan dipakai/beli beda keluarga → tolak dengan pesan spesifik.
- `targetMargin` di luar 0–&lt;100 → tolak.
- Server gagal → tampilkan error, pertahankan isi form.

### Payload contoh

```json
{
  "nama": "Croissant Mentega",
  "jumlahPorsi": 10,
  "hargaJual": 22000,
  "targetMargin": 30,
  "bahan": [
    {
      "nama": "Butter premium",
      "dipakai": 500,
      "satuanDipakai": "g",
      "hargaBeli": 120000,
      "jumlahBeli": 1000,
      "satuanBeli": "g",
      "urutan": 0
    }
  ],
  "biayaLain": [
    { "nama": "Tenaga kerja", "nominalPerPorsi": 8000, "urutan": 0 }
  ]
}
```

### Draft & testing

- Draft form yang belum disimpan boleh memakai localStorage (`untungporsi.draft.v1`); resep final tetap di Postgres.
- Unit test rumus: rugi, margin 0, jumlah porsi 1, konversi kg→g, satuan beda keluarga.
- Integration test CRUD + migration/seed terhadap database test.
- Smoke test alur F1–F6 di viewport HP 390×844.

## 10. Kebijakan AI (F7, P1)

- Default OFF sampai keputusan kunci API; MVP tetap lengkap tanpa AI.
- Jika pakai kunci pemilik: model murah, batas harian global, tanpa menyimpan foto struk (proses sekali pakai), disclaimer "cek ulang harga sebelum dipakai".
- Jika pakai kunci pengguna: ikuti pola ai-finance (gratis dipakai dengan API key sendiri) — konsisten dengan janji bio.

## 11. Acceptance criteria (P0)

- AC1: Buka halaman utama tanpa login → kartu contoh Croissant menampilkan HPP Rp20.200, harga jual Rp22.000, untung Rp1.800, margin 8,2% (merah) dalam &lt;2 detik.
- AC2: Membuat resep 3 bahan + jumlah porsi 10 menghasilkan HPP yang sama dengan hitungan manual spreadsheet (toleransi Rp1).
- AC3: Mengubah harga jual memperbarui untung/margin/warna secara live tanpa reload.
- AC4: Saran harga untuk target margin 30% dari HPP Rp20.200 = Rp28.857; tampil **Rp28.900** karena dibulatkan ke atas ke kelipatan Rp100.
- AC5: Resep tersimpan tetap ada setelah refresh & tutup browser (Neon); bisa diedit & dihapus. Selama auth belum aktif, pengujian dilakukan di mode single-tenant privat.
- AC6: Tombol bagikan menyalin ringkasan teks lengkap ke clipboard; kartu ringkasan rapi di screenshot viewport 390px.
- AC7: Input jumlah porsi 0 / jumlahBeli 0 memunculkan pesan error spesifik, tidak menghasilkan NaN/Infinity.
- AC8: Konversi 1 kg harga Rp32.000 dipakai 250 g → biaya Rp8.000.
- AC9: Seluruh alur bisa diselesaikan satu tangan di viewport 390×844 tanpa scroll horizontal.
- AC10: Kalkulator tetap berfungsi jika jaringan terputus setelah halaman terbuka; aksi simpan/muat resep menampilkan error yang jelas, bukan data palsu. Tidak ada klaim offline penuh di P0.
- AC11: Seed satuan g/kg/ml/l/pcs tersedia; pasangan satuan beda keluarga ditolak dengan pesan validasi.

## 12. Metrik sukses

- Produk: ≥10 beta tester nyata (rekrut dari Threads) mencoba kalkulator; ≥5 menyelesaikan satu resep sampai reveal; ≥3 share ringkasan.
- Owner: ≥5 resep nyata tersimpan di database dan bisa dibuka kembali di minggu pertama.
- Konten (episode 2): engagement rate post >2% (baseline akun ~0,5%); tayangan post utama >100; ≥5 pengikut baru selama episode; ≥2 DM/request build masuk.
- Kualitas: 0 laporan "angkanya salah" dari tester (breakdown harus bisa diaudit pengguna); 0 kehilangan resep setelah refresh.

## 13. Keputusan terbuka (pemilik)

1. Nama final: UntungPorsi / ModalPorsi / HitungPorsi?
2. Kebijakan kunci AI untuk F7: kunci pemilik + rate-limit, atau kunci pengguna (pola ai-finance), atau tunda F7?
3. Mulai build kapan (episode 2 kalender konten menunggu ini); siapa yang build: pemilik sendiri / agent coding / sosmed-operator?
4. Contoh kedua: es kopi susu (rekomendasi) atau ganti sesuai tester?
5. Kapan F9 auth/Clerk dikerjakan? Rekomendasi: setelah P0 fitur stabil, sebelum link publik.
6. Apakah tester boleh menyimpan resep sendiri? Rekomendasi: tidak; tester hanya memakai kalkulator. Simpan sendiri berarti multi-user dan menjadi episode terpisah.
7. Apakah demo publik diluncurkan sebelum F9? Rekomendasi: tidak, atau hanya mode kalkulator tanpa tombol simpan.

## 14. Rencana rilis & konten (episode 2)

- H+0: post hook reveal contoh croissant (angka AC1) + "aku lagi bikin ini gratis, mau jadi tester?" (balasan rekrutmen ke post fiona/kokobuntel/sritahubakso/temanbersua — approval terpisah).
- H+1..H+3: catatan proses harian (dari update nyata pemilik) di utas yang sama: konversi satuan yang ribet, reveal warna, dll.
- H+4: demo versi fitur ke tester terbatas; link tidak dipublikasikan; CRUD hanya untuk owner/private preview.
- H+5..H+7: feedback tester + perbaikan; kerjakan F9 auth/guard.
- H+8: public launch setelah guard aktif; post link + ajakan tester.
- Opsi aman: jika ingin publik lebih cepat, publik hanya boleh membuka kalkulator; tombol simpan/CRUD disembunyikan sampai F9 selesai.
- Semua post: bahasa manusia, link di balasan, jam ramai (Rab/Kam 16–19, Sen 19–22 WIB).

## 15. Risiko & mitigasi

- **Angka tidak dipercaya** → breakdown per bahan selalu tampil + contoh bisa diaudit manual.
- **Scope creep ke inventory/POS** → non-goals §3 dipagari; ide #5 jadi episode terpisah.
- **Biaya AI membengkak** → F7 default OFF + rate-limit / kunci pengguna.
- **Gaptek bingung** → label manusia + contoh instan + maksimal 1 istilah teknis (HPP) yang dijelaskan.
- **Janji bio tidak ditepati** → gratis tetap; kalkulator tanpa login. Login hanya untuk owner saat F9 aktif; jelaskan di UI agar tidak terkesan semua fitur wajib login.
- **Data terbuka sebelum auth** → jangan bagikan URL CRUD; single-tenant privat; F9 guard sebelum publik.
- **Data hilang** → Postgres sebagai sumber kebenaran; localStorage hanya draft; ekspor CSV di P1.
- **Beban server/database** → pemakaian single-owner kecil; tampilkan loading state; pantau limit free tier Neon/Vercel.

## Lampiran A — contoh perhitungan croissant (jumlah porsi 10, angka final konsisten AC1)


| Bahan                                                                                                                            | Dipakai | Harga beli | Jumlah beli | Biaya    |
| -------------------------------------------------------------------------------------------------------------------------------- | ------- | ---------- | ----------- | -------- |
| Butter premium                                                                                                                   | 500 g   | Rp120.000  | 1.000 g     | Rp60.000 |
| Terigu                                                                                                                           | 500 g   | Rp16.000   | 1.000 g     | Rp8.000  |
| Gula                                                                                                                             | 100 g   | Rp15.000   | 1.000 g     | Rp1.500  |
| Susu cair                                                                                                                        | 250 ml  | Rp20.000   | 1.000 ml    | Rp5.000  |
| Telur                                                                                                                            | 2 pcs   | Rp30.000   | 10 pcs      | Rp6.000  |
| Ragi                                                                                                                             | 10 g    | Rp10.000   | 100 g       | Rp1.000  |
| Kemasan                                                                                                                          | 10 pcs  | Rp20.000   | 10 pcs      | Rp20.000 |
| Subtotal bahan per resep = Rp101.500 (Rp10.150/porsi).                                                                           |         |            |             |          |
| Biaya lain per porsi: tenaga kerja Rp8.000 + gas/listrik Rp2.050 = Rp10.050/porsi (Rp100.500/resep).                             |         |            |             |          |
| HPP = (101.500 + 100.500) / 10 = **Rp20.200/porsi**.                                                                             |         |            |             |          |
| Harga jual Rp22.000 → untung **Rp1.800**, margin **8,2%** (merah, "untung tipis").                                               |         |            |             |          |
| Saran harga margin 30% = 20.200 / 0,7 = Rp28.857 → tampil **Rp28.900** (dibulatkan ke atas ke kelipatan Rp100).                  |         |            |             |          |
| Angle cerita: yang bikin untung tipis bukan bahan, tapi **tenaga kerja yang tidak pernah dihitung** — pelajaran utama episode 2. |         |            |             |          |


## Lampiran B — sumber riset

drafts/riset-project-konten.md (Threads search umkm aplikasi & kasbon warung, Bing Viva/karts, Insight @norrydev 4/12).
