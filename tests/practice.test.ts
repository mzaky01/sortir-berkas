import { describe, expect, it } from 'vitest';
import { describeMistake, groupMistakes } from '../src/game/practice';

describe('groupMistakes', () => {
  it('merges repeated mistakes and puts the most frequent first', () => {
    const groups = groupMistakes([
      { title: 'Nota Pembelian', placed: 'surat', expected: 'kuitansi' },
      { title: 'Rekap Absensi', placed: 'formulir', expected: 'laporan' },
      { title: 'Nota Pembelian', placed: 'surat', expected: 'kuitansi' },
      { title: 'Nota Pembelian', placed: 'laporan', expected: 'kuitansi' },
    ]);
    expect(groups.map((g) => [g.title, g.placed, g.count])).toEqual([
      ['Nota Pembelian', 'surat', 2],
      ['Nota Pembelian', 'laporan', 1],
      ['Rekap Absensi', 'formulir', 1],
    ]);
  });

  it('returns an empty list when there were no mistakes', () => {
    expect(groupMistakes([])).toEqual([]);
  });
});

describe('describeMistake', () => {
  it('names where the document went and where it belongs', () => {
    expect(describeMistake({ title: 'Notulen Rapat', placed: 'surat', expected: 'laporan', count: 1 })).toBe(
      'Notulen Rapat masuk map Surat, harusnya map Laporan',
    );
    expect(describeMistake({ title: 'Surat Tugas', placed: 'surat', expected: 'buang', count: 1 })).toBe(
      'Surat Tugas masuk map Surat, harusnya dibuang',
    );
  });
});
