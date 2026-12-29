import type { StudentHints } from 'crypto-lab-hidden-bit/experiments';

/**
 * Three hints per Challenge exercise, by exercise id. The shared panel opens them
 * one at a time, above the worked solution, and only when the student asks.
 * `look` only points at something, `idea` names the property, and `outline` gives
 * the method in words. No hint is code.
 */
export const HINTS = {
  'affine-key-recovery': {
    look: 'Count the letters of the ciphertext. Which ones are the most common, and which letters are the most common in English?',
    idea: 'There are only 312 keys, so your program can try them all. The right key is the one that makes E, T and A common again.',
    outline: 'For each multiplier a and each shift b, undo the cipher: subtract b, then multiply by the inverse of a, modulo 26. Score how far the letter counts of each result are from the English percentages in the starter. Return the key whose counts are closest.',
  },
} as const satisfies Readonly<Record<string, StudentHints>>;
