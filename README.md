# Masjid BSK

Portal jamaah dan panel pengurus dengan tampilan responsif, Node.js 24, dan SQLite. Instalasi paket tambahan tidak diperlukan.

## Jalankan secara lokal

```powershell
npm.cmd start
```

- Beranda · [localhost:3000](http://localhost:3000/)
- Panel pengurus · [localhost:3000/admin](http://localhost:3000/admin)

Pada instalasi baru, akun yang dibuat pertama kali menjadi admin utama. Akun yang sudah ada dari versi sebelumnya tetap menjadi admin utama dan dapat masuk dengan kata sandi yang sama. Portal berjalan pada antarmuka loopback komputer ini. Kategori dan layanan memiliki URL sendiri, misalnya `/mimbar`, `/layanan/reservasi`, dan `/about/imam`.

Jalankan `npm.cmd run demo` untuk membuka [pratinjau localhost:3001](http://localhost:3001/) dengan contoh agenda, tulisan imam, mitra, dan PDF khutbah. Demo menggunakan database terpisah di `.runtime/demo/`.

## Layanan dan pencatatan

| Layanan | Halaman | Data yang diminta |
| --- | --- | --- |
| Reservasi ruangan | `/layanan/reservasi` | Kontak, tanggal rencana, jumlah peserta, dan kebutuhan ruang |
| Kunjungan masjid | `/layanan/kunjungan` | Kontak, tanggal rencana, jumlah peserta, dan keperluan |
| Zakat dan wakaf | `/layanan/zakat` | Kontak dan pertanyaan |
| Bimbingan mualaf | `/layanan/mualaf` | Kontak dan topik pendampingan |
| Konsultasi keagamaan | `/layanan/konsultasi` | Kontak dan pertanyaan |
| Kerja sama dan kemitraan | `/layanan/kemitraan` | Kontak dan usulan kolaborasi |
| Perpustakaan | `/layanan/perpustakaan` | Kontak dan pertanyaan koleksi atau kunjungan |
| Remaja masjid | `/layanan/remaja` | Kontak dan minat kegiatan |
| Madrasah dan pendidikan | `/layanan/pendidikan` | Kontak dan pertanyaan kelas |
| Pendidikan kader | `/layanan/kader` | Kontak dan minat pembinaan |
| Jurnal dan majalah | `/layanan/publikasi` | Kontak dan pertanyaan publikasi |
| Dana sosial | `/layanan/dana` | Kontak dan informasi dukungan program |

Formulir tiap layanan dan formulir kontak beranda menyimpan permohonan di SQLite serta memberikan nomor referensi. Pengurus yang diberi akses dapat memfilter permohonan, membaca pesan, menambahkan catatan internal, dan memilih status **Baru**, **Diproses**, **Selesai**, atau **Ditolak**. Perubahan status tercatat bersama nama pengurus dan waktu perubahan. Reservasi menunggu konfirmasi pengurus.

Semua tujuan bawaan mengarah ke halaman layanan dalam portal. Jika admin mengisi **Tautan eksternal**, tombol di halaman layanan melewati rute lokal `/layanan/<id>/tujuan` untuk menghitung jumlah pembukaan sebelum mengalihkan. Portal menyimpan jumlah pembukaan per hari dan per tujuan. Hasil permohonan yang dibuat di situs tujuan memerlukan integrasi terpisah. Pembayaran QRIS diproses oleh penyedia pembayaran.

## Akun dan hak akses

Admin utama dapat membuka **Akun pengurus**, menambah pengurus, mengatur izin per bagian, mengganti kata sandi pengurus, dan menonaktifkan akun. Izin **Kelola** membuka bagian serta mengizinkan tambah dan ubah data. Izin **Hapus** dapat diaktifkan tersendiri pada bagian yang mendukung penghapusan. Setiap pengurus juga dapat mengganti kata sandinya sendiri melalui **Kata sandi saya**.

## Pengelolaan

1. Isi **Identitas & donasi** dengan nama, alamat, kontak, koordinat, serta zona waktu masjid.
2. Pada **Media beranda**, unggah JPEG, PNG, WebP, MP4, atau WebM. Isi judul, deskripsi, dan urutan slide, lalu simpan. Video dimuat saat slide aktif. Pada perangkat dengan penghemat data atau pengurangan gerakan, pemutaran menunggu tombol putar.
3. Terbitkan berita, artikel, program Ramadan, naskah khutbah dan PDF, album foto, serta profil. Untuk layanan mandiri, aktifkan formulir dan kelola respons di **Permohonan masuk**. Setiap layanan juga dapat mengarah ke situs layanan eksternal.
4. Masukkan kajian, imam, dan muadzin melalui **Jadwal kajian & petugas**. Beranda menampilkan jadwal pada tanggal setempat.
5. Unggah **gambar QRIS resmi** dan masukkan nama penerima yang terdaftar. Laman donasi menunggu kedua data tersebut. Jamaah melakukan pembayaran di aplikasi bank atau dompet digital.

Kartu dan tabel jadwal salat menggunakan perkiraan hisab berdasarkan koordinat dan zona waktu masjid. Kartu memperbarui tanggal dan waktu secara otomatis. Pengurus dapat mengganti waktu pada tanggal tertentu di **Penyesuaian jadwal salat**. Halaman jadwal juga dapat menyematkan widget resmi [SIHAT Kementerian Agama](https://sihat.kemenag.go.id/widget) dengan mengisi kode wilayah. Widget memerlukan koneksi internet.

Data dan unggahan tersimpan di `data/`. Untuk cadangan lengkap, hentikan server lalu salin folder tersebut. Berita, artikel, dan gambar awal merupakan materi contoh. Agenda, direktori pengurus, dan QRIS siap diisi dengan data masjid.

## Hosting dan pembaruan

Ikuti [panduan GitHub, CasaOS, dan Cloudflare](DEPLOY.md). Database dan unggahan produksi berada di volume Docker `masjid-bsk-data`.

## Visual awal

Foto ilustrasi dibuat menggunakan imagegen bawaan. `public/assets/masjid.jpg` menampilkan eksterior masjid lingkungan fiktif di Jakarta dengan batu warna gading, kubah perunggu, dan cahaya pagi. `public/assets/ruang-ibadah.jpg` menampilkan ruang salat dengan lengkungan batu, kisi kayu ek, dan cahaya pagi. `public/assets/suasana.webm` adalah animasi pendek tanpa suara dari gambar interior.
