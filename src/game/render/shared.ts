export const INK = '#1d2b53';
export const PAPER = '#fbf6ea';
export const PAPER_LINE = 'rgba(70, 52, 30, 0.22)';
export const STAMP_RED = '#c8372d';
export const TRAY_H = 20;
export const CORNER = 0.26;

export const UI_FONT = '"Plus Jakarta Sans", system-ui, sans-serif';
export const HAND_FONT = 'Caveat, "Segoe Print", cursive';
export const TYPE_FONT = '"Courier Prime", "Courier New", monospace';

export type Ctx = CanvasRenderingContext2D;

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w: number, h: number, dpr: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  return [c, g];
}

export function wrapText(g: Ctx, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function line(g: Ctx, x1: number, y: number, x2: number): void {
  g.beginPath();
  g.moveTo(x1, y);
  g.lineTo(x2, y);
  g.stroke();
}
