const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Pengujian Smart Contract Persetujuan Pengeluaran Bersama", function () {
    async function siapkanKontrak() {
        const [orgA, orgB, orangLuar] = await ethers.getSigners();

        const Factory = await ethers.getContractFactory("PersetujuanPengeluaran");
        const kontrak = await Factory.deploy(orgA.address, orgB.address);
        await kontrak.waitForDeployment();

        return { kontrak, orgA, orgB, orangLuar };
    }

    // 1. UJI SUKSES
    it("1. [SUKSES] Pengajuan hingga disetujui dua organisasi mencetak bukti lengkap", async function () {
        const { kontrak, orgA, orgB } = await siapkanKontrak();

        const idUsulan = "USULAN-001";
        const nominal = 15000000;
        const hashBukti = "0x9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";

        const txAjukan = await kontrak.connect(orgA).ajukanUsulan(idUsulan, nominal, hashBukti);
        const receiptAjukan = await txAjukan.wait();

        await expect(txAjukan)
            .to.emit(kontrak, "UsulanDiajukan")
            .withArgs(idUsulan, nominal, hashBukti, orgA.address);

        let data = await kontrak.ambilUsulan(idUsulan);
        expect(data.status).to.equal(1n);

        const txSetuju1 = await kontrak.connect(orgA).setujuiUsulan(idUsulan);
        await txSetuju1.wait();

        data = await kontrak.ambilUsulan(idUsulan);
        expect(data.status).to.equal(2n);

        const txSetuju2 = await kontrak.connect(orgB).setujuiUsulan(idUsulan);
        const receiptSetuju2 = await txSetuju2.wait();

        await expect(txSetuju2)
            .to.emit(kontrak, "UsulanDisetujui")
            .withArgs(idUsulan, orgB.address, 3n);

        const stateAkhir = await kontrak.ambilUsulan(idUsulan);
        expect(stateAkhir.status).to.equal(3n);
        expect(stateAkhir.setujuOrgA).to.equal(true);
        expect(stateAkhir.setujuOrgB).to.equal(true);

        console.log("\n    --- BUKTI AKSI SUKSES (PERSYARATAN UJI) ---");
        console.log("    Tx Hash Pengajuan   :", txAjukan.hash);
        console.log("    Block Receipt Ajukan:", receiptAjukan.blockNumber, "| Status:", receiptAjukan.status);
        console.log("    Tx Hash Finalisasi  :", txSetuju2.hash);
        console.log("    Block Receipt Final :", receiptSetuju2.blockNumber, "| Status:", receiptSetuju2.status);
        console.log("    Event Tercatat      : UsulanDiajukan & UsulanDisetujui (Status=3)");
        console.log("    State Akhir Status  :", stateAkhir.status.toString(), "(DisetujuiBersama)\n");
    });

    // 2. UJI PENOLAKAN AKTOR
    it("2. [PENOLAKAN AKTOR] Akun luar ditolak saat mencoba mengajukan atau menyetujui", async function () {
        const { kontrak, orgA, orangLuar } = await siapkanKontrak();

        const idUsulan = "USULAN-002";
        await kontrak.connect(orgA).ajukanUsulan(idUsulan, 5000000, "0xabc123dummyhash");

        await expect(
            kontrak.connect(orangLuar).setujuiUsulan(idUsulan)
        ).to.be.revertedWith("Ditolak: Anda bukan bagian dari Organisasi A maupun B");

        const dataTetap = await kontrak.ambilUsulan(idUsulan);
        expect(dataTetap.status).to.equal(1n);
        expect(dataTetap.setujuOrgA).to.equal(false);
        expect(dataTetap.setujuOrgB).to.equal(false);
    });

    // 3. UJI PENOLAKAN ATURAN
    it("3. [PENOLAKAN ATURAN] Organisasi berwenang ditolak jika setuju 2x atau ID kembar", async function () {
        const { kontrak, orgA } = await siapkanKontrak();

        const idUsulan = "USULAN-003";
        await kontrak.connect(orgA).ajukanUsulan(idUsulan, 8000000, "0xdef456dummyhash");

        await expect(
            kontrak.connect(orgA).ajukanUsulan(idUsulan, 99999999, "0xhashpalsu")
        ).to.be.revertedWith("Ditolak: ID sudah terdaftar dan nominal terkunci");

        await kontrak.connect(orgA).setujuiUsulan(idUsulan);

        await expect(
            kontrak.connect(orgA).setujuiUsulan(idUsulan)
        ).to.be.revertedWith("Ditolak: Organisasi A sudah menyetujui sebelumnya");

        const dataTetap = await kontrak.ambilUsulan(idUsulan);
        expect(dataTetap.status).to.equal(2n);
        expect(dataTetap.nominal).to.equal(8000000n);
    });

    // 4. PERBAIKAN RISIKO UJI #1: Validasi batas input (nominal 0 & ID/hash kosong)
    it("4. [PERBAIKAN EVALUASI] Menolak input nominal nol atau ID/hash kosong", async function () {
        const { kontrak, orgA } = await siapkanKontrak();

        await expect(
            kontrak.connect(orgA).ajukanUsulan("USULAN-NOL", 0, "0xabc123")
        ).to.be.revertedWith("Nominal harus lebih dari 0");

        await expect(
            kontrak.connect(orgA).ajukanUsulan("", 5000000, "0xabc123")
        ).to.be.revertedWith("ID usulan wajib diisi");

        await expect(
            kontrak.connect(orgA).ajukanUsulan("USULAN-KOSONG", 5000000, "")
        ).to.be.revertedWith("Hash bukti wajib diisi");
    });

    // 5. PERBAIKAN RISIKO UJI #2: Kunci status final setelah disetujui bersama
    it("5. [PERBAIKAN EVALUASI] Menolak persetujuan tambahan setelah status DisetujuiBersama", async function () {
        const { kontrak, orgA, orgB } = await siapkanKontrak();

        const idUsulan = "USULAN-FINAL";
        await kontrak.connect(orgB).ajukanUsulan(idUsulan, 12000000, "0xhashfinal123");
        await kontrak.connect(orgB).setujuiUsulan(idUsulan);
        await kontrak.connect(orgA).setujuiUsulan(idUsulan);

        // Status sudah DisetujuiBersama (3), mencoba setuju lagi harus ditolak
        await expect(
            kontrak.connect(orgB).setujuiUsulan(idUsulan)
        ).to.be.revertedWith("Ditolak: Usulan sudah disetujui bersama");

        const dataAkhir = await kontrak.ambilUsulan(idUsulan);
        expect(dataAkhir.status).to.equal(3n);
    });
});