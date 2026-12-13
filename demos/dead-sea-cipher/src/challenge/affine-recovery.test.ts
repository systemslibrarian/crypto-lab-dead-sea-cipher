import { describe, expect, it } from 'vitest';

import fixture from '../../python/fixtures/affine-game.json';
import starterFile from '../../python/starters/recover.py?raw';
import solutionFile from '../../python/solutions/chi_square.py?raw';
import evidence from '../../challenge-corpus-evidence.json';
import { affineEncrypt, validA } from '../ciphers/affine';
import { PYTHON_SOLUTION, PYTHON_STARTER } from '../student-challenge';
import { AFFINE_KEY_COUNT, createAffineRecoveryGame } from './affine-recovery';
import { AFFINE_CHALLENGE_PLAINTEXTS } from './corpus';

const keyIndex = validA().flatMap((a) => Array.from({ length: 26 }, (_value, b) => ({ a, b })))
  .findIndex((key) => key.a === fixture.a && key.b === fixture.b);
const fixturePlatform = { pick: (limit: number) => limit === AFFINE_KEY_COUNT ? keyIndex : 0 };

describe('Dead Sea Cipher affine recovery Challenge', () => {
  it('retains the independent all-keys corpus derivation as acceptance evidence', () => {
    expect(evidence).toMatchObject({
      messages: AFFINE_CHALLENGE_PLAINTEXTS.length,
      keysPerMessage: 312,
      casesChecked: 3_120,
      uniqueExactRecoveries: 3_120,
    });
    expect(evidence.minimumSecondPlaceChiSquareMargin).toBeGreaterThan(0);
    expect(AFFINE_KEY_COUNT).toBe(312);
  });

  it('independently generated fixture matches the authoritative browser cipher', async () => {
    expect(affineEncrypt(fixture.plaintext, fixture.a, fixture.b)).toBe(fixture.ciphertext);
    const game = createAffineRecoveryGame(fixturePlatform);
    await expect(game.oracles.challenge(null)).resolves.toBe(fixture.ciphertext);
  });

  it('accepts only the exact two-byte key and its held-out decryption', async () => {
    const accepted = createAffineRecoveryGame(fixturePlatform);
    await accepted.oracles.challenge(null);
    await expect(accepted.finish(accepted.parseResult(new Uint8Array([fixture.a, fixture.b]))))
      .resolves.toMatchObject({ won: true, title: 'Exact affine key recovered' });

    for (const answer of [[1, 0], [fixture.a, (fixture.b + 1) % 26], [5, fixture.b]]) {
      const rejected = createAffineRecoveryGame(fixturePlatform);
      await rejected.oracles.challenge(null);
      await expect(rejected.finish(rejected.parseResult(new Uint8Array(answer))))
        .resolves.toMatchObject({ won: false, title: 'Returned key did not match' });
    }
  });

  it('makes a uniform random valid-key guess a one-in-312 baseline', async () => {
    let wins = 0;
    for (const a of validA()) {
      for (let b = 0; b < 26; b += 1) {
        const game = createAffineRecoveryGame(fixturePlatform);
        wins += Number((await game.finish(game.parseResult(new Uint8Array([a, b])))).won);
      }
    }
    expect(wins).toBe(1);
  });

  it('fails closed on malformed calls, return types and widths', async () => {
    const badCall = createAffineRecoveryGame(fixturePlatform);
    await expect(badCall.oracles.challenge('please')).rejects.toThrow(/challenge\(None\)/);
    await expect(badCall.finish(badCall.parseResult(new Uint8Array([fixture.a, fixture.b]))))
      .rejects.toThrow(/game has ended/i);

    const game = createAffineRecoveryGame(fixturePlatform);
    expect(() => game.parseResult([fixture.a, fixture.b])).toThrow(/must return bytes/);
    expect(() => game.parseResult(new Uint8Array([fixture.a]))).toThrow(/exactly two bytes/);
    expect(() => game.parseResult(new Uint8Array([2, 3]))).toThrow(/invertible multipliers/);
    expect(() => game.parseResult(new Uint8Array([fixture.a, 26]))).toThrow(/0 through 25/);
  });

  it('keeps browser starter and worked answer identical to the Python kit', () => {
    expect(PYTHON_STARTER).toBe(starterFile);
    expect(PYTHON_SOLUTION).toBe(solutionFile);
  });
});
