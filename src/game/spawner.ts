import { TITLES } from './config';
import type { DayPlan } from './config';
import { docSize, lerp } from './rules';
import type { Doc, FolderId, Layout } from './types';

export type Random = () => number;

export const pick = <T>(items: readonly T[], random: Random = Math.random): T =>
  items[Math.floor(random() * items.length)]!;

export interface SpawnOptions {
  id: number;
  plan: DayPlan;
  layout: Layout;
  /** Kemajuan hari dari 0 sampai 1; berkas jatuh makin cepat menjelang sore. */
  progress: number;
  /** Posisi x berkas terakhir, supaya berkas baru tidak menumpuk di tempat yang sama. */
  recentX: readonly number[];
  random?: Random;
  forcedKind?: FolderId;
  centered?: boolean;
}

export function makeCode(kind: FolderId, random: Random = Math.random): string {
  const n = String(Math.floor(random() * 900) + 100);
  switch (kind) {
    case 'surat':
      return `${n}/SRT/XII`;
    case 'kuitansi':
      return `KW-${n}`;
    case 'formulir':
      return `FRM-${n}`;
    case 'laporan':
      return `LAP/${n}/XII`;
  }
}

export function createDoc(options: SpawnOptions): Doc {
  const { plan, layout, progress, recentX, forcedKind, centered = false } = options;
  const random = options.random ?? Math.random;

  const folders = plan.targets.filter((t): t is FolderId => t !== 'buang');
  const kind = forcedKind ?? pick(folders, random);
  const cancelled = !forcedKind && plan.targets.includes('buang') && random() < plan.cancelChance;
  const showTag = forcedKind ? true : random() >= plan.hideTagChance;
  const { w, h } = docSize(kind, layout.docW);

  const minX = layout.fieldX + w / 2 + 10;
  const maxX = layout.fieldX + layout.fieldW - w / 2 - 10;
  let x = centered ? (minX + maxX) / 2 : minX + random() * (maxX - minX);
  for (let tries = 0; !centered && tries < 8 && recentX.some((rx) => Math.abs(rx - x) < w * 0.8); tries++) {
    x = minX + random() * (maxX - minX);
  }

  const startY = layout.top - h / 2;
  const distance = layout.slotsTop + 18 - (startY + h / 2);
  const [slowest, fastest] = plan.fallTime;

  return {
    id: options.id,
    kind,
    target: cancelled ? 'buang' : kind,
    title: pick(TITLES[kind], random),
    code: makeCode(kind, random),
    showTag,
    cancelled,
    x,
    y: startY,
    speed: distance / lerp(slowest, fastest, progress),
    age: 0,
    phase: random() * Math.PI * 2,
    tilt: (random() - 0.5) * 0.14,
    state: 'falling',
    fileSlot: 0,
    fileT: 0,
    fromX: 0,
    fromY: 0,
    fromRot: 0,
    sprite: null,
    spriteKey: '',
  };
}
