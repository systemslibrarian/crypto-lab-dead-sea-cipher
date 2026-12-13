import { describe, expect, it } from 'vitest';

import nestedReadme from '../README.md?raw';
import rootReadme from '../../../README.md?raw';
import { readingMarkdown } from 'crypto-lab-hidden-bit/experiments';
import { READING_DATA, readingSectionMarkup } from './reading';

describe('Further reading data', () => {
  it('pins the five registry-verified DOI records in exhibit order', () => {
    expect(Object.values(READING_DATA.papers).map((paper) => paper.doi)).toEqual([
      '10.1002/j.1538-7305.1949.tb00928.x',
      '10.1080/01611194.2011.583711',
      '10.48550/arXiv.1912.04519',
      '10.6028/NIST.FIPS.197-upd1',
      '10.6028/NIST.SP.800-38D',
    ]);
    expect(Object.values(READING_DATA.papers).map((paper) => paper.library)).toEqual([
      'TP021', 'TP023', 'ARX-1912.04519v1', 'CL11485', 'CL11469',
    ]);
  });

  it('names real exhibit ids, keeps notes fraction-free and renders matching DOI text', () => {
    const ids = new Set(['panel-atbash', 'panel-caesar', 'panel-vigenere', 'panel-otp', 'panel-aes', 'panel-full-arc', 'challenge']);
    for (const [id, entries] of Object.entries(READING_DATA.exhibits)) {
      expect(ids.has(id), id).toBe(true);
      for (const entry of entries) expect(entry.why).not.toMatch(/\b\d+\.\d+\b/);
    }
    const markup = readingSectionMarkup();
    expect(markup).toContain('>Further reading</h2>');
    for (const paper of Object.values(READING_DATA.papers)) {
      expect(markup).toContain(`href="https://doi.org/${paper.doi}"`);
      expect(markup).toContain(`>doi:${paper.doi}</a>`);
    }
  });

  it('keeps both README source lists rendered from the same data', () => {
    const rendered = readingMarkdown(READING_DATA).trim();
    expect(nestedReadme).toContain(rendered);
    expect(rootReadme).toContain(rendered);
  });
});
