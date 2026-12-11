# Gowesementara

Alat bantu gowes dari file GPX/KML atau link rute Google Maps:

- simulasi waktu tempuh per kelompok pesepeda,
- video flyover 3D,
- stiker aktivitas.

## Menjalankan

Butuh Node 18 atau lebih baru.

```bash
npm install
```

```bash
npm run dev
```

Buka http://localhost:3000.

## Tes

```bash
npm test
```

## Struktur

| File | Isi |
|---|---|
| `server.js` | Menyajikan halaman dan membuka link pendek |
| `resolve-link.js` | Membuka link pendek Google Maps (hanya domain Google) |
| `public/index.html` | Peta, video, stiker |
| `public/sim-core.js`, `public/sim-ui.js` | Perhitungan simulasi dan tampilannya |
| `public/route-import.js` | Impor KML dan link Google Maps |
