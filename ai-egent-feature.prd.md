# PRD — UntungPorsi AI Agent

**Kumpulan fitur AI agent untuk kalkulator HPP & untung per porsi (F&B UMKM)**  
Versi 1.0 · 2026-12-06 · Status: siap diimplementasikan · Dokumen induk: `PRD.md` (v1.1)

> **Dokumen ini self-contained untuk delegasi.** AI agent yang mengerjakan tugas ini wajib membaca dokumen ini sampai habis sebelum menulis kode apa pun. Konteks produk utama ada di `PRD.md`; ringkasannya disertakan di §2 agar tidak perlu bolak-balik.

---

## 1. Misi

Memberi UntungPorsi "otak" AI yang membuat UMKM F&B bisa:

1. **Input resep tanpa mengetik manual** (foto struk, nama resep, catatan, suara).
2. **Paham artinya angka mereka** (kenapa untung tipis, apa yang harus diubah).
3. **Bertanya seperti ke konsultan** (chat yang tahu konteks resep tersimpan).
4. **Menjaga data tetap segar** (pantau kenaikan harga bahan).
5. **Punya bahan konten** (teks share/promosi siap pakai).

Janji produk tetap: **gratis, tanpa iklan, tanpa upsell.** AI memakai kunci API milik pengguna sendiri (BYOK).

## 2. Konteks produk (ringkasan PRD.md v1.1)

- **Produk:** UntungPorsi — kalkulator HPP (modal per porsi), untung/porsi, margin %, dan saran harga jual untuk usaha makanan/minuman UMKM. Episode 2 seri build-in-public @norrydev.
- **Target user:** pemilik bakery/rumahan/cafe kecil, gaptek-ringan, mobile-first (HP), bahasa antarmuka manusia (bukan jargon akuntan).
- **Stack:** TanStack Start (React 19, TypeScript, Vite, Nitro) + Tailwind CSS 4 + shadcn/ui. Database rencana: Neon Postgres + Drizzle (migration sudah di-generate di `drizzle/`, **belum terintegrasi** — saat ini resep tersimpan di localStorage).
- **Fitur existing yang sudah jadi:** kalkulator live (`/kalkulator`), daftar resep (`/resep`), bandingkan resep (`/resep/bandingkan`), contoh siap pakai, share ringkasan.
- **Rumus inti sudah deterministik** di `src/features/kalkulator/hitung.ts` — jangan pernah menghitung ulang HPP/margin dengan AI.
- **PRD §10 (induk):** fitur AI default OFF sampai ada keputusan kunci API. **Keputusan sudah diambil: kunci pengguna sendiri (BYOK), pola ai-finance.** Provider default: **Gemini**.

## 3. Keputusan arsitektur (WAJIB diikuti)


| #   | Keputusan                                    | Detail                                                                                                                                                                                                                                                                                                                                        |
| --- | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | **BYOK**                                     | Pengguna memasukkan API key Gemini sendiri di halaman pengaturan. Key disimpan HANYA di localStorage browser pengguna (`untungporsi.ai.v1`). Key tidak pernah dikirim ke database, log, atau disimpan server. Key dikirim per-request hanya untuk dipakai sekali.                                                                             |
| D2  | **Proxy stateless**                          | Semua panggilan model lewat satu API route server (`src/routes/api/ai.ts`) yang meneruskan request + key ke Gemini. Alasan: hindari CORS, satu tempat error-handling & rate-limit, mudah ganti provider. Server TIDAK menyimpan state apa pun dari request AI.                                                                                |
| D3  | **SDK: TanStack AI**                         | Gunakan `@tanstack/ai` + `@tanstack/ai-gemini` (+ `@tanstack/ai-react` untuk chat UI). **JANGAN menulis kode TanStack AI dari ingatan** — setelah install, jalankan `npx @tanstack/intent@latest load @tanstack/ai#ai-core` dan ikuti skill-nya (terutama sub-skill `tool-calling` dan `chat-experience`). Versi package = sumber kebenaran.  |
| D4  | **AI tidak pernah menghitung angka**         | HPP, untung, margin, saran harga, konversi satuan SEMUA dihitung fungsi lokal deterministik (`hitung.ts`). AI hanya: ekstraksi data, narasi, usulan draft, orkestrasi tool. Setiap angka yang tampil ke user harus bisa ditelusuri ke perhitungan lokal.                                                                                      |
| D5  | **Agent mengusulkan, manusia mengonfirmasi** | Tidak ada output AI yang langsung masuk form atau storage. Selalu lewat UI review: tampilkan usulan → user centang/edit → baru dieksekusi. Tool tulis (simpan/ubah/hapus) WAJIB pola preview → konfirmasi eksplisit → eksekusi.                                                                                                               |
| D6  | **Default OFF, degradasi anggun**            | Tanpa API key: semua fitur AI tampil sebagai CTA kecil "Aktifkan AI" (link ke `/pengaturan-ai`), kalkulator & CRUD 100% tetap jalan manual. Fitur AI gagal/error: tampilkan pesan manusia + jalur manual selalu tersedia. Tidak boleh ada error yang memblokir pemakaian non-AI.                                                              |
| D7  | **Privasi foto**                             | Foto struk/catatan diproses sekali pakai: dikompresi client-side (maks \~1.5MB), dikirim ke model, TIDAK disimpan di server, tidak masuk log, tidak disimpan di localStorage.                                                                                                                                                                 |
| D8  | **Rate-limit lokal**                         | Batasi panggilan AI di client (mis. maks 30 call/jam, disimpan di localStorage) supaya key pengguna tidak jebol karena loop agent. Agent loop chat dibatasi maks 5 iterasi tool-calling per giliran.                                                                                                                                          |
| D9  | **Model**                                    | Default text: `gemini-2.5-flash` (murah, cepat). Default vision: model Gemini flash yang mendukung image input. JANGAN hardcode nama model dari ingatan — cek model id yang tersedia di adapter `@tanstack/ai-gemini` versi terpasang (`node_modules/@tanstack/ai-gemini/src/model-meta.ts`), dan buat model bisa dipilih user di pengaturan. |
| D10 | **Lokasi kerja**                             | Implementasi di worktree `feat/ai-agent-gemini`: `/home/norry/.local/share/opencode/worktree/00f6a2/ai-agent-feature-gemini`. Jangan mengubah repo utama langsung.                                                                                                                                                                            |


## 4. Non-goals (TIDAK termasuk)

- Server-side storage API key, akun pengguna, billing/kuota berbayar.
- Penyimpanan foto struk/catatan dalam bentuk apa pun.
- Tool agent yang menghapus data tanpa konfirmasi (`hapus_resep` TIDAK diberikan ke agent).
- Model on-device / offline AI.
- Perubahan skema database Postgres (fitur AI bekerja di atas localStorage; saat migrasi Postgres terjadi nanti, kontrak tool tidak berubah — hanya sumber datanya).
- Riwayat harga bahan multi-titik (pemantau harga membandingkan dengan `hargaBeli` yang tersimpan saja; tabel riwayat = episode terpisah).
- Multi-provider sekaligus dalam satu sesi (arsitektur harus provider-agnostic, tapi UI P1 cukup Gemini; provider lain menyusul).

## 5. Peta kode existing (baca sebelum mengubah apa pun)

```
src/routes/kalkulator.tsx        # form kalkulator utama (1046 baris) — F2/F3/F4
src/routes/resep/index.tsx       # daftar resep tersimpan — F5
src/routes/resep/bandingkan.tsx  # bandingkan 2 resep
src/features/kalkulator/hitung.ts    # calculate(form) — SEMUA rumus deterministik
src/features/kalkulator/types.ts     # CalculatorForm, IngredientInput, Unit ('g'|'kg'|'ml'|'l'|'pcs')
src/features/resep/storage.ts        # listResep/getResep/createResep/updateResep/deleteResep (localStorage 'untungporsi.resep.v1')
src/features/resep/validation.ts     # validateResepPayload — gerbang semua data masuk
src/features/resep/summary.ts        # summarizeResep, compareResepDetails
src/features/resep/mapping.ts        # resepToForm, formToPayload
src/features/share/ringkasan.ts      # buildRingkasan, getStatusMargin
src/features/resep/backup.ts         # exportResepBackup, importResepBackup
src/lib/format.ts                    # formatRupiah, formatPersen
```

Konvensi kode: bahasa Indonesia untuk domain type/pesan error, TypeScript strict, komponen shadcn/ui + Tailwind 4, mobile-first satu kolom.

## 6. Fondasi (P0 — wajib selesai duluan, prasyarat semua fitur)

### FA1. Pengaturan AI (`/pengaturan-ai`)

- Form: API key (input masked, toggle lihat), pilihan model text & model vision, tombol **Tes koneksi**, tombol **Hapus key**.
- Simpan di localStorage key `untungporsi.ai.v1`: `{ provider: 'gemini', apiKey, textModel, visionModel }`.
- Teks jujur di halaman: "Kunci API milikmu sendiri. Dipakai sekali per permintaan, tidak disimpan di server kami, tidak dibagikan." + link cara mendapat key Gemini (AI Studio) dengan langkah bahasa manusia.
- Tes koneksi: panggilan kecil (mis. "ping" 1 token) → tampilkan sukses/gagal + alasan spesifik ("Kunci ditolak Gemini", "Kuota habis", "Jaringan bermasalah").

### FA2. Proxy AI (`src/routes/api/ai.ts`)

- API route Nitro/TanStack Start. Terima payload chat completions + API key via header (mis. `x-user-api-key`), forward ke Gemini via adapter TanStack AI, kembalikan respons.
- Stateless: tidak menyimpan key, tidak log isi pesan/foto. Log minimal (status + durasi) tanpa payload.
- Validasi: key wajib ada; payload maks wajar (tolak body > ~5MB); timeout upstream ~60 detik → error terstruktur `{ error: { code, message } }`.
- Teruskan error provider apa adanya (status 401/429/dll) supaya client bisa menerjemahkan ke pesan manusia.

### FA3. Client AI (`src/features/ai/`)

- `config.ts` — baca/tulis/hapus pengaturan AI, `isAiActive()`.
- `client.ts` — wrapper fetch ke `/api/ai`, timeout, terjemah error → pesan Indonesia manusia.
- `parse.ts` — ekstraksi JSON aman dari output model (tahan markdown fence, teks nyasar) + validasi runtime skema per fitur sebelum dipakai UI.
- `rate-limit.ts` — penghitung call per jam di localStorage (D8).
- `types.ts` — tipe usulan (UsulanBahan, dll) yang dipakai lintas fitur.

### FA4. Komponen gate & review bersama

- `<AiGate>` — jika AI nonaktif: render CTA "Aktifkan AI" (bukan error, bukan disabled button membingungkan). Jika aktif: render children.
- `<UsulanBahan>` — UI review daftar usulan bahan: checkbox per baris, semua field bisa diedit inline (nama, dipakai, satuan, harga beli, jumlah beli), pemetaan satuan ketat ke `g/kg/ml/l/pcs` — satuan tak dikenal DITOLAK eksplisit dengan pesan, tidak diam-diam jadi pcs. Dipakai ulang oleh F7, F10, F11, F16.
- Pola status: "Memproses…", "Selesai — periksa dulu ya", "Gagal: <alasan>. Coba lagi atau isi manual."

### AC Fondasi

- Tanpa key → seluruh app normal, setiap entry point AI menampilkan CTA ke `/pengaturan-ai`.
- Dengan key valid → Tes koneksi hijau; key salah → pesan spesifik; tombol hapus key → AI mati lagi seketika.
- Server proxy tidak menyimpan key/payload (verifikasi kode: tidak ada write ke disk/db/log payload).
- Rate limit: call ke-31 dalam sejam → ditolak di client dengan pesan manusia, request tidak sampai ke server.

## 7. Fitur P1 (kerjakan setelah fondasi, urut)

### F7 — Scan foto struk → bahan otomatis

- Entry point: tombol "📷 Scan struk" di form bahan kalkulator.
- Alur: pilih foto (kamera/upload) → kompresi client-side (maks ~1.5MB, sekali pakai per D7) → kirim ke model vision via proxy dengan prompt JSON → parse → `<UsulanBahan>` → user centang/edit → "Tambahkan ke bahan" → baris `IngredientInput` terisi.
- Output model per item: `{ nama, harga, jumlah?, satuanTebak? }`. Model diminta menebak `jumlahBeli` + satuan hanya jika terlihat di struk (mis. "1 kg"); jika tidak ada, biarkan kosong agar user isi.
- Disclaimer tetap tampil di UI review: "Cek ulang harga sebelum dipakai — AI bisa salah baca."
- Edge: struk buram/tidak kebaca → pesan jelas + tawarkan coba lagi atau isi manual; item duplikat → gabungkan dengan konfirmasi; harga 0/tidak masuk akal → tandai kuning, jangan blokir.
- **AC:** struk 5 item → ≥4 terekstrak dengan harga benar; item tidak dicentang tidak masuk form; tanpa key → CTA; foto tidak tersimpan di mana pun setelah sesi.

### F10 — Agent sulap resep

- Entry point: tombol "✨ Bikinin resep" di kalkulator (dan empty state daftar resep).
- Alur: user ketik nama resep + jumlah porsi (form mini) → model text mengusulkan draft: daftar bahan `{ nama, dipakai, satuanDipakai, hargaBeli, jumlahBeli, satuanBeli }` (harga estimasi pasar Indonesia) + **biaya lain wajib diusulkan** (tenaga kerja, gas/listrik, kemasan — pelajaran utama produk ini) → `<UsulanBahan>` + review biaya lain → masuk form.
- Label jelas di setiap angka: "Estimasi — ganti dengan harga belanja kamu yang sebenarnya."
- Satuan output model dibatasi `g/kg/ml/l/pcs`; prompt meminta konversi wajar (bahan kering → g/kg, cair → ml/l, satuan → pcs).
- **AC:** "croissant 10 pcs" → draft ≥6 bahan + ≥3 biaya lain termasuk tenaga kerja; semua angka editable sebelum masuk; hitung HPP setelah masuk = hasil `hitung.ts` (bukan angka dari model).

### F17 — Asisten chat dengan konteks resep (true agent)

- Route `/asisten` + panel chat mobile-first (bubble, input sticky bawah).
- Model diberi **tools** (TanStack AI `toolDefinition()`); tool dieksekusi mengikuti pola SDK (load skill `tool-calling`, jangan reka-reka).
- **Katalog tools (v1):**
  - READ (bebas dipanggil): `daftar_resep` (list + ringkasan HPP/untung/margin via `summarizeResep`), `detail_resep(id)`, `hitung_kalkulator(form)` (bungkus `calculate()`), `bandingkan_resep(a,b)`, `ringkasan_share(data)`, `cari_resep(query)` (filter nama lokal).
  - WRITE (wajib konfirmasi user di UI sebelum eksekusi): `simpan_resep(payload)` (via `validateResepPayload` → `createResep`), `ubah_resep(id, payload)` (tampilkan diff lama vs baru), `muat_resep_ke_form(id)`.
  - **DILARANG** diberikan ke model: `hapus_resep`, import/export backup otomatis.
- Tool dijalankan di sisi client (data ada di localStorage) sesuai dukungan SDK untuk client-side tool execution; jika versi SDK tidak mendukung, fallback: server mengirim tool-call ke client via stream dan client mengeksekusi — keputusan teknis mengikuti skill `@tanstack/ai`, bukan ingatan.
- System prompt (Indonesia, persona "konsultan UMKM jujur, bahasa manusia, tidak mengarang angka"): wajib menyatakan semua angka dari tool, bukan dari pengetahuan model; jika data tidak ada, bilang tidak ada.
- Batas: maks 5 iterasi tool loop per giliran (D8); riwayat chat sesi ini saja (boleh hilang saat reload — tidak perlu persistence di v1).
- **AC:** tanya "resep mana yang paling untung?" → jawaban memuat nama + angka yang SAMA dengan hasil `hitung.ts` untuk resep tersimpan; tool write selalu minta konfirmasi; pertanyaan di luar domain → dijawab singkat + diarahkan; tanpa resep tersimpan → agent jujur bilang kosong.

### F13 — Konsultan untung

- Entry point: kartu reveal hasil (terutama status kuning/merah) → tombol "💬 Tanya konsultan AI".
- Input ke model: breakdown hasil hitung LOKAL (HPP, kontribusi biaya per bahan sorted desc, biaya lain, harga jual, margin, saran harga) — model TIDAK diberi tugas menghitung, hanya menarasikan & menyarankan.
- Output: 1 paragraf diagnosis bahasa manusia ("Yang bikin untungmu tipis bukan bahan, tapi tenaga kerja Rp8.000/porsi…") + maks 3 saran konkret & actionable.
- **AC:** tidak ada satu pun angka di output yang tidak ada di input lokal (verifikasi manual pada 3 kasus: margin merah, kuning, hijau); narasi menyebut kontributor biaya terbesar dengan benar.

## 8. Fitur P2 (setelah P1 stabil)

### F19 — Generator teks share

- Di kartu share (F6 existing): tombol "Bikin caption" → 2–3 varian teks dari data `buildRingkasan()` (varian: santai-WA, cerita-Threads, to-the-point) → tombol salin per varian.
- **AC:** varian memuat angka yang benar (dari ringkasan lokal); salin bekerja di mobile.

### F14 — What-if simulator

- Di hasil kalkulator / konsultan: chip pertanyaan ("Jual Rp25.000?", "Porsi jadi 15?", "Butter ganti yang lebih murah?") + input bebas.
- Alur: parse intent perubahan (model) → terapkan ke salinan form → **hitung ulang lokal** → tampilkan perbandingan sebelum/sesudah (Δ untung, Δ margin) → tombol "Pakai perubahan ini" untuk apply ke form.
- **AC:** angka sebelum/sesudah = hasil `calculate()`; apply tidak merusak form asal sebelum dikonfirmasi.

### F15 — Analisis portofolio resep

- Entry point dari `/resep`: tombol "📊 Analisis semua resep".
- Data lokal: semua `ResepListItem` → model menarasikan: mana paling/margin terkecil, pola umum (mis. "3 dari 5 resep marginnya &lt;10%"), 3 aksi prioritas.
- **AC:** nama & angka cocok dengan daftar resep; resep kosong → fitur disembunyikan.

### F16 — Pemantau harga bahan

- Entry point: scan struk baru (pipeline F7) → mode "Bandingkan dengan resep saya".
- Alur: ekstrak item struk (F7) → fuzzy-match nama item vs bahan di resep tersimpan (model mengusulkan pasangan + skor, kandidat ambigu wajib dipilih manual user) → tampilkan diff per bahan: "Butter premium Rp120.000 → Rp138.000 (+15%)" + dampak HPP per resep yang memakai bahan itu (**dihitung lokal**) → tombol "Perbarui harga" per item → konfirmasi → `updateResep`.
- **AC:** match salah bisa dikoreksi manual; update hanya setelah konfirmasi; HPP dampak = hitungan lokal; tidak ada perubahan data bila user batal.

## 9. Fitur P3 (backlog, jangan dikerjakan di v1 kecuali diminta)

- **F11 — Scan catatan tulisan tangan / screenshot WA** → pipeline sama F7 dengan prompt berbeda.
- **F21 — Deteksi input mencurigakan**: saat user input harga jauh dari kewajaran (heuristik lokal dulu, model opsional) → peringatan halus non-blocking.
- **F18 — Panduan pemula interaktif**: chat preset edukasi ("apa itu HPP?") tanpa akses tools tulis.
- **F20 — Materi promosi menu**: dari resep + harga jual → teks promo story WA/IG.
- **F12 — Dikte suara → resep**: Web Speech API / model audio; riset dulu dukungan browser mobile.
- **F22 — Pengingat resep basi**: butuh penjadwalan + Postgres; tunggu migrasi DB.

## 10. UX / UI (berlaku untuk semua fitur AI)

- Mobile-first 390×844, satu kolom, tombol besar — konsisten PRD induk §8.
- Setiap fitur AI punya badge kecil "AI" + sekali penjelasan apa yang AI lakukan ("AI membaca strukmu, kamu yang memutuskan").
- Loading state nyata ("Membaca struk…"), jangan spinner tanpa teks; gagal → pesan manusia + tombol coba lagi + jalur manual.
- Hasil AI selalu bisa diedit sebelum dipakai; tidak ada auto-apply.
- Warna/branding ikut roti-hangat (krem/coklat); komponen pakai shadcn/ui yang sudah ada di project.
- Bahasa: Indonesia manusia, hindari jargon ("token", "prompt" tidak boleh muncul di UI user).
- Aksesibilitas: jangan mengandalkan warna saja; kontras cukup; label jelas.

## 11. Keamanan & privasi

- API key: hanya di localStorage pengguna + header per-request ke proxy kita; tidak pernah di-log, tidak di-DB, tidak di-analytics.
- Proxy `/api/ai` tidak boleh menerima/meneruskan data selain: header key, messages (text + image base64), parameter model. Body maks ~5MB.
- Foto: sekali pakai (D7). Tidak ada endpoint upload file di server.
- Prompt injection dari isi struk/catatan: output model HANYA diterima lewat `parse.ts` + validasi skema ketat; teks bebas dari model tidak pernah dieksekusi/di-render sebagai HTML.
- Tool write agent: selalu lewat `validateResepPayload` yang sudah ada — tidak ada jalur bypass.
- Rate limit client (D8) + body-limit server; tanpa auth owner (F9 PRD induk belum ada) endpoint proxy tetap "terbuka" — mitigasi: proxy tidak punya nilai tanpa key pengguna, tidak menyimpan apa pun, dan body dibatasi.

## 12. Testing

- Unit: `parse.ts` (JSON rusak, fence markdown, field hilang), pemetaan satuan (tolak satuan tak dikenal), rate-limit, prompt→payload F7/F10 dengan fixture output model (rekaman JSON, bukan call live).
- Unit tools agent: setiap tool read mengembalikan bentuk yang benar dari fixture localStorage; tool write menolak payload invalid.
- Integrasi ringan: proxy dengan mock upstream (env `AI_MOCK=1` → respons fixture) sehingga dev/test tidak butuh key asli.
- Smoke manual per fitur di viewport 390×844, dua kondisi: AI aktif & AI off (off = semua CTA, tidak ada error).
- Tidak ada snapshot test angka dari output model (non-deterministic) — yang dites adalah parsing & pipeline-nya.

## 13. Roadmap eksekusi & definisi selesai

```
Tahap 0  Fondasi FA1–FA4                       → app bisa "Aktifkan AI" + tes koneksi
Tahap 1  F7 scan struk                         → input manual berkurang drastis
Tahap 2  F10 sulap resep                       → resep pertama < 2 menit
Tahap 3  F13 konsultan + F19 share             → reveal "berbicara", share menarik
Tahap 4  F17 asisten chat (agent + tools)       → diferensiasi utama
Tahap 5  F14 what-if + F15 portofolio          → insight lanjut
Tahap 6  F16 pemantau harga                    → retensi jangka panjang
```

Setiap tahap selesai bila: AC fitur terpenuhi, `npm run lint` & `npm run check` bersih, smoke test AI-off lolos, perubahan di-commit di branch `feat/ai-agent-gemini` dengan pesan commit jelas.

**Dependensi antar tahap:** Tahap 0 memblokir semua; F16 butuh F7; F17 butuh fondasi tools (bisa mulai setelah Tahap 2); lainnya independen.

## 14. Metrik sukses (selaras PRD induk §12)

- ≥50% sesi dengan AI aktif memakai F7 atau F10 setidaknya sekali.
- Waktu membuat resep pertama dengan F10 < 2 menit (ukur manual pada tester).
- 0 laporan "AI mengubah data saya tanpa izin" (semua write terkonfirmasi).
- 0 kebocoran API key (audit kode: tidak ada key di log/DB/analytics).
- Tester beta (Threads) menyebut fitur AI sebagai alasan mencoba/menetap.

## 15. Keputusan terbuka (tanya pemilik bila blocker)

1. Nama menu AI di nav: "Asisten" vs "AI" vs "Konsultan"? (default sementara: "Asisten")
2. Apakah `/pengaturan-ai` perlu panduan video/gambar cara mendapat key Gemini? (default: teks + link)
3. F16: jika satu item struk cocok ke banyak resep, update semua sekaligus atau per resep? (default: tawarkan keduanya, default per resep)
4. Batas rate-limit final (default 30 call/jam — cukup longgar untuk BYOK).

## Lampiran A — Contoh kontrak payload (parse.ts)

**F7 (vision → usulan bahan):**

```json
{
  "items": [
    { "nama": "Butter Wijsman 1kg", "harga": 165000, "jumlah": 1, "satuanTebak": "pcs" },
    { "nama": "Terigu Cakra 1kg", "harga": 13000, "jumlah": 2, "satuanTebak": "pcs" }
  ],
  "catatan": "2 baris tidak terbaca"
}
```

**F10 (text → draft resep):**

```json
{
  "nama": "Croissant Mentega",
  "jumlahPorsi": 10,
  "bahan": [
    { "nama": "Butter premium", "dipakai": 500, "satuanDipakai": "g", "hargaBeli": 120000, "jumlahBeli": 1000, "satuanBeli": "g" }
  ],
  "biayaLain": [
    { "nama": "Tenaga kerja", "nominalPerPorsi": 8000 },
    { "nama": "Gas/listrik", "nominalPerPorsi": 2050 },
    { "nama": "Kemasan", "nominalPerPorsi": 2000 }
  ]
}
```

Aturan parse: angka harus number (bukan string); satuan harus ∈ {g, kg, ml, l, pcs} — item dengan satuan lain dibuang dari usulan dan dicatat di `catatan` untuk ditampilkan ke user; field hilang → item tetap ditampilkan dengan field kosong agar user isi manual.

## Lampiran B — Prinsip prompt (semua fitur)

- Bahasa Indonesia, persona: asisten jujur untuk UMKM, tidak mengarang angka, tidak melebih-lebihkan.
- Wajib minta output JSON murni sesuai skema (tanpa markdown) untuk fitur ekstraksi; gunakan structured output SDK bila tersedia.
- Sertakan batasan eksplisit: "Jika tidak terbaca/tidak yakin, kosongkan field — JANGAN menebak angka."
- Untuk chat agent: system prompt memuat persona + aturan tool (kapan pakai tool apa, wajib konfirmasi untuk write) + larangan menghitung manual.

