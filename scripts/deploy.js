const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    // Ambil 3 akun simulasi dari Hardhat
    const [orgA, orgB, orangLuar] = await hre.ethers.getSigners();

    console.log("Menyalakan smart contract PersetujuanPengeluaran...");
    const Factory = await hre.ethers.getContractFactory("PersetujuanPengeluaran");
    const kontrak = await Factory.deploy(orgA.address, orgB.address);
    await kontrak.waitForDeployment();

    const alamatKontrak = await kontrak.getAddress();
    console.log("Berhasil! Kontrak aktif di alamat:", alamatKontrak);
    console.log("Akun Organisasi A :", orgA.address);
    console.log("Akun Organisasi B :", orgB.address);
    console.log("Akun Orang Luar   :", orangLuar.address);

    // Masukkan 1 data dummy awal agar layar UI langsung punya contoh saat dibuka
    const dataDummyPath = path.join(__dirname, "..", "data", "dummy-usulan.json");
    const daftarDummy = JSON.parse(fs.readFileSync(dataDummyPath, "utf8"));
    const contohPertama = daftarDummy[0];

    const tx = await kontrak
        .connect(orgA)
        .ajukanUsulan(contohPertama.idUsulan, contohPertama.nominal, contohPertama.hashBukti);
    await tx.wait();
    console.log("Data dummy awal berhasil dimasukkan:", contohPertama.idUsulan);

    // Simpan alamat kontrak & daftar tombol (ABI) ke folder ui/ agar UI otomatis terhubung
    const artifact = await hre.artifacts.readArtifact("PersetujuanPengeluaran");
    const folderUi = path.join(__dirname, "..", "ui");
    if (!fs.existsSync(folderUi)) {
        fs.mkdirSync(folderUi, { recursive: true });
    }

    const infoKontrak = {
        alamatKontrak: alamatKontrak,
        organisasiA: orgA.address,
        organisasiB: orgB.address,
        orangLuar: orangLuar.address,
        abi: artifact.abi,
    };

    fs.writeFileSync(
        path.join(folderUi, "contract-info.json"),
        JSON.stringify(infoKontrak, null, 2)
    );
    console.log("File penghubung UI berhasil dibuat di: ui/contract-info.json");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});