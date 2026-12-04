// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PersetujuanPengeluaran {
    // 1. PEMAIN (AKTOR): Hanya dua alamat organisasi yang boleh masuk
    address public organisasiA;
    address public organisasiB;

    // 2. TAHAPAN STATUS: Urutan perjalanan surat usulan
    enum Status {
        BelumAda,          // 0: ID belum pernah dipakai
        Diajukan,          // 1: Baru diajukan, belum ada yang setuju
        SatuPersetujuan,   // 2: Baru 1 organisasi yang setuju (belum sah)
        DisetujuiBersama   // 3: Sudah 2 organisasi setuju (sah / final)
    }

    // 3. ISI SURAT USULAN: Data yang dicatat di dalam blockchain
    struct Usulan {
        string idUsulan;
        uint256 nominal;
        string hashBukti;
        address pengaju;
        bool setujuOrgA;
        bool setujuOrgB;
        Status status;
    }

    // Buku besar penyimpanan semua usulan berdasarkan ID
    mapping(string => Usulan) private daftarUsulan;
    string[] private semuaIdUsulan;

    // Pengumuman (Event) setiap kali ada kejadian penting
    event UsulanDiajukan(
        string idUsulan,
        uint256 nominal,
        string hashBukti,
        address indexed pengaju
    );

    event UsulanDisetujui(
        string idUsulan,
        address indexed penyetuju,
        Status statusBaru
    );

    // Satpam penjaga pintu: menolak orang luar
    modifier hanyaAnggota() {
        require(
            msg.sender == organisasiA || msg.sender == organisasiB,
            "Ditolak: Anda bukan bagian dari Organisasi A maupun B"
        );
        _;
    }

    // Dijalankan sekali saat kontrak pertama kali dinyalakan
    constructor(address _orgA, address _orgB) {
        require(_orgA != address(0) && _orgB != address(0), "Alamat tidak boleh kosong");
        require(_orgA != _orgB, "Organisasi A dan B harus berbeda");
        organisasiA = _orgA;
        organisasiB = _orgB;
    }

    // TOMBOL 1: Mengajukan usulan pengeluaran baru
    function ajukanUsulan(
        string memory _idUsulan,
        uint256 _nominal,
        string memory _hashBukti
    ) external hanyaAnggota {
        require(bytes(_idUsulan).length > 0, "ID usulan wajib diisi");
        require(_nominal > 0, "Nominal harus lebih dari 0");
        require(bytes(_hashBukti).length > 0, "Hash bukti wajib diisi");
        require(
            daftarUsulan[_idUsulan].status == Status.BelumAda,
            "Ditolak: ID sudah terdaftar dan nominal terkunci"
        );

        // Pengajuan TIDAK otomatis dihitung sebagai persetujuan
        daftarUsulan[_idUsulan] = Usulan({
            idUsulan: _idUsulan,
            nominal: _nominal,
            hashBukti: _hashBukti,
            pengaju: msg.sender,
            setujuOrgA: false,
            setujuOrgB: false,
            status: Status.Diajukan
        });

        semuaIdUsulan.push(_idUsulan);

        emit UsulanDiajukan(_idUsulan, _nominal, _hashBukti, msg.sender);
    }

    // TOMBOL 2: Memberikan tanda tangan persetujuan
    function setujuiUsulan(string memory _idUsulan) external hanyaAnggota {
        Usulan storage u = daftarUsulan[_idUsulan];

        require(u.status != Status.BelumAda, "Ditolak: Usulan tidak ditemukan");
        require(
            u.status != Status.DisetujuiBersama,
            "Ditolak: Usulan sudah disetujui bersama"
        );

        if (msg.sender == organisasiA) {
            require(!u.setujuOrgA, "Ditolak: Organisasi A sudah menyetujui sebelumnya");
            u.setujuOrgA = true;
        } else {
            require(!u.setujuOrgB, "Ditolak: Organisasi B sudah menyetujui sebelumnya");
            u.setujuOrgB = true;
        }

        // Cek apakah kedua gembok sudah terbuka
        if (u.setujuOrgA && u.setujuOrgB) {
            u.status = Status.DisetujuiBersama;
        } else {
            u.status = Status.SatuPersetujuan;
        }

        emit UsulanDisetujui(_idUsulan, msg.sender, u.status);
    }

    // FUNGSI BACA: Melihat detail satu usulan
    function ambilUsulan(string memory _idUsulan) external view returns (Usulan memory) {
        require(daftarUsulan[_idUsulan].status != Status.BelumAda, "Usulan tidak ditemukan");
        return daftarUsulan[_idUsulan];
    }

    // FUNGSI BACA: Melihat daftar semua ID usulan yang pernah masuk
    function ambilSemuaId() external view returns (string[] memory) {
        return semuaIdUsulan;
    }
}