# Aplikasi Pengelolaan Stok dan Penjualan Toko ATK

Website sederhana untuk mengelola stok barang, mencatat transaksi penjualan, dan melihat
laporan penjualan toko alat tulis kantor. Dibuat hanya dengan HTML, CSS, dan JavaScript
(tanpa server, tanpa framework), data disimpan di **localStorage** browser.

## Cara Menjalankan

1. Ekstrak folder ini.
2. Buka file **index.html** dengan double click (boleh juga klik kanan > Open with > browser).
3. Login memakai akun di bawah.

Semua fungsi utama berjalan tanpa koneksi internet. Satu-satunya fitur yang memakai internet
adalah library jsPDF (CDN) untuk ekspor PDF; jika internet mati, tombol Ekspor PDF otomatis
membuka dialog cetak browser, lalu pilih "Save as PDF".

## Akun Login

| Peran | Username | Password | Akses |
|-------|----------|----------|-------|
| Pemilik | `owner` | `owneratk123` | Dashboard, Data barang, Transaksi, Laporan + Ekspor PDF |
| Admin / karyawan | `admin` | `adminatk123` | Dashboard, Data barang, Transaksi |

Menu Laporan Penjualan otomatis disembunyikan untuk admin, dan halaman `laporan.html`
tidak bisa dibuka admin (dialihkan kembali ke dashboard).

## Struktur File

```
index.html        Halaman login (username + password, ada tombol lihat password)
dashboard.html    Ringkasan: jenis barang, total stok, transaksi & penjualan hari ini, stok menipis
barang.html       Data barang: cari, tambah, edit, hapus (form modal + dialog konfirmasi)
transaksi.html    Transaksi penjualan: cari barang, daftar transaksi, total, riwayat transaksi
laporan.html      Laporan penjualan: filter periode, ringkasan, 2 tabel, ekspor PDF
style.css         Seluruh tampilan (warna, tata letak, komponen, responsif, gaya cetak)
script.js         Seluruh logika aplikasi
README.md         Petunjuk singkat ini
```

## Alur Kerja Program

1. `index.html` memeriksa username dan password pada objek `DAFTAR_AKUN` di `script.js`.
   Jika benar, sesi disimpan di localStorage (`atk_sesi`) lalu diarahkan ke `dashboard.html`.
2. Setiap halaman selain login memanggil `siapkanHalaman()` untuk memeriksa sesi dan
   menyembunyikan menu khusus pemilik.
3. Data disimpan di localStorage:
   - `atk_barang` &rarr; daftar barang `{ kode, nama, kategori, harga, stok, stokMinimum }`
   - `atk_transaksi` &rarr; daftar transaksi `{ id, tanggal, jam, pembeli, kasir, items, total }`
   - `atk_sesi` &rarr; data pengguna yang sedang masuk
4. Saat transaksi disimpan, stok barang otomatis berkurang dan transaksi masuk ke riwayat
   serta dipakai untuk laporan penjualan.

## Aturan Validasi

- Semua kolom form barang wajib diisi.
- Kode barang harus unik (tidak boleh sama, termasuk saat mengedit).
- Harga, stok, dan stok minimum harus berupa angka valid dan tidak negatif.
- Jumlah pembelian minimal 1 dan tidak boleh melebihi stok yang tersedia.
- Tanggal laporan wajib diisi dan tanggal awal tidak boleh melebihi tanggal akhir.

## Catatan untuk Pengembangan

- Ingin mengosongkan semua data? Buka DevTools (F12) > Console, lalu jalankan
  `localStorage.clear()` kemudian muat ulang halaman.
- Ingin menambah kategori barang? Tambahkan `<option>` baru pada `id="fKategori"` di `barang.html`.
- Ganti warna utama cukup dari variabel `:root` di bagian atas `style.css`.
