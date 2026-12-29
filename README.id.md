# foziscribe-clips-render

Pembantu cloud untuk plugin Claude Code **foziscribe-Clips**. Video dirender di GitHub Actions dengan cara
dipotong menjadi rentang frame, lalu semua potongan dirender **bersamaan** di runner terpisah dan digabung.
Pewaktuan kata (Whisper) dan contact sheet juga berjalan di sini.

```
 push render/<slug>  ──►  plan ──┬─►  chunk 000 ─┐
 (atau Run workflow)             ├─►  chunk 001 ─┤
                                 ├─►  …  (sampai 20 sekaligus)
                                 └─►  chunk 019 ─┴─►  merge ──►  <slug>.mp4
                                                     (gabung, cek frame + audio, −14 LUFS)
```

## Workflow

| Workflow | Fungsi | Cara menjalankan |
|---|---|---|
| **Render** | Rencana, render chunk paralel (frame dan audio tiap rentang), gabung, cek, master ke −14 LUFS | push branch `render/<slug>`, atau Actions → Render → Run workflow |
| **Transcribe voice** | Pewaktuan kata Whisper untuk `engine/public/<slug>/voice.*`. Berguna kalau unduhan model diblokir di jaringan Anda (error DNS ke huggingface.co) | Actions → Transcribe voice |
| **Contact sheets** | Still untuk self-check, dibagi ke runner paralel, satu gambar sheet per runner | Actions → Contact sheets |
| **Check** | Typecheck dan cek skrip | otomatis saat push / PR |

### Render short dari folder kerja plugin

```bash
git clone https://github.com/<akun-anda>/foziscribe-clips-render && cd foziscribe-clips-render
node tools/send-short.mjs <slug>          # salin short + suara, push branch render/<slug>
gh run watch                              # pantau prosesnya
gh run download --name <slug>.mp4         # video jadi
```

Skrip mengambil dari `~/FoziScribe-Clips/.engine` (pakai `--engine <folder>` untuk lokasi lain) dan memakai login git
Anda sendiri. Repo ini tidak membaca atau menyimpan token apa pun.

### Seberapa paralel?

* Runner standar GitHub gratis dan tak terbatas untuk repositori publik.
* Akun Free menjalankan **20 job sekaligus** (Pro 40, Team 60). Naikkan `max-parallel` di
  `.github/workflows/render.yml` jika paket Anda mengizinkan; chunk berlebih akan antre.
* Short 50 detik (1500 frame) menjadi 20 chunk × 75 frame; tiap chunk juga merender audio rentangnya sendiri (lossless), lalu audio di-encode ke AAC sekali saat digabung.
* Penggabungan tanpa encode ulang, dan gagal jika jumlah frame salah, jadi chunk yang hilang tidak akan menghasilkan video pendek.

## Perlu diketahui

* **Repo publik = berkas publik.** Semua yang Anda push, termasuk file suara, bisa dibaca siapa saja. Untuk yang
  tidak ingin dibagikan, pakai repo privat (kuota menit gratis paket Anda berlaku, bukan tak terbatas).
* Remotion punya ketentuan lisensi sendiri untuk perusahaan: <https://www.remotion.dev/license>.

## Skill / plugin

Repo ini juga berisi plugin **foziscribe-Clips** (`.claude-plugin/`, `skills/`, `scripts/`, `data/`, `engine/`). Versi: lihat `.claude-plugin/plugin.json`.
