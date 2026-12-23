/** Tier A mutations: break each part of the win rule, each limit, each parsing
 * rule and each kind of fresh randomness. Every mutant must build, change the
 * production artifact, fail its named owner test and restore the exact clean
 * source and artifact in an isolated copy. */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temporary = mkdtempSync(join(tmpdir(), 'dead-sea-cipher-challenge-mutation-'));
const sourceFile = 'src/challenge/affine-recovery.ts';
const testFile = 'src/challenge/affine-recovery.test.ts';
const exact = 'accepts only the exact two-byte key and its held-out decryption';
const fresh = 'draws a fresh key and a fresh text with crypto randomness in every game';
const shortcut = 'defeats the known-paragraph shortcut: no game text starts like a public paragraph';
const malformed = 'fails closed on malformed calls, return types and widths';
const budget = 'refuses a second challenge call';
const original = readFileSync(join(root, sourceFile), 'utf8');
const mutations = [
  {
    name: 'exact multiplier condition inverted',
    owner: exact,
    before: 'const exactMultiplier = candidate[0] === key.a;',
    after: 'const exactMultiplier = candidate[0] !== key.a;',
  },
  {
    name: 'exact shift condition inverted',
    owner: exact,
    before: 'const exactShift = candidate[1] === key.b;',
    after: 'const exactShift = candidate[1] !== key.b;',
  },
  {
    name: 'held-out decryption condition inverted',
    owner: exact,
    before: 'const heldOutMatches = heldOutPlaintext === HELD_OUT_TEXT;',
    after: 'const heldOutMatches = heldOutPlaintext !== HELD_OUT_TEXT;',
  },
  {
    name: 'the same key in every game',
    owner: fresh,
    before: "const key = AFFINE_KEYS[pickIndex(platform, AFFINE_KEYS.length, 'key')]!;",
    after: "const key = AFFINE_KEYS[0 * pickIndex(platform, AFFINE_KEYS.length, 'key')]!;",
  },
  {
    name: 'texts shorter than 300 letters',
    owner: fresh,
    before: 'while (letters < AFFINE_MIN_LETTERS) {',
    after: 'while (letters < 30) {',
  },
  {
    name: 'words in the order of the public paragraphs',
    owner: shortcut,
    before: "const word = AFFINE_CHALLENGE_WORDS[pickIndex(platform, AFFINE_CHALLENGE_WORDS.length, 'word')]!;",
    after: 'const word = AFFINE_CHALLENGE_WORDS[words.length % AFFINE_CHALLENGE_WORDS.length]!;',
  },
  {
    name: 'Math.random instead of crypto randomness',
    owner: fresh,
    before: 'const word = crypto.getRandomValues(new Uint32Array(1))[0]!;',
    after: 'const word = Math.floor(Math.random() * 0x1_0000_0000);',
  },
  {
    name: 'a second challenge call allowed',
    owner: budget,
    before: 'budget: 1,',
    after: 'budget: 2,',
  },
  {
    name: 'challenge() without None accepted',
    owner: malformed,
    before: 'if (argument !== null) throw',
    after: 'if (argument === undefined) throw',
  },
  {
    name: 'a list accepted as the answer',
    owner: malformed,
    before: 'if (!(raw instanceof Uint8Array)) {',
    after: 'if (Array.isArray(raw)) raw = Uint8Array.from(raw as number[]);\n  if (!(raw instanceof Uint8Array)) {',
  },
  {
    name: 'three bytes accepted',
    owner: malformed,
    before: 'if (raw.length !== 2) {',
    after: 'if (raw.length < 2) {',
  },
  {
    name: 'an even multiplier accepted',
    owner: malformed,
    before: 'if (!validA().includes(raw[0]!)) {',
    after: 'if (!validA().includes(raw[0]!) && raw[0] !== 2) {',
  },
  {
    name: 'shift 26 accepted',
    owner: malformed,
    before: 'if (raw[1]! >= 26) {',
    after: 'if (raw[1]! > 26) {',
  },
];

function run(command, args) {
  return spawnSync(command, args, { cwd: temporary, encoding: 'utf8', timeout: 600_000, maxBuffer: 32 * 1024 * 1024 });
}

function requirePass(command, args, label) {
  const result = run(command, args);
  if (result.error || result.status !== 0) throw new Error(`${label}\n${result.stdout}\n${result.stderr}`);
  return result;
}

function artifactHash() {
  const dist = join(temporary, 'dist');
  const files = [];
  const walk = (directory) => {
    for (const entry of readdirSync(directory).sort()) {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) walk(path);
      else files.push(path);
    }
  };
  walk(dist);
  const hash = createHash('sha256');
  for (const file of files) {
    hash.update(relative(dist, file));
    hash.update(readFileSync(file));
  }
  return hash.digest('hex');
}

const build = () => {
  requirePass('npm', ['run', 'build'], 'production build failed');
  return artifactHash();
};
const focusedTest = () => run('npx', ['vitest', 'run', testFile]);
const restore = () => writeFileSync(join(temporary, sourceFile), original);
const skipped = new Set(['.git', 'node_modules', 'dist', 'test-results', 'playwright-report', 'mutation-logs']);
const evidence = {
  recordedAt: new Date().toISOString(),
  tier: 'A',
  baselinePassed: false,
  baselineArtifactSha256: '',
  sourceSha256: createHash('sha256').update(original).digest('hex'),
  mutations: mutations.map(({ name, owner }) => ({ name, owner, mutantArtifactSha256: '', killed: false, restoredArtifactSha256: '' })),
  restored: false,
};

try {
  cpSync(root, temporary, { recursive: true, filter: (path) => !skipped.has(relative(root, path).split(/[\\/]/)[0]) });
  symlinkSync(join(root, 'node_modules'), join(temporary, 'node_modules'), 'dir');
  const baselineTest = focusedTest();
  if (baselineTest.status !== 0) throw new Error(`baseline focused test failed\n${baselineTest.stdout}\n${baselineTest.stderr}`);
  evidence.baselinePassed = true;
  evidence.baselineArtifactSha256 = build();

  for (const [index, mutation] of mutations.entries()) {
    const current = readFileSync(join(temporary, sourceFile), 'utf8');
    if (current.split(mutation.before).length !== 2) throw new Error(`${mutation.name}: mutation anchor must occur exactly once`);
    writeFileSync(join(temporary, sourceFile), current.replace(mutation.before, mutation.after));
    const record = evidence.mutations[index];
    record.mutantArtifactSha256 = build();
    if (record.mutantArtifactSha256 === evidence.baselineArtifactSha256) {
      throw new Error(`${mutation.name}: production artifact did not change`);
    }
    const mutantTest = focusedTest();
    const output = mutantTest.stdout + mutantTest.stderr;
    if (mutantTest.status === 0 || !output.includes(mutation.owner) || !/AssertionError|expected .* to/.test(output)) {
      throw new Error(`${mutation.name}: named owner did not kill mutant\n${output}`);
    }
    record.killed = true;

    restore();
    const restoredTest = focusedTest();
    record.restoredArtifactSha256 = build();
    if (restoredTest.status !== 0 || record.restoredArtifactSha256 !== evidence.baselineArtifactSha256) {
      throw new Error(`${mutation.name}: restoration did not return exact artifact and passing owner`);
    }
  }

  evidence.restored = readFileSync(join(temporary, sourceFile), 'utf8') === original
    && readFileSync(join(root, sourceFile), 'utf8') === original
    && evidence.mutations.every((mutation) => mutation.killed && mutation.restoredArtifactSha256 === evidence.baselineArtifactSha256);
  if (!evidence.restored) throw new Error('final restoration did not return exact source, artifact and passing owner');
  writeFileSync(join(root, 'mutation-evidence-challenge.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  for (const mutation of evidence.mutations) console.log(`KILLED: ${mutation.name} (${mutation.owner}); exact artifact restored.`);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
