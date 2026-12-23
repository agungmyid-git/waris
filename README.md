# Kalkulator Waris Islam (Faraid)

Kalkulator pembagian harta warisan menurut hukum Islam. Situs statis tanpa server dan tanpa dependensi.

Live: https://waris.agung.my.id

## Fitur

- Ahli waris: suami/istri (hingga 4), anak, cucu dari anak laki-laki, ayah, ibu, kakek, nenek, saudara kandung/seayah/seibu, keponakan, paman, dan sepupu.
- Hijab (penghalangan), 'ashabah bin nafsih / bil ghair / ma'al ghair.
- Kasus khusus: 'aul, radd, gharrawain ('umariyyatain), musytarakah, takmilah 1/6.
- Harta bersama (gono-gini), biaya jenazah, utang, dan wasiat maksimal 1/3.
- Pecahan dihitung eksak (BigInt), lengkap dengan asal masalah dan saham.
- Keterangan dan dalil untuk tiap ahli waris, tautan yang bisa dibagikan, dan cetak.

## Pendapat yang dipakai

- Fiqh faraid jumhur (QS. An-Nisa: 11, 12, 176).
- Kakek menghijab saudara (Abu Bakar ra., mazhab Hanafi).
- Musytarakah mengikuti ijtihad Umar ra. (Syafi'i, Maliki).
- Radd tidak diberikan kepada suami/istri kecuali tidak ada ahli waris lain.

Belum mencakup ahli waris pengganti (KHI Pasal 185), dzawil arham, anak dalam kandungan, mafqud, dan khuntsa.
Hasil bersifat perkiraan; penetapan yang mengikat dikeluarkan oleh Pengadilan Agama.

## Pengembangan

```bash
npm test          # uji mesin hitung (Node 18+)
npm run dev       # server lokal di http://localhost:8765
```

Struktur:

- `public/assets/faraid.js`: mesin hitung (ES module, bisa dipakai di browser dan Node)
- `public/assets/app.js`: antarmuka
- `public/assets/style.css`: gaya, mengikuti desain pajak.agung.my.id (font Plus Jakarta Sans, `public/fonts/`)
- `test/faraid.test.mjs`: tes kasus faraid
- PWA: `public/manifest.webmanifest`, `public/sw.js` (naikkan `VERSION` tiap rilis), ikon di `public/icons/` (dibuat oleh `python tools/icons.py`)

## Deploy

Di-deploy sebagai Cloudflare Worker (static assets) dengan custom domain `waris.agung.my.id`:

```bash
npx wrangler deploy
```
