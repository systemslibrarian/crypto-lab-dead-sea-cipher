import 'crypto-lab-hidden-bit/experiments/style.css';
import { mountStudentWorkspace, type StudentExercise } from 'crypto-lab-hidden-bit/experiments';

import starter from '../python/starters/recover.py?raw';
import solution from '../python/solutions/chi_square.py?raw';
import { AFFINE_KEY_COUNT, createAffineRecoveryGame } from './challenge/affine-recovery';
import { withReading } from './reading';

export const PYTHON_STARTER = starter;
export const PYTHON_SOLUTION = solution;

const exercise: StudentExercise<Uint8Array> = {
  id: 'affine-key-recovery',
  label: 'Recover an affine key',
  description: 'Rank every valid affine decryption of a long teaching ciphertext and return the exact multiplier and shift.',
  inputHint: 'Return exactly two bytes [a, b]: a must be invertible modulo 26 and b must be from zero through twenty-five.',
  apiHint: 'Call challenge(None) once. It returns one uppercase ASCII affine ciphertext and spends the only oracle query.',
  metric: {
    kind: 'recovery',
    explanation: 'Each trial samples a fresh valid key and one message from the disclosed ten-message corpus. Success means both returned key bytes are exact and decrypt a held-out check.',
  },
  card: withReading('challenge', {
    construction: 'The lab’s existing affine substitution over the twenty-six Latin letters',
    game: 'Recover the exact two-byte key from one long affine ciphertext.',
    budget: 'One challenge call. Invalid arguments, extra calls, malformed bytes and non-invertible multipliers fail closed.',
    predict: `The chi-square enumerator was independently checked on all ${AFFINE_KEY_COUNT} keys for all ten corpus messages and succeeds exactly. A uniformly random valid-key guess succeeds with probability one in ${AFFINE_KEY_COUNT}.`,
    notes: [
      'The retained corpus passed 3,120 unique exact-recovery checks before this contract was implemented; the smallest gap between the correct and second-place chi-square scores was positive.',
      'This is a measured attack on a long-text toy substitution cipher, not evidence against AES or another modern construction.',
    ],
  }),
  starter: 'function recover() { return new Uint8Array([1, 0]); }',
  python: {
    starter: PYTHON_STARTER,
    apiHint: 'def recover(oracle) -> bytes calls oracle.challenge(None) once and returns bytes([a, b]).',
  },
  worked: {
    source: 'function recover() { return new Uint8Array([1, 0]); }',
    pythonSource: PYTHON_SOLUTION,
    title: 'Enumerate and rank all 312 keys',
    prediction: 'The correct key ranks first for every retained message and key in the independent corpus derivation.',
    explanation: 'Each candidate key decrypts the ciphertext. The solution computes the ordinary English chi-square score, keeps the unique lowest score and returns that candidate’s two key bytes.',
  },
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
    goal: 'Write Python that recovers the exact two-byte affine key from a fresh ciphertext.',
    intro: 'A fixed substitution preserves the language’s letter-frequency pattern even when the letters themselves move. Your program tries the small key space and decides which decryption looks most like English. Repeated exact recovery shows why adding a multiplier does not rescue this historical teaching cipher.',
    rules: 'Each trial samples a valid multiplier, a shift and one long message from the disclosed curated pool, then returns only its ciphertext. Call challenge(None) once and return exactly two bytes [a, b]. The checker requires the exact key and independently applies it to a held-out encryption/decryption check.',
    runtimeHint: 'Python runs in an isolated Worker with an external deadline. The key and plaintext remain inside the browser game; only the ciphertext and final measured verdict cross the bridge.',
    traceHint: 'The transcript contains the ciphertext query and response, not the hidden plaintext or key. Shared links contain student source code only and never execute automatically.',
    languages: ['python'],
    classroom: {
      title: 'A classroom experiment',
      steps: [
        'Count the twelve invertible multipliers and twenty-six shifts.',
        'Predict the success of one uniformly random valid-key guess.',
        'Run the complete chi-square enumerator on fresh keys and messages.',
        'Explain why the long curated text matters to this statistical attack.',
      ],
      handIn: 'Submit the Python source, prediction, run identifier, successes and interval, plus one sentence limiting the result to the declared affine game.',
    },
    defaultTrials: 20,
    maxTrials: 200,
    pythonKit: { href: 'dead-sea-cipher-python-kit.zip', label: 'Download the Python kit' },
    exportFilename: 'dead-sea-cipher-affine-recovery.json',
  });
}
