const fubarCode = {
    A: 'F', B: 'G', C: 'H', D: 'I', E: 'J', F: 'K', G: 'L', H: 'M',
    I: 'N', J: 'O', K: 'P', L: 'Q', M: 'R', N: 'S', O: 'T', P: 'U',
    Q: 'V', R: 'W', S: 'X', T: 'Y', U: 'Z', V: 'A', W: 'B', X: 'C',
    Y: 'D', Z: 'E'
};

const meowingCode = {
    A: 'M', B: 'N', C: 'O', D: 'P', E: 'Q', F: 'R', G: 'S', H: 'T',
    I: 'U', J: 'V', K: 'W', L: 'X', M: 'Y', N: 'Z', O: 'A', P: 'B',
    Q: 'C', R: 'D', S: 'E', T: 'F', U: 'G', V: 'H', W: 'I', X: 'J',
    Y: 'K', Z: 'L'
};

const zolaCode = {
    A: 'Z', B: 'A', C: 'B', D: 'C', E: 'D', F: 'E', G: 'F', H: 'G',
    I: 'H', J: 'I', K: 'J', L: 'K', M: 'L', N: 'M', O: 'N', P: 'O',
    Q: 'P', R: 'Q', S: 'R', T: 'S', U: 'T', V: 'U', W: 'V', X: 'W',
    Y: 'X', Z: 'Y'
};

const gudutCode = {
    A: 'G', B: 'H', C: 'I', D: 'J', E: 'K', F: 'L', G: 'M', H: 'N',
    I: 'O', J: 'P', K: 'Q', L: 'R', M: 'S', N: 'T', O: 'U', P: 'V',
    Q: 'W', R: 'X', S: 'Y', T: 'Z', U: 'A', V: 'B', W: 'C', X: 'D',
    Y: 'E', Z: 'F'
};

const kodeList = {
    FUBAR: fubarCode,
    MEOWING: meowingCode,
    ZOLA: zolaCode,
    GUDUT: gudutCode
};

// Membalik tabel kode untuk decode (mis. F → A pada FUBAR)
function balikKode(code) {
    const hasil = {};
    for (const huruf in code) {
        hasil[code[huruf]] = huruf;
    }
    return hasil;
}

function translateText() {
    const inputText = document.getElementById('inputText').value.toUpperCase();
    const kodeSelect = document.getElementById('kodeSelect').value;

    // Nilai pilihan berbentuk "CODE:FUBAR" atau "DECODE:FUBAR"
    const [mode, nama] = kodeSelect.split(':');
    let code = kodeList[nama];
    if (mode === 'DECODE') {
        code = balikKode(code);
    }

    let translatedText = '';

    for (let char of inputText) {
        if (code[char]) {
            translatedText += code[char];
        } else {
            translatedText += char; // Jika bukan huruf, biarkan tetap
        }
    }

    document.getElementById('resultText').textContent = translatedText;
    document.getElementById('copyButton').disabled = translatedText === '';
}

function copyResult() {
    const text = document.getElementById('resultText').textContent;
    const button = document.getElementById('copyButton');
    if (!text) return;

    const tandaiTersalin = () => {
        button.textContent = 'Tersalin!';
        setTimeout(() => { button.textContent = 'Salin'; }, 1500);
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
        alert('Gagal menyalin. Silakan salin manual.');
    }
    document.body.removeChild(area);
}
