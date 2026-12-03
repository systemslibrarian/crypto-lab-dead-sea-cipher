# crypto-lab-dead-sea-cipher

## What It Is

A browser-based cryptographic history demo that walks the full arc of cryptographic history — from Atbash (~600 BCE) through AES (FIPS 197, 2001 CE) in GCM mode (NIST SP 800-38D, 2007 CE). The Caesar panel also implements the affine cipher, including inverse checks, collisions, all 312 keys and known-letter recovery. The historical exercises show cipher weaknesses and the consequences of reusing a one-time pad. The final exercise shows authenticated decryption rejecting modified data.

## When to Use It

- Teaching the historical progression of ciphers — substitution, Atbash, Caesar, Vigenère, the one-time pad, and modern AEAD — as one connected narrative.
- Demonstrating live classical attacks (Caesar brute force, Kasiski examination, one-time-pad key reuse) so the weaknesses are seen rather than asserted.
- Showing the contrast between a classical cipher and a modern authenticated cipher (AES-256-GCM tamper detection) at the end of the timeline.
- Do NOT use the classical ciphers here for any real protection — they are historical teaching examples, broken by design, not production cryptography.

## Live Demo

**[systemslibrarian.github.io/crypto-lab-dead-sea-cipher](https://systemslibrarian.github.io/crypto-lab-dead-sea-cipher/)**

The demo steps through the cipher timeline from Atbash and Caesar, through the Vigenère polyalphabetic cipher and the one-time pad, up to AES-256-GCM. Along the way it runs live attacks — Caesar brute force, Kasiski analysis of Vigenère, two-time-pad recovery from one-time-pad key reuse — and finishes by showing AES-256-GCM rejecting a modified ciphertext, the expected outcome of its authentication check.

Frank Miller published a telegraph-code method in 1882 that historians identify as an early one-time-pad description. The date refers to that publication. Whether it influenced the later Vernam–Mauborgne work remains uncertain. [Steven Bellovin, *Frank Miller: Inventor of the One-Time Pad*](https://doi.org/10.1080/01611194.2011.583711)

## What Can Go Wrong

- **Pad randomness depends on the runtime.** The pad generator requires Web Crypto. If it cannot obtain secure random bytes, the lab clears the displayed record and reports the failure. The ordinary encryption panel consumes a pad once, including when the next message has the same length.

- **Monoalphabetic substitution leaks structure.** Atbash, Caesar, and simple substitution preserve letter frequencies, so frequency analysis and brute force over a tiny key space recover the plaintext quickly.
- **Vigenère is broken by period detection.** Once the key length is found (Kasiski examination, index of coincidence), the cipher reduces to several independent Caesar shifts and falls to frequency analysis.
- **One-time-pad key reuse is catastrophic.** Reusing a pad turns it into a two-time pad; XORing two ciphertexts cancels the key and exposes both messages to crib-dragging.
- **Confidentiality without integrity is not enough.** Classical ciphers provide no authentication, so a ciphertext can be altered undetected — the lesson that motivates authenticated encryption (AES-256-GCM) at the end of the timeline.

## Real-World Usage

- The ciphers in this demo are primarily of historical and educational value; the classical ones are obsolete for protecting real data.
- Substitution and Vigenère-style ciphers persist in puzzles, CTF challenges, and teaching exercises for cryptanalysis fundamentals.
- The one-time pad, when keys are truly random, single-use, and as long as the message, remains the textbook example of information-theoretic perfect secrecy.
- AES is the block cipher. The final panel uses GCM for authenticated encryption, as do some TLS 1.3 cipher suites. Storage systems can use a different AES mode, such as XTS-AES for disk-sector confidentiality. [TLS 1.3, Appendix B.4](https://www.rfc-editor.org/rfc/rfc8446.html#appendix-B.4) and [NIST SP 800-38E](https://csrc.nist.gov/pubs/sp/800/38/e/final).

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-dead-sea-cipher
cd crypto-lab-dead-sea-cipher/demos/dead-sea-cipher
npm install
npm run dev
```

## Related Demos

- [crypto-lab-vigenere-break](https://systemslibrarian.github.io/crypto-lab-vigenere-break/) — breaks the Vigenère cipher with Kasiski examination and index of coincidence.
- [crypto-lab-enigma-forge](https://systemslibrarian.github.io/crypto-lab-enigma-forge/) — rotors, plugboard, and a Bombe-style attack on the Enigma machine.
- [crypto-lab-otp-vault](https://systemslibrarian.github.io/crypto-lab-otp-vault/) — one-time-pad perfect secrecy and the two-time-pad reuse failure.
- [crypto-lab-iron-serpent](https://systemslibrarian.github.io/crypto-lab-iron-serpent/) — modern block ciphers (Serpent, AES-256) that inherit the lessons of this timeline.

## Build & Verify

From `demos/dead-sea-cipher`, run `npm ci`, `npm test`, `npm run build`, and `npx playwright test` (all specs). The suites contain **63 Vitest tests**, **2 node:test tests**, and **67 Playwright tests** (17 accessibility + 50 claims). The affine suite checks all 312 round trips, all 26⁴ known-letter tuples and 2,000 seeded three-pair tuples against independent brute force. The five affine accessibility states are scanned at 1280px, 380px and 320px. Expected affine values are arithmetic facts and original examples, not published test vectors. `node scripts/check-affine-mutations.mjs` (from the repository root) proves the source changes are caught: **14/14 mutations killed**, with the exact build artifact restored and the owning test green after every case.

## Historical & Classical Ciphers

| Field | Value |
|-------|-------|
| Coverage | Atbash → Caesar → Vigenère → OTP → AES-256-GCM |
| Time span | ~600 BCE to 2007 CE |
| Scripture connection | Jeremiah 25:26, 51:1, 51:41 |
| Interactive checks | Caesar brute force, Kasiski, OTP key reuse, AES-GCM authentication |
| Educational focus | Historical cipher weaknesses, misuse, and modern authentication |

Narrative companion: [ciphermuseum.com](https://ciphermuseum.com).

---

*Part of the [Crypto Lab](https://crypto-lab.systemslibrarian.dev/) suite.*

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*
