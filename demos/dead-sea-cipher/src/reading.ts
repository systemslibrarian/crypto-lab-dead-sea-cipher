import {
  withReadingNotes,
  type ReadingData,
  type ReadingPaper,
  type StudentExerciseCard,
} from 'crypto-lab-hidden-bit/experiments';
import readingList from './reading.json';

/** One record of src/reading.json, the page's Further reading list. That list is written into
 * index.html and README.md by scripts/reading-sync.mjs (npm run reading:write). Relevant sections
 * were read from the Master Catalog copies; DOI metadata was verified through Crossref or DataCite
 * on 13 December 2026. */
export interface ReadingRecord {
  readonly label: string;
  readonly citation: string;
  readonly doi: string;
  readonly catalogId: string;
  readonly checkedUtc: string;
  readonly note: string;
}

export const READING_LIST: readonly ReadingRecord[] = readingList;

/** The Challenge card also points at one source from inside its own panel: the Further reading
 * entry with this DOI, under the short name the card's link shows. */
const SHANNON = '10.1002/j.1538-7305.1949.tb00928.x';
const SHORT_NAMES: Readonly<Record<string, string>> = { [SHANNON]: 'Shannon (1949)' };

function paperFromList(doi: string): ReadingPaper {
  const record = READING_LIST.find((entry) => entry.doi === doi);
  if (!record) throw new Error(`The Challenge cites ${doi}, which is not in src/reading.json.`);
  return {
    doi: record.doi,
    cite: record.citation.replace(/\.$/, ''),
    short: SHORT_NAMES[doi]!,
    library: record.catalogId,
    checkedUtc: record.checkedUtc,
  };
}

/** The card's own sentence. The same sentence closes that entry's note in src/reading.json. */
export const EXHIBIT_NOTES = {
  challenge: [
    { paper: SHANNON, why: 'Background: Shannon’s theory of secrecy systems explains why the statistics of a language help an attacker who can try the keys.' },
  ],
} as const;

const CARD_READING: ReadingData = {
  papers: Object.fromEntries(Object.keys(SHORT_NAMES).map((doi) => [doi, paperFromList(doi)])),
  exhibits: EXHIBIT_NOTES,
  labels: {},
};

export function withReading(id: keyof typeof EXHIBIT_NOTES, card: StudentExerciseCard): StudentExerciseCard {
  return withReadingNotes(CARD_READING, id, card);
}
