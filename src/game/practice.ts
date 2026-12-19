import { TARGETS } from './config';
import type { TargetId } from './types';

export interface Mistake {
  title: string;
  placed: TargetId;
  expected: TargetId;
}

export interface MistakeGroup extends Mistake {
  count: number;
}

/** Menggabungkan kesalahan yang sama, yang paling sering muncul di atas. */
export function groupMistakes(mistakes: readonly Mistake[]): MistakeGroup[] {
  const groups = new Map<string, MistakeGroup>();
  for (const m of mistakes) {
    const key = `${m.title}|${m.placed}|${m.expected}`;
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { ...m, count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || a.title.localeCompare(b.title, 'id'));
}

export function describeMistake(group: MistakeGroup): string {
  const placed = TARGETS[group.placed].label;
  const expected = group.expected === 'buang' ? 'dibuang' : `map ${TARGETS[group.expected].label}`;
  return `${group.title} masuk map ${placed}, harusnya ${expected}`;
}
