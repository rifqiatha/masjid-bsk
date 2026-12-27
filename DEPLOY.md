# Menjalankan Masjid BSK di CasaOS

Alur pemasangan ini memakai GitHub sebagai sumber kode, Docker di server CasaOS untuk menjalankan aplikasi, Cloudflare Tunnel untuk HTTPS, dan volume Docker untuk data.

## 1. Periksa server dan port

Di terminal SSH server CasaOS, jalankan:

```bash
docker version
docker compose version
uname -m
sudo ss -ltnp '( sport = :8787 )'
```

Tangkapan layar menunjukkan rute yang sudah memakai port **8081**, **889**, dan **4173**. Panduan ini memilih **8787**. Jika hasil pemeriksaan menunjukkan port itu terpakai, pilih satu port kosong lain dan gunakan angka yang sama pada konfigurasi serta Cloudflare. Image Node yang dipakai mendukung Linux amd64 dan arm64. [CasaOS](https://casaos.zimaspace.com/)

## 2. Ambil kode dan isi konfigurasi

```bash
sudo install -d -m 0750 /opt/masjid-bsk /etc/masjid-bsk
sudo git clone https://github.com/rifqiatha/masjid-bsk.git /opt/masjid-bsk/source
sudo install -m 0750 /opt/masjid-bsk/source/deploy/update.sh /opt/masjid-bsk/update.sh
sudo install -m 0600 /dev/null /etc/masjid-bsk/portal.env
openssl rand -hex 24
sudoedit /etc/masjid-bsk/portal.env
```

Contoh isi `portal.env`:

```dotenv
MASJID_PUBLIC_ORIGIN=https://masjid.bsk-rw007-kbu.site
MASJID_HOST_PORT=8787
MASJID_PUBLISH_IP=127.0.0.1
MASJID_BOOTSTRAP_TOKEN=SALIN_NILAI_ACAK_DARI_TERMINAL
```

Gunakan hostname yang akan Anda pasang di Cloudflare, tanpa garis miring di akhir. Kode penyiapan bersifat rahasia dan dipakai saat membuat admin utama. `127.0.0.1` sesuai untuk `cloudflared` yang berjalan sebagai layanan pada host CasaOS.

```bash
sudo /opt/masjid-bsk/update.sh
curl -fsS http://127.0.0.1:8787/healthz
sudo docker ps --filter label=com.docker.compose.project=masjid-bsk
```

Hasil health check yang diharapkan adalah `{"status":"ok"}`. SQLite, data layanan, akun pengurus, dan unggahan tersimpan di volume **masjid-bsk-data**. Container dijalankan dengan Docker pada server yang sama dengan CasaOS. [Docker Compose up](https://docs.docker.com/reference/cli/docker/compose/up/)

## 3. Tambahkan rute Cloudflare

1. Buka dashboard Cloudflare → **Networking → Tunnels**, lalu pilih **armbian_casaos**.
2. Buka **Routes** dan tambah **Published application** untuk subdomain pilihan, misalnya `masjid.bsk-rw007-kbu.site`.
3. Pilih tipe **HTTP**. Jika konektor `cloudflared` berjalan pada host CasaOS, arahkan ke `http://127.0.0.1:8787`. Biarkan HTTP Host Header memakai pengaturan default agar aplikasi menerima hostname publik yang sama dengan `MASJID_PUBLIC_ORIGIN`.
4. Jika konektor berjalan sebagai container bridge, sambungkan konektor ke jaringan Docker `masjid-bsk_default`, lalu gunakan `http://portal:3000` sebagai tujuan. Pastikan konfigurasi jaringan itu tetap diterapkan ketika container konektor dibuat ulang. Kedua langkah tersebut memakai tunnel yang sama.
5. Buka domain dengan HTTPS. Untuk admin, buat kebijakan Cloudflare Access pada jalur `/admin` dan `/admin/*` untuk email pengurus yang diizinkan. Lalu buka `/admin`, masukkan kode penyiapan, dan buat akun admin utama. Jika Anda memindahkan database lokal yang berisi admin, masuk dengan akun yang sudah ada.

[Cloudflare Published applications](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/routing-to-tunnel/), [Cloudflare Access application paths](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/app-paths/)

## 4. Aktifkan pembaruan otomatis dari GitHub

```bash
sudo install -m 0644 /opt/masjid-bsk/source/deploy/masjid-bsk-update.service /etc/systemd/system/
sudo install -m 0644 /opt/masjid-bsk/source/deploy/masjid-bsk-update.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now masjid-bsk-update.timer
sudo systemctl list-timers masjid-bsk-update.timer
```

Push perubahan yang siap dipasang ke `main`. Server memeriksa cabang tersebut sekitar setiap dua menit, membangun image berdasarkan commit baru, dan baru mencatat rilis aktif setelah health check lulus. Jika container baru gagal, updater mencoba menjalankan image rilis sebelumnya. Untuk melihat hasil:

```bash
sudo systemctl start masjid-bsk-update.service
sudo journalctl -u masjid-bsk-update.service -n 80 --no-pager
sudo cat /opt/masjid-bsk/active-release
```

Kode, foto ilustrasi dasar, dan konfigurasi pemasangan berasal dari GitHub. Pengubahan konten dari panel tersimpan di SQLite dan volume unggahan. Simpan `portal.env`, kode penyiapan, cadangan, dan database hanya di server. Jika repositori diubah menjadi privat, pasang [deploy key hanya-baca](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys) pada akun sistem yang menjalankan updater, lalu ubah remote `origin` ke URL SSH.

## 5. Cadangan dan pemeriksaan setelah memasang

- Uji `/healthz`, waktu salat, reservasi, satu layanan lain, serta formulir kontak dari perangkat yang membuka domain publik.
- Setelah mengirim, cocokkan nomor referensi di **Permohonan masuk**. Ubah status dan pastikan riwayatnya menampilkan nama pengurus.
- Jika ada layanan yang memakai situs eksternal, uji tombol **Buka situs layanan** dan periksa angka pembukaannya. Tindak lanjut dari situs eksternal memerlukan integrasi dari pemilik situs tersebut.
- Untuk cadangan, nonaktifkan sementara timer, hentikan container portal, lalu arsipkan seluruh volume `masjid-bsk-data`. Sertakan `masjid.sqlite`, berkas SQLite pendamping jika ada, dan direktori `uploads/`. Simpan arsip di lokasi privat. Jalankan kembali container dan timer setelah cadangan selesai.
- Untuk memindahkan data lokal yang sudah terisi, hentikan server lokal dan portal di CasaOS, lalu salin isi folder lokal `data/` ke volume tersebut. Pastikan berkas volume dapat ditulis oleh pengguna container `node` (UID/GID 1000). Ini mengganti data volume tujuan, jadi cadangkan keduanya sebelum pemindahan.
