# SCRIPT — Naskah Narasi ElevenLabs v3 dengan Emosi & Ekspresi Manusia

Dokumen ini berisi naskah suara (*voiceover*) Bahasa Indonesia dengan **ElevenLabs v3 Audio Tags** (`[excited]`, `[warmly]`, `[happy]`, `[light chuckle]`, `[curious]`, dll.) untuk video tutorial **UntungPorsi** (target total **60 detik**, selaras dengan 8 adegan di `index.html`).

---

## Saran Pengaturan ElevenLabs (Penting)

> **WAJIB pilih model `Eleven v3` (`eleven_v3`)** di ElevenLabs!
> Model lama (`Eleven Multilingual v2`, `Eleven Flash v2.5`, `Eleven Turbo v2.5`) **tidak mendukung Audio Tags** dan akan membacakan teks di dalam kurung siku `[...]` secara harfiah sebagai kata.

- **Model:** `Eleven v3` (`eleven_v3`)
- **Karakter Suara:** Ramah, hangat, antusias, dan terdengar seperti *host* / teman ngobrol UMKM kuliner.
- **Mode Stability:**
  - **`Natural`** (disarankan): seimbang, intonasi manusiawi tanpa terdengar berlebihan.
  - **`Creative`**: jika ingin ekspresi emosi (`[excited]`, `[light chuckle]`, `[sigh]`) lebih terasa dramatis/enerjik. *(Jika suara terasa terlalu berakting atau jeda tidak stabil, kurangi jumlah tag atau pindahkan slider ke `Natural` / `Robust`.)*
- **Tips Pengucapan:**
  - `HPP` sudah ditulis `ha pe pe` di naskah supaya pelafalan Indonesianya selalu akurat.
  - `AI` sudah ditulis `Ei-Ai` di naskah agar ElevenLabs v3 membacanya gaya Inggris (*ey-ai*), bukan `"a i"`. Jika pada voice tertentu bunyinya masih kurang pas, coba ganti dengan `Ey-Ai` atau `Ei Ai`.

### Daftar Audio Tags yang Dipakai & Alternatifnya

| Tag di Naskah | Fungsi / Nuansa | Alternatif yang Bisa Dicoba |
| --- | --- | --- |
| `[curious]` | Penasaran, memancing rasa ingin tahu di awal kalimat | `[intrigued]`, `[questioning]` |
| `[sigh]` | Helaan napas ringan saat menyebut masalah jualan | `[exhales]`, `[tired]` |
| `[excited]` | Semangat tinggi & enerjik saat memperkenalkan solusi/fitur | `[hype]`, `[enthusiastic]` |
| `[warmly]` | Hangat, ramah, dan meyakinkan (tidak menggurui) | `[calm]`, `[gentle]` |
| `[calm]` | Tenang & menenangkan terkait keamanan API key | `[reassuring]`, `[softly]` |
| `[playfully]` | Ceria & ringan seperti ngobrol santai | `[mischievously]`, `[cheerfully]` |
| `[light chuckle]` | Tawa kecil natural sebelum masuk ke solusi seru | `[laughs]`, `[chuckles]` |
| `[confident]` | Tegas & meyakinkan saat membahas hitungan lokal akurat | `[firmly]`, `[assured]` |
| `[happy]` | Senang & puas melihat hasil hitungan untung | `[joyful]`, `[smiling]` |
| `[thoughtful]` | Mengajak berpikir sejenak soal efisiensi biaya | `[reflective]`, `[seriously]` |
| `[cheerfully]` | Cerah dan bersahabat untuk menyapa di fitur Asisten | `[happy]`, `[brightly]` |

---

## Versi 1 — Full Script (Siap Copy-Paste ke ElevenLabs v3)

Salin seluruh isi blok di bawah ini langsung ke **ElevenLabs v3** untuk menghasilkan satu file utuh `assets/voiceover.mp3`:

```text
[curious] Jualan ramai... tapi bingung untungnya ke mana? [sigh] [excited] Kenalan sama UntungPorsi — kalkulator ha pe pe cerdas untuk usaha kuliner kamu!

[warmly] Langkah pertama, buka Pengaturan Ei-Ai dan masukkan kunci Google Gemini milikmu sendiri. [calm] Tenang, kuncinya tersimpan aman di browser kamu — tinggal klik Tes Koneksi.

[playfully] Malas input bahan satu per satu? [light chuckle] [excited] Pakai aja fitur Bikinin Resep! Cukup tulis nama menu dan jumlah porsi, Ei-Ai langsung menyusun daftar bahan dan estimasi biaya lain.

[confident] Begitu masuk kalkulator, semua angka dihitung lokal tanpa dikarang Ei-Ai. [happy] Kamu langsung tahu modal per porsi, untung bersih, dan saran harga jual yang pas.

[curious] Habis belanja bahan di pasar atau supermarket? [excited] Cukup unggah foto struk di fitur Scan Struk! Ei-Ai otomatis membaca nama bahan, satuan, dan harganya — tinggal centang yang mau dimasukkan.

[thoughtful] Butuh masukan biar jualan makin cuan? [warmly] Klik Tanya Konsultan Ei-Ai untuk melihat bahan mana yang paling menyedot biaya, lengkap dengan tiga langkah perbaikan konkret.

[cheerfully] Di menu Asisten, kamu bisa tanya performa semua resep tersimpan kapan saja. [confident] Mau ubah harga jual? Ei-Ai selalu menampilkan kartu konfirmasi dulu... sebelum menyimpan perubahan.

[warmly] Semua hitungan rapi, transparan, dan sepenuhnya di tanganmu. [excited] Yuk, mulai hitung resepmu sekarang dengan UntungPorsi!
```

---

## Versi 2 — Per-Adegan (Untuk Generate & Timing Presisi)

Jika ingin men-generate audio per bagian agar jeda antarslide lebih mudah diatur, simpan masing-masing hasilnya sebagai `assets/vo-01.mp3` sampai `assets/vo-08.mp3`.

### Adegan 1 (`0s – 6s` | Hook & Masalah)
```text
[curious] Jualan ramai... tapi bingung untungnya ke mana? [sigh] [excited] Kenalan sama UntungPorsi — kalkulator ha pe pe cerdas untuk usaha kuliner kamu!
```

### Adegan 2 (`6s – 13s` | Pengaturan AI)
```text
[warmly] Langkah pertama, buka Pengaturan Ei-Ai dan masukkan kunci Google Gemini milikmu sendiri. [calm] Tenang, kuncinya tersimpan aman di browser kamu — tinggal klik Tes Koneksi.
```

### Adegan 3 (`13s – 22s` | Bikinin Resep)
```text
[playfully] Malas input bahan satu per satu? [light chuckle] [excited] Pakai aja fitur Bikinin Resep! Cukup tulis nama menu dan jumlah porsi, Ei-Ai langsung menyusun daftar bahan dan estimasi biaya lain.
```

### Adegan 4 (`22s – 30s` | Hitung HPP Lokal)
```text
[confident] Begitu masuk kalkulator, semua angka dihitung lokal tanpa dikarang Ei-Ai. [happy] Kamu langsung tahu modal per porsi, untung bersih, dan saran harga jual yang pas.
```

### Adegan 5 (`30s – 38s` | Scan Foto Struk)
```text
[curious] Habis belanja bahan di pasar atau supermarket? [excited] Cukup unggah foto struk di fitur Scan Struk! Ei-Ai otomatis membaca nama bahan, satuan, dan harganya — tinggal centang yang mau dimasukkan.
```

### Adegan 6 (`38s – 45s` | Konsultan Untung AI)
```text
[thoughtful] Butuh masukan biar jualan makin cuan? [warmly] Klik Tanya Konsultan Ei-Ai untuk melihat bahan mana yang paling menyedot biaya, lengkap dengan tiga langkah perbaikan konkret.
```

### Adegan 7 (`45s – 54s` | Asisten Chat & Izin Perubahan)
```text
[cheerfully] Di menu Asisten, kamu bisa tanya performa semua resep tersimpan kapan saja. [confident] Mau ubah harga jual? Ei-Ai selalu menampilkan kartu konfirmasi dulu... sebelum menyimpan perubahan.
```

### Adegan 8 (`54s – 60s` | Penutup / CTA)
```text
[warmly] Semua hitungan rapi, transparan, dan sepenuhnya di tanganmu. [excited] Yuk, mulai hitung resepmu sekarang dengan UntungPorsi!
```

---

## Cara Memasang Audio ElevenLabs ke Video HyperFrames

### Opsi A — Pakai 1 File Utuh (`assets/voiceover.mp3`)
1. Simpan file MP3 dari ElevenLabs ke:
   `media/assets/voiceover.mp3`
2. Cek durasi & momen jeda audio (opsional):
   ```bash
   cd media
   npx hyperframes audio assets/voiceover.mp3 --only moments
   ```
3. Transkripsi kata agar timing subtitle & adegan bisa disesuaikan jika durasi narasi agak bergeser:
   ```bash
   npx hyperframes transcribe assets/voiceover.mp3 --language id
   ```
4. Buka `media/index.html`, lalu hapus tanda komentar (`<!-- ... -->`) pada tag audio utuh di dekat bagian bawah `#root`:
   ```html
   <audio
     id="voiceover"
     src="./assets/voiceover.mp3"
     data-start="0"
     data-volume="1"
     data-track-index="4"
   ></audio>
   ```
   *(Jika total durasi `voiceover.mp3` sedikit lebih panjang dari `60` detik, naikkan `data-duration` pada `#root` dan `scene-08` serta `timeline` CTA agar akhir suara tidak terpotong.)*

### Opsi B — Pakai Audio Per-Adegan (`vo-01.mp3` s.d. `vo-08.mp3`)
1. Simpan 8 file ke `media/assets/vo-01.mp3` ... `vo-08.mp3`.
2. Aktifkan blok komentar `<!-- Opsi B: Audio ElevenLabs per adegan -->` di `media/index.html` dan biarkan `<audio>` masing-masing memulai pada `data-start` adegan terkait (`0.2`, `6.2`, `13.2`, `22.2`, `30.2`, `38.2`, `45.2`, `54.2`).

### Tambah Musik Latar (Opsional)
Taruh file BGM MP3 ke `media/assets/bgm.mp3`, lalu aktifkan tag `<audio id="bgm" ... data-volume="0.14" data-fade-in="1.0" data-fade-out="2.0" loop></audio>` supaya volume musik tetap halus (~`-17 dB`) di bawah narasi ElevenLabs.

### Preview & Render Akhir
```bash
cd media
npx hyperframes check
npx hyperframes preview
npx hyperframes render --output renders/untungporsi-tutorial.mp4
```
