# Capstone Project Blockchain: Persetujuan Pengeluaran Bersama

Sistem pencatatan persetujuan pengeluaran dana antar dua organisasi menggunakan **Solidity** dan **Hardhat**. Setiap usulan pengeluaran yang diajukan wajib disetujui oleh **dua alamat organisasi berbeda** (Organisasi A dan Organisasi B) sebelum berstatus sah (`DisetujuiBersama`).

> **Batasan Sistem:** Sistem ini mencatat tata kelola persetujuan dan *hash* bukti dokumen secara *on-chain*, bukan untuk melakukan transfer atau pencairan uang sungguhan.

---

## 1. Anggota Kelompok & Pembagian Kontribusi

1. **Nazar Rifa Anggara (NIM: 2413000013)** — Perancangan arsitektur *smart contract* (`contracts/PersetujuanPengeluaran.sol`), skrip *deploy* (`scripts/deploy.js`), dan integrasi antarmuka pengguna (`ui/index.html`).
2. **Dimas Wahyu Saputra (NIM: 2413000012)** — Pengujian otomatis (`test/PersetujuanPengeluaran.test.js`), telaah risiko pengujian, serta pengukuran *gas* dan latensi transaksi (`scripts/ukur-gas.js`).
3. **Annisa Kustiawati (NIM: 2413000006)** — Penyusunan dokumen **Desain 1 Halaman**, analisis perbandingan *blockchain* vs *database* ber-*audit log*, serta dokumentasi proyek (`README.md`).
4. **Nadya Hidayatul Musyarofah (NIM: 2413000019)** — Penyusunan skenario data *dummy* (`data/dummy-usulan.json`), pengaturan alur demonstrasi 8 menit, dan penyampaian presentasi.

---

## 2. Struktur Folder Proyek

* `contracts/PersetujuanPengeluaran.sol` — *Smart contract* utama berisi aturan aktor, status (`Diajukan` -> `SatuPersetujuan` -> `DisetujuiBersama`), penguncian nominal, dan pencatatan *event*.
* `test/PersetujuanPengeluaran.test.js` — 5 skenario pengujian otomatis (alur sukses, penolakan aktor luar, penolakan aturan dobel, validasi input nol/kosong, dan penguncian status final).
* `scripts/deploy.js` — Skrip untuk men-*deploy* kontrak dan menghasilkan konfigurasi penghubung UI (`ui/contract-info.json`).
* `scripts/ukur-gas.js` — Skrip pengukuran *gas* terpakai dan waktu *submit-ke-receipt* (5 ulangan per operasi tulis).
* `data/dummy-usulan.json` — Data sintetis (*dummy*) usulan pengeluaran untuk keperluan simulasi dan demo.
* `ui/index.html` — Antarmuka web lokal untuk interaksi peran Organisasi A, Organisasi B, dan Orang Luar.

---

## 3. Cara Menjalankan Ulang Proyek dari Awal (Clean Environment)

Pastikan **Node.js (v18+)** dan **Python 3** sudah terpasang di komputer, lalu jalankan perintah berikut secara berurutan di terminal:

### A. Instalasi Dependensi
    npm install

### B. Kompilasi & Jalankan Tes Otomatis (5 Skenario)
    npx hardhat compile
    npx hardhat test

### C. Jalankan Pengukuran Gas & Waktu (5 Ulangan per Operasi)
    npx hardhat run scripts/ukur-gas.js

### D. Menjalankan Simulasi Lokal & Antarmuka Web (UI)
Buka **dua terminal terpisah** di folder root proyek:

* **Terminal 1 (Menyalakan jaringan blockchain lokal):**

      npx hardhat node

* **Terminal 2 (Deploy kontrak & menyalakan web server UI):**

      npx hardhat run scripts/deploy.js --network localhost
      python3 -m http.server 8080 --directory ui

* Buka browser dan akses alamat: **http://localhost:8080**

---

## 4. Hasil Evaluasi Sistem

### A. Telaah Risiko Pengujian & Perbaikan
* **Temuan Awal:** Pengujian awal (3 kasus uji) belum memverifikasi batas input kosong/nol pada pengajuan maupun percobaan persetujuan ulang setelah status mencapai final (`DisetujuiBersama`).
* **Perbaikan:** Menambahkan 2 kasus uji tambahan pada `test/PersetujuanPengeluaran.test.js` (uji #4 dan #5) untuk memastikan kontrak menolak nominal `0`, ID/hash kosong, serta persetujuan susulan pada usulan yang sudah berstatus final.
* **Hasil Uji Ulang:** Seluruh **5 kasus uji otomatis lulus (`5 passing`)**.

### B. Pengukuran Gas & Waktu Submit-ke-Receipt (5 Ulangan Kondisi Setara)

#### Operasi Tulis 1: `ajukanUsulan()`
| Ulangan | ID Usulan | Gas Terpakai (`gasUsed`) | Waktu Submit-ke-Receipt (ms) | Harga Efektif (`wei`) | Biaya Eksekusi (`wei`) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `UJI-GAS-01` | 235.688 | 4,528 | 1.771.790.418 | 417.589.740.057.584 |
| 2 | `UJI-GAS-02` | 218.588 | 1,669 | 1.670.674.548 | 365.189.398.100.224 |
| 3 | `UJI-GAS-03` | 218.588 | 1,633 | 1.592.188.308 | 348.013.258.065.264 |
| 4 | `UJI-GAS-04` | 218.588 | 1,555 | 1.518.607.787 | 331.949.640.924.756 |
| 5 | `UJI-GAS-05` | 218.588 | 1,618 | 1.454.332.915 | 317.899.723.224.820 |

* **Gas Terpakai:** Median = `218.588` gas | Rentang = `17.100` gas | Batas = `218.588 – 235.688` gas *(ulangan ke-1 lebih tinggi karena inisialisasi slot panjang array `semuaIdUsulan` pertama kali)*.
* **Waktu Submit-ke-Receipt:** Median = `1,618` ms | Rentang = `2,973` ms | Batas = `1,555 – 4,528` ms.

#### Operasi Tulis 2: `setujuiUsulan()`
| Ulangan | ID Usulan | Gas Terpakai (`gasUsed`) | Waktu Submit-ke-Receipt (ms) | Harga Efektif (`wei`) | Biaya Eksekusi (`wei`) |
| :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | `UJI-GAS-01` | 35.119 | 1,191 | 1.392.955.100 | 48.919.190.156.900 |
| 2 | `UJI-GAS-02` | 35.119 | 1,193 | 1.348.268.945 | 47.349.897.079.455 |
| 3 | `UJI-GAS-03` | 35.119 | 1,425 | 1.304.705.208 | 45.819.942.199.752 |
| 4 | `UJI-GAS-04` | 35.119 | 1,363 | 1.266.732.662 | 44.486.384.356.778 |
| 5 | `UJI-GAS-05` | 35.119 | 1,439 | 1.233.430.068 | 43.316.830.558.092 |

* **Gas Terpakai:** Median = `35.119` gas | Rentang = `0` gas | Batas = `35.119 – 35.119` gas.
* **Waktu Submit-ke-Receipt:** Median = `1,363` ms | Rentang = `0,248` ms | Batas = `1,191 – 1,439` ms.

> **Catatan Batasan Pengukuran:** Latensi *submit-ke-receipt* dalam hitungan milidetik di atas diukur pada jaringan lokal Hardhat tanpa konsensus jaringan publik, sehingga **tidak boleh disamakan dengan waktu *finality* pada jaringan blockchain produksi (*mainnet*)**.

---

## 5. Catatan Penggunaan AI & Commit Final

* **Penggunaan AI:** Bantuan AI digunakan untuk penyusunan kerangka awal *smart contract* Solidity, skrip pengujian Hardhat, perapian tata letak antarmuka (`ui/index.html`), dan penyusunan dokumentasi teknis. Seluruh kode telah diuji dan diverifikasi oleh tim pengembang.
* **Commit Final:** *(Isi dengan hash commit terakhir setelah melakukan `git push` ke repositori GitHub)*.