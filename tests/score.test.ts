import { describe, expect, it } from 'vitest';
import { BASE_POINTS, MAX_STRIKES, PERFECT_BONUS } from '../src/game/config';
import { accuracy, closeDay, createScore, recordCorrect, recordWrong, startDay } from '../src/game/score';

describe('recordCorrect', () => {
  it('pays more as the streak grows', () => {
    const score = createScore();
    const points = Array.from({ length: 6 }, () => recordCorrect(score));
    expect(points.slice(0, 4)).toEqual([BASE_POINTS, BASE_POINTS, BASE_POINTS, BASE_POINTS]);
    expect(points[4]).toBe(BASE_POINTS * 2);
    expect(score.total).toBe(points.reduce((a, b) => a + b, 0));
    expect(score.dayFiled).toBe(6);
  });
});

describe('recordWrong', () => {
  it('resets the streak and ends the run on the last strike', () => {
    const score = createScore();
    recordCorrect(score);
    expect(recordWrong(score)).toBe(false);
    expect(score.streak).toBe(0);
    for (let i = 1; i < MAX_STRIKES - 1; i++) recordWrong(score);
    expect(recordWrong(score)).toBe(true);
    expect(score.totalWrong).toBe(MAX_STRIKES);
  });
});

describe('closeDay', () => {
  it('rewards a day without mistakes and removes one strike', () => {
    const score = createScore();
    recordWrong(score);
    closeDay(score);
    startDay(score);
    recordCorrect(score);
    const result = closeDay(score);
    expect(result).toEqual({ bonus: PERFECT_BONUS, restoredStrike: true });
    expect(score.strikes).toBe(0);
    expect(score.daysCompleted).toBe(2);
  });

  it('gives no bonus for a day with a mistake or with nothing filed', () => {
    const empty = createScore();
    expect(closeDay(empty).bonus).toBe(0);

    const sloppy = createScore();
    recordCorrect(sloppy);
    recordWrong(sloppy);
    expect(closeDay(sloppy)).toEqual({ bonus: 0, restoredStrike: false });
  });
});

describe('accuracy', () => {
  it('rounds to a whole percentage and handles zero attempts', () => {
    expect(accuracy(0, 0)).toBe(0);
    expect(accuracy(2, 1)).toBe(67);
  });
});
