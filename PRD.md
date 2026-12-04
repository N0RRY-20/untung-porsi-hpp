# PRD — UntungPorsi

**Kalkulator HPP & untung per porsi untuk usaha makanan/minuman (F&B UMKM)**  
Versi 1.0 · 2026-12-04 · Penulis: sosmed-operator · Status: menunggu review pemilik  
Episode 2 dari seri konten "Usaha kecil bisa punya aplikasi sendiri, gratis" (@norrydev).

---

## 1. Latar belakang & bukti masalah

- Post Threads fiona.florensia (19/11/2026): "warga threads yang punya UMKM f&b, kalian pake aplikasi apa buat raw material inventory, recipe inventory dan HPP" → **77 suka / 115 balasan** (permintaan terukur terbesar di niche ini).
- Survei Viva.co.id (19/11/2025): **77% UMKM Indonesia masih mencatat keuangan manual**; blog.karts.id (12/2/2026): input manual rawan salah & telat.
- Insight audiens @norrydev: minat pemirsa Food Threads 50, Baking Threads 35, UMKM Threads 20, Business Threads 64 → produk ini tepat sasaran audiens yang sudah ada.
- Masalah inti: penjual makanan tahu harga jual, tapi **tidak tahu modal per porsi (HPP)** → jualan ramai tapi untung tipis/rugi tanpa sadar; menghitung manual di Excel ribet dan "ketelingsut".
- Janji bio akun: aplikasi gratis untuk usaha kecil, prosesnya diceritakan pakai bahasa manusia → produk harus gratis, tanpa login, dan bisa dicoba &lt;30 detik.

## 2. Tujuan (goals)

1. Pemilik usaha F&B bisa tahu **modal per porsi, untung per porsi, dan margin %** dari resepnya dalam &lt;2 menit pertama pemakaian.
2. Memberi "reveal" yang jujur: untung tipis/rugi terlihat jelas (warna + angka besar), termasuk saran harga jual sehat.
3. Gratis dijalankan & dipakai: static site + penyimpanan lokal, tanpa server berbayar, tanpa akun.
4. Menjadi episode 2 seri build-in-public: demo visual yang shareable, proses build tercerita harian.
5. Merekrut beta tester nyata dari post permintaan di Threads (fiona.florensia dkk).

## 3. Non-goals (v1 TIDAK termasuk)

- Inventory stok lengkap / tracking expired (itu episode terpisah, ide #5).
- Kasir/POS, pembayaran, QRIS, cetak struk.
- Login, multi-user, sinkronisasi cloud, database server.
- Aplikasi native mobile (web mobile-first dulu; PWA opsional P2).
- Akuntansi lengkap (laba-rugi usaha, pajak, neraca).

## 4. Target pengguna

- **Primer:** pemilik bakery/rumahan/cafe kecil, gaptek-ringan, pakai HP, catat manual atau Excel seadanya. Bahasa antarmuka: manusia, bukan akuntan.
- **Sekunder:** penonton Threads yang penasaran dan mencoba demo (audiens awam) → harus ada contoh siap pakai tanpa input apa pun.
- **Tersier:** sesama developer yang melihat proses build (konten), bukan pengguna utama.

## 5. Proposisi nilai (satu kalimat)

"Tempel resepnya, tahu untung per porsinya — sebelum jualan, bukan sesudah rugi."

## 6. Fitur

### P0 (MVP, wajib rilis)

- **F1 Contoh siap pakai.** Buka app langsung melihat kartu contoh "Croissant Mentega" dengan hasil terhitung (reveal instan, nol input). Minimal 2 contoh (croissant + es kopi susu).
- **F2 Input resep.** Nama resep; jumlah porsi jadi (yield); daftar bahan: nama, jumlah dipakai, satuan, harga beli, jumlah beli → harga satuan otomatis. Tambah/hapus baris bahan. Satuan umum: g, kg, ml, l, pcs, sdm/sdt (konversi dasar g/kg & ml/l).
- **F3 Hitung HPP & breakdown.** HPP/porsi = total biaya bahan ÷ jumlah porsi; tampilkan rincian per bahan (biaya kontribusi) supaya angka bisa dipercaya; ditambah baris-baris *biaya lain per porsi* (tenaga kerja, gas/listrik, dll.) sebagai nominal per porsi — pelajaran penting: tenaga kerja sering lupa dihitung.
- **F4 Harga jual & reveal untung.** Input harga jual → untung/porsi (Rp), margin (%), status warna: hijau (margin ≥30%), kuning (10–29%), merah (&lt;10% atau rugi) + kalimat manusia ("Untung tipis: dari Rp22.000 kamu cuma pegang Rp1.800"). Saran harga jual untuk target margin (default 30%, bisa diubah).
- **F5 Simpan & bandingkan.** Simpan resep ke localStorage; daftar resep tersimpan; buka/edit/hapus; bandingkan 2 resep berdampingan (untung/porsi & margin).
- **F6 Bagikan hasil.** Tombol salin ringkasan teks (nama resep, HPP, harga jual, untung, margin) untuk tempel ke WA/Threads; tampilan kartu ringkasan yang rapi di-screenshot.

### P1 (episode "wow", setelah MVP stabil)

- **F7 Foto struk → bahan terisi (AI).** Foto struk belanja → ekstrak nama barang + harga → usulkan baris bahan (pengguna konfirmasi sebelum masuk hitungan). Kebijakan kunci API: lihat §10. Fallback manual selalu ada.
- **F8 Ekspor CSV** daftar resep & breakdown (buat yang mau lanjut ke Excel).

### P2 (nanti, jangan sekarang)

- PWA offline penuh; modul stok/expired; multi-bahasa; cetak PDF kartu resep.

## 7. Alur pengguna utama

1. Buka link → langsung lihat kartu contoh dengan angka reveal (tanpa login, tanpa onboarding panjang).
2. Tap "Buat resepku" → isi nama + porsi → tambah bahan (atau mulai dari duplikat contoh).
3. Lihat HPP/porsi live-update → isi harga jual → reveal untung/margin + saran harga.
4. Simpan → bagikan ringkasan / screenshot → kembali lain hari lewat daftar resep.  
Target: hasil pertama terlihat ≤3 tap dari halaman utama (lewat contoh), resep sendiri ≤2 menit.

## 8. UX / UI

- Mobile-first (mayoritas pengguna HP); layout satu kolom; tombol besar; font angka besar untuk reveal.
- Bahasa manusia: label "Modal per porsi (HPP)" dengan penjelasan sekali ("total biaya bahan untuk satu porsi"), bukan jargon tanpa penjelasan; hindari istilah akuntansi lain.
- Warna reveal: hijau/kuning/merah + teks (jangan warna saja, aksesibilitas).
- Format Rupiah konsisten (Rp22.000); pembulatan tampil ke rupiah terdekat, hitungan internal presisi 2 desimal.
- Empty state daftar resep: ajakan mulai dari contoh; error state input: pesan spesifik ("Jumlah porsi harus lebih dari 0").
- Tanpa iklan, tanpa upsell, tanpa modal nag ("gratis" adalah janji bio).
- Branding selaras roti-hangat: hangat, krem/coklat, playful tapi bersih. Nama utama: **UntungPorsi** (alternatif: ModalPorsi, HitungPorsi — keputusan pemilik).

## 9. Spesifikasi teknis

- Stack rekomendasi: Vite + React + TypeScript + Tailwind; static export; deploy Vercel free tier; state localStorage (key `untungporsi.recipes.v1`).
- Tanpa backend untuk P0. P1 (AI struk): serverless function Vercel dengan kunci API pemilik + rate-limit ketat (mis. 20 request/hari/global) ATAU pola ai-finance (pengguna menempel kunci sendiri) — keputusan pemilik, lihat §13.
- Rumus inti:
  - hargaSatuan = hargaBeli / jumlahBeli (normalisasi satuan ke gram/ml/pcs dulu)
  - biayaBahan = hargaSatuan × jumlahDipakai
  - HPP = (Σ biayaBahan + biayaLainPerPorsi × yield) / yield
  - untung = hargaJual − HPP; margin = untung / hargaJual × 100
  - saranHarga = HPP / (1 − targetMargin)
- Edge case: yield ≤ 0 → tolak dengan pesan; jumlahBeli ≤ 0 → tolak; hargaJual kosong → tampilkan HPP saja tanpa reveal; satuan tak dikenal → anggap pcs + peringatan.
- Struktur data (localStorage):
  ```json
  { "id": "r1", "nama": "Croissant Mentega", "yield": 10, "hargaJual": 22000,
    "biayaLainPerPorsi": 0, "targetMargin": 30,
    "bahan": [ { "nama": "Butter", "dipakai": 250, "satuan": "g", "hargaBeli": 32000, "jumlahBeli": 1000 } ],
    "dibuat": "2026-12-05T09:00:00+07:00" }
  ```
- Testing: unit test rumus (kasus rugi, margin 0, yield 1, konversi kg→g); smoke test alur F1–F6 di viewport HP.

## 10. Kebijakan AI (F7)

- Default OFF sampai keputusan kunci API; MVP tetap lengkap tanpa AI.
- Jika pakai kunci pemilik: model murah, batas harian global, tanpa menyimpan foto struk (proses sekali pakai), disclaimer "cek ulang harga sebelum dipakai".
- Jika pakai kunci pengguna: ikuti pola ai-finance (gratis dipakai dengan API key sendiri) — konsisten dengan janji bio.

## 11. Acceptance criteria (P0)

- AC1: Buka halaman utama tanpa login → kartu contoh Croissant menampilkan HPP Rp20.200, harga jual Rp22.000, untung Rp1.800, margin 8,2% (merah) dalam &lt;2 detik.
- AC2: Membuat resep 3 bahan + yield 10 menghasilkan HPP yang sama dengan hitungan manual spreadsheet (toleransi Rp1).
- AC3: Mengubah harga jual memperbarui untung/margin/warna secara live tanpa reload.
- AC4: Saran harga untuk target margin 30% dari HPP Rp20.200 = Rp28.857 (dibulatkan tampil Rp28.900).
- AC5: Resep tersimpan tetap ada setelah refresh & tutup browser (localStorage); bisa diedit & dihapus.
- AC6: Tombol bagikan menyalin ringkasan teks lengkap ke clipboard; kartu ringkasan rapi di screenshot viewport 390px.
- AC7: Input yield 0 / jumlahBeli 0 memunculkan pesan error spesifik, tidak menghasilkan NaN/Infinity.
- AC8: Konversi 1 kg harga Rp32.000 dipakai 250 g → biaya Rp8.000.
- AC9: Seluruh alur bisa diselesaikan satu tangan di viewport 390×844 tanpa scroll horizontal.
- AC10: Tidak ada permintaan jaringan wajib untuk P0 (bisa dibuka offline setelah load pertama, kecuali aset font).

## 12. Metrik sukses

- Produk: ≥10 beta tester nyata (rekrut dari Threads) menyimpan ≥1 resep sendiri di minggu pertama; ≥3 share ringkasan.
- Konten (episode 2): engagement rate post >2% (baseline akun ~0,5%); tayangan post utama >100; ≥5 pengikut baru selama episode; ≥2 DM/request build masuk.
- Kualitas: 0 laporan "angkanya salah" dari tester (breakdown harus bisa diaudit pengguna).

## 13. Keputusan terbuka (pemilik)

1. Nama final: UntungPorsi / ModalPorsi / HitungPorsi?
2. Kebijakan kunci AI untuk F7: kunci pemilik + rate-limit, atau kunci pengguna (pola ai-finance), atau tunda F7?
3. Mulai build kapan (episode 2 kalender konten menunggu ini); siapa yang build: pemilik sendiri / agent coding / sosmed-operator?
4. Contoh kedua: es kopi susu (rekomendasi) atau ganti sesuai tester?

## 14. Rencana rilis & konten (episode 2)

- H+0: post hook reveal contoh croissant (angka AC1) + "aku lagi bikin ini gratis, mau jadi tester?" (balasan rekrutmen ke post fiona/kokobuntel/sritahubakso/temanbersua — approval terpisah).
- H+1..H+3: catatan proses harian (dari update nyata pemilik) di utas yang sama: konversi satuan yang ribet, reveal warna, dll.
- H+4: rilis demo + link di balasan pertama + post "coba resep kamu" + undang tester bandingkan angka mereka.
- H+5..H+7: episode testimonial tester / perbaikan dari feedback → bahan post berikutnya; recap metrik.
- Semua post: bahasa manusia, link di balasan, jam ramai (Rab/Kam 16–19, Sen 19–22 WIB).

## 15. Risiko & mitigasi

- **Angka tidak dipercaya** → breakdown per bahan selalu tampil + contoh bisa diaudit manual.
- **Scope creep ke inventory/POS** → non-goals §3 dipagari; ide #5 jadi episode terpisah.
- **Biaya AI membengkak** → F7 default OFF + rate-limit / kunci pengguna.
- **Gaptek bingung** → label manusia + contoh instan + maksimal 1 istilah teknis (HPP) yang dijelaskan.
- **Janji bio tidak ditepati** → gratis & tanpa login dipertahankan sampai P2; tidak ada upsell.

## Lampiran A — contoh perhitungan croissant (yield 10 porsi, angka final konsisten AC1)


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
| Saran harga margin 30% = 20.200 / 0,7 = Rp28.857 → tampil Rp28.900.                                                              |         |            |             |          |
| Angle cerita: yang bikin untung tipis bukan bahan, tapi **tenaga kerja yang tidak pernah dihitung** — pelajaran utama episode 2. |         |            |             |          |


## Lampiran B — sumber riset

drafts/riset-project-konten.md (Threads search umkm aplikasi & kasbon warung, Bing Viva/karts, Insight @norrydev 4/12).