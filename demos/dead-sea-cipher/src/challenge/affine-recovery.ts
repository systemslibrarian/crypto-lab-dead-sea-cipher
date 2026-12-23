import {
  createBudgetedGame,
  type StudentGame,
  type WireValue,
} from 'crypto-lab-hidden-bit/experiments';

import { affineDecrypt, affineEncrypt, validA } from '../ciphers/affine';
import { AFFINE_CHALLENGE_WORDS, AFFINE_MIN_LETTERS } from './corpus';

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

function pickIndex(platform: AffineRecoveryPlatform, limit: number, what: string): number {
  const index = platform.pick(limit);
  if (!Number.isInteger(index) || index < 0 || index >= limit) {
    throw new Error(`The affine platform returned an invalid ${what} index.`);
  }
  return index;
}

/**
 * A fresh text for one game: random words from the word list, joined by
 * single spaces, until the text has at least AFFINE_MIN_LETTERS letters.
 * The words are public, but their order is new in every game, so the
 * plaintext cannot be looked up: the key must come from the ciphertext.
 */
export function drawAffinePlaintext(platform: AffineRecoveryPlatform = webPlatform): string {
  const words: string[] = [];
  let letters = 0;
  while (letters < AFFINE_MIN_LETTERS) {
    const word = AFFINE_CHALLENGE_WORDS[pickIndex(platform, AFFINE_CHALLENGE_WORDS.length, 'word')]!;
    words.push(word);
    letters += word.length;
  }
  return words.join(' ');
}

export function parseAffineKey(raw: unknown): Uint8Array {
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

/** The win rule, one condition at a time. */
export function evaluateAffineAnswer(key: { a: number; b: number }, candidate: Uint8Array) {
  const exactMultiplier = candidate[0] === key.a;
  const exactShift = candidate[1] === key.b;
  const heldOutPlaintext = affineDecrypt(
    affineEncrypt(HELD_OUT_TEXT, key.a, key.b),
    candidate[0]!,
    candidate[1]!,
  );
  const heldOutMatches = heldOutPlaintext === HELD_OUT_TEXT;
  return { exactMultiplier, exactShift, heldOutMatches, won: exactMultiplier && exactShift && heldOutMatches };
}

/** Explain the first condition that failed, in plain words. */
export function explainAffineAnswer(result: ReturnType<typeof evaluateAffineAnswer>): string {
  if (result.won) return 'Both bytes are right: a is the multiplier and b is the shift that encrypted this text.';
  if (!result.exactMultiplier) return 'Your first byte a is not the multiplier that encrypted this text.';
  if (!result.exactShift) return 'Your multiplier a is right, but your second byte b is not the shift that encrypted this text.';
  return 'Your key does not decrypt a second text that the game encrypted with the same key.';
}

/** One fresh game: a fresh key and a fresh text, encrypted with the lab's own affine cipher. */
export function createAffineRecoveryGame(
  platform: AffineRecoveryPlatform = webPlatform,
): StudentGame<Uint8Array> {
  const key = AFFINE_KEYS[pickIndex(platform, AFFINE_KEYS.length, 'key')]!;
  const plaintext = drawAffinePlaintext(platform);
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
    parseResult: parseAffineKey,
    judge(candidate) {
      const result = evaluateAffineAnswer(key, candidate);
      return {
        won: result.won,
        title: result.won ? 'Exact affine key recovered' : 'Returned key did not match',
        detail: explainAffineAnswer(result),
        record: {
          returned_a: candidate[0]!,
          returned_b: candidate[1]!,
          held_out_matched: result.heldOutMatches,
        },
      };
    },
  });
}

export const AFFINE_KEY_COUNT = AFFINE_KEYS.length;
