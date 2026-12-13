/** Independent pre-implementation derivation for the affine recovery corpus. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { AFFINE_CHALLENGE_PLAINTEXTS } from '../src/challenge/corpus.ts';

const frequencies = {
  A: 8.167, B: 1.492, C: 2.782, D: 4.253, E: 12.702,
  F: 2.228, G: 2.015, H: 6.094, I: 6.966, J: 0.153,
  K: 0.772, L: 4.025, M: 2.406, N: 6.749, O: 7.507,
  P: 1.929, Q: 0.095, R: 5.987, S: 6.327, T: 9.056,
  U: 2.758, V: 0.978, W: 2.360, X: 0.150, Y: 1.974, Z: 0.074,
};
const mod = (value) => ((value % 26) + 26) % 26;
const gcd = (left, right) => {
  while (right) [left, right] = [right, left % right];
  return Math.abs(left);
};
const multipliers = Array.from({ length: 25 }, (_, index) => index + 1)
  .filter((value) => gcd(value, 26) === 1);
const inverse = (value) => {
  for (let candidate = 1; candidate < 26; candidate += 1) {
    if (mod(value * candidate) === 1) return candidate;
  }
  throw new Error(`invalid multiplier ${value}`);
};
const mapLetters = (text, transform) => text.replace(/[A-Z]/g, (letter) =>
  String.fromCharCode(65 + mod(transform(letter.charCodeAt(0) - 65))));
const encrypt = (text, a, b) => mapLetters(text, (value) => a * value + b);
const decrypt = (text, a, b) => mapLetters(text, (value) => inverse(a) * (value - b));
const score = (text) => {
  const counts = Object.fromEntries(Object.keys(frequencies).map((letter) => [letter, 0]));
  let total = 0;
  for (const letter of text) {
    if (letter < 'A' || letter > 'Z') continue;
    counts[letter] += 1;
    total += 1;
  }
  return Object.entries(frequencies).reduce((sum, [letter, percent]) => {
    const expected = percent * total / 100;
    return sum + ((counts[letter] - expected) ** 2) / expected;
  }, 0);
};
const keys = multipliers.flatMap((a) => Array.from({ length: 26 }, (_, b) => ({ a, b })));

let checked = 0;
let minimumMargin = Number.POSITIVE_INFINITY;
for (const [messageIndex, plaintext] of AFFINE_CHALLENGE_PLAINTEXTS.entries()) {
  if (!/^[A-Z ,.]+$/.test(plaintext) || (plaintext.match(/[A-Z]/g) ?? []).length < 250) {
    throw new Error(`corpus message ${messageIndex} is not long normalized ASCII prose`);
  }
  for (const key of keys) {
    const ciphertext = encrypt(plaintext, key.a, key.b);
    const ranked = keys.map((candidate) => ({
      ...candidate,
      score: score(decrypt(ciphertext, candidate.a, candidate.b)),
    })).sort((left, right) => left.score - right.score || left.a - right.a || left.b - right.b);
    const best = ranked[0];
    const second = ranked[1];
    if (!best || !second || best.a !== key.a || best.b !== key.b || best.score === second.score) {
      throw new Error(`message ${messageIndex}, key ${key.a},${key.b}: ranking was not uniquely exact`);
    }
    minimumMargin = Math.min(minimumMargin, second.score - best.score);
    checked += 1;
  }
}

const evidence = {
  recordedAt: new Date().toISOString(),
  messages: AFFINE_CHALLENGE_PLAINTEXTS.length,
  keysPerMessage: keys.length,
  casesChecked: checked,
  uniqueExactRecoveries: checked,
  minimumSecondPlaceChiSquareMargin: Number(minimumMargin.toFixed(6)),
};
writeFileSync(new URL('../challenge-corpus-evidence.json', import.meta.url), `${JSON.stringify(evidence, null, 2)}\n`);
const fixtureDirectory = new URL('../python/fixtures/', import.meta.url);
mkdirSync(fixtureDirectory, { recursive: true });
writeFileSync(
  new URL('affine-corpus.json', fixtureDirectory),
  `${JSON.stringify(AFFINE_CHALLENGE_PLAINTEXTS, null, 2)}\n`,
);
const fixture = {
  plaintext: AFFINE_CHALLENGE_PLAINTEXTS[0],
  a: 7,
  b: 3,
  ciphertext: encrypt(AFFINE_CHALLENGE_PLAINTEXTS[0], 7, 3),
};
writeFileSync(new URL('affine-game.json', fixtureDirectory), `${JSON.stringify(fixture, null, 2)}\n`);
console.log(JSON.stringify(evidence, null, 2));
