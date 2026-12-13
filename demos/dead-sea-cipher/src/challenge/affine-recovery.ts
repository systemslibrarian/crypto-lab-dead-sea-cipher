import {
  createBudgetedGame,
  type StudentGame,
  type WireValue,
} from 'crypto-lab-hidden-bit/experiments';

import { affineDecrypt, affineEncrypt, validA } from '../ciphers/affine';
import { AFFINE_CHALLENGE_PLAINTEXTS } from './corpus';

const AFFINE_KEYS = validA().flatMap((a) => Array.from({ length: 26 }, (_value, b) => ({ a, b })));
const HELD_OUT_TEXT = 'HELD OUT AFFINE CHECK';

export interface AffineRecoveryPlatform {
  pick(limit: number): number;
}

function uniformIndex(limit: number): number {
  if (!Number.isInteger(limit) || limit < 1 || limit > 0x1_0000_0000) {
    throw new Error('The affine platform received an invalid sampling limit.');
  }
  const ceiling = Math.floor(0x1_0000_0000 / limit) * limit;
  for (;;) {
    const word = crypto.getRandomValues(new Uint32Array(1))[0]!;
    if (word < ceiling) return word % limit;
  }
}

const webPlatform: AffineRecoveryPlatform = { pick: uniformIndex };

function parseKey(raw: unknown): Uint8Array {
  if (!(raw instanceof Uint8Array)) {
    throw new TypeError('recover(oracle) must return bytes, not a list, text or number.');
  }
  if (raw.length !== 2) {
    throw new TypeError(`recover(oracle) must return exactly two bytes [a, b]; received ${raw.length}.`);
  }
  if (!validA().includes(raw[0]!)) {
    throw new TypeError('The first byte a must be one of the twelve invertible multipliers modulo 26.');
  }
  if (raw[1]! >= 26) {
    throw new TypeError('The second byte b must be an integer from 0 through 25.');
  }
  return raw.slice();
}

/** One fresh exact-key recovery game over the existing affine implementation. */
export function createAffineRecoveryGame(
  platform: AffineRecoveryPlatform = webPlatform,
): StudentGame<Uint8Array> {
  const keyIndex = platform.pick(AFFINE_KEYS.length);
  const messageIndex = platform.pick(AFFINE_CHALLENGE_PLAINTEXTS.length);
  if (!Number.isInteger(keyIndex) || keyIndex < 0 || keyIndex >= AFFINE_KEYS.length) {
    throw new Error('The affine platform returned an invalid key index.');
  }
  if (!Number.isInteger(messageIndex) || messageIndex < 0 || messageIndex >= AFFINE_CHALLENGE_PLAINTEXTS.length) {
    throw new Error('The affine platform returned an invalid message index.');
  }
  const key = AFFINE_KEYS[keyIndex]!;
  const plaintext = AFFINE_CHALLENGE_PLAINTEXTS[messageIndex]!;
  const ciphertext = affineEncrypt(plaintext, key.a, key.b);

  return createBudgetedGame({
    budget: 1,
    methods: {
      challenge: {
        counted: true,
        run(argument): WireValue {
          if (argument !== null) throw new TypeError('Call challenge(None).');
          return ciphertext;
        },
      },
    },
    parseResult: parseKey,
    judge(candidate) {
      const exactMultiplier = candidate[0] === key.a;
      const exactShift = candidate[1] === key.b;
      const heldOutPlaintext = affineDecrypt(
        affineEncrypt(HELD_OUT_TEXT, key.a, key.b),
        candidate[0]!,
        candidate[1]!,
      );
      const heldOutMatches = heldOutPlaintext === HELD_OUT_TEXT;
      const won = exactMultiplier && exactShift && heldOutMatches;
      return {
        won,
        title: won ? 'Exact affine key recovered' : 'Returned key did not match',
        detail: won
          ? 'Both key bytes match this fresh trial, and the same key decrypts the held-out check exactly.'
          : 'The two bytes must be the exact multiplier and shift used for this ciphertext.',
        record: {
          returned_a: candidate[0]!,
          returned_b: candidate[1]!,
          held_out_matched: heldOutMatches,
        },
      };
    },
  });
}

export const AFFINE_KEY_COUNT = AFFINE_KEYS.length;
