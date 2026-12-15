# Kasir-kafe · KopiKita

Kasir kafe berbahasa Indonesia untuk desktop dan ponsel. Ganti nama kafe dan pajak lewat **Pengaturan → Edit profil**. Lima tema pastel tersedia di **Pengaturan → Tema aplikasi**.

## Menjalankan

Gunakan Node.js 24 LTS dan npm.

```sh
npm ci
npm run build
npm start
```

Buka http://localhost:3000. Setelah mengubah tampilan, jalankan ulang build. Untuk tes dengan server aktif, jalankan `npm test` di terminal lain. Atur variabel CHROME bila lokasi Chromium berbeda dari /usr/bin/chromium.

## Login Google

1. Buka [Google Auth Platform](https://console.cloud.google.com/auth/clients) di proyek Google Cloud. Lengkapi Branding dan Audience. Jika masih dalam mode pengujian, tambahkan akun penguji.
2. Buat OAuth Client bertipe **Web application**. Tambahkan `http://localhost:3000` dan origin HTTPS tempat aplikasi dihosting ke **Authorized JavaScript origins** tanpa path atau garis miring terakhir.
3. Buat berkas `.env` di samping server.mjs berisi `GOOGLE_CLIENT_ID=ID_ANDA.apps.googleusercontent.com`. Gunakan ID lengkap dari Google. Client secret tidak diperlukan. Jalankan ulang npm start.
4. Klik **Kasir Demo** atau **Pengaturan → Masuk dengan Google**. Server memverifikasi token Google. Sesi berakhir setelah 12 jam atau ketika server dimulai ulang.

Mode demo menyimpan data di localStorage per peramban. Semua pemakai profil peramban yang sama dapat melihat data demo. Setiap akun Google memiliki data tersendiri di SQLite, tanpa migrasi dari demo. Jika dua perangkat mengubah data bersamaan, muat ulang perangkat yang ditolak lalu ulangi perubahan.

## Pemakaian

- Klik produk untuk menambah pesanan. Gunakan hati untuk menyimpan favorit. Edit harga, foto dari galeri, dan stok melalui **Menu**. Mengedit produk juga memperbarui pesanan yang belum dibayar.
- Tentukan jenis pesanan, catatan dan diskon. Pajak dihitung setelah diskon. Untuk tunai, masukkan nominal atau pilih uang pas. QRIS dan debit dicatat manual setelah verifikasi pada perangkat pembayaran terpisah. Aplikasi tidak memproses dana.
- Pembayaran mengurangi stok. Buka **Riwayat** untuk mencetak struk kembali. **Laporan** menampilkan total termasuk pajak dan jumlah produk terjual. Filter tanggal menggunakan waktu perangkat. Ekspor CSV tersedia di kedua halaman.

## Hosting

Gunakan server Node dengan HTTPS, NODE_ENV=production, PORT sesuai host, dan DB_PATH di volume persisten (default kasir.sqlite). Cadangkan SQLite secara berkala. GitHub Pages tidak menjalankan backend ini. Versi ini cocok untuk satu usaha kecil per akun. Data akun disimpan sebagai satu dokumen dengan batas permintaan 10 MB. Untuk transaksi berjumlah besar, pisahkan transaksi ke tabel tersendiri sebelum mencapai batas tersebut. Belum ada peran staf atau audit transaksi.

## Foto demo

Foto bersumber dari [Unsplash](https://unsplash.com/license). Nomor mengacu ke public/menu.

- [1](https://images.unsplash.com/photo-1517701604599-bb29b565090c)

- [2](https://images.unsplash.com/photo-1541167760496-1628856ab772)

- [3](https://images.unsplash.com/photo-1515823064-d6e0c04616a7)

- [4](https://images.unsplash.com/photo-1555507036-ab1f4038808a)

- [5](https://images.unsplash.com/photo-1461023058943-07fcbe16d735)

- [6](https://images.unsplash.com/photo-1565958011703-44f9829ba187)

- [8](https://images.unsplash.com/photo-1556679343-c7306c1976bc)

- [9](https://images.unsplash.com/photo-1528735602780-2552fd46c7af)

- [10](https://images.unsplash.com/photo-1578985545062-69928b1d9587)

- [11](https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd)

- [13](https://images.unsplash.com/photo-1551024601-bec78aea704b)

- [14](https://images.unsplash.com/photo-1568901346375-23c9450c58cd)

- [15](https://images.unsplash.com/photo-1572490122747-3968b75cc699)

- [18](https://images.unsplash.com/photo-1512568400610-62da28bc8a13)
