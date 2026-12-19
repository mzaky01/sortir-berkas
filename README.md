# Sortir Berkas

[![CI](https://github.com/mzaky01/sortir-berkas/actions/workflows/ci.yml/badge.svg)](https://github.com/mzaky01/sortir-berkas/actions/workflows/ci.yml)

Game web kecil tentang hari-hari anak magang di meja administrasi. Berkas datang terus dari baki, dan tugasmu memasukkan tiap berkas ke map yang benar sebelum jatuh ke map yang salah.

Idenya datang dari pengalaman magang di bagian administrasi: meja penuh surat, kuitansi, formulir, dan laporan yang harus rapi sebelum jam pulang.

Main langsung di HP atau laptop: https://mzaky01.github.io/sortir-berkas/

<p>
  <img src="docs/layar-judul.png" alt="Layar judul Sortir Berkas" width="260" />
  <img src="docs/main.png" alt="Berkas berstempel BATAL berjatuhan di hari Jumat" width="260" />
</p>

## Cara main

- Tarik berkas ke map yang warnanya sama dengan pojok berkas, atau lempar ke bawah biar cepat.
- Berkas yang dibiarkan jatuh akan masuk ke map yang ada di bawahnya, benar atau salah.
- Lima berkas benar berturut-turut menaikkan pengali skor, sampai x4.
- Tiga kali salah map, kamu dapat surat teguran dan permainan selesai.
- Satu hari tanpa salah menghapus satu teguran.
- Di laptop, tombol `1` sampai `5` mengirim berkas paling bawah ke map bernomor itu. `Esc` untuk istirahat.

| Hari   | Yang baru                                              |
| ------ | ------------------------------------------------------ |
| Senin  | Dua map: Surat dan Kuitansi                            |
| Selasa | Map Formulir                                           |
| Rabu   | Map Laporan                                            |
| Kamis  | Sebagian berkas datang tanpa warna, jadi baca judulnya |
| Jumat  | Berkas berstempel BATAL masuk ke penghancur kertas     |
| Lembur | Hari tambahan yang makin cepat                         |

## Teknologi

- TypeScript dan Vite, tanpa framework
- Canvas 2D untuk meja, berkas, dan map; HTML dan CSS untuk HUD dan layar menu
- Pointer Events dengan dukungan banyak jari sekaligus
- Efek suara dibuat dengan Web Audio, tanpa file suara
- Font: Plus Jakarta Sans, Caveat, dan Courier Prime (lisensi SIL OFL, lewat Fontsource)

Semua gambar di dalam game digambar langsung dengan kode, jadi tidak ada aset gambar yang perlu diunduh.

## Menjalankan

Butuh Node.js 20.19 atau lebih baru.

```bash
npm install
npm run dev      # server pengembangan
npm run check    # cek tipe, ESLint, Prettier, dan semua tes
npm run build    # hasil siap pasang di folder dist
```

## Struktur

```
src/
  game/
    config.ts     aturan tiap hari, warna map, judul berkas
    rules.ts      fungsi murni: jam kantor, posisi map, lemparan
    score.ts      skor, pengali beruntun, teguran, bonus harian
    spawner.ts    membuat berkas baru
    game.ts       siklus permainan dan masukan sentuhan
    audio.ts      efek suara
    render/       gambar meja, map, berkas, dan efek
  ui/             HUD dan layar menu
  main.ts         titik masuk
tests/            uji Vitest untuk aturan, skor, dan pembuatan berkas
```

## Lisensi

MIT
