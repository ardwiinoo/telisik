import assert from "node:assert/strict";
import { test } from "node:test";
import { checkText } from "./text-rules";

const ids = (text: string) => checkText(text).map((sign) => sign.id);
const all = (texts: string[], id: string, expected: boolean) => {
  for (const text of texts) assert.equal(ids(text).includes(id), expected, text);
};

test("recognises requests for payment", () => {
  all(
    [
      "peserta wajib transfer biaya seragam Rp 350.000",
      "Tidak perlu pengalaman, cukup bayar biaya admin 50rb.",
      "Kami tidak memungut biaya, hanya transfer biaya seragam Rp 200.000 yang akan diganti",
      "Training gratis, biaya id card 75 ribu ditanggung peserta",
      "Silakan setor Rp. 500.000 ke rekening BCA a.n. Budi",
      "Uang jaminan 1 juta dikembalikan setelah 3 bulan",
      "Biaya tiket dan akomodasi dibayar dulu oleh pelamar",
      "Lakukan deposit untuk membuka tugas berikutnya",
      "A refundable training fee of $50 is required.",
      "No experience needed, registration fee IDR 150,000",
      "Please send Rp 300.000 to confirm your interview",
    ],
    "payment",
    true,
  );
});

test("does not take denials, benefits or duties for a request for payment", () => {
  all(
    [
      "Proses rekrutmen tidak dipungut biaya apa pun",
      "Tidak ada biaya pendaftaran maupun pelatihan.",
      "Seluruh proses seleksi tanpa biaya administrasi",
      "Hati-hati penipuan yang meminta uang jaminan!",
      "We never ask for any registration fee.",
      "There is no training fee.",
      "Biaya medical check up ditanggung oleh perusahaan",
      "Tunjangan: transport, makan, biaya pelatihan",
      "Gaji transfer bank Rp 5.000.000 setiap tanggal 25",
      "Staf administrasi: mencatat pembayaran pelanggan dan membuat laporan",
      "Uang makan dan uang transport Rp 50.000 per hari",
    ],
    "payment",
    false,
  );
});

test("quotes the sentence it is based on", () => {
  const [sign] = checkText("Selamat, Anda lolos! Peserta wajib transfer biaya seragam Rp. 350.000 hari ini. Terima kasih.");
  assert.deepEqual(sign.quotes, ["Peserta wajib transfer biaya seragam Rp. 350.000 hari ini."]);
});

test("recognises unlikely pay", () => {
  all(
    [
      "gaji 25 juta per bulan, tanpa pengalaman",
      "Gaji Rp 18.000.000. Minimal lulusan SMA.",
      "Penghasilan 1-3 juta per hari hanya dengan like video",
      "Komisi Rp 1.500.000/hari",
      "Income 800k per day, no experience needed",
    ],
    "salary",
    true,
  );
});

test("accepts normal and well-founded pay", () => {
  all(
    [
      "Gaji 25 juta per bulan, pengalaman minimal 5 tahun",
      "Gaji Rp 5.200.000 per bulan. Tidak perlu pengalaman.",
      "Upah harian Rp 150.000, lulusan SMP",
      "Mengelola omzet 500 juta, tanpa pengalaman. Gaji UMR.",
      "Gaji menarik, hubungi 08123456789. Tanpa pengalaman.",
    ],
    "salary",
    false,
  );
});

test("recognises chat apps, unless the offer warns about them", () => {
  assert.deepEqual(ids("Hubungi admin via Telegram atau WA 0812"), ["telegram", "whatsapp"]);
  assert.deepEqual(ids("Daftar di t.me/lokerhits"), ["telegram"]);
  assert.deepEqual(ids("HRD kami tidak pernah menghubungi lewat Telegram"), []);
});

test("stays fast on a hostile text", () => {
  for (const part of ["biaya ", "transfer ", "tidak ", "rp 1.", "gaji 1.000", "\n", "a"]) {
    const start = performance.now();
    checkText(part.repeat(Math.floor(200_000 / part.length)));
    assert.ok(performance.now() - start < 2_000, part);
  }
});
