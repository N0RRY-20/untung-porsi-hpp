# Proyek Video HyperFrames — UntungPorsi

Folder ini berisi komposisi video **HyperFrames** untuk menjelaskan cara memakai aplikasi **UntungPorsi** dengan tangkapan layar UI asli aplikasi (`assets/screens/`), animasi GSAP deterministik (`index.html`), dan naskah narasi **ElevenLabs** (`SCRIPT.md`).

## Isi Folder
- `index.html` — Komposisi utama HyperFrames (`1920×1080`, `60 detik`, 8 adegan + subtitle + slot audio ElevenLabs siap pakai).
- `SCRIPT.md` — Naskah narasi Bahasa Indonesia siap salin ke ElevenLabs (versi utuh & per adegan) + panduan pasang audio.
- `STORYBOARD.md` — Rincian timeline, tujuan tiap adegan, aset, dan caption.
- `BRIEF.md` — Brief kreatif, palet warna asli UntungPorsi, dan pilar pesan.
- `assets/screens/` — 7 tangkapan layar UI live UntungPorsi (API key tetap tersamar `••••••••`).
- `assets/struk-demo.png` — Contoh foto struk belanja untuk adegan Scan Struk.
- `renders/` — Folder tujuan output `.mp4`.

## Cara Memakai
Semua perintah dijalankan dari dalam folder `media/`:

```bash
cd /home/norry/.local/share/opencode/worktree/00f6a2/ai-agent-feature-gemini/media
```

### 1. Preview Interaktif di Browser Editor
```bash
npx hyperframes preview
```
Kamu juga bisa langsung membuka folder `media/` di aplikasi desktop **HyperFrames Studio**.

### 2. Pasang Narasi ElevenLabs
1. Salin naskah dari `SCRIPT.md` ke ElevenLabs dan unduh hasil `.mp3`.
2. Simpan ke `media/assets/voiceover.mp3`.
3. Buka komentar tag `<audio id="voiceover" ...>` di bagian akhir `#root` pada `index.html`.
4. *(Opsional)* Jika ingin memakai musik latar, simpan ke `media/assets/bgm.mp3` dan buka komentar `<audio id="bgm" ...>`.

### 3. Validasi Sebelum Render
```bash
npx hyperframes lint
npx hyperframes check
npx hyperframes snapshot --at 3,9,17,26,34,41,49,57
```

### 4. Render Video MP4 Final
```bash
npx hyperframes render --output renders/untungporsi-tutorial.mp4
```

### Mengubah Rasio ke 9:16 (Reels / TikTok / Shorts)
Atribut `data-width="1920"` dan `data-height="1080"` pada `#root`, ukuran CSS `html, body`, serta layout grid adegan berada di `index.html`. Kamu dapat menduplikasi proyek atau meminta HyperFrames Studio / agen untuk menyesuaikan `data-width="1080"` dan `data-height="1920"` dengan menumpuk kolom teks di atas frame UI.
