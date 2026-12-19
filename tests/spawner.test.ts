import { describe, expect, it } from 'vitest';
import { DAYS, TITLES } from '../src/game/config';
import { dayPlan } from '../src/game/rules';
import { createDoc, makeCode } from '../src/game/spawner';
import type { Layout } from '../src/game/types';

const layout: Layout = {
  width: 390,
  height: 844,
  dpr: 2,
  fieldX: 0,
  fieldW: 390,
  top: 80,
  slotsTop: 680,
  docW: 97,
};

/** Generator acak yang bisa diulang, supaya tes tidak bergantung pada keberuntungan. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a * 1664525 + 1013904223) % 4294967296;
    return a / 4294967296;
  };
}

describe('createDoc', () => {
  it('only uses folders that are open that day', () => {
    const random = seeded(1);
    for (let i = 0; i < 50; i++) {
      const doc = createDoc({ id: i, plan: DAYS[0]!, layout, progress: 0, recentX: [], random });
      expect(['surat', 'kuitansi']).toContain(doc.kind);
      expect(doc.target).toBe(doc.kind);
      expect(TITLES[doc.kind]).toContain(doc.title);
    }
  });

  it('sends cancelled documents to the shredder', () => {
    const plan = { ...dayPlan(4), cancelChance: 1 };
    const doc = createDoc({ id: 1, plan, layout, progress: 0, recentX: [], random: seeded(2) });
    expect(doc.cancelled).toBe(true);
    expect(doc.target).toBe('buang');
  });

  it('stays inside the desk and falls faster later in the day', () => {
    const random = seeded(3);
    const morning = createDoc({ id: 1, plan: DAYS[2]!, layout, progress: 0, recentX: [], random });
    const evening = createDoc({ id: 2, plan: DAYS[2]!, layout, progress: 1, recentX: [], random });
    for (const doc of [morning, evening]) {
      expect(doc.x).toBeGreaterThan(layout.fieldX);
      expect(doc.x).toBeLessThan(layout.fieldX + layout.fieldW);
    }
    expect(evening.speed).toBeGreaterThan(morning.speed);
  });

  it('places a forced tutorial document in the middle with its colour tag', () => {
    const doc = createDoc({
      id: 1,
      plan: { ...DAYS[3]!, hideTagChance: 1 },
      layout,
      progress: 0,
      recentX: [],
      forcedKind: 'surat',
      centered: true,
    });
    expect(doc.x).toBeCloseTo(layout.fieldW / 2);
    expect(doc.showTag).toBe(true);
  });
});

describe('makeCode', () => {
  it('formats a reference number per document type', () => {
    expect(makeCode('surat', () => 0)).toBe('100/SRT/XII');
    expect(makeCode('kuitansi', () => 0.5)).toBe('KW-550');
  });
});
