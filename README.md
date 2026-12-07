# Enlayr

**Secrets, Layered.**

Enlayr locks a message under up to four cipher layers, then unlocks it again with the same keys. It also has a modern AES mode for messages that must stay truly secret.

**Try it:** [enlayr.github.io](https://enlayr.github.io)

## How to use

1. Choose a **Method**: *Layered* or *AES*.
2. Choose a **Direction**: *Lock* to hide a message, *Unlock* to reveal one.
3. Fill in your key or keys, type or paste the message, and press the button.
4. Copy the result, or save it as a "secret telegram" image.

To unlock a message, the receiver needs the same method and exactly the same keys.

## The layers

| Level | Cipher | What it does |
|---|---|---|
| 1 | Vigenère | Shifts every letter, using each letter of the key in turn |
| 2 | Mixed alphabet | Swaps letters using a table shuffled from the key |
| 3 | Columnar transposition | Keeps the letters but scrambles their order |
| 4 | ADFGVX | Splits each letter into two symbols (A D F G V X), then scrambles them |

Each level needs its own key. Leaving a level empty stops the chain there. Unlocking runs the levels in reverse, from the highest level back to Level 1.

## Layered vs. AES

- **Layered** uses classic, historical ciphers. It is great for fun, games and learning, but a computer can break it, so do not use it for real secrets.
- **AES** uses AES-256-GCM with a key derived by PBKDF2 (250,000 rounds). Use it for messages that must stay private, and share the key privately.

Everything runs in your browser. Messages and keys are never sent anywhere.

## Built with

Plain HTML, CSS and JavaScript, plus the Web Crypto API for AES. The site is hosted on GitHub Pages.

---

by : Meowing
