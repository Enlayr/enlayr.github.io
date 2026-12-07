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

// Jalankan semua level aktif. Code: Level 1 → terakhir. Decode: terakhir → Level 1.
function prosesSandi(teks, kunciAktif, mode) {
    const aktif = kunciAktif.length;
    const pakaiAcakPosisi = aktif >= 3;
    let t = teks.toUpperCase();
    if (pakaiAcakPosisi) t = t.replace(/[^A-Z0-9]/g, '');

    if (mode === 'CODE') {
        t = sandiVigenere(t, kunciAktif[0], 1);
        if (aktif >= 2) t = sandiSubstitusi(t, kunciAktif[1], 1);
        if (aktif >= 3) t = transposisi(t, kunciAktif[2]);
        if (aktif >= 4) t = sandiADFGVX(t, kunciAktif[3]);
        return pakaiAcakPosisi ? kelompokLima(t) : t;
    }

    if (aktif >= 4) t = bukaADFGVX(t, kunciAktif[3]);
    if (aktif >= 3) t = bukaTransposisi(t, kunciAktif[2]);
    if (aktif >= 2) t = sandiSubstitusi(t, kunciAktif[1], -1);
    return sandiVigenere(t, kunciAktif[0], -1);
}

// ===== Tampilan =====
function ambilMode() {
    const pilihan = document.querySelector('input[name="mode"]:checked');
    return pilihan ? pilihan.value : 'CODE';
}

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

function tampilkanHasil(teks, galat) {
    const result = document.getElementById('resultText');
    result.textContent = teks;
    result.classList.toggle('galat', !!galat);
    document.getElementById('copyButton').disabled = galat || teks === '';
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
    tampilkanHasil('', false);
}

function lihatKunci(kotak) {
    document.getElementById('kunciAes').type = kotak.checked ? 'text' : 'password';
}

async function prosesAes(mode) {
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
        tampilkanHasil('Fill in Level 1 first (at least one letter).', true);
        return;
    }

    try {
        tampilkanHasil(prosesSandi(inputText, semuaKunci.slice(0, aktif), modeSekarang), false);
    } catch (e) {
        tampilkanHasil('This is not a Level 4 message. Check that the same levels are filled in as when it was coded.', true);
    }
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
