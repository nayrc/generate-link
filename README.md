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

## Planner konten (`/planner`)

Kalender konten untuk tim media sosial. Datanya disimpan di Supabase.

1. Buat project di https://supabase.com (paket Free cukup).
2. Buka **SQL Editor**, jalankan isi `supabase/schema.sql`.
3. Di **Authentication**, matikan pendaftaran mandiri (*Allow new users to sign up*), lalu buat akun
   tiap anggota lewat **Users → Add user**.
4. Daftarkan e-mail yang sama (huruf kecil) di SQL Editor:
   `insert into public.members (email, name) values ('nama@contoh.com', 'Nama');`
5. Isi variabel `SUPABASE_URL` dan `SUPABASE_ANON_KEY` (kunci *anon* / *publishable*) di Vercel,
   lalu deploy ulang. Jangan pakai kunci `service_role`.

## Ubah rasio video (`/resize`)

Mengubah video ke 4:5, 3:4, 1:1, atau 9:16 (dipotong atau diberi latar blur). Diproses di browser
(Chrome/Edge), tidak diunggah ke server.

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
