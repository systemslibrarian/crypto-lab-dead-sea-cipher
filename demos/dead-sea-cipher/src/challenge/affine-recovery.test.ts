import { afterEach, describe, expect, it, vi } from 'vitest';

import fixture from '../../python/fixtures/affine-game.json';
import starterFile from '../../python/starters/recover.py?raw';
import solutionFile from '../../python/solutions/chi_square.py?raw';
import evidence from '../../challenge-corpus-evidence.json';
import { affineDecrypt, affineEncrypt, validA } from '../ciphers/affine';
import { PYTHON_SOLUTION, PYTHON_STARTER } from '../student-challenge';
import {
  AFFINE_KEY_COUNT,
  createAffineRecoveryGame,
  drawAffinePlaintext,
  evaluateAffineAnswer,
  explainAffineAnswer,
  parseAffineKey,
} from './affine-recovery';
import { AFFINE_CHALLENGE_PLAINTEXTS, AFFINE_CHALLENGE_WORDS, AFFINE_MIN_LETTERS } from './corpus';

const KEYS = validA().flatMap((a) => Array.from({ length: 26 }, (_value, b) => ({ a, b })));

/** Key first, then the fixture's words, in the order the game asks for them. */
function scripted(keyIndex: number, wordIndexes: readonly number[]) {
  let next = 0;
  return {
    pick: (limit: number) => {
      if (limit === AFFINE_KEY_COUNT) return keyIndex;
      expect(limit).toBe(AFFINE_CHALLENGE_WORDS.length);
      return wordIndexes[next++ % wordIndexes.length]!;
    },
  };
}
const fixturePlatform = () => scripted(fixture.key_index, fixture.word_indexes);

/** An independent chi-square ranking, written here and not imported from the lab. */
const ENGLISH = [8.167, 1.492, 2.782, 4.253, 12.702, 2.228, 2.015, 6.094, 6.966, 0.153, 0.772, 4.025, 2.406,
  6.749, 7.507, 1.929, 0.095, 5.987, 6.327, 9.056, 2.758, 0.978, 2.360, 0.150, 1.974, 0.074];
function chiSquareKey(ciphertext: string, decryptFirst = true): { a: number; b: number } {
  let best = { a: 1, b: 0, score: Number.POSITIVE_INFINITY };
  for (const { a, b } of KEYS) {
    const counts = new Array<number>(26).fill(0);
    let total = 0;
    for (const letter of decryptFirst ? affineDecrypt(ciphertext, a, b) : ciphertext) {
      const code = letter.charCodeAt(0) - 65;
      if (code >= 0 && code < 26) { counts[code]! += 1; total += 1; }
    }
    const score = counts.reduce((sum, seen, letter) => sum + (seen - ENGLISH[letter]! * total / 100) ** 2 / (ENGLISH[letter]! * total / 100), 0);
    if (score < best.score) best = { a, b, score };
  }
  return { a: best.a, b: best.b };
}

async function play(platform: { pick(limit: number): number } | undefined, answer: (ciphertext: string) => number[]) {
  const game = createAffineRecoveryGame(platform);
  const ciphertext = await game.oracles.challenge(null) as string;
  return { ciphertext, outcome: await game.finish(game.parseResult(new Uint8Array(answer(ciphertext)))) };
}

afterEach(() => vi.restoreAllMocks());

describe('Dead Sea Cipher affine recovery Challenge', () => {
  it('keeps the measured chi-square evidence for random-word texts', () => {
    expect(AFFINE_KEY_COUNT).toBe(312);
    expect(AFFINE_CHALLENGE_WORDS).toHaveLength(518);
    expect(new Set(AFFINE_CHALLENGE_WORDS).size).toBe(296);
    expect(AFFINE_MIN_LETTERS).toBe(300);
    expect(evidence).toMatchObject({
      paragraphs: AFFINE_CHALLENGE_PLAINTEXTS.length,
      wordListWords: AFFINE_CHALLENGE_WORDS.length,
      differentWords: 296,
      minimumLetters: AFFINE_MIN_LETTERS,
      keys: AFFINE_KEY_COUNT,
      failures: 0,
      ties: 0,
    });
    expect(evidence.samples).toBeGreaterThanOrEqual(1_000_000);
    expect(evidence.minimumSecondPlaceChiSquareMargin).toBeGreaterThan(0);
  });

  it('independently generated fixture matches the authoritative browser cipher', async () => {
    expect(KEYS[fixture.key_index]).toEqual({ a: fixture.a, b: fixture.b });
    expect(fixture.word_indexes.map((index) => AFFINE_CHALLENGE_WORDS[index]).join(' ')).toBe(fixture.plaintext);
    expect(drawAffinePlaintext(scripted(0, fixture.word_indexes))).toBe(fixture.plaintext);
    expect(affineEncrypt(fixture.plaintext, fixture.a, fixture.b)).toBe(fixture.ciphertext);
    const game = createAffineRecoveryGame(fixturePlatform());
    await expect(game.oracles.challenge(null)).resolves.toBe(fixture.ciphertext);
  });

  it('accepts only the exact two-byte key and its held-out decryption', async () => {
    const accepted = await play(fixturePlatform(), () => [fixture.a, fixture.b]);
    expect(accepted.outcome).toMatchObject({ won: true, title: 'Exact affine key recovered' });

    for (const answer of [[1, 0], [fixture.a, (fixture.b + 1) % 26], [5, fixture.b]]) {
      const rejected = await play(fixturePlatform(), () => answer);
      expect(rejected.outcome).toMatchObject({ won: false, title: 'Returned key did not match' });
    }
  });

  it('checks the multiplier, the shift and the held-out text one at a time', () => {
    const key = { a: 7, b: 3 };
    expect(evaluateAffineAnswer(key, new Uint8Array([7, 3]))).toEqual({ exactMultiplier: true, exactShift: true, heldOutMatches: true, won: true });
    expect(evaluateAffineAnswer(key, new Uint8Array([9, 3]))).toMatchObject({ exactMultiplier: false, exactShift: true, heldOutMatches: false, won: false });
    expect(evaluateAffineAnswer(key, new Uint8Array([7, 4]))).toMatchObject({ exactMultiplier: true, exactShift: false, heldOutMatches: false, won: false });
    // No other key decrypts the held-out text: two different affine maps agree on at most two letters.
    for (const { a, b } of KEYS) {
      expect(evaluateAffineAnswer(key, new Uint8Array([a, b])).heldOutMatches).toBe(a === 7 && b === 3);
    }
  });

  it('explains the first failed condition in plain words', () => {
    const base = { exactMultiplier: true, exactShift: true, heldOutMatches: true, won: true };
    expect(explainAffineAnswer(base)).toBe('Both bytes are right: a is the multiplier and b is the shift that encrypted this text.');
    expect(explainAffineAnswer({ ...base, exactMultiplier: false, exactShift: false, heldOutMatches: false, won: false }))
      .toBe('Your first byte a is not the multiplier that encrypted this text.');
    expect(explainAffineAnswer({ ...base, exactShift: false, heldOutMatches: false, won: false }))
      .toBe('Your multiplier a is right, but your second byte b is not the shift that encrypted this text.');
    expect(explainAffineAnswer({ ...base, heldOutMatches: false, won: false }))
      .toBe('Your key does not decrypt a second text that the game encrypted with the same key.');
  });

  it('records the returned bytes and the held-out result after the game', async () => {
    const { outcome } = await play(fixturePlatform(), () => [fixture.a, (fixture.b + 1) % 26]);
    expect(outcome.record).toEqual({ returned_a: fixture.a, returned_b: (fixture.b + 1) % 26, held_out_matched: false });
    expect(outcome.detail).toContain('second byte b');
    expect(JSON.stringify(outcome)).not.toContain(fixture.plaintext.slice(0, 40));
  });

  it('makes a uniform random valid-key guess a one-in-312 baseline', async () => {
    let wins = 0;
    for (const { a, b } of KEYS) {
      wins += Number((await play(fixturePlatform(), () => [a, b])).outcome.won);
    }
    expect(wins).toBe(1);
  });

  it('draws a fresh key and a fresh text with crypto randomness in every game', async () => {
    const random = vi.spyOn(crypto, 'getRandomValues');
    const keys = new Set<string>();
    const texts = new Set<string>();
    for (let game = 0; game < 24; game += 1) {
      const { ciphertext, outcome } = await play(undefined, (text) => {
        const key = chiSquareKey(text);
        return [key.a, key.b];
      });
      expect(outcome.won).toBe(true);
      const key = chiSquareKey(ciphertext);
      keys.add(`${key.a},${key.b}`);
      const plaintext = affineDecrypt(ciphertext, key.a, key.b);
      texts.add(plaintext);
      expect(plaintext).toMatch(/^[A-Z]+( [A-Z]+)*$/);
      expect(plaintext.replace(/ /g, '').length).toBeGreaterThanOrEqual(AFFINE_MIN_LETTERS);
      expect(plaintext.split(' ').every((word) => AFFINE_CHALLENGE_WORDS.includes(word))).toBe(true);
      expect(AFFINE_CHALLENGE_PLAINTEXTS).not.toContain(plaintext);
    }
    expect(keys.size).toBeGreaterThan(1);
    expect(texts.size).toBe(24);
    expect(random).toHaveBeenCalled();
  });

  it('defeats the known-paragraph shortcut: no game text starts like a public paragraph', async () => {
    // A program that knows the ten paragraphs looks for one whose first letters fit the ciphertext.
    const prefixes = AFFINE_CHALLENGE_PLAINTEXTS.map((text) => text.replace(/[^A-Z]/g, '').slice(0, 24));
    let found = 0;
    for (let game = 0; game < 50; game += 1) {
      const { ciphertext } = await play(undefined, () => [1, 0]);
      const letters = ciphertext.replace(/[^A-Z]/g, '').slice(0, 24);
      for (const prefix of prefixes) {
        if (KEYS.some(({ a, b }) => affineEncrypt(prefix, a, b) === letters)) found += 1;
      }
    }
    expect(found).toBe(0);
  });

  it('fails closed on malformed calls, return types and widths', async () => {
    const badCall = createAffineRecoveryGame(fixturePlatform());
    await expect(badCall.oracles.challenge('please')).rejects.toThrow(/challenge\(None\)/);
    await expect(badCall.finish(badCall.parseResult(new Uint8Array([fixture.a, fixture.b]))))
      .rejects.toThrow(/game has ended/i);
    const noArgument = createAffineRecoveryGame(fixturePlatform());
    await expect(noArgument.oracles.challenge([])).rejects.toThrow('Call challenge(None).');

    expect(() => parseAffineKey([fixture.a, fixture.b])).toThrow('recover(oracle) must return bytes, not a list, text or number.');
    expect(() => parseAffineKey('73')).toThrow(/must return bytes/);
    expect(() => parseAffineKey(73)).toThrow(/must return bytes/);
    expect(() => parseAffineKey(new Uint8Array([fixture.a]))).toThrow('recover(oracle) must return exactly two bytes [a, b]; received 1.');
    expect(() => parseAffineKey(new Uint8Array([fixture.a, fixture.b, 0]))).toThrow(/exactly two bytes \[a, b\]; received 3/);
    expect(() => parseAffineKey(new Uint8Array([2, 3]))).toThrow('The first byte a must be one of the twelve invertible multipliers modulo 26.');
    expect(() => parseAffineKey(new Uint8Array([13, 3]))).toThrow(/invertible multipliers/);
    expect(() => parseAffineKey(new Uint8Array([fixture.a, 26]))).toThrow('The second byte b must be an integer from 0 through 25.');
    expect(Array.from(parseAffineKey(new Uint8Array([25, 25])))).toEqual([25, 25]);
  });

  it('refuses a second challenge call', async () => {
    const game = createAffineRecoveryGame(fixturePlatform());
    await game.oracles.challenge(null);
    await expect(game.oracles.challenge(null)).rejects.toThrow(/Over budget: this game allows 1 oracle call/);
    await expect(game.finish(game.parseResult(new Uint8Array([fixture.a, fixture.b])))).rejects.toThrow(/game has ended/i);
  });

  it('wins with the chi-square idea and loses without it', async () => {
    const solved = await play(fixturePlatform(), (text) => { const key = chiSquareKey(text); return [key.a, key.b]; });
    expect(solved.outcome.won).toBe(true);
    // Control: the same ranking without decrypting first scores every key alike and keeps the first key, (1, 0).
    const control = await play(fixturePlatform(), (text) => { const key = chiSquareKey(text, false); return [key.a, key.b]; });
    expect(control.outcome.record).toMatchObject({ returned_a: 1, returned_b: 0 });
    expect(control.outcome.won).toBe(false);
  });

  it('keeps browser starter and worked answer identical to the Python kit', () => {
    expect(PYTHON_STARTER).toBe(starterFile);
    expect(PYTHON_SOLUTION).toBe(solutionFile);
  });
});
