# crypto-lab-dead-sea-cipher

## What It Is

A browser-based cryptographic history demo that walks the full arc of cryptographic history — from Atbash (~600 BCE) through AES (FIPS 197, 2001 CE) in GCM mode (NIST SP 800-38D, 2007 CE). The Caesar panel also implements the affine cipher, including inverse checks, collisions, all 312 keys and known-letter recovery. The historical exercises show cipher weaknesses and the consequences of reusing a one-time pad. The final exercise shows authenticated decryption rejecting modified data. A Python Challenge lets students recover fresh affine keys and measure the exact-key success rate.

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
- **Vigenère is broken by period detection.** Kasiski examination and the index of coincidence propose candidate periods; testing the resulting Caesar columns with frequency analysis can recover the key on suitable ciphertext.
- **One-time-pad key reuse is catastrophic.** Reusing a pad turns it into a two-time pad; XORing two ciphertexts cancels the key and exposes both messages to crib-dragging.
- **Confidentiality without integrity is not enough.** Classical ciphers provide no authentication, so a ciphertext can be altered undetected — the lesson that motivates authenticated encryption (AES-256-GCM) at the end of the timeline.

## Real-World Usage

- The ciphers in this demo are primarily of historical and educational value; the classical ones are obsolete for protecting real data.
- Substitution and Vigenère-style ciphers persist in puzzles, CTF challenges, and teaching exercises for cryptanalysis fundamentals.
- The one-time pad, when keys are truly random, single-use, and as long as the message, remains the textbook example of information-theoretic perfect secrecy.
- AES is the block cipher. The final panel separately applies GCM's authenticated-encryption construction and IV requirements; it demonstrates one browser exercise, not a complete application protocol.

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-dead-sea-cipher
cd crypto-lab-dead-sea-cipher/demos/dead-sea-cipher
npm install
npm run dev
```

## Python Challenge Kit

The Challenge asks for a Python program that finds the affine key (a, b) of a fresh ciphertext. Each game draws a random key and a random text of at least 300 letters (words from ten teaching paragraphs in a new random order), so the public paragraphs cannot be looked up; a random guess wins 1 game in 312. The page links `dead-sea-cipher-python-kit.zip`, built from `demos/dead-sea-cipher/python/`. It contains the same game in Python, a runner that runs the student's program in a separate Python process, the starter, a worked chi-square solution, the page's byte helpers, fixtures, and tests. From that directory, run `python3 run_game.py solutions/chi_square.py --trials 20` or `python3 -m unittest discover -s tests -v`.

## Primary Sources

- **Atbash, Caesar and affine cipher, One-time pad, Full Arc, Challenge.** C. E. Shannon, “Communication Theory of Secrecy Systems*,” Bell System Technical Journal, vol. 28, no. 4, 1949, pp. 656–715. [doi:10.1002/j.1538-7305.1949.tb00928.x](https://doi.org/10.1002/j.1538-7305.1949.tb00928.x) — Atbash: Pages twenty-four through twenty-nine explain why language statistics and small key uncertainty matter to classical secrecy systems. Caesar and affine cipher: The cryptanalysis discussion distinguishes key counting from the statistical structure that a monoalphabetic substitution preserves. One-time pad: Pages forty-four through forty-six state the perfect-secrecy condition and pages fifty-nine through sixty treat key reuse and language redundancy. Full Arc: The secrecy-system framework supplies the boundary between historical frequency attacks, perfect secrecy and computational constructions. Challenge: Background: Shannon’s theory of secrecy systems explains why the statistics of a language help an attacker who can try the keys. (Catalog TP021; Crossref checked 2026-12-13.)
- **One-time pad.** Steven M. Bellovin, “Frank Miller: Inventor of the One-Time Pad,” Cryptologia, vol. 35, no. 3, 2011, pp. 203–222. [doi:10.1080/01611194.2011.583711](https://doi.org/10.1080/01611194.2011.583711) — One-time pad: The historical reconstruction identifies Miller’s surviving 1882 record while separating provenance from later Vernam–Mauborgne influence. (Catalog TP023; Crossref checked 2026-12-13.)
- **Vigenère.** April Lia Hananto, Arip Solehudin, Agung Susilo Yuda Irawan and Bayu Priyatna, “Analyzing the Kasiski Method Against Vigenere Cipher,” arXiv, 2019. [doi:10.48550/arXiv.1912.04519](https://doi.org/10.48550/arXiv.1912.04519) — Vigenère: Pages two through eight work through repeated sequences, distances and candidate keyword lengths rather than treating the first factor as proof. (Catalog ARX-1912.04519v1; Crossref checked 2026-12-13.)
- **AES-256-GCM.** National Institute of Standards and Technology (US), “Advanced Encryption Standard (AES),” Federal Information Processing Standards Publication 197 Update 1, 2023. [doi:10.6028/NIST.FIPS.197-upd1](https://doi.org/10.6028/NIST.FIPS.197-upd1) — AES-256-GCM: Sections three through six define the AES block cipher, its parameters and transformations without turning AES itself into an application protocol. (Catalog CL11485; Crossref checked 2026-12-13.)
- **AES-256-GCM.** M J Dworkin, “Recommendation for block cipher modes of operation :,” NIST Special Publication 800-38D, 2007. [doi:10.6028/NIST.SP.800-38D](https://doi.org/10.6028/NIST.SP.800-38D) — AES-256-GCM: The authenticated-encryption definition and IV requirements separate GCM’s tag guarantee from a generic checksum claim. (Catalog CL11469; Crossref checked 2026-12-13.)

## Related Demos

- [crypto-lab-vigenere-break](https://systemslibrarian.github.io/crypto-lab-vigenere-break/) — breaks the Vigenère cipher with Kasiski examination and index of coincidence.
- [crypto-lab-enigma-forge](https://systemslibrarian.github.io/crypto-lab-enigma-forge/) — rotors, plugboard, and a Bombe-style attack on the Enigma machine.
- [crypto-lab-otp-vault](https://systemslibrarian.github.io/crypto-lab-otp-vault/) — one-time-pad perfect secrecy and the two-time-pad reuse failure.
- [crypto-lab-iron-serpent](https://systemslibrarian.github.io/crypto-lab-iron-serpent/) — modern block ciphers (Serpent, AES-256) that inherit the lessons of this timeline.

## Build & Verify

From `demos/dead-sea-cipher`, run `npm ci`, `npm test` (Vitest, the publishing-control tests and the Python-kit tests), `npm run build`, and `npx playwright test` (all specs). The suites contain **82 Vitest tests**, **2 node:test tests**, **13 Python-kit tests**, and **84 Playwright tests** (19 accessibility + 54 existing claims + 11 Challenge/reading). The affine suite checks all 312 round trips, all 26⁴ known-letter tuples and 2,000 seeded three-pair tuples against independent brute force. `npm run derive:challenge-corpus` measures the worked chi-square solution on one million random-word Challenge texts (0 failures) and writes the shared fixtures. The seven affine/Challenge accessibility states are scanned at 1280px, 380px and, where applicable, 320px. `node scripts/check-affine-mutations.mjs` (from the repository root) proves the legacy affine source changes are caught; `npm run test:challenge-mutation` makes 13 deliberate mistakes in the Challenge game (each win condition, the call limit, each answer rule and each kind of fresh randomness) and requires a changed production artifact, the named owner failure, and exact restoration.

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
