/**
 * Independent derivation for the affine recovery Challenge.
 *
 * A game draws a fresh key and a fresh text of random words from the ten
 * teaching paragraphs (at least 300 letters). This script has its own affine
 * map and chi-square score; it shares only the paragraphs with the page.
 *
 * Why one check per text is enough: decrypting C = k(P) with a candidate key
 * k' gives (k'^-1 o k)(P), and as k' runs over the 312 keys, k'^-1 o k runs
 * over all 312 affine maps. So the chi-square ranking finds the key exactly
 * when the plaintext P scores lower than all 311 other affine images of P,
 * whatever the key is.
 *
 * It writes challenge-corpus-evidence.json, python/fixtures/affine-corpus.json
 * and python/fixtures/affine-game.json.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { AFFINE_CHALLENGE_PLAINTEXTS } from '../src/challenge/corpus.ts';

const SAMPLES = Number(process.env.SAMPLES ?? 1_000_000);
const SEED = 0x5eed_affe;
const MIN_LETTERS = 300;
const frequencies = [
  8.167, 1.492, 2.782, 4.253, 12.702, 2.228, 2.015, 6.094, 6.966, 0.153, 0.772, 4.025, 2.406,
  6.749, 7.507, 1.929, 0.095, 5.987, 6.327, 9.056, 2.758, 0.978, 2.360, 0.150, 1.974, 0.074,
];
const mod = (value) => ((value % 26) + 26) % 26;
const gcd = (left, right) => {
  while (right) [left, right] = [right, left % right];
  return Math.abs(left);
};
const multipliers = Array.from({ length: 25 }, (_, index) => index + 1).filter((value) => gcd(value, 26) === 1);
const keys = multipliers.flatMap((a) => Array.from({ length: 26 }, (_, b) => ({ a, b })));
const others = keys.filter(({ a, b }) => a !== 1 || b !== 0)
  .map(({ a, b }) => Array.from({ length: 26 }, (_, x) => mod(a * x + b)));
const encrypt = (text, a, b) => text.replace(/[A-Z]/g, (letter) => String.fromCharCode(65 + mod(a * (letter.charCodeAt(0) - 65) + b)));

// A small seeded generator (sfc32), so that the measurement can be repeated exactly.
function generator(seed) {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = seed >>> 0;
  const next = () => {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    const t = (a + b + d) >>> 0;
    d = (d + 1) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = ((c << 21) | (c >>> 11)) >>> 0;
    c = (c + t) >>> 0;
    return t / 0x1_0000_0000;
  };
  for (let i = 0; i < 20; i += 1) next();
  return next;
}

for (const [index, paragraph] of AFFINE_CHALLENGE_PLAINTEXTS.entries()) {
  if (!/^[A-Z ,.]+$/.test(paragraph) || (paragraph.match(/[A-Z]/g) ?? []).length < 250) {
    throw new Error(`paragraph ${index} is not long normalized ASCII prose`);
  }
}
const words = AFFINE_CHALLENGE_PLAINTEXTS.flatMap((text) => text.match(/[A-Z]+/g) ?? []);
const random = generator(SEED);
const drawIndexes = () => {
  const picked = [];
  let letters = 0;
  while (letters < MIN_LETTERS) {
    const index = Math.floor(random() * words.length);
    picked.push(index);
    letters += words[index].length;
  }
  return picked;
};
const score = (counts, total, map) => {
  let sum = 0;
  for (let letter = 0; letter < 26; letter += 1) {
    const expected = frequencies[letter] * total / 100;
    const seen = map ? counts[map[letter]] : counts[letter];
    sum += (seen - expected) ** 2 / expected;
  }
  return sum;
};

let failures = 0;
let ties = 0;
let minimumMargin = Number.POSITIVE_INFINITY;
let lettersMin = Number.POSITIVE_INFINITY;
let lettersMax = 0;
let wordsMin = Number.POSITIVE_INFINITY;
let wordsMax = 0;
for (let sample = 0; sample < SAMPLES; sample += 1) {
  const picked = drawIndexes();
  const counts = new Array(26).fill(0);
  let total = 0;
  for (const index of picked) {
    for (const letter of words[index]) counts[letter.charCodeAt(0) - 65] += 1;
    total += words[index].length;
  }
  lettersMin = Math.min(lettersMin, total);
  lettersMax = Math.max(lettersMax, total);
  wordsMin = Math.min(wordsMin, picked.length);
  wordsMax = Math.max(wordsMax, picked.length);
  const own = score(counts, total, null);
  let best = Number.POSITIVE_INFINITY;
  for (const map of others) best = Math.min(best, score(counts, total, map));
  if (best < own) failures += 1;
  else if (best === own) ties += 1;
  minimumMargin = Math.min(minimumMargin, best - own);
}

const evidence = {
  recordedAt: new Date().toISOString(),
  paragraphs: AFFINE_CHALLENGE_PLAINTEXTS.length,
  wordListWords: words.length,
  differentWords: new Set(words).size,
  minimumLetters: MIN_LETTERS,
  keys: keys.length,
  seed: SEED,
  samples: SAMPLES,
  failures,
  ties,
  lettersPerText: { min: lettersMin, max: lettersMax },
  wordsPerText: { min: wordsMin, max: wordsMax },
  minimumSecondPlaceChiSquareMargin: Number(minimumMargin.toFixed(6)),
};
writeFileSync(new URL('../challenge-corpus-evidence.json', import.meta.url), `${JSON.stringify(evidence, null, 2)}\n`);

const fixtureDirectory = new URL('../python/fixtures/', import.meta.url);
mkdirSync(fixtureDirectory, { recursive: true });
writeFileSync(new URL('affine-corpus.json', fixtureDirectory), `${JSON.stringify(AFFINE_CHALLENGE_PLAINTEXTS, null, 2)}\n`);
const wordIndexes = drawIndexes();
const plaintext = wordIndexes.map((index) => words[index]).join(' ');
const fixture = {
  source: 'scripts/derive-challenge-corpus.mjs: its own affine map, independent of src/ciphers/affine.ts and python/oracle.py',
  key_index: keys.findIndex(({ a, b }) => a === 7 && b === 3),
  a: 7,
  b: 3,
  word_indexes: wordIndexes,
  plaintext,
  ciphertext: encrypt(plaintext, 7, 3),
};
writeFileSync(new URL('affine-game.json', fixtureDirectory), `${JSON.stringify(fixture, null, 2)}\n`);
console.log(JSON.stringify(evidence, null, 2));
if (failures !== 0 || ties !== 0) process.exit(1);
