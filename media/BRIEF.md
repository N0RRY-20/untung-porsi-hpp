# BRIEF — Video Tutorial UntungPorsi

## Ringkasan Proyek
- **Judul:** UntungPorsi — Cara Hitung HPP & Pakai Asisten AI untuk UMKM Kuliner
- **Tujuan:** Memandu pemilik usaha makanan & minuman (UMKM F&B) di Indonesia memahami alur lengkap aplikasi UntungPorsi dalam 60 detik: mulai dari menghubungkan kunci API Google Gemini secara aman hingga menghitung HPP lokal, membaca foto struk, konsultasi margin, dan meminta Asisten Chat dengan kontrol izin perubahan penuh di tangan pengguna.
- **Target Penonton:** Pemilik usaha kuliner rumahan, kedai kopi, toko kue, dan katering di Indonesia yang ingin menghitung modal per porsi dan menentukan harga jual tanpa spreadsheet rumit.
- **Format Utama:** 1920 × 1080 (16:9 Landscape, 30 fps) — dirancang dengan variabel CSS bersih agar mudah diadaptasi ke format vertikal 9:16 (1080 × 1920) oleh pengguna kapan saja.
- **Durasi:** 60 detik (8 adegan).
- **Audio:** Siap dipasangkan dengan narasi suara ElevenLabs Bahasa Indonesia (`assets/voiceover.mp3` atau per adegan `assets/vo-01.mp3` s.d. `assets/vo-08.mp3`) serta opsional musik latar lembut di bawah `-18 dB`.

## Pesan Utama (Core Value)
1. **Kunci pribadi, kendali penuh:** Kunci API Gemini hanya dipakai sekali per permintaan dan tersimpan di browser pengguna (`BYOK`), tidak disimpan atau dibagikan server.
2. **Angka tetap 100% lokal & deterministik:** AI membantu membuat draft resep awal dan membaca foto struk, sedangkan HPP, untung bersih, margin, dan saran harga selalu dihitung oleh mesin hitung lokal.
3. **Setiap perubahan butuh persetujuan:** Asisten Chat dapat membaca daftar resep dan menyiapkan perubahan, namun selalu menampilkan kartu konfirmasi (`Setujui & Jalankan` / `Tolak`) sebelum mengubah data tersimpan.

## Identitas Visual
Diambil langsung dari tema aplikasi (`src/styles.css`):
- **Latar belakang hangat:** `--sand: #f4e6d2`, `--bg-base: #f4e7d4`, `--foam: #fffaf2`
- **Teks utama & sekunder:** `--sea-ink: #493628`, `--sea-ink-soft: #796452`
- **Aksen terakota:** `--lagoon: #b76b3f`, `--lagoon-deep: #92502e`
- **Hijau margin sehat:** `--palm: #477451`
- **Tipografi:** `Fraunces` (judul & angka kunci) dan `Manrope` (UI, poin, dan subtitle).
- **Aset Visual:** Menggunakan 7 tangkapan layar asli UI live UntungPorsi (`assets/screens/01-landing.png` hingga `07-asisten-approval.png`) serta contoh struk belanja (`assets/struk-demo.png`), dengan kunci API pada UI tetap tersamar (`••••••••`).
