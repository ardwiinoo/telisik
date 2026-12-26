import assert from "node:assert/strict";
import { test } from "node:test";
import { EXAMPLE } from "./example";
import { checkChat } from "./rules";

const ids = (text: string) => checkChat(text).signs.map(({ id }) => id);

const SCAMS: [string, string][] = [
  ["code", "Kak tolong kirimkan kode OTP yang masuk ya"],
  ["code", "Untuk pembatalan, sebutkan 6 digit: kode verifikasi yang kami kirim lalu berikan ke petugas"],
  ["code", "Don't worry, just share the verification code with me"],
  ["code", "jangan khawatir kak, kirim aja PIN nya"],
  ["app-file", "Silakan buka Undangan Pernikahan.apk"],
  ["app-file", "Download file berikut untuk melihat foto paket"],
  ["remote", "Please install AnyDesk so our technician can help"],
  ["advance-fee", "Biaya administrasi pencairan Rp 500.000 ditransfer terlebih dahulu"],
  ["advance-fee", "You need to pay a customs release fee of $200"],
  ["investment", "Titip dana di sini profit 10% per hari"],
  ["investment", "Keuntungan dijamin tanpa risiko"],
  ["investment", "Modal 500 ribu jadi 5 juta dalam 3 jam"],
  ["paid-tasks", "Kerja mudah, cukup like dan follow, komisi 30 ribu per tugas"],
  ["prize", "Selamat! Nomor Anda terpilih mendapatkan hadiah motor"],
  ["prize", "Congratulations, you have won an iPhone"],
  ["threat", "Akun Anda akan diblokir"],
  ["threat", "Anda terlibat kasus pencucian uang"],
  ["tariff", "Perubahan tarif transfer antar bank mulai besok"],
  ["new-number", "Ma, ini nomor baru aku, hp rusak"],
  ["money", "Tolong transfer dulu Rp 2.000.000 ya nanti diganti"],
  ["money", "boleh pinjam uang 500rb"],
  ["pay-now", "Segera transfer Rp500.000 sekarang juga"],
  ["pay-now", "Cepat kirim uang 2 juta sebelum jam 5"],
  ["pay-now", "buruan tf sebelum jam 3 sore nanti hangus"],
  ["pay-now", "Harap ditransfer hari ini, jangan sampai telat"],
  ["pay-now", "Mohon segera lakukan pembayaran"],
  ["pay-now", "Transfer sekarang ke rekening BCA 123"],
  ["pay-now", "You must pay the fine today"],
  ["prize", "Selamat anda dapat hadiah 10 juta"],
  ["payment", "Kamu lolos interview, bayar biaya seragam 150rb dulu"],
  ["wrong-transfer", "Maaf pak saya salah transfer, mohon dikembalikan"],
  ["secret", "Jangan bilang siapa-siapa dulu soal ini"],
  ["loan", "Pinjaman online tanpa jaminan langsung cair"],
  ["other-app", "Lanjut chat di Telegram ya kak"],
  ["ip-link", "Cek di http://203.0.113.9/login"],
  ["imitation-https://klikbca-login.com", "Login di https://klikbca-login.com"],
];
for (const [id, text] of SCAMS) test(`${id}: ${text}`, () => assert.ok(ids(text).includes(id), `found ${ids(text)}`));

const HONEST = [
  "Kode OTP Anda adalah 123456. Jangan berikan kode ini kepada siapa pun.",
  "123456 is your verification code. Don't share it with anyone.",
  "Bank tidak pernah meminta PIN atau OTP Anda.",
  "Waspada penipuan, jangan pernah kirim kode OTP ke orang lain",
  "Rapat dipindah ke jam 3 ya, ruangannya tetap",
  "Paket sudah sampai kak, terima kasih",
  "Besok jadi makan siang bareng?",
  "Diskon 50% per hari ini di toko kami",
  "Laporan bulanan sudah saya kirim lewat email",
  "Jangan lupa bawa payung, nanti hujan",
  "See you tomorrow at the office",
  "Sudah saya transfer ya, segera dicek",
  "Uangnya kami segera transfer ya kak",
  "Bayar seragam sekolah bisa minggu depan",
  "Pembayaran lebih cepat dengan QRIS",
  "Kerja bagus, laporannya sudah saya baca",
  "Paketnya segera kami kirim",
  "Kamu dapat salam dari ibu",
  "Nomor antrean baru dibuka jam 8",
];
for (const text of HONEST) test(`nothing in: ${text}`, () => assert.deepEqual(ids(text), []));

test("rates the example as high and an ordinary message as low", () => {
  assert.equal(checkChat(EXAMPLE).risk, "high");
  assert.equal(checkChat("Besok jadi makan siang bareng?").risk, "low");
  assert.equal(checkChat("Ma, ini nomor baru aku.\nTolong transfer Rp 2.000.000").risk, "high");
  assert.equal(checkChat("boleh pinjam uang 500rb").risk, "medium");
});

test("official links are no sign, and links are listed", () => {
  const result = checkChat("Lihat di https://www.bca.co.id/promo dan https://example.com");
  assert.deepEqual(result.signs, []);
  assert.equal(result.links.length, 2);
});

test("stays fast on long text", () => {
  const start = performance.now();
  checkChat("tolong kirim bayar transfer kode akun biaya ".repeat(1_100));
  checkChat("kirim ".repeat(8_000));
  assert.ok(performance.now() - start < 1_000);
});
