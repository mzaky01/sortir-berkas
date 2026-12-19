import { DAYS, OVERTIME_MEMO, WORK_END, WORK_START } from './config';
import type { DayPlan } from './config';
import type { FolderId } from './types';

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Aturan hari ke-`index` (mulai dari 0). Setelah Jumat, lembur makin cepat setiap hari. */
export function dayPlan(index: number): DayPlan {
  const fixed = DAYS[index];
  if (fixed) return fixed;

  const last = DAYS[DAYS.length - 1]!;
  const overtime = index - DAYS.length + 1;
  const k = Math.pow(0.9, overtime);
  return {
    ...last,
    name: `Lembur ${overtime}`,
    fallTime: [Math.max(3.4, last.fallTime[0] * k), Math.max(3, last.fallTime[1] * k)],
    spawnEvery: [Math.max(0.85, last.spawnEvery[0] * k), Math.max(0.75, last.spawnEvery[1] * k)],
    newTarget: null,
    memo: OVERTIME_MEMO,
  };
}

/** Pengali skor naik setiap 5 berkas benar berturut-turut, maksimal x4. */
export function comboMultiplier(streak: number): number {
  return Math.min(4, 1 + Math.floor(Math.max(0, streak) / 5));
}

export function slotIndexAt(x: number, left: number, width: number, count: number): number {
  return clamp(Math.floor(((x - left) / width) * count), 0, count - 1);
}

/** Titik x tempat berkas yang dilempar akan mencapai garis `targetY`. */
export function projectToY(x: number, y: number, vx: number, vy: number, targetY: number): number {
  if (vy <= 0) return x;
  return x + vx * ((targetY - y) / vy);
}

export interface Sample {
  x: number;
  y: number;
  t: number;
}

/** Kecepatan geser (px/detik) dari sampel sentuhan terakhir. */
export function velocity(samples: readonly Sample[]): { vx: number; vy: number } {
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last || last.t - first.t < 8) return { vx: 0, vy: 0 };
  const dt = (last.t - first.t) / 1000;
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
}

/** Jam dinding kantor dari 08.00 sampai 17.00, dibulatkan per 5 menit. */
export function clockLabel(progress: number): string {
  const minutes = lerp(WORK_START, WORK_END, clamp(progress, 0, 1));
  const rounded = Math.floor(minutes / 5) * 5;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
}

/** Ukuran kertas per jenis berkas. Kuitansi lebih pendek, surat paling tinggi. */
export function docSize(kind: FolderId, baseWidth: number): { w: number; h: number } {
  switch (kind) {
    case 'kuitansi':
      return { w: baseWidth * 1.06, h: baseWidth * 0.72 };
    case 'laporan':
      return { w: baseWidth, h: baseWidth * 1.22 };
    default:
      return { w: baseWidth, h: baseWidth * 1.3 };
  }
}

export function formatScore(n: number): string {
  return n.toLocaleString('id-ID');
}
