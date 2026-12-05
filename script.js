// Translator Huruf — sandi sampai 4 level
// Level 1:   hanya huruf PERTAMA kata sandi yang dipakai. Semua huruf pesan
//            digeser sama jauhnya (A=0, B=1, ... Z=25).
// Level 2-4: SEMUA huruf kata sandi dipakai bergiliran. Setiap huruf pesan
//            digeser sesuai huruf kunci pada gilirannya; kunci diulang dari
//            awal kalau pesannya lebih panjang.
// Level yang kosong menghentikan sandi: level sesudahnya tidak dipakai.
// Decode membuka dari luar ke dalam: level tertinggi dulu, turun ke Level 1.

const JUMLAH_LEVEL = 4;

// Ambil huruf A-Z saja dari kata sandi, lalu ubah jadi angka lompat
function hurufKeLompat(kata) {
    return kata.toUpperCase().replace(/[^A-Z]/g, '').split('').map(h => h.charCodeAt(0) - 65);
}

// Geser satu huruf sejauh "langkah" (boleh negatif untuk mundur)
function geser(huruf, langkah) {
    const posisi = huruf.charCodeAt(0) - 65;
    const baru = ((posisi + langkah) % 26 + 26) % 26;
    return String.fromCharCode(baru + 65);
}

function adalahHuruf(c) {
    return c >= 'A' && c <= 'Z';
}

// Level 1: satu angka lompat untuk semua huruf
function sandiLevel1(teks, lompat, arah) {
    let hasil = '';
    for (const c of teks) {
        hasil += adalahHuruf(c) ? geser(c, lompat * arah) : c;
    }
    return hasil;
}

// Level 2: angka lompat bergiliran mengikuti huruf kata sandi.
// Spasi, angka, dan tanda baca tidak memakai giliran kunci.
function sandiLevel2(teks, daftarLompat, arah) {
    let hasil = '';
    let giliran = 0;
    for (const c of teks) {
        if (adalahHuruf(c)) {
            const lompat = daftarLompat[giliran % daftarLompat.length];
            hasil += geser(c, lompat * arah);
            giliran++;
        } else {
            hasil += c;
        }
    }
    return hasil;
}

function ambilMode() {
    const pilihan = document.querySelector('input[name="mode"]:checked');
    return pilihan ? pilihan.value : 'CODE';
}

// Baca semua kolom sandi: [[lompat...], [lompat...], ...] untuk level 1-4
function bacaSemuaKunci() {
    const semua = [];
    for (let i = 1; i <= JUMLAH_LEVEL; i++) {
        semua.push(hurufKeLompat(document.getElementById('kunci' + i).value));
    }
    return semua;
}

// Berapa level yang aktif: berhenti di level kosong pertama
function hitungLevelAktif(semuaKunci) {
    let aktif = 0;
    while (aktif < semuaKunci.length && semuaKunci[aktif].length > 0) {
        aktif++;
    }
    return aktif;
}

function aturInfo(el, teks, peringatan) {
    el.textContent = teks;
    el.className = peringatan ? 'info peringatan' : 'info';
}

// Info kecil di bawah setiap kolom sandi, plus ringkasan level yang dipakai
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
        } else if (i === 0) {
            if (kunci[0] === 0) {
                aturInfo(info, 'First letter A = shift 0, so Level 1 changes nothing.', true);
            } else {
                aturInfo(info, 'Every letter shifts ' + kunci[0] + ' steps (A → ' + String.fromCharCode(65 + kunci[0]) + ').', false);
            }
        } else if (kunci.includes(0)) {
            aturInfo(info, 'Contains the letter A (shift 0): message letters on that turn stay unchanged at this level.', true);
        } else {
            aturInfo(info, 'Rotating shifts: ' + kunci.join(', ') + '.', false);
        }
    }

    const ringkasan = document.getElementById('ringkasan');
    if (aktif === 0) {
        ringkasan.textContent = '';
    } else {
        const urutan = [];
        for (let i = 1; i <= aktif; i++) urutan.push('Level ' + i);
        ringkasan.textContent = 'Using ' + aktif + (aktif === 1 ? ' level: ' : ' levels: ') + urutan.join(' → ') + '.';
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

    const inputText = document.getElementById('inputText').value.toUpperCase();
    const semuaKunci = bacaSemuaKunci();
    const aktif = hitungLevelAktif(semuaKunci);
    const mode = ambilMode();

    if (aktif === 0) {
        tampilkanHasil('Fill in Level 1 first (at least one letter).', true);
        return;
    }

    tampilkanHasil(prosesSandi(inputText, semuaKunci.slice(0, aktif), mode), false);
}

// Jalankan semua level aktif. Code: Level 1 → terakhir. Decode: terakhir → Level 1.
function prosesSandi(teks, kunciAktif, mode) {
    const jalankan = (t, i, arah) => i === 0
        ? sandiLevel1(t, kunciAktif[0][0], arah)
        : sandiLevel2(t, kunciAktif[i], arah);

    let hasil = teks;
    if (mode === 'CODE') {
        for (let i = 0; i < kunciAktif.length; i++) hasil = jalankan(hasil, i, 1);
    } else {
        for (let i = kunciAktif.length - 1; i >= 0; i--) hasil = jalankan(hasil, i, -1);
    }
    return hasil;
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
