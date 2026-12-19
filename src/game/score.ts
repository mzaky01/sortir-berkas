import { BASE_POINTS, MAX_STRIKES, PERFECT_BONUS } from './config';
import { comboMultiplier } from './rules';

export interface Score {
  total: number;
  streak: number;
  strikes: number;
  dayFiled: number;
  dayWrong: number;
  dayPoints: number;
  totalFiled: number;
  totalWrong: number;
  daysCompleted: number;
}

export interface DayClose {
  bonus: number;
  restoredStrike: boolean;
}

export function createScore(): Score {
  return {
    total: 0,
    streak: 0,
    strikes: 0,
    dayFiled: 0,
    dayWrong: 0,
    dayPoints: 0,
    totalFiled: 0,
    totalWrong: 0,
    daysCompleted: 0,
  };
}

export function startDay(score: Score): void {
  score.dayFiled = 0;
  score.dayWrong = 0;
  score.dayPoints = 0;
}

/** Mencatat berkas yang masuk ke map benar dan mengembalikan poin yang didapat. */
export function recordCorrect(score: Score): number {
  score.streak += 1;
  const points = BASE_POINTS * comboMultiplier(score.streak);
  score.total += points;
  score.dayPoints += points;
  score.dayFiled += 1;
  score.totalFiled += 1;
  return points;
}

/** Mencatat salah map. Mengembalikan `true` bila teguran sudah habis. */
export function recordWrong(score: Score): boolean {
  score.streak = 0;
  score.strikes += 1;
  score.dayWrong += 1;
  score.totalWrong += 1;
  return score.strikes >= MAX_STRIKES;
}

/** Menutup hari: hari tanpa salah dapat bonus dan menghapus satu teguran. */
export function closeDay(score: Score): DayClose {
  const perfect = score.dayWrong === 0 && score.dayFiled > 0;
  const bonus = perfect ? PERFECT_BONUS : 0;
  const restoredStrike = perfect && score.strikes > 0;
  score.total += bonus;
  if (restoredStrike) score.strikes -= 1;
  score.daysCompleted += 1;
  return { bonus, restoredStrike };
}

export function accuracy(filed: number, wrong: number): number {
  const attempts = filed + wrong;
  return attempts > 0 ? Math.round((filed / attempts) * 100) : 0;
}
