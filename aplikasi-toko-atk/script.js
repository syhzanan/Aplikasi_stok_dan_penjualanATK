/* =========================================================
   Aplikasi Pengelolaan Stok dan Penjualan Toko ATK
   File: script.js
   Berisi seluruh logika: login, data barang, transaksi, laporan.
   Data disimpan di localStorage agar tidak hilang saat halaman dimuat ulang.
   ========================================================= */

/* ---------------------------------------------------------
   1. KONSTANTA & FUNGSI BANTU
   --------------------------------------------------------- */

// Kunci penyimpanan di localStorage
const KEY_BARANG = 'atk_barang';
const KEY_TRANSAKSI = 'atk_transaksi';
const KEY_SESI = 'atk_sesi';

// Daftar akun yang boleh masuk (username dan password)
const DAFTAR_AKUN = {
  owner: { password: 'owneratk123', nama: 'Pemilik', peran: 'owner' },
  admin: { password: 'adminatk123', nama: 'Admin / karyawan', peran: 'admin' }
};

// Ambil elemen berdasarkan id
function el(id) {
  return document.getElementById(id);
}

// Ubah angka menjadi format Rupiah, contoh: 15000 -> "Rp 15.000"
function rupiah(angka) {
  return 'Rp ' + Number(angka || 0).toLocaleString('id-ID');
}

// Ubah angka menjadi format ribuan, contoh: 1500 -> "1.500"
function formatAngka(angka) {
  return Number(angka || 0).toLocaleString('id-ID');
}

// Amankan teks agar tidak merusak HTML (mencegah karakter < > " ')
function aman(teks) {
  return String(teks === undefined || teks === null ? '' : teks)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Tanggal hari ini dalam format YYYY-MM-DD (mengikuti waktu komputer)
function tanggalHariIni() {
  const d = new Date();
  const bulan = String(d.getMonth() + 1).padStart(2, '0');
  const hari = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + bulan + '-' + hari;
}

// Jam sekarang dalam format HH:MM
function jamSekarang() {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

// Ubah "2026-12-20" menjadi "20-12-2026"
function tanggalTampil(tanggal) {
  if (!tanggal) return '-';
  const bagian = String(tanggal).split('-');
  if (bagian.length !== 3) return tanggal;
  return bagian[2] + '-' + bagian[1] + '-' + bagian[0];
}

/* ---------------------------------------------------------
   2. PENYIMPANAN DATA (localStorage)
   --------------------------------------------------------- */

function bacaData(kunci, nilaiAwal) {
  try {
    const isi = localStorage.getItem(kunci);
    return isi ? JSON.parse(isi) : nilaiAwal;
  } catch (e) {
    return nilaiAwal;
  }
}

function tulisData(kunci, data) {
  localStorage.setItem(kunci, JSON.stringify(data));
}

// Daftar barang
function getBarang() {
  return bacaData(KEY_BARANG, []);
}

function setBarang(data) {
  tulisData(KEY_BARANG, data);
}

// Daftar transaksi
function getTransaksi() {
  return bacaData(KEY_TRANSAKSI, []);
}

function setTransaksi(data) {
  tulisData(KEY_TRANSAKSI, data);
}

/* ---------------------------------------------------------
   3. SESI LOGIN & HAK AKSES
   --------------------------------------------------------- */

function getSesi() {
  return bacaData(KEY_SESI, null);
}

function setSesi(sesi) {
  tulisData(KEY_SESI, sesi);
}

function hapusSesi() {
  localStorage.removeItem(KEY_SESI);
}

// Dipanggil di setiap halaman selain login
// Mengembalikan data sesi, atau null jika belum login
function siapkanHalaman() {
  const sesi = getSesi();

  if (!sesi) {
    window.location.href = 'index.html';
    return null;
  }

  // Menu khusus pemilik disembunyikan untuk admin
  document.querySelectorAll('[data-owner-only]').forEach(function (menu) {
    menu.style.display = sesi.peran === 'owner' ? 'flex' : 'none';
  });

  // Nama pengguna pada sidebar dan pojok kanan atas
  const sidebarUser = el('sidebarUser');
  if (sidebarUser) sidebarUser.textContent = 'Masuk sebagai ' + sesi.nama;

  const profileName = el('profileName');
  if (profileName) profileName.textContent = sesi.nama;

  // Tombol keluar
  const btnKeluar = el('btnKeluar');
  if (btnKeluar) {
    btnKeluar.addEventListener('click', function (e) {
      e.preventDefault();
      hapusSesi();
      window.location.href = 'index.html';
    });
  }

  return sesi;
}

/* ---------------------------------------------------------
   4. NOTIFIKASI (toast) DI POJOK KANAN BAWAH
   --------------------------------------------------------- */

function tampilkanNotifikasi(pesan, tipe) {
  let area = document.querySelector('.toast-area');
  if (!area) {
    area = document.createElement('div');
    area.className = 'toast-area';
    document.body.appendChild(area);
  }

  const toast = document.createElement('div');
  toast.className = 'toast ' + (tipe || 'sukses');
  toast.textContent = pesan;
  area.appendChild(toast);

  // Hilang otomatis setelah 3 detik
  setTimeout(function () {
    toast.remove();
  }, 3000);
}

/* ---------------------------------------------------------
   5. HALAMAN LOGIN
   --------------------------------------------------------- */

function mulaiHalamanLogin() {
  // Jika sudah login, langsung ke dashboard
  if (getSesi()) {
    window.location.href = 'dashboard.html';
    return;
  }

  const form = el('formLogin');
  const pesanError = el('pesanError');
  const inputPassword = el('password');
  const tombolMata = el('togglePassword');

  // Fitur lihat / sembunyikan password
  tombolMata.addEventListener('click', function () {
    const terlihat = inputPassword.type === 'text';
    inputPassword.type = terlihat ? 'password' : 'text';
    tombolMata.title = terlihat ? 'Lihat password' : 'Sembunyikan password';
    tombolMata.style.color = terlihat ? '' : '#1d4ed7';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const username = el('username').value.trim().toLowerCase();
    const password = inputPassword.value;

    pesanError.classList.remove('show');

    if (!username || !password) {
      pesanError.textContent = 'Username dan password wajib diisi.';
      pesanError.classList.add('show');
      return;
    }

    const akun = DAFTAR_AKUN[username];

    if (!akun || akun.password !== password) {
      pesanError.textContent = 'Username atau password salah. Silakan coba lagi.';
      pesanError.classList.add('show');
      return;
    }

    // Simpan sesi lalu masuk ke dashboard
    setSesi({
      username: username,
      nama: akun.nama,
      peran: akun.peran
    });

    window.location.href = 'dashboard.html';
  });
}

/* ---------------------------------------------------------
   6. HALAMAN DASHBOARD
   --------------------------------------------------------- */

function mulaiHalamanDashboard(sesi) {
  const semuaBarang = getBarang();
  const semuaTransaksi = getTransaksi();
  const hariIni = tanggalHariIni();

  // Total stok seluruh barang
  let totalStok = 0;
  semuaBarang.forEach(function (barang) {
    totalStok += Number(barang.stok) || 0;
  });

  // Transaksi khusus hari ini
  const transaksiHariIni = semuaTransaksi.filter(function (trx) {
    return trx.tanggal === hariIni;
  });

  let penjualanHariIni = 0;
  transaksiHariIni.forEach(function (trx) {
    penjualanHariIni += Number(trx.total) || 0;
  });

  // Isi kartu statistik
  el('statJenis').textContent = formatAngka(semuaBarang.length);
  el('statStok').textContent = formatAngka(totalStok);
  el('statTransaksi').textContent = formatAngka(transaksiHariIni.length);
  el('statPenjualan').textContent = rupiah(penjualanHariIni);

  // Tabel barang dengan stok menipis
  const tbody = el('tabelStokMenipis');
  const menipis = semuaBarang.filter(function (barang) {
    return Number(barang.stok) <= Number(barang.stokMinimum);
  });

  if (menipis.length === 0) {
    tbody.innerHTML =
      '<tr><td colspan="5"><div class="empty-state">' +
      '<strong>Belum ada barang yang stoknya menipis</strong>' +
      'Peringatan akan muncul di sini saat stok hampir habis.' +
      '</div></td></tr>';
    return;
  }

  let html = '';
  menipis.forEach(function (barang) {
    html +=
      '<tr>' +
        '<td>' + aman(barang.kode) + '</td>' +
        '<td>' + aman(barang.nama) + '</td>' +
        '<td>' + aman(barang.kategori) + '</td>' +
        '<td class="num">' + formatAngka(barang.stok) + '</td>' +
        '<td class="num">' + formatAngka(barang.stokMinimum) + '</td>' +
      '</tr>';
  });
  tbody.innerHTML = html;
}

/* ---------------------------------------------------------
   7. HALAMAN DATA BARANG
   --------------------------------------------------------- */

// Variabel status halaman data barang
let kataKunciBarang = '';
let kodeSedangDiedit = null; // null = mode tambah
let kodeAkanDihapus = null;

function mulaiHalamanBarang(sesi) {
  const tabel = el('tabelBarang');
  const inputCari = el('inputCari');
  const overlayForm = el('overlayForm');
  const overlayHapus = el('overlayHapus');
  const errorForm = el('errorForm');

  /* ---- Menampilkan tabel barang ---- */
  function renderTabel() {
    const semuaBarang = getBarang();
    const kunci = kataKunciBarang.toLowerCase();

    const hasil = semuaBarang.filter(function (barang) {
      return (
        String(barang.nama).toLowerCase().includes(kunci) ||
        String(barang.kode).toLowerCase().includes(kunci)
      );
    });

    if (hasil.length === 0) {
      const pesan = semuaBarang.length === 0
        ? '<strong>Belum ada data barang</strong>Klik Tambah barang untuk menambahkan barang pertama.'
        : '<strong>Barang tidak ditemukan</strong>Coba kata kunci lain.';

      tabel.innerHTML = '<tr><td colspan="7"><div class="empty-state">' + pesan + '</div></td></tr>';
      return;
    }

    let html = '';
    hasil.forEach(function (barang) {
      const stokMenipis = Number(barang.stok) <= Number(barang.stokMinimum);
      const badge = stokMenipis
        ? '<span class="badge badge-low">Stok menipis</span>'
        : '<span class="badge badge-ok">Tersedia</span>';

      html +=
        '<tr>' +
          '<td>' + aman(barang.kode) + '</td>' +
          '<td>' + aman(barang.nama) + '</td>' +
          '<td>' + aman(barang.kategori) + '</td>' +
          '<td class="num">' + rupiah(barang.harga) + '</td>' +
          '<td class="num">' + formatAngka(barang.stok) + '</td>' +
          '<td>' + badge + '</td>' +
          '<td><div class="aksi">' +
            '<button class="btn btn-outline btn-sm" data-edit="' + aman(barang.kode) + '">Edit</button>' +
            '<button class="btn btn-danger btn-sm" data-hapus="' + aman(barang.kode) + '">Hapus</button>' +
          '</div></td>' +
        '</tr>';
    });
    tabel.innerHTML = html;

    // Pasang aksi pada tombol Edit dan Hapus
    tabel.querySelectorAll('[data-edit]').forEach(function (tombol) {
      tombol.addEventListener('click', function () {
        bukaFormEdit(tombol.getAttribute('data-edit'));
      });
    });

    tabel.querySelectorAll('[data-hapus]').forEach(function (tombol) {
      tombol.addEventListener('click', function () {
        kodeAkanDihapus = tombol.getAttribute('data-hapus');
        overlayHapus.classList.add('show');
      });
    });
  }

  /* ---- Membuka form tambah barang ---- */
  function bukaFormTambah() {
    kodeSedangDiedit = null;
    el('judulForm').textContent = 'Tambah barang';
    el('fKode').value = '';
    el('fNama').value = '';
    el('fKategori').value = '';
    el('fHarga').value = '';
    el('fStok').value = '';
    el('fMinimum').value = '';
    el('fKode').disabled = false;
    errorForm.classList.remove('show');
    overlayForm.classList.add('show');
    el('fKode').focus();
  }

  /* ---- Membuka form edit barang ---- */
  function bukaFormEdit(kode) {
    const barang = getBarang().find(function (b) {
      return b.kode === kode;
    });
    if (!barang) return;

    kodeSedangDiedit = kode;
    el('judulForm').textContent = 'Ubah barang';
    el('fKode').value = barang.kode;
    el('fNama').value = barang.nama;
    el('fKategori').value = barang.kategori;
    el('fHarga').value = barang.harga;
    el('fStok').value = barang.stok;
    el('fMinimum').value = barang.stokMinimum;
    errorForm.classList.remove('show');
    overlayForm.classList.add('show');
  }

  /* ---- Simpan form (tambah atau edit) ---- */
  el('formBarang').addEventListener('submit', function (e) {
    e.preventDefault();

    const kode = el('fKode').value.trim().toUpperCase();
    const nama = el('fNama').value.trim();
    const kategori = el('fKategori').value;
    const harga = el('fHarga').value;
    const stok = el('fStok').value;
    const stokMinimum = el('fMinimum').value;

    function gagal(pesan) {
      errorForm.textContent = pesan;
      errorForm.classList.add('show');
    }

    // Validasi: semua wajib diisi
    if (!kode || !nama || !kategori || harga === '' || stok === '' || stokMinimum === '') {
      gagal('Semua data wajib diisi.');
      return;
    }

    // Validasi: angka harus valid dan tidak negatif
    if (Number(harga) < 0 || isNaN(Number(harga))) {
      gagal('Harga harus berupa angka yang valid.');
      return;
    }
    if (Number(stok) < 0 || isNaN(Number(stok)) || !Number.isInteger(Number(stok))) {
      gagal('Stok awal harus berupa angka bulat yang valid.');
      return;
    }
    if (Number(stokMinimum) < 0 || isNaN(Number(stokMinimum)) || !Number.isInteger(Number(stokMinimum))) {
      gagal('Stok minimum harus berupa angka bulat yang valid.');
      return;
    }

    const semuaBarang = getBarang();

    // Validasi: kode barang harus unik
    const kodeDipakai = semuaBarang.some(function (b) {
      return b.kode === kode && b.kode !== kodeSedangDiedit;
    });
    if (kodeDipakai) {
      gagal('Kode barang "' + kode + '" sudah dipakai. Gunakan kode lain.');
      return;
    }

    const dataBarang = {
      kode: kode,
      nama: nama,
      kategori: kategori,
      harga: Number(harga),
      stok: Number(stok),
      stokMinimum: Number(stokMinimum)
    };

    if (kodeSedangDiedit === null) {
      // Mode tambah
      semuaBarang.push(dataBarang);
      setBarang(semuaBarang);
      tampilkanNotifikasi('Barang berhasil ditambahkan.', 'sukses');
    } else {
      // Mode edit: ganti data lama
      const index = semuaBarang.findIndex(function (b) {
        return b.kode === kodeSedangDiedit;
      });
      if (index !== -1) semuaBarang[index] = dataBarang;
      setBarang(semuaBarang);
      tampilkanNotifikasi('Data barang berhasil diperbarui.', 'sukses');
    }

    overlayForm.classList.remove('show');
    renderTabel();
  });

  /* ---- Tombol batal ---- */
  el('btnBatalForm').addEventListener('click', function () {
    overlayForm.classList.remove('show');
  });

  /* ---- Konfirmasi hapus ---- */
  el('btnTidakHapus').addEventListener('click', function () {
    kodeAkanDihapus = null;
    overlayHapus.classList.remove('show');
  });

  el('btnYaHapus').addEventListener('click', function () {
    if (!kodeAkanDihapus) return;

    const sisa = getBarang().filter(function (b) {
      return b.kode !== kodeAkanDihapus;
    });
    setBarang(sisa);

    kodeAkanDihapus = null;
    overlayHapus.classList.remove('show');
    renderTabel();
    tampilkanNotifikasi('Barang berhasil dihapus.', 'sukses');
  });

  /* ---- Pencarian ---- */
  function jalankanPencarian() {
    kataKunciBarang = inputCari.value.trim();
    renderTabel();
  }

  el('btnCari').addEventListener('click', jalankanPencarian);
  inputCari.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') jalankanPencarian();
  });
  inputCari.addEventListener('input', function () {
    if (inputCari.value === '') {
      kataKunciBarang = '';
      renderTabel();
    }
  });

  el('btnTambah').addEventListener('click', bukaFormTambah);

  // Klik area gelap untuk menutup form / dialog
  overlayForm.addEventListener('click', function (e) {
    if (e.target === overlayForm) overlayForm.classList.remove('show');
  });
  overlayHapus.addEventListener('click', function (e) {
    if (e.target === overlayHapus) overlayHapus.classList.remove('show');
  });

  renderTabel();
}

/* ---------------------------------------------------------
   8. HALAMAN TRANSAKSI PENJUALAN
   --------------------------------------------------------- */

function mulaiHalamanTransaksi(sesi) {
  // Keranjang berisi daftar kode barang dan jumlah yang dibeli
  let keranjang = [];

  const inputCari = el('inputCariBarang');
  const hasilCari = el('hasilCari');
  const tabelKeranjang = el('tabelKeranjang');
  const totalTransaksi = el('totalTransaksi');
  const tabelRiwayat = el('tabelRiwayat');

  /* ---- A. Pencarian barang ---- */
  function cariBarang() {
    const kunci = inputCari.value.trim().toLowerCase();
    const semuaBarang = getBarang();

    const hasil = semuaBarang.filter(function (barang) {
      return (
        String(barang.nama).toLowerCase().includes(kunci) ||
        String(barang.kode).toLowerCase().includes(kunci)
      );
    });

    if (hasil.length === 0) {
      hasilCari.innerHTML =
        '<div class="empty-state">' +
        '<strong>Belum ada hasil</strong>' +
        (semuaBarang.length === 0
          ? 'Tambahkan barang terlebih dahulu di menu Data barang.'
          : 'Coba kata kunci lain.') +
        '</div>';
      return;
    }

    let html = '';
    hasil.forEach(function (barang) {
      const habis = Number(barang.stok) <= 0;
      html +=
        '<div class="hasil-item">' +
          '<div class="info">' +
            '<strong>' + aman(barang.nama) + '</strong>' +
            '<span>' + aman(barang.kode) + ' &middot; ' + aman(barang.kategori) +
              ' &middot; ' + rupiah(barang.harga) +
              ' &middot; stok ' + formatAngka(barang.stok) + '</span>' +
          '</div>' +
          '<button class="btn btn-primary btn-sm" data-tambah="' + aman(barang.kode) + '"' +
            (habis ? ' disabled style="opacity:.5;cursor:not-allowed"' : '') + '>' +
            (habis ? 'Stok habis' : 'Tambah') +
          '</button>' +
        '</div>';
    });
    hasilCari.innerHTML = html;

    hasilCari.querySelectorAll('[data-tambah]').forEach(function (tombol) {
      tombol.addEventListener('click', function () {
        tambahKeKeranjang(tombol.getAttribute('data-tambah'));
      });
    });
  }

  /* ---- Menambah barang ke daftar transaksi ---- */
  function tambahKeKeranjang(kode) {
    const barang = getBarang().find(function (b) {
      return b.kode === kode;
    });
    if (!barang) return;

    const sudahAda = keranjang.find(function (item) {
      return item.kode === kode;
    });

    if (sudahAda) {
      // Jika sudah ada, tambah jumlahnya (maksimal sesuai stok)
      if (sudahAda.jumlah + 1 > Number(barang.stok)) {
        tampilkanNotifikasi('Jumlah melebihi stok yang tersedia.', 'gagal');
        return;
      }
      sudahAda.jumlah += 1;
    } else {
      keranjang.push({ kode: kode, jumlah: 1 });
    }

    renderKeranjang();
    tampilkanNotifikasi(barang.nama + ' ditambahkan ke daftar transaksi.', 'sukses');
  }

  /* ---- Menampilkan daftar transaksi ---- */
  function renderKeranjang() {
    const semuaBarang = getBarang();

    // Buang item yang barangnya sudah tidak ada
    keranjang = keranjang.filter(function (item) {
      return semuaBarang.some(function (b) {
        return b.kode === item.kode;
      });
    });

    if (keranjang.length === 0) {
      tabelKeranjang.innerHTML =
        '<tr><td colspan="5"><div class="empty-state">' +
        '<strong>Daftar transaksi masih kosong</strong>' +
        'Barang yang dipilih akan tampil di sini.' +
        '</div></td></tr>';
      totalTransaksi.textContent = 'Rp 0';
      return;
    }

    let html = '';
    let total = 0;

    keranjang.forEach(function (item) {
      const barang = semuaBarang.find(function (b) {
        return b.kode === item.kode;
      });
      const subtotal = Number(barang.harga) * item.jumlah;
      total += subtotal;

      html +=
        '<tr>' +
          '<td>' + aman(barang.nama) + '<br><span class="text-muted" style="font-size:12px">' +
            aman(barang.kode) + ' &middot; stok ' + formatAngka(barang.stok) + '</span></td>' +
          '<td class="num">' + rupiah(barang.harga) + '</td>' +
          '<td class="num">' +
            '<input class="input qty-input" type="number" min="1" max="' + barang.stok + '"' +
              ' value="' + item.jumlah + '" data-qty="' + aman(barang.kode) + '">' +
          '</td>' +
          '<td class="num">' + rupiah(subtotal) + '</td>' +
          '<td><button class="btn btn-danger btn-sm" data-hapus-item="' + aman(barang.kode) + '">Hapus</button></td>' +
        '</tr>';
    });

    tabelKeranjang.innerHTML = html;
    totalTransaksi.textContent = rupiah(total);

    // Ubah jumlah barang
    tabelKeranjang.querySelectorAll('[data-qty]').forEach(function (input) {
      input.addEventListener('change', function () {
        ubahJumlah(input.getAttribute('data-qty'), input.value);
      });
    });

    // Hapus barang dari daftar
    tabelKeranjang.querySelectorAll('[data-hapus-item]').forEach(function (tombol) {
      tombol.addEventListener('click', function () {
        const kode = tombol.getAttribute('data-hapus-item');
        keranjang = keranjang.filter(function (item) {
          return item.kode !== kode;
        });
        renderKeranjang();
        tampilkanNotifikasi('Barang dihapus dari daftar transaksi.', 'sukses');
      });
    });
  }

  /* ---- Mengubah jumlah pembelian ---- */
  function ubahJumlah(kode, nilai) {
    const barang = getBarang().find(function (b) {
      return b.kode === kode;
    });
    const item = keranjang.find(function (i) {
      return i.kode === kode;
    });
    if (!barang || !item) return;

    let jumlah = parseInt(nilai, 10);

    if (isNaN(jumlah) || jumlah < 1) {
      tampilkanNotifikasi('Jumlah minimal 1.', 'gagal');
      jumlah = 1;
    }

    if (jumlah > Number(barang.stok)) {
      tampilkanNotifikasi('Jumlah tidak boleh melebihi stok (' + barang.stok + ').', 'gagal');
      jumlah = Number(barang.stok);
    }

    item.jumlah = jumlah;
    renderKeranjang();
  }

  /* ---- Menyimpan transaksi ---- */
  el('btnSimpanTransaksi').addEventListener('click', function () {
    if (keranjang.length === 0) {
      tampilkanNotifikasi('Daftar transaksi masih kosong.', 'gagal');
      return;
    }

    const semuaBarang = getBarang();
    let total = 0;
    const items = [];
    let stokKurang = false;

    // Periksa stok sekali lagi sebelum menyimpan
    keranjang.forEach(function (item) {
      const barang = semuaBarang.find(function (b) {
        return b.kode === item.kode;
      });
      if (!barang) return;

      if (item.jumlah > Number(barang.stok)) {
        stokKurang = true;
        return;
      }

      const subtotal = Number(barang.harga) * item.jumlah;
      total += subtotal;
      items.push({
        kode: barang.kode,
        nama: barang.nama,
        harga: Number(barang.harga),
        jumlah: item.jumlah,
        subtotal: subtotal
      });
    });

    if (stokKurang) {
      tampilkanNotifikasi('Transaksi gagal: stok tidak mencukupi.', 'gagal');
      return;
    }

    const namaPembeli = el('inputPembeli').value.trim();

    const transaksiBaru = {
      id: 'TRX-' + Date.now(),
      tanggal: tanggalHariIni(),
      jam: jamSekarang(),
      pembeli: namaPembeli || 'Umum',
      kasir: sesi.nama,
      items: items,
      total: total
    };

    // Simpan transaksi
    const semuaTransaksi = getTransaksi();
    semuaTransaksi.push(transaksiBaru);
    setTransaksi(semuaTransaksi);

    // Kurangi stok barang otomatis
    items.forEach(function (item) {
      const barang = semuaBarang.find(function (b) {
        return b.kode === item.kode;
      });
      if (barang) barang.stok = Number(barang.stok) - item.jumlah;
    });
    setBarang(semuaBarang);

    // Bersihkan daftar transaksi
    keranjang = [];
    el('inputPembeli').value = '';
    renderKeranjang();
    renderRiwayat();
    cariBarang();

    tampilkanNotifikasi('Transaksi berhasil disimpan. Total ' + rupiah(total) + '.', 'sukses');
  });

  /* ---- C. Riwayat transaksi ---- */
  function renderRiwayat() {
    const semuaTransaksi = getTransaksi();

    if (semuaTransaksi.length === 0) {
      tabelRiwayat.innerHTML =
        '<tr><td colspan="6"><div class="empty-state">' +
        '<strong>Belum ada transaksi</strong>' +
        'Riwayat akan tampil setelah transaksi disimpan.' +
        '</div></td></tr>';
      return;
    }

    // Urutkan dari yang terbaru
    const urut = semuaTransaksi.slice().reverse();

    let html = '';
    urut.forEach(function (trx) {
      const daftarBarang = trx.items.map(function (item) {
        return item.nama + ' x' + item.jumlah;
      }).join(', ');

      html +=
        '<tr>' +
          '<td>' + tanggalTampil(trx.tanggal) + '<br><span class="text-muted" style="font-size:12px">' +
            aman(trx.jam) + '</span></td>' +
          '<td>' + aman(trx.id) + '</td>' +
          '<td>' + aman(trx.pembeli) + '</td>' +
          '<td>' + aman(daftarBarang) + '</td>' +
          '<td>' + aman(trx.kasir) + '</td>' +
          '<td class="num">' + rupiah(trx.total) + '</td>' +
        '</tr>';
    });
    tabelRiwayat.innerHTML = html;
  }

  /* ---- Pemasangan awal ---- */
  el('btnCariBarang').addEventListener('click', cariBarang);
  inputCari.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') cariBarang();
  });

  renderKeranjang();
  renderRiwayat();
  // Kotak hasil pencarian dibiarkan kosong sampai pengguna menekan tombol Cari
  // (sesuai desain referensi halaman transaksi)
}

/* ---------------------------------------------------------
   9. HALAMAN LAPORAN PENJUALAN (khusus pemilik)
   --------------------------------------------------------- */

function mulaiHalamanLaporan(sesi) {
  const fPeriode = el('fPeriode');
  const fDari = el('fDari');
  const fSampai = el('fSampai');

  // Data laporan yang sedang ditampilkan (dipakai saat ekspor PDF)
  let laporanAktif = {
    dari: '',
    sampai: '',
    jumlahTransaksi: 0,
    totalPendapatan: 0,
    terlaris: [],
    stok: []
  };

  // Tanggal awal dan akhir bulan berjalan
  function awalBulan() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01';
  }

  function akhirBulan() {
    const d = new Date();
    const akhir = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return akhir.getFullYear() + '-' + String(akhir.getMonth() + 1).padStart(2, '0') + '-' +
      String(akhir.getDate()).padStart(2, '0');
  }

  // Sesuaikan isi input tanggal berdasarkan periode yang dipilih
  function sesuaikanTanggal() {
    const periode = fPeriode.value;

    if (periode === 'harian') {
      fDari.value = tanggalHariIni();
      fSampai.value = tanggalHariIni();
      fDari.disabled = true;
      fSampai.disabled = true;
    } else if (periode === 'bulanan') {
      fDari.value = awalBulan();
      fSampai.value = akhirBulan();
      fDari.disabled = true;
      fSampai.disabled = true;
    } else {
      fDari.disabled = false;
      fSampai.disabled = false;
    }
  }

  /* ---- Menampilkan laporan ---- */
  function tampilkanLaporan() {
    const dari = fDari.value;
    const sampai = fSampai.value;

    if (!dari || !sampai) {
      tampilkanNotifikasi('Lengkapi tanggal laporan terlebih dahulu.', 'gagal');
      return;
    }

    if (dari > sampai) {
      tampilkanNotifikasi('Tanggal awal tidak boleh lebih besar dari tanggal akhir.', 'gagal');
      return;
    }

    const semuaTransaksi = getTransaksi();

    // Filter transaksi sesuai periode
    const transaksiPeriode = semuaTransaksi.filter(function (trx) {
      return trx.tanggal >= dari && trx.tanggal <= sampai;
    });

    let totalPendapatan = 0;
    const jumlahPerBarang = {};

    transaksiPeriode.forEach(function (trx) {
      totalPendapatan += Number(trx.total) || 0;

      trx.items.forEach(function (item) {
        if (!jumlahPerBarang[item.nama]) jumlahPerBarang[item.nama] = 0;
        jumlahPerBarang[item.nama] += Number(item.jumlah) || 0;
      });
    });

    // Ringkasan
    el('ringkasJumlah').textContent = formatAngka(transaksiPeriode.length);
    el('ringkasPendapatan').textContent = rupiah(totalPendapatan);

    // A. Barang paling banyak terjual (diurutkan dari yang terbanyak)
    const terlaris = Object.keys(jumlahPerBarang).map(function (nama) {
      return { nama: nama, jumlah: jumlahPerBarang[nama] };
    }).sort(function (a, b) {
      return b.jumlah - a.jumlah;
    });

    const tbodyTerlaris = el('tabelTerlaris');
    if (terlaris.length === 0) {
      tbodyTerlaris.innerHTML =
        '<tr><td colspan="2"><div class="empty-state">' +
        '<strong>Data tidak ada</strong>Pilih periode untuk melihat laporan.' +
        '</div></td></tr>';
    } else {
      let html = '';
      terlaris.forEach(function (item) {
        html +=
          '<tr>' +
            '<td>' + aman(item.nama) + '</td>' +
            '<td class="num">' + formatAngka(item.jumlah) + '</td>' +
          '</tr>';
      });
      tbodyTerlaris.innerHTML = html;
    }

    // B. Stok barang terkini
    const stokBarang = getBarang().slice().sort(function (a, b) {
      return String(a.nama).localeCompare(String(b.nama));
    });

    const tbodyStok = el('tabelStokTerkini');
    if (stokBarang.length === 0) {
      tbodyStok.innerHTML =
        '<tr><td colspan="2"><div class="empty-state">' +
        '<strong>Data tidak ada</strong>Stok akan tampil setelah barang ditambahkan.' +
        '</div></td></tr>';
    } else {
      let html = '';
      stokBarang.forEach(function (barang) {
        html +=
          '<tr>' +
            '<td>' + aman(barang.nama) + '</td>' +
            '<td class="num">' + formatAngka(barang.stok) + '</td>' +
          '</tr>';
      });
      tbodyStok.innerHTML = html;
    }

    // Simpan data untuk ekspor PDF
    laporanAktif = {
      dari: dari,
      sampai: sampai,
      jumlahTransaksi: transaksiPeriode.length,
      totalPendapatan: totalPendapatan,
      terlaris: terlaris,
      stok: stokBarang
    };
  }

  /* ---- Ekspor PDF ---- */
  el('btnEkspor').addEventListener('click', function () {
    if (!laporanAktif.dari) {
      tampilkanNotifikasi('Tampilkan laporan terlebih dahulu sebelum ekspor.', 'gagal');
      return;
    }

    const jsPDFLib = window.jspdf ? window.jspdf.jsPDF : null;

    // Jika library jsPDF tidak tersedia (misalnya tanpa internet), pakai fitur cetak
    if (!jsPDFLib) {
      tampilkanNotifikasi('jsPDF tidak tersedia. Dialog cetak dibuka, pilih "Simpan sebagai PDF".', 'gagal');
      window.print();
      return;
    }

    const doc = new jsPDFLib();
    let baris = 20;

    doc.setFontSize(16);
    doc.text('Laporan Penjualan - Toko ATK', 14, baris);
    baris += 8;

    doc.setFontSize(10);
    doc.text('Periode: ' + tanggalTampil(laporanAktif.dari) + ' s/d ' + tanggalTampil(laporanAktif.sampai), 14, baris);
    baris += 6;
    doc.text('Jumlah transaksi: ' + laporanAktif.jumlahTransaksi, 14, baris);
    baris += 6;
    doc.text('Total pendapatan: ' + rupiah(laporanAktif.totalPendapatan), 14, baris);
    baris += 10;

    doc.setFontSize(12);
    doc.text('Barang paling banyak terjual', 14, baris);
    baris += 6;
    doc.setFontSize(10);

    if (laporanAktif.terlaris.length === 0) {
      doc.text('Belum ada penjualan pada periode ini.', 14, baris);
      baris += 6;
    } else {
      laporanAktif.terlaris.forEach(function (item) {
        doc.text('- ' + item.nama + ': ' + item.jumlah + ' terjual', 14, baris);
        baris += 5;
      });
    }

    baris += 4;
    doc.setFontSize(12);
    doc.text('Stok barang terkini', 14, baris);
    baris += 6;
    doc.setFontSize(10);

    if (laporanAktif.stok.length === 0) {
      doc.text('Belum ada data barang.', 14, baris);
    } else {
      laporanAktif.stok.forEach(function (barang) {
        doc.text('- ' + barang.nama + ': ' + barang.stok, 14, baris);
        baris += 5;
      });
    }

    doc.save('laporan-penjualan-' + laporanAktif.dari + '_' + laporanAktif.sampai + '.pdf');
    tampilkanNotifikasi('Laporan PDF berhasil dibuat.', 'sukses');
  });

  /* ---- Pemasangan awal ---- */
  fPeriode.addEventListener('change', function () {
    sesuaikanTanggal();
    if (fPeriode.value !== 'rentang') tampilkanLaporan();
  });

  el('btnTampilkan').addEventListener('click', tampilkanLaporan);

  sesuaikanTanggal();
  tampilkanLaporan();
}

/* ---------------------------------------------------------
   10. MENJALANKAN KODE SESUAI HALAMAN YANG DIBUKA
   --------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', function () {
  const halaman = document.body.getAttribute('data-page');

  if (halaman === 'login') {
    mulaiHalamanLogin();
    return;
  }

  // Semua halaman selain login wajib punya sesi
  const sesi = siapkanHalaman();
  if (!sesi) return;

  if (halaman === 'dashboard') {
    mulaiHalamanDashboard(sesi);
  } else if (halaman === 'barang') {
    mulaiHalamanBarang(sesi);
  } else if (halaman === 'transaksi') {
    mulaiHalamanTransaksi(sesi);
  } else if (halaman === 'laporan') {
    // Halaman laporan hanya untuk pemilik
    if (sesi.peran !== 'owner') {
      window.location.href = 'dashboard.html';
      return;
    }
    mulaiHalamanLaporan(sesi);
  }
});
