import { describe, expect, it } from 'vitest';
import { DAYS } from '../src/game/config';
import { clockLabel, comboMultiplier, dayPlan, projectToY, slotIndexAt, velocity } from '../src/game/rules';

describe('dayPlan', () => {
  it('returns the fixed weekdays first', () => {
    expect(dayPlan(0).name).toBe('Senin');
    expect(dayPlan(4).name).toBe('Jumat');
  });

  it('keeps getting faster during overtime, down to a floor', () => {
    const first = dayPlan(DAYS.length);
    const later = dayPlan(DAYS.length + 3);
    expect(first.name).toBe('Lembur 1');
    expect(later.fallTime[1]).toBeLessThan(first.fallTime[1]);
    expect(dayPlan(DAYS.length + 50).fallTime[1]).toBeGreaterThanOrEqual(3);
    expect(dayPlan(DAYS.length + 50).spawnEvery[1]).toBeGreaterThanOrEqual(0.75);
  });

  it('only introduces the shredder together with cancelled documents', () => {
    for (const plan of DAYS) {
      expect(plan.cancelChance > 0).toBe(plan.targets.includes('buang'));
    }
  });
});

describe('comboMultiplier', () => {
  it('steps up every five in a row and caps at four', () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(4)).toBe(1);
    expect(comboMultiplier(5)).toBe(2);
    expect(comboMultiplier(14)).toBe(3);
    expect(comboMultiplier(99)).toBe(4);
  });
});

describe('slotIndexAt', () => {
  it('maps x to an evenly split slot and clamps the edges', () => {
    expect(slotIndexAt(10, 0, 400, 4)).toBe(0);
    expect(slotIndexAt(250, 0, 400, 4)).toBe(2);
    expect(slotIndexAt(-30, 0, 400, 4)).toBe(0);
    expect(slotIndexAt(999, 0, 400, 4)).toBe(3);
  });
});

describe('projectToY', () => {
  it('follows the throw direction down to the target line', () => {
    expect(projectToY(100, 100, 200, 400, 300)).toBe(200);
    expect(projectToY(100, 100, 200, -50, 300)).toBe(100);
  });
});

describe('velocity', () => {
  it('measures pixels per second between the first and last sample', () => {
    const v = velocity([
      { x: 0, y: 0, t: 0 },
      { x: 50, y: 100, t: 100 },
    ]);
    expect(v.vx).toBeCloseTo(500);
    expect(v.vy).toBeCloseTo(1000);
  });

  it('ignores samples that are too close in time', () => {
    expect(velocity([{ x: 0, y: 0, t: 0 }])).toEqual({ vx: 0, vy: 0 });
  });
});

describe('clockLabel', () => {
  it('runs the office clock from 08.00 to 17.00', () => {
    expect(clockLabel(0)).toBe('08.00');
    expect(clockLabel(0.5)).toBe('12.30');
    expect(clockLabel(1)).toBe('17.00');
  });
});
