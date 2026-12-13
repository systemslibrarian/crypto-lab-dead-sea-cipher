# Dead Sea Cipher

## What It Is

Dead Sea Cipher is a browser-based interactive demo covering five eras of cryptographic history: Atbash (a simple Hebrew letter-substitution cipher from ~600 BCE), Caesar cipher (shift cipher), Vigenère cipher (polyalphabetic substitution), the One-Time Pad (XOR with a truly random key), and AES-256-GCM (authenticated symmetric encryption via the Web Crypto API with PBKDF2-SHA256 key derivation at 200,000 iterations). The classical exercises illustrate cipher weaknesses and one-time-pad reuse. The modern exercise uses Web Crypto and shows authenticated decryption rejecting a modified ciphertext. A shared Python Challenge asks students to recover the exact affine key for fresh ciphertexts and reports measured success with an interval.

The attacks aren't just asserted — they're *visualized*: the Caesar histogram slides until its peak snaps onto E (that offset is the key), Kasiski color-highlights repeated ciphertext trigrams and factors their gaps down to the key length, the one-time-pad panel stacks C1/C2/P1/P2 as byte-aligned rows and lights up the identity `C1⊕C2 = P1⊕P2`, and the "peek inside" GCM panel runs GHASH for real in GF(2^128) over the ciphertext on screen, recomputing the very tag Web Crypto sealed with and then reporting exactly how many of its 128 bits move when the learner flips a bit of their choosing. A single Index of Coincidence "leakage meter" is threaded across Atbash → Caesar → Vigenère so the frequency fingerprint can be watched flattening from ~0.065 toward ~0.038.

## Exhibits

1. **Atbash (~600 BCE)** — Latin and Hebrew Atbash encoders over the Jeremiah passages, plus a **Frequency Leakage Meter** proving the ciphertext's Index of Coincidence is identical to the plaintext's: a one-to-one swap hides *which* letter is which, never *how often* it appears.
2. **Caesar (~58 BCE)** — a live shift cipher whose frequency chart overlays the reference English distribution behind the ciphertext bars. "Break It" slides the histogram until the tell-tale peak lands on **E**, labels it, and ranks all 25 shifts by χ² fitness so the winning key is visibly the best statistical match to English.
   The affine generalisation adds multiplication before the shift: 312 keys including the identity, with Caesar and Latin Atbash verified as special cases, live collisions, frequency ranking and known-letter recovery.
3. **Vigenère (1553)** — polyalphabetic encoder with an IC leakage meter that slides toward random as the keyword lengthens, and a **visual Kasiski examination**: repeated ciphertext sequences are color-highlighted in place, their gaps bracketed and labeled, then factored into candidate periods. A collapsible report tests the probable period with column frequency analysis and labels the result as a candidate key.
4. **One-Time Pad (1882)** — live XOR encryption plus a key-reuse attack rendered as a **byte-aligned grid** (K, C1, C2, C1⊕C2, P1⊕P2) that lights up the identity `C1⊕C2 = P1⊕P2` in green, and interactive crib-dragging that slides a guessed word across the row and turns Message 2 readable underneath.
5. **AES-256-GCM (AES 2001, GCM 2007)** — real Web Crypto authenticated encryption (PBKDF2-SHA256, 200k iterations, random IV/salt, 128-bit tag), a **"Peek Inside GCM" panel** that pairs the schematic (passphrase → PBKDF2 → key → counter-mode keystream → ciphertext → GHASH → tag) with a live GF(2^128) GHASH computation — H = E_K(0^128), the block chain, the mask E_K(J₀) — whose output is checked byte for byte against the tag Web Crypto produced, and a tamper control where the learner picks the ciphertext byte and bit to flip and the page reports how many of the 128 tag bits that moved, which live GCM verification then rejects.

6. **Full Arc** — a synthesis tab tying the five fatal flaws and their fixes into one timeline.
7. **Challenge** — a Python-only affine-key recovery game over 312 valid keys and a disclosed ten-message corpus, with a browser oracle, measured trials, a worked chi-square solution, sharing, and a downloadable native kit.

## When to Use It

- **Teaching cryptographic history end-to-end** — the demo walks from the Hebrew Atbash examples in Jeremiah to modern authenticated encryption in a single interactive timeline.
- **Demonstrating why each classical cipher fails** — every panel includes a working attack so students can see the vulnerability firsthand rather than read about it.
- **Showing AES-256-GCM authenticated encryption in the browser** — uses the Web Crypto API directly, with PBKDF2 key derivation, a random IV, and GCM integrity verification.
- **Exploring the Hebrew Bible's use of Atbash** — the demo includes original Hebrew text rendering for Jeremiah 25:26, 51:1, and 51:41 with both Latin and Hebrew Atbash encoders.
- **Do not use this for production encryption** — the demo is educational. Key material lives in the DOM and is never protected against side-channel extraction.

## Live Demo

[**systemslibrarian.github.io/crypto-lab-dead-sea-cipher/**](https://systemslibrarian.github.io/crypto-lab-dead-sea-cipher/)

The demo presents a tabbed timeline (Atbash → Caesar → Vigenère → OTP → AES → Full Arc). Each tab lets you type plaintext, adjust parameters (e.g. Caesar shift 1–25, Vigenère keyword, AES passphrase), and see real-time encryption output. Every classical cipher tab includes a "Break It" button that runs the corresponding cryptanalytic attack live in the browser.

## How to Run Locally

```bash
git clone https://github.com/systemslibrarian/crypto-lab-dead-sea-cipher.git
cd crypto-lab-dead-sea-cipher/demos/dead-sea-cipher
npm install
npm run dev
```

Run the native kit with `python3 run_game.py solutions/chi_square.py --trials 20` from `python/`. The downloadable ZIP contains `oracle.py`, `run_game.py`, starters, solutions, fixtures, helpers, tests, and its own README.

## Primary Sources

- **Atbash, Caesar and affine cipher, One-time pad, Full Arc, Challenge.** C. E. Shannon, “Communication Theory of Secrecy Systems*,” Bell System Technical Journal, vol. 28, no. 4, 1949, pp. 656–715. [doi:10.1002/j.1538-7305.1949.tb00928.x](https://doi.org/10.1002/j.1538-7305.1949.tb00928.x) — Atbash: Pages twenty-four through twenty-nine explain why language statistics and small key uncertainty matter to classical secrecy systems. Caesar and affine cipher: The cryptanalysis discussion distinguishes key counting from the statistical structure that a monoalphabetic substitution preserves. One-time pad: Pages forty-four through forty-six state the perfect-secrecy condition and pages fifty-nine through sixty treat key reuse and language redundancy. Full Arc: The secrecy-system framework supplies the boundary between historical frequency attacks, perfect secrecy and computational constructions. Challenge: The language-statistics analysis motivates exhaustive affine-key ranking while keeping the result scoped to this declared toy distribution. (Catalog TP021; Crossref checked 2026-12-13.)
- **One-time pad.** Steven M. Bellovin, “Frank Miller: Inventor of the One-Time Pad,” Cryptologia, vol. 35, no. 3, 2011, pp. 203–222. [doi:10.1080/01611194.2011.583711](https://doi.org/10.1080/01611194.2011.583711) — One-time pad: The historical reconstruction identifies Miller’s surviving 1882 record while separating provenance from later Vernam–Mauborgne influence. (Catalog TP023; Crossref checked 2026-12-13.)
- **Vigenère.** April Lia Hananto, Arip Solehudin, Agung Susilo Yuda Irawan and Bayu Priyatna, “Analyzing the Kasiski Method Against Vigenere Cipher,” arXiv, 2019. [doi:10.48550/arXiv.1912.04519](https://doi.org/10.48550/arXiv.1912.04519) — Vigenère: Pages two through eight work through repeated sequences, distances and candidate keyword lengths rather than treating the first factor as proof. (Catalog ARX-1912.04519v1; Crossref checked 2026-12-13.)
- **AES-256-GCM.** National Institute of Standards and Technology (US), “Advanced Encryption Standard (AES),” Federal Information Processing Standards Publication 197 Update 1, 2023. [doi:10.6028/NIST.FIPS.197-upd1](https://doi.org/10.6028/NIST.FIPS.197-upd1) — AES-256-GCM: Sections three through six define the AES block cipher, its parameters and transformations without turning AES itself into an application protocol. (Catalog CL11485; Crossref checked 2026-12-13.)
- **AES-256-GCM.** M J Dworkin, “Recommendation for block cipher modes of operation :,” NIST Special Publication 800-38D, 2007. [doi:10.6028/NIST.SP.800-38D](https://doi.org/10.6028/NIST.SP.800-38D) — AES-256-GCM: The authenticated-encryption definition and IV requirements separate GCM’s tag guarantee from a generic checksum claim. (Catalog CL11469; Crossref checked 2026-12-13.)

## Build & Verify

Run `npm test`, `npm run test:python`, `npm run build`, and `npx playwright test`. The current gates contain 75 Vitest tests, 2 publishing-control tests, 5 native-kit tests, and 81 browser tests. `npm run test:challenge-mutation` checks each Tier A exact-key condition in an isolated copy and requires exact source and artifact restoration.

## Part of the Crypto-Lab Suite

This demo is part of the [Crypto-Lab](https://systemslibrarian.github.io/crypto-lab/) collection of interactive cryptography demonstrations.

---

*"So whether you eat or drink or whatever you do, do it all for the glory of God." — 1 Corinthians 10:31*

## Publishing requests

`npm run deploy` requests the existing `deploy.yml` workflow at `main`.
The workflow retains unit tests, production build, and the full accessibility
and functional claims browser suite before publication. A successful request
is not successful publication; inspect the run and public application separately.
Failed requests retain their nonzero exit status.
