import { describe, expect, it } from 'vitest';

import page from '../index.html?raw';
import nestedReadme from '../README.md?raw';
import rootReadme from '../../../README.md?raw';
import challengeSource from './student-challenge.ts?raw';
import mainSource from './main.ts?raw';
import { EXHIBIT_NOTES, READING_LIST } from './reading';
import related from './related.json';

const generated = (text: string, name: string): string => text.slice(
  text.indexOf(`<!-- BEGIN GENERATED ${name} -->`),
  text.indexOf(`<!-- END GENERATED ${name} -->`),
);

/** The exhibits the notes name, with the element id of each on the page. */
const EXHIBIT_IDS: Readonly<Record<string, string>> = {
  Atbash: 'panel-atbash',
  'Caesar and affine cipher': 'panel-caesar',
  'Vigenère': 'panel-vigenere',
  'One-time pad': 'panel-otp',
  'AES-256-GCM': 'panel-aes',
  'Full Arc': 'panel-full-arc',
  Challenge: 'challenge',
};

describe('Further reading data', () => {
  it('pins the eight registry-verified DOI records in exhibit order', () => {
    expect(READING_LIST.map((record) => record.doi)).toEqual([
      '10.1002/j.1538-7305.1949.tb00928.x',
      '10.1080/0161-118691861001',
      '10.1080/01611194.2011.583711',
      '10.1145/1180405.1180435',
      '10.48550/arXiv.1912.04519',
      '10.1080/01611190600803819',
      '10.6028/NIST.FIPS.197-upd1',
      '10.6028/NIST.SP.800-38D',
    ]);
    expect(READING_LIST.map((record) => record.catalogId)).toEqual([
      'TP021', 'CL24852', 'TP023', 'TP067', 'ARX-1912.04519v1', 'CL22171', 'CL11485', 'CL11469',
    ]);
  });

  it('names real exhibit ids, keeps notes fraction-free and renders matching DOI text', () => {
    const named = new Set<string>();
    for (const record of READING_LIST) {
      for (const label of record.label.split(', ')) {
        named.add(label);
        expect(record.note).toContain(`${label}: `);
      }
      expect(record.note).not.toMatch(/\b\d+\.\d+\b/);
    }
    expect([...named].sort()).toEqual(Object.keys(EXHIBIT_IDS).sort());
    for (const id of Object.values(EXHIBIT_IDS)) expect(mainSource).toContain(`id="${id}"`);
    // The Challenge card's sentence is the one that closes that source's Further reading note.
    expect(challengeSource).toContain("withReading('challenge'");
    for (const entry of EXHIBIT_NOTES.challenge) {
      expect(entry.why).not.toMatch(/\b\d+\.\d+\b/);
      expect(READING_LIST.find((record) => record.doi === entry.paper)?.note.endsWith(`Challenge: ${entry.why}`)).toBe(true);
    }
    const markup = generated(page, 'FURTHER READING');
    expect(markup).toContain('>Further reading</h2>');
    for (const record of READING_LIST) {
      expect(markup).toContain(`href="https://doi.org/${record.doi}"`);
      expect(markup).toContain(`>doi:${record.doi}</a>`);
    }
  });

  it('keeps both README source lists in step with the same data', () => {
    // The app README carries the generated list, with every citation and note.
    const list = generated(nestedReadme, 'FURTHER READING');
    for (const record of READING_LIST) {
      expect(list).toContain(`- **${record.label}.** ${record.citation} [doi:${record.doi}](https://doi.org/${record.doi}). ${record.note}`);
    }
    // The repository README names the same sources in the same order, by exhibit and DOI, and points there for the notes.
    const from = rootReadme.indexOf('## Primary Sources');
    const sources = rootReadme.slice(from, rootReadme.indexOf('\n## ', from + 1));
    expect(sources).toContain('(demos/dead-sea-cipher/README.md#further-reading)');
    const rows = sources.split('\n').filter((line) => line.startsWith('- '));
    expect(rows).toHaveLength(READING_LIST.length);
    READING_LIST.forEach((record, i) => {
      expect(rows[i]!.startsWith(`- ${record.label}: `)).toBe(true);
      expect(rows[i]!.endsWith(`[doi:${record.doi}](https://doi.org/${record.doi})`)).toBe(true);
    });
    // Its related labs are the generated block's, in the same order.
    const rootRelated = rootReadme.slice(rootReadme.indexOf('## Related Demos'));
    expect([...rootRelated.matchAll(/^- \[crypto-lab-([a-z0-9-]+)\]/gm)].map((match) => match[1]))
      .toEqual(related.map((lab) => lab.id));
  });
});
