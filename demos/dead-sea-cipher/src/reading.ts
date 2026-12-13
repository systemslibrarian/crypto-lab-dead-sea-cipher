import {
  renderReadingSection,
  withReadingNotes,
  type ReadingData,
  type StudentExerciseCard,
} from 'crypto-lab-hidden-bit/experiments';

/** Relevant sections were read from the Master Catalog copies. DOI metadata
 * was verified through Crossref or DataCite on 13 December 2026. */
export const READING_DATA = {
  papers: {
    shannon: {
      doi: '10.1002/j.1538-7305.1949.tb00928.x',
      cite: 'C. E. Shannon, “Communication Theory of Secrecy Systems*,” Bell System Technical Journal, vol. 28, no. 4, 1949, pp. 656–715',
      short: 'Shannon (1949)',
      library: 'TP021',
      checkedUtc: '2026-12-13',
    },
    miller: {
      doi: '10.1080/01611194.2011.583711',
      cite: 'Steven M. Bellovin, “Frank Miller: Inventor of the One-Time Pad,” Cryptologia, vol. 35, no. 3, 2011, pp. 203–222',
      short: 'Bellovin (2011)',
      library: 'TP023',
      checkedUtc: '2026-12-13',
    },
    kasiski: {
      doi: '10.48550/arXiv.1912.04519',
      cite: 'April Lia Hananto, Arip Solehudin, Agung Susilo Yuda Irawan and Bayu Priyatna, “Analyzing the Kasiski Method Against Vigenere Cipher,” arXiv, 2019',
      short: 'Hananto et al. (2019)',
      library: 'ARX-1912.04519v1',
      checkedUtc: '2026-12-13',
    },
    aes: {
      doi: '10.6028/NIST.FIPS.197-upd1',
      cite: 'National Institute of Standards and Technology (US), “Advanced Encryption Standard (AES),” Federal Information Processing Standards Publication 197 Update 1, 2023',
      short: 'NIST FIPS 197 Update 1 (2023)',
      library: 'CL11485',
      checkedUtc: '2026-12-13',
    },
    gcm: {
      doi: '10.6028/NIST.SP.800-38D',
      cite: 'M J Dworkin, “Recommendation for block cipher modes of operation :,” NIST Special Publication 800-38D, 2007',
      short: 'Dworkin (2007)',
      library: 'CL11469',
      checkedUtc: '2026-12-13',
    },
  },
  exhibits: {
    'panel-atbash': [
      { paper: 'shannon', why: 'Pages twenty-four through twenty-nine explain why language statistics and small key uncertainty matter to classical secrecy systems.' },
    ],
    'panel-caesar': [
      { paper: 'shannon', why: 'The cryptanalysis discussion distinguishes key counting from the statistical structure that a monoalphabetic substitution preserves.' },
    ],
    'panel-vigenere': [
      { paper: 'kasiski', why: 'Pages two through eight work through repeated sequences, distances and candidate keyword lengths rather than treating the first factor as proof.' },
    ],
    'panel-otp': [
      { paper: 'miller', why: 'The historical reconstruction identifies Miller’s surviving 1882 record while separating provenance from later Vernam–Mauborgne influence.' },
      { paper: 'shannon', why: 'Pages forty-four through forty-six state the perfect-secrecy condition and pages fifty-nine through sixty treat key reuse and language redundancy.' },
    ],
    'panel-aes': [
      { paper: 'aes', why: 'Sections three through six define the AES block cipher, its parameters and transformations without turning AES itself into an application protocol.' },
      { paper: 'gcm', why: 'The authenticated-encryption definition and IV requirements separate GCM’s tag guarantee from a generic checksum claim.' },
    ],
    'panel-full-arc': [
      { paper: 'shannon', why: 'The secrecy-system framework supplies the boundary between historical frequency attacks, perfect secrecy and computational constructions.' },
    ],
    challenge: [
      { paper: 'shannon', why: 'The language-statistics analysis motivates exhaustive affine-key ranking while keeping the result scoped to this declared toy distribution.' },
    ],
  },
  labels: {
    'panel-atbash': 'Atbash',
    'panel-caesar': 'Caesar and affine cipher',
    'panel-vigenere': 'Vigenère',
    'panel-otp': 'One-time pad',
    'panel-aes': 'AES-256-GCM',
    'panel-full-arc': 'Full Arc',
    challenge: 'Challenge',
  },
} as const satisfies ReadingData;

export function withReading(id: string, card: StudentExerciseCard): StudentExerciseCard {
  return withReadingNotes(READING_DATA, id, card);
}

export function readingSectionMarkup(): string {
  return renderReadingSection(READING_DATA);
}
