const hre = require("hardhat");

function hitungStatistik(angkaArray) {
    const terurut = [...angkaArray].sort((a, b) => a - b);
    const min = terurut[0];
    const max = terurut[terurut.length - 1];
    const tengah = Math.floor(terurut.length / 2);
    const median =
        terurut.length % 2 !== 0
            ? terurut[tengah]
            : (terurut[tengah - 1] + terurut[tengah]) / 2;
    const rentang = max - min;

    return { min, max, median, rentang };
}

async function main() {
    const [orgA, orgB] = await hre.ethers.getSigners();
    const Factory = await hre.ethers.getContractFactory("PersetujuanPengeluaran");
    const kontrak = await Factory.deploy(orgA.address, orgB.address);
    await kontrak.waitForDeployment();

    // Kondisi setara: panjang ID, nominal, dan panjang hash dibuat seragam di tiap ulangan
    const jumlahUlangan = 5;
    const nominalSetara = 10000000;
    const hashSetara = "0x4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a";

    const hasilAjukan = [];
    const hasilSetujui = [];

    console.log("=========================================================================");
    console.log("PENGUKURAN GAS & WAKTU SUBMIT-KE-RECEIPT (5 ULANGAN KONDISI SETARA)");
    console.log("=========================================================================\n");

    // Ukur Operasi Tulis 1: ajukanUsulan (5 ulangan)
    for (let i = 1; i <= jumlahUlangan; i++) {
        const id = `UJI-GAS-0${i}`;
        const t0 = process.hrtime.bigint();
        const tx = await kontrak.connect(orgA).ajukanUsulan(id, nominalSetara, hashSetara);
        const receipt = await tx.wait();
        const t1 = process.hrtime.bigint();

        const waktuMs = Number(t1 - t0) / 1e6;
        const gasUsed = Number(receipt.gasUsed);
        const hargaEfektif = receipt.gasPrice !== null && receipt.gasPrice !== undefined
            ? BigInt(receipt.gasPrice)
            : null;
        const biayaWei = hargaEfektif !== null ? BigInt(gasUsed) * hargaEfektif : null;

        hasilAjukan.push({
            ulangan: i,
            id,
            gasUsed,
            waktuMs: Number(waktuMs.toFixed(3)),
            hargaEfektif: hargaEfektif !== null ? hargaEfektif.toString() : "N/A",
            biayaWei: biayaWei !== null ? biayaWei.toString() : "N/A",
        });
    }

    // Ukur Operasi Tulis 2: setujuiUsulan (5 ulangan pada kondisi setara: persetujuan pertama)
    for (let i = 1; i <= jumlahUlangan; i++) {
        const id = `UJI-GAS-0${i}`;
        const t0 = process.hrtime.bigint();
        const tx = await kontrak.connect(orgA).setujuiUsulan(id);
        const receipt = await tx.wait();
        const t1 = process.hrtime.bigint();

        const waktuMs = Number(t1 - t0) / 1e6;
        const gasUsed = Number(receipt.gasUsed);
        const hargaEfektif = receipt.gasPrice !== null && receipt.gasPrice !== undefined
            ? BigInt(receipt.gasPrice)
            : null;
        const biayaWei = hargaEfektif !== null ? BigInt(gasUsed) * hargaEfektif : null;

        hasilSetujui.push({
            ulangan: i,
            id,
            gasUsed,
            waktuMs: Number(waktuMs.toFixed(3)),
            hargaEfektif: hargaEfektif !== null ? hargaEfektif.toString() : "N/A",
            biayaWei: biayaWei !== null ? biayaWei.toString() : "N/A",
        });
    }

    console.log("--- 1. DATA MENTAH OPERASI TULIS: ajukanUsulan() ---");
    console.table(hasilAjukan);

    const statGasAjukan = hitungStatistik(hasilAjukan.map((x) => x.gasUsed));
    const statWaktuAjukan = hitungStatistik(hasilAjukan.map((x) => x.waktuMs));
    console.log(
        `Ringkasan Gas ajukanUsulan   -> Median: ${statGasAjukan.median} | Rentang: ${statGasAjukan.rentang} | Batas: ${statGasAjukan.min} - ${statGasAjukan.max}`
    );
    console.log(
        `Ringkasan Waktu ajukanUsulan -> Median: ${statWaktuAjukan.median.toFixed(3)} ms | Rentang: ${statWaktuAjukan.rentang.toFixed(3)} ms | Batas: ${statWaktuAjukan.min.toFixed(3)} - ${statWaktuAjukan.max.toFixed(3)} ms\n`
    );

    console.log("--- 2. DATA MENTAH OPERASI TULIS: setujuiUsulan() ---");
    console.table(hasilSetujui);

    const statGasSetujui = hitungStatistik(hasilSetujui.map((x) => x.gasUsed));
    const statWaktuSetujui = hitungStatistik(hasilSetujui.map((x) => x.waktuMs));
    console.log(
        `Ringkasan Gas setujuiUsulan  -> Median: ${statGasSetujui.median} | Rentang: ${statGasSetujui.rentang} | Batas: ${statGasSetujui.min} - ${statGasSetujui.max}`
    );
    console.log(
        `Ringkasan Waktu setujuiUsulan-> Median: ${statWaktuSetujui.median.toFixed(3)} ms | Rentang: ${statWaktuSetujui.rentang.toFixed(3)} ms | Batas: ${statWaktuSetujui.min.toFixed(3)} - ${statWaktuSetujui.max.toFixed(3)} ms\n`
    );

    console.log("Catatan Evaluasi: Latensi submit-ke-receipt di Hardhat lokal (milidetik) TIDAK");
    console.log("boleh disamakan dengan waktu finality produksi pada jaringan mainnet publik.");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});