// Enlayr — sandi sampai 4 level, tiap level memakai cara berbeda
// Level 1: Vigenère. SEMUA huruf kata kunci dipakai bergiliran untuk menggeser
//          huruf pesan (A=0, B=1, ... Z=25).
// Level 2: Substitusi tabel acak. Kata kunci dipakai sebagai "benih" untuk
//          mengocok alfabet; tiap huruf diganti, posisinya tetap.
// Level 3: Transposisi kolom. Huruf tetap, urutannya diacak: pesan ditulis per
//          baris, lalu dibaca per kolom sesuai urutan abjad kata kunci.
// Level 4: ADFGVX. Tiap huruf/angka dipecah jadi 2 simbol (A D F G V X) dari
//          kotak 6x6 acak, lalu simbol-simbolnya diacak dengan transposisi kolom.
// Kalau Level 3 atau 4 dipakai, spasi dan tanda baca dibuang dan hasil
// ditampilkan per 5 huruf. Level yang kosong menghentikan sandi.
// Decode membuka dari luar ke dalam: level tertinggi dulu, turun ke Level 1.

const JUMLAH_LEVEL = 4;
const ABJAD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const SIMBOL = 'ADFGVX';

// Ambil huruf A-Z saja dari kata kunci
function bersihkanKunci(kata) {
    return kata.toUpperCase().replace(/[^A-Z]/g, '');
}

function adalahHuruf(c) {
    return c >= 'A' && c <= 'Z';
}

// Geser satu huruf sejauh "langkah" (boleh negatif untuk mundur)
function geser(huruf, langkah) {
    const posisi = huruf.charCodeAt(0) - 65;
    return String.fromCharCode(((posisi + langkah) % 26 + 26) % 26 + 65);
}

// Pengocok yang selalu memberi hasil sama untuk kata kunci yang sama
function buatAcak(teksBenih) {
    let h = 1779033703 ^ teksBenih.length;
    for (let i = 0; i < teksBenih.length; i++) {
        h = Math.imul(h ^ teksBenih.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    let a = (h ^ (h >>> 16)) >>> 0;
    return function () {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function kocok(daftar, teksBenih) {
    const acak = buatAcak(teksBenih);
    const hasil = daftar.slice();
    for (let i = hasil.length - 1; i > 0; i--) {
        const j = Math.floor(acak() * (i + 1));
        [hasil[i], hasil[j]] = [hasil[j], hasil[i]];
    }
    return hasil;
}

// ===== Level 1: Vigenère =====
// Spasi, angka, dan tanda baca tidak memakai giliran kunci.
function sandiVigenere(teks, kunci, arah) {
    let hasil = '';
    let giliran = 0;
    for (const c of teks) {
        if (adalahHuruf(c)) {
            const lompat = kunci.charCodeAt(giliran % kunci.length) - 65;
            hasil += geser(c, lompat * arah);
            giliran++;
        } else {
            hasil += c;
        }
    }
    return hasil;
}

// ===== Level 2: Substitusi tabel acak =====
function tabelAcak(kunci) {
    return kocok(ABJAD.split(''), 'ENLAYR-L2:' + kunci);
}

function sandiSubstitusi(teks, kunci, arah) {
    const tabel = tabelAcak(kunci);
    const peta = {};
    for (let i = 0; i < 26; i++) {
        if (arah > 0) peta[ABJAD[i]] = tabel[i];
        else peta[tabel[i]] = ABJAD[i];
    }
    let hasil = '';
    for (const c of teks) hasil += peta[c] || c;
    return hasil;
}

// ===== Level 3: Transposisi kolom =====
// Urutan baca kolom: sesuai abjad huruf kunci; huruf kembar dari kiri ke kanan.
function urutanKolom(kunci) {
    return kunci.split('')
        .map((h, i) => [h, i])
        .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]))
        .map(x => x[1]);
}

function transposisi(teks, kunci) {
    const n = kunci.length;
    let hasil = '';
    for (const kolom of urutanKolom(kunci)) {
        for (let i = kolom; i < teks.length; i += n) hasil += teks[i];
    }
    return hasil;
}

// Baris terakhir boleh tidak penuh: kolom kiri yang kebagian huruf lebih.
function bukaTransposisi(teks, kunci) {
    const n = kunci.length;
    const baris = Math.floor(teks.length / n);
    const sisa = teks.length % n;
    const hasil = new Array(teks.length);
    let posisi = 0;
    for (const kolom of urutanKolom(kunci)) {
        const panjang = baris + (kolom < sisa ? 1 : 0);
        for (let r = 0; r < panjang; r++) hasil[r * n + kolom] = teks[posisi++];
    }
    return hasil.join('');
}

// ===== Level 4: ADFGVX =====
function kotakADFGVX(kunci) {
    return kocok((ABJAD + '0123456789').split(''), 'ENLAYR-L4:' + kunci);
}

function sandiADFGVX(teks, kunci) {
    const kotak = kotakADFGVX(kunci);
    let pecahan = '';
    for (const c of teks) {
        const i = kotak.indexOf(c);
        if (i >= 0) pecahan += SIMBOL[Math.floor(i / 6)] + SIMBOL[i % 6];
    }
    return transposisi(pecahan, kunci);
}

function bukaADFGVX(teks, kunci) {
    if (!/^[ADFGVX]*$/.test(teks) || teks.length % 2 !== 0) {
        throw new Error('bukan-adfgvx');
    }
    const pecahan = bukaTransposisi(teks, kunci);
    const kotak = kotakADFGVX(kunci);
    let hasil = '';
    for (let i = 0; i < pecahan.length; i += 2) {
        hasil += kotak[SIMBOL.indexOf(pecahan[i]) * 6 + SIMBOL.indexOf(pecahan[i + 1])];
    }
    return hasil;
}

function kelompokLima(teks) {
    return (teks.match(/.{1,5}/g) || []).join(' ');
}

// Jalankan semua level aktif dan catat hasil tiap langkah (untuk animasi).
// Code: Level 1 → terakhir. Decode: terakhir → Level 1.
function prosesSandiLangkah(teks, kunciAktif, mode) {
    const aktif = kunciAktif.length;
    const pakaiAcakPosisi = aktif >= 3;
    let t = teks.toUpperCase();
    if (pakaiAcakPosisi) t = t.replace(/[^A-Z0-9]/g, '');
    const tampil = x => (pakaiAcakPosisi ? kelompokLima(x) : x);
    const langkah = [];

    if (mode === 'CODE') {
        langkah.push({ label: 'Message', ket: pakaiAcakPosisi ? 'Spaces and punctuation removed' : 'Your text', teks: t });
        t = sandiVigenere(t, kunciAktif[0], 1);
        langkah.push({ label: 'Level 1', ket: 'Vigenère: every letter shifted', teks: t });
        if (aktif >= 2) {
            t = sandiSubstitusi(t, kunciAktif[1], 1);
            langkah.push({ label: 'Level 2', ket: 'Mixed alphabet: letters swapped', teks: t });
        }
        if (aktif >= 3) {
            t = transposisi(t, kunciAktif[2]);
            langkah.push({ label: 'Level 3', ket: 'Transposition: order scrambled', teks: tampil(t) });
        }
        if (aktif >= 4) {
            t = sandiADFGVX(t, kunciAktif[3]);
            langkah.push({ label: 'Level 4', ket: 'ADFGVX: split into symbol pairs', teks: tampil(t) });
        }
        return { hasil: tampil(t), langkah };
    }

    langkah.push({ label: 'Coded', ket: 'The message you pasted', teks: tampil(t) });
    if (aktif >= 4) {
        t = bukaADFGVX(t, kunciAktif[3]);
        langkah.push({ label: 'Level 4', ket: 'ADFGVX pairs joined back', teks: tampil(t) });
    }
    if (aktif >= 3) {
        t = bukaTransposisi(t, kunciAktif[2]);
        langkah.push({ label: 'Level 3', ket: 'Original order restored', teks: t });
    }
    if (aktif >= 2) {
        t = sandiSubstitusi(t, kunciAktif[1], -1);
        langkah.push({ label: 'Level 2', ket: 'Letters swapped back', teks: t });
    }
    t = sandiVigenere(t, kunciAktif[0], -1);
    langkah.push({ label: 'Level 1', ket: 'Shifts undone: message revealed', teks: t });
    return { hasil: t, langkah };
}

function prosesSandi(teks, kunciAktif, mode) {
    return prosesSandiLangkah(teks, kunciAktif, mode).hasil;
}

// ===== Animasi lapisan =====
const HURUF_ACAK = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const BATAS_TAMPIL = 140;
let nomorAnimasi = 0;

function potong(teks) {
    return teks.length > BATAS_TAMPIL ? teks.slice(0, BATAS_TAMPIL) + '…' : teks;
}

function geraklah() {
    return !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function acakkanTeks(el, target, nomor) {
    return new Promise(selesai => {
        if (!geraklah()) { el.textContent = target; selesai(); return; }
        const total = target.length;
        const langkahPerFrame = Math.max(1, Math.ceil(total / 28));
        let terbuka = 0;
        const putar = () => {
            if (nomor !== nomorAnimasi) { selesai(); return; }
            terbuka = Math.min(total, terbuka + langkahPerFrame);
            let tampil = target.slice(0, terbuka);
            for (let i = terbuka; i < total; i++) {
                const c = target[i];
                tampil += /[A-Z0-9]/.test(c) ? HURUF_ACAK[Math.floor(Math.random() * HURUF_ACAK.length)] : c;
            }
            el.textContent = tampil;
            if (terbuka < total) setTimeout(putar, 30); else selesai();
        };
        putar();
    });
}

function jeda(ms) {
    return new Promise(r => setTimeout(r, geraklah() ? ms : 0));
}

async function animasikanLapisan(langkah, hasil, mode) {
    const nomor = ++nomorAnimasi;
    const wadah = document.getElementById('lapisan');
    wadah.innerHTML = '';
    wadah.hidden = false;
    tampilkanHasil('', false);

    const baris = langkah.map(l => {
        const el = document.createElement('div');
        el.className = 'lapis';
        const kepala = document.createElement('div');
        kepala.className = 'lapis-kepala';
        const nama = document.createElement('span');
        nama.className = 'lapis-nama';
        nama.textContent = l.label;
        const ket = document.createElement('span');
        ket.className = 'lapis-ket';
        ket.textContent = l.ket;
        kepala.append(nama, ket);
        const isi = document.createElement('div');
        isi.className = 'lapis-isi';
        el.append(kepala, isi);
        wadah.appendChild(el);
        return { el, isi, teks: potong(l.teks) };
    });

    for (let i = 0; i < baris.length; i++) {
        if (nomor !== nomorAnimasi) return;
        baris[i].el.classList.add('aktif');
        if (i === 0) baris[i].isi.textContent = baris[i].teks;
        else await acakkanTeks(baris[i].isi, baris[i].teks, nomor);
        await jeda(260);
    }
    if (nomor !== nomorAnimasi) return;
    tampilkanHasil(hasil, false, mode === 'CODE');
}

// ===== Kartu telegram rahasia =====
let telegramTerakhir = null;

function bungkusBaris(ctx, teks, lebarMaks) {
    const kata = teks.split(/(\s+)/).filter(k => k.trim() !== '');
    const baris = [];
    let sekarang = '';
    for (const k of kata) {
        const coba = sekarang ? sekarang + ' ' + k : k;
        if (ctx.measureText(coba).width <= lebarMaks) {
            sekarang = coba;
        } else {
            if (sekarang) baris.push(sekarang);
            if (ctx.measureText(k).width <= lebarMaks) {
                sekarang = k;
            } else {
                let potongan = '';
                for (const c of k) {
                    if (ctx.measureText(potongan + c).width > lebarMaks) { baris.push(potongan); potongan = ''; }
                    potongan += c;
                }
                sekarang = potongan;
            }
        }
    }
    if (sekarang) baris.push(sekarang);
    return baris;
}

async function buatTelegram(teks, jumlahLevel) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const W = 1080, PAD = 72;
    const WARNA = { latar: '#080F1B', kertas: '#0D1828', garis: 'rgba(50,157,210,0.35)', azure: '#329DD2', putih: '#E6EEF5', redup: 'rgba(230,238,245,0.6)', oranye: '#FF4C2B' };
    const mono = '"JetBrains Mono", "Courier New", monospace';
    const ukur = document.createElement('canvas').getContext('2d');
    ukur.font = '700 44px ' + mono;
    const baris = bungkusBaris(ukur, teks, W - PAD * 2 - 48);
    const tinggiBaris = 66;
    const H = 460 + baris.length * tinggiBaris + 150;

    const kanvas = document.createElement('canvas');
    kanvas.width = W;
    kanvas.height = H;
    const ctx = kanvas.getContext('2d');

    ctx.fillStyle = WARNA.latar;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = WARNA.kertas;
    ctx.strokeStyle = WARNA.garis;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.rect(PAD - 24, PAD - 24, W - (PAD - 24) * 2, H - (PAD - 24) * 2);
    ctx.fill();
    ctx.stroke();

    // Logo blok
    const lx = PAD + 4, ly = PAD + 10, ls = 64;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(lx, ly, ls, ls, 13) : ctx.rect(lx, ly, ls, ls);
    ctx.clip();
    ctx.translate(lx + ls / 2, ly + ls / 2);
    ctx.rotate(-Math.PI / 4);
    const pita = [[WARNA.azure, 0.35], [WARNA.azure, 0.6], [WARNA.oranye, 1], [WARNA.azure, 1], [WARNA.azure, 0.6], [WARNA.azure, 0.35]];
    pita.forEach(([w, a], k) => {
        ctx.globalAlpha = a;
        ctx.fillStyle = w;
        ctx.fillRect(-80, -55 + k * 18.3, 160, 16.6);
    });
    ctx.restore();
    ctx.globalAlpha = 1;

    ctx.textBaseline = 'middle';
    ctx.fillStyle = WARNA.azure;
    ctx.font = '700 40px "Space Grotesk", "Segoe UI", Arial, sans-serif';
    ctx.fillText('ENLAYR  ·  TELEGRAM', lx + ls + 24, ly + ls / 2);

    const tanggal = new Date();
    const dd = String(tanggal.getDate()).padStart(2, '0');
    const mm = String(tanggal.getMonth() + 1).padStart(2, '0');
    ctx.font = '400 28px ' + mono;
    ctx.fillStyle = WARNA.redup;
    ctx.textAlign = 'right';
    ctx.fillText(dd + '.' + mm + '.' + tanggal.getFullYear(), W - PAD, ly + ls / 2);
    ctx.textAlign = 'left';

    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = WARNA.garis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD, 190);
    ctx.lineTo(W - PAD, 190);
    ctx.stroke();

    ctx.font = '400 28px ' + mono;
    ctx.fillStyle = WARNA.redup;
    const metode = jumlahLevel >= 4 ? 'ADFGVX' : jumlahLevel === 3 ? 'TRANSPOSITION' : jumlahLevel === 2 ? 'MIXED ALPHABET' : 'VIGENERE';
    ctx.fillText('LAYERS: ' + jumlahLevel + '  ·  ' + metode, PAD, 250);

    ctx.font = '700 44px ' + mono;
    ctx.fillStyle = WARNA.putih;
    baris.forEach((b, k) => ctx.fillText(b, PAD + 24, 380 + k * tinggiBaris));

    // Stempel TOP SECRET
    ctx.save();
    ctx.translate(W - PAD - 170, 252);
    ctx.rotate(-0.14);
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = WARNA.oranye;
    ctx.fillStyle = WARNA.oranye;
    ctx.lineWidth = 5;
    ctx.setLineDash([]);
    ctx.strokeRect(-150, -38, 300, 76);
    ctx.lineWidth = 2;
    ctx.strokeRect(-140, -28, 280, 56);
    ctx.font = '700 38px "Space Grotesk", "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TOP SECRET', 0, 2);
    ctx.restore();

    const yBawah = 380 + baris.length * tinggiBaris + 30;
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = WARNA.garis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD, yBawah);
    ctx.lineTo(W - PAD, yBawah);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '400 30px "Space Grotesk", "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = WARNA.redup;
    ctx.fillText('Unlock at ', PAD, yBawah + 56);
    const lebarAwal = ctx.measureText('Unlock at ').width;
    ctx.fillStyle = WARNA.azure;
    ctx.font = '700 30px "Space Grotesk", "Segoe UI", Arial, sans-serif';
    ctx.fillText('enlayr.github.io', PAD + lebarAwal, yBawah + 56);

    return new Promise(r => kanvas.toBlob(r, 'image/png'));
}

async function simpanGambar() {
    const tombol = document.getElementById('imageButton');
    if (!telegramTerakhir) return;
    const labelAsli = 'Save as image';
    tombol.textContent = 'Preparing…';
    try {
        const blob = await buatTelegram(telegramTerakhir.teks, telegramTerakhir.level);
        const namaFile = 'enlayr-telegram.png';
        const file = typeof File === 'function' ? new File([blob], namaFile, { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({ files: [file], title: 'Enlayr telegram' });
                tombol.textContent = labelAsli;
                return;
            } catch (e) {
                if (e && e.name === 'AbortError') { tombol.textContent = labelAsli; return; }
            }
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = namaFile;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        tombol.textContent = 'Saved!';
        setTimeout(() => { tombol.textContent = labelAsli; }, 1500);
    } catch (e) {
        tombol.textContent = labelAsli;
        alert('Could not create the image on this browser.');
    }
}

// ===== Tampilan =====
// Dua pilihan terpisah: Metode (Layered / AES) dan Arah (Lock / Unlock).
// Digabung lagi jadi satu kode mode yang dipakai di seluruh skrip.
function ambilMode() {
    const metode = document.querySelector('input[name="metode"]:checked');
    const arah = document.querySelector('input[name="arah"]:checked');
    const aes = metode && metode.value === 'AES';
    const buka = arah && arah.value === 'UNLOCK';
    if (aes) return buka ? 'AES_DECODE' : 'AES';
    return buka ? 'DECODE' : 'CODE';
}

const PENJELASAN = {
    CODE: 'Layered: hide your message under up to 4 classic cipher layers. Fun and historical, not for real secrets.',
    DECODE: 'Layered: fill in the same keys that were used to lock the message, then paste it below.',
    AES: 'AES: modern, bank-grade encryption. Use this for messages that must stay secret.',
    AES_DECODE: 'AES: enter the same secret key that was used to lock the message, then paste it below.'
};

function bacaSemuaKunci() {
    const semua = [];
    for (let i = 1; i <= JUMLAH_LEVEL; i++) {
        semua.push(bersihkanKunci(document.getElementById('kunci' + i).value));
    }
    return semua;
}

// Berapa level yang aktif: berhenti di level kosong pertama
function hitungLevelAktif(semuaKunci) {
    let aktif = 0;
    while (aktif < semuaKunci.length && semuaKunci[aktif].length > 0) aktif++;
    return aktif;
}

function aturInfo(el, teks, peringatan) {
    el.textContent = teks;
    el.className = peringatan ? 'info peringatan' : 'info';
}

function infoLevel(i, kunci) {
    if (i === 0) {
        if (/^A+$/.test(kunci)) return ['Only the letter A (shift 0): Level 1 changes nothing.', true];
        const lompat = kunci.split('').map(h => h.charCodeAt(0) - 65).join(', ');
        if (kunci.includes('A')) return ['Rotating shifts: ' + lompat + '. The letter A means shift 0, so some letters stay unchanged.', true];
        return ['Rotating shifts: ' + lompat + '.', false];
    }
    if (i === 1) {
        const t = tabelAcak(kunci);
        return ['Letters swapped by a table from this key: A→' + t[0] + ', B→' + t[1] + ', C→' + t[2] + ' …', false];
    }
    if (i === 2) {
        if (kunci.length < 2) return ['Use at least 2 letters: 1 column cannot reorder anything.', true];
        const urut = urutanKolom(kunci);
        const nomor = new Array(kunci.length);
        urut.forEach((kolom, ke) => { nomor[kolom] = ke + 1; });
        return [kunci.length + ' columns, read in order ' + nomor.join('-') + '.', false];
    }
    if (kunci.length < 2) return ['Use at least 2 letters so the symbols get reordered.', true];
    return ['Each letter becomes 2 of A D F G V X, then reordered in ' + kunci.length + ' columns. The result is twice as long.', false];
}

// Info kecil di bawah setiap kolom kunci, plus ringkasan level yang dipakai
function cekKunci() {
    const semuaKunci = bacaSemuaKunci();
    const aktif = hitungLevelAktif(semuaKunci);

    for (let i = 0; i < JUMLAH_LEVEL; i++) {
        const kunci = semuaKunci[i];
        const info = document.getElementById('info' + (i + 1));
        if (kunci.length === 0) {
            aturInfo(info, '', false);
        } else if (i >= aktif) {
            aturInfo(info, 'Not used, because Level ' + (aktif + 1) + ' is empty.', true);
        } else {
            const [teks, peringatan] = infoLevel(i, kunci);
            aturInfo(info, teks, peringatan);
        }
    }

    const ringkasan = document.getElementById('ringkasan');
    if (aktif === 0) {
        ringkasan.textContent = '';
    } else {
        const urutan = [];
        for (let i = 1; i <= aktif; i++) urutan.push('Level ' + i);
        let teks = 'Using ' + aktif + (aktif === 1 ? ' level: ' : ' levels: ') + urutan.join(' → ') + '.';
        if (aktif >= 3) teks += ' Spaces and punctuation are removed; the result comes in groups of 5.';
        ringkasan.textContent = teks;
    }
}

function tampilkanHasil(teks, galat, bisaGambar) {
    const result = document.getElementById('resultText');
    result.textContent = teks;
    result.classList.toggle('galat', !!galat);
    document.getElementById('copyButton').disabled = galat || teks === '';
    const tombolGambar = document.getElementById('imageButton');
    if (tombolGambar) {
        const tampil = !!bisaGambar && !galat && teks !== '';
        tombolGambar.hidden = !tampil;
        telegramTerakhir = tampil ? { teks, level: hitungLevelAktif(bacaSemuaKunci()) } : null;
    }
}

// ===== Mode AES (AES-256-GCM, kunci diturunkan dengan PBKDF2) =====
// Format hasil: base64( salt[16] | iv[12] | ciphertext+tag )
const AES_ITERASI = 250000;

function keBase64(bytes) {
    let biner = '';
    for (let i = 0; i < bytes.length; i++) biner += String.fromCharCode(bytes[i]);
    return btoa(biner);
}

function dariBase64(teks) {
    const biner = atob(teks.replace(/\s+/g, ''));
    const bytes = new Uint8Array(biner.length);
    for (let i = 0; i < biner.length; i++) bytes[i] = biner.charCodeAt(i);
    return bytes;
}

async function turunkanKunci(kataSandi, salt) {
    const bahan = await crypto.subtle.importKey('raw', new TextEncoder().encode(kataSandi), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: salt, iterations: AES_ITERASI, hash: 'SHA-256' },
        bahan,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
}

async function aesKunci(teks, kataSandi) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const kunci = await turunkanKunci(kataSandi, salt);
    const sandi = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, kunci, new TextEncoder().encode(teks)));
    const gabung = new Uint8Array(salt.length + iv.length + sandi.length);
    gabung.set(salt, 0);
    gabung.set(iv, salt.length);
    gabung.set(sandi, salt.length + iv.length);
    return keBase64(gabung);
}

async function aesBuka(teksSandi, kataSandi) {
    const data = dariBase64(teksSandi);
    if (data.length < 16 + 12 + 16) throw new Error('too short');
    const kunci = await turunkanKunci(kataSandi, data.slice(0, 16));
    const polos = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(16, 28) }, kunci, data.slice(28));
    return new TextDecoder().decode(polos);
}

function gantiMode() {
    const mode = ambilMode();
    const aes = mode === 'AES' || mode === 'AES_DECODE';
    document.getElementById('panelEnlayr').hidden = aes;
    document.getElementById('panelAes').hidden = !aes;
    document.getElementById('inputText').placeholder = mode === 'AES_DECODE' || mode === 'DECODE'
        ? 'Paste the coded message here...'
        : 'Type your message here...';
    document.getElementById('convertButton').textContent =
        mode === 'DECODE' || mode === 'AES_DECODE' ? 'Unlock message' : 'Lock message';
    document.getElementById('penjelasanMetode').textContent = PENJELASAN[mode];
    document.getElementById('kunciAes').placeholder = mode === 'AES_DECODE' ? 'Enter the secret key' : 'Choose a strong key';
    nomorAnimasi++;
    document.getElementById('lapisan').hidden = true;
    tampilkanHasil('', false);
}

function lihatKunci(kotak) {
    document.getElementById('kunciAes').type = kotak.checked ? 'text' : 'password';
}

async function prosesAes(mode) {
    nomorAnimasi++;
    document.getElementById('lapisan').hidden = true;
    const teks = document.getElementById('inputText').value;
    const kataSandi = document.getElementById('kunciAes').value;

    if (!window.crypto || !crypto.subtle) {
        tampilkanHasil('AES needs a secure (https) page. Please open Enlayr from its https address.', true);
        return;
    }
    if (kataSandi === '') {
        tampilkanHasil('Fill in the secret key first.', true);
        return;
    }
    if (teks.trim() === '') {
        tampilkanHasil(mode === 'AES' ? 'Type a message first.' : 'Paste the coded message first.', true);
        return;
    }

    tampilkanHasil(mode === 'AES' ? 'Locking…' : 'Unlocking…', true);
    try {
        const hasil = mode === 'AES' ? await aesKunci(teks, kataSandi) : await aesBuka(teks.trim(), kataSandi);
        tampilkanHasil(hasil, false);
    } catch (e) {
        tampilkanHasil('Could not open this message. The key is wrong, or the message was changed.', true);
    }
}

function translateText() {
    const modeSekarang = ambilMode();
    if (modeSekarang === 'AES' || modeSekarang === 'AES_DECODE') {
        prosesAes(modeSekarang);
        return;
    }

    const inputText = document.getElementById('inputText').value;
    const semuaKunci = bacaSemuaKunci();
    const aktif = hitungLevelAktif(semuaKunci);

    if (aktif === 0) {
        nomorAnimasi++;
        document.getElementById('lapisan').hidden = true;
        tampilkanHasil('Fill in Level 1 first (at least one letter).', true);
        return;
    }

    let hasilSandi;
    try {
        hasilSandi = prosesSandiLangkah(inputText, semuaKunci.slice(0, aktif), modeSekarang);
    } catch (e) {
        nomorAnimasi++;
        document.getElementById('lapisan').hidden = true;
        tampilkanHasil('This is not a Level 4 message. Check that the same levels are filled in as when it was coded.', true);
        return;
    }
    animasikanLapisan(hasilSandi.langkah, hasilSandi.hasil, modeSekarang);
}

function copyResult() {
    const text = document.getElementById('resultText').textContent;
    const button = document.getElementById('copyButton');
    if (!text) return;

    const tandaiTersalin = () => {
        button.textContent = 'Copied!';
        setTimeout(() => { button.textContent = 'Copy'; }, 1500);
    };

    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(tandaiTersalin).catch(() => salinCadangan(text, tandaiTersalin));
    } else {
        salinCadangan(text, tandaiTersalin);
    }
}

// Cara lama untuk browser yang tidak mendukung navigator.clipboard
function salinCadangan(text, selesai) {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
        document.execCommand('copy');
        selesai();
    } catch (e) {
        alert('Could not copy. Please copy it manually.');
    }
    document.body.removeChild(area);
}

// ===== Sambungkan tombol & kolom ke fungsinya =====
// Semua perilaku diatur di sini, jadi index.html cukup berisi struktur halaman.
function pasangPerilaku() {
    document.querySelectorAll('input[name="metode"], input[name="arah"]')
        .forEach(pilihan => pilihan.addEventListener('change', gantiMode));
    for (let i = 1; i <= JUMLAH_LEVEL; i++) {
        document.getElementById('kunci' + i).addEventListener('input', cekKunci);
    }
    document.getElementById('lihatKunci').addEventListener('change', e => lihatKunci(e.target));
    document.getElementById('convertButton').addEventListener('click', translateText);
    document.getElementById('copyButton').addEventListener('click', copyResult);
    document.getElementById('imageButton').addEventListener('click', simpanGambar);
    gantiMode();
}

pasangPerilaku();
