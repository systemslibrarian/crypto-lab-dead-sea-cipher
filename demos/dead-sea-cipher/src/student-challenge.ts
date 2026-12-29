import 'crypto-lab-hidden-bit/experiments/style.css';
import { mountStudentWorkspace, type StudentExercise } from 'crypto-lab-hidden-bit/experiments';

import starter from '../python/starters/recover.py?raw';
import solution from '../python/solutions/chi_square.py?raw';
import { AFFINE_KEY_COUNT, createAffineRecoveryGame } from './challenge/affine-recovery';
import { AFFINE_MIN_LETTERS } from './challenge/corpus';
import { HINTS } from './challenge-hints';
import { withReading } from './reading';

export const PYTHON_STARTER = starter;
export const PYTHON_SOLUTION = solution;

const exercise: StudentExercise<Uint8Array> = {
  id: 'affine-key-recovery',
  label: 'Recover an affine key',
  description: 'Find the key (a, b) of a fresh affine ciphertext and return it as two bytes.',
  inputHint: 'Return two bytes, the multiplier first: bytes([a, b]). a is one of the twelve multipliers that can be undone modulo 26, and b is from 0 to 25.',
  apiHint: 'Call oracle.challenge(None) once. It returns the ciphertext: capital letters and spaces.',
  metric: {
    kind: 'recovery',
    explanation: `Each game draws a new random key and a new random text of at least ${AFFINE_MIN_LETTERS} letters. A game is a win when both returned bytes are the exact key. A random guess wins 1 game in ${AFFINE_KEY_COUNT}.`,
  },
  card: withReading('challenge', {
    construction: `The lab’s affine cipher from the Caesar tab: each letter x becomes a·x + b (mod 26). 12 multipliers × 26 shifts = ${AFFINE_KEY_COUNT} keys.`,
    game: `The page picks a random key and a random text: words from the lab’s ten teaching paragraphs in a new random order, at least ${AFFINE_MIN_LETTERS} letters. Your program gets only the ciphertext and returns the key.`,
    budget: 'One call of challenge(None) per game. A second call, another argument or an answer that is not two valid bytes ends the run as an error.',
    predict: `A random guess finds the key in 1 game out of ${AFFINE_KEY_COUNT}. How often will a program find the key if it tries all ${AFFINE_KEY_COUNT} keys and keeps the decryption that looks most like English?`,
    notes: [
      'The ten paragraphs are public, so the game never encrypts a whole paragraph: a known text would give the key away without any statistics. Your program must find the key from the ciphertext alone.',
      'This toy cipher falls because it has few keys and keeps the letter counts of the language. The result says nothing about AES or other modern ciphers.',
    ],
  }),
  starter: 'function recover() { return new Uint8Array([1, 0]); }',
  python: {
    starter: PYTHON_STARTER,
    apiHint: 'def recover(oracle) -> bytes: call oracle.challenge(None) once, then return bytes([a, b]).',
  },
  worked: {
    source: 'function recover() { return new Uint8Array([1, 0]); }',
    pythonSource: PYTHON_SOLUTION,
    title: `Try all ${AFFINE_KEY_COUNT} keys and rank them by chi-square`,
    prediction: 'It finds the key in every game. On one million random texts made the same way, the right key had the lowest score every time.',
    explanation: `The program decrypts the ciphertext with each of the ${AFFINE_KEY_COUNT} keys and counts the letters of each result. The chi-square score measures how far those counts are from English. With the right key, common letters such as E, T and A are common again, so its score is the lowest; a wrong key moves them onto rare letters. This works because the affine cipher has only ${AFFINE_KEY_COUNT} keys and always turns the same letter into the same letter. A modern cipher such as AES (the AES tab) has far too many keys to try, and its output does not keep the letter counts.`,
  },
  hints: HINTS['affine-key-recovery'],
  createGame: () => createAffineRecoveryGame(),
};

export function mountDeadSeaCipherChallenge(panel: HTMLElement): void {
  panel.classList.add('student-workspace');
  panel.setAttribute('aria-label', 'Challenge');
  mountStudentWorkspace(panel, {
    exercises: [exercise],
    kind: 'Recover',
    level: 'Beginner',
    heading: 'Challenge',
    kicker: 'STUDENT-WRITTEN PYTHON',
    goal: 'Write Python that finds the exact affine key (a, b) of a fresh ciphertext.',
    intro: `The affine cipher multiplies each letter by a and then adds b. It has only ${AFFINE_KEY_COUNT} keys, and it always turns the same letter into the same letter, so the letter counts of English stay in the ciphertext. Your program can try every key and pick the decryption that looks most like English.`,
    rules: `In each game the page picks a new random key and a new random text of English words, at least ${AFFINE_MIN_LETTERS} letters long, and gives your program only the ciphertext. Call oracle.challenge(None) once, then return the key as two bytes: bytes([a, b]). You win when both bytes are right.`,
    runtimeHint: 'Your program runs again from the start in every game, in a separate Python worker. The key and the text stay in the page; your program sees only the ciphertext. A game that takes longer than 4 seconds stops the run.',
    traceHint: 'The last game shows the ciphertext your program received. It never shows the key or the text.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Count the keys: 12 multipliers times 26 shifts.',
        'Predict how often a random guess finds the key, and how often a program that tries every key finds it.',
        'Run the starter, then your own program, with 20 games each.',
        'Explain why the right key gives the lowest chi-square score, and why a very short text could fail.',
      ],
      handIn: 'Your Python program, your two predictions, the wins and the 95% interval from your run, and one sentence that limits the result to this toy cipher.',
    },
    defaultTrials: 20,
    maxTrials: 200,
    pythonKit: { href: 'dead-sea-cipher-python-kit.zip', label: 'Download the Python kit' },
    exportFilename: 'dead-sea-cipher-affine-recovery.json',
  });
}
