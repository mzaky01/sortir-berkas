import { TARGETS } from '../config';
import { clamp } from '../rules';
import type { Layout, TargetId } from '../types';
import { HAND_FONT, INK, UI_FONT } from './shared';
import type { Ctx } from './shared';

export interface SlotVisual {
  bounce: number[];
  flash: number[];
  hover: Set<number>;
  showKeys: boolean;
}

export function slotRect(layout: Layout, index: number, count: number): { x: number; w: number } {
  const sw = layout.fieldW / count;
  return { x: layout.fieldX + index * sw + 4, w: sw - 8 };
}

function slotLift(v: SlotVisual, i: number): number {
  return (v.hover.has(i) ? 12 : 0) + (v.bounce[i] ?? 0) * 9;
}

export function drawSlotsBack(g: Ctx, layout: Layout, targets: TargetId[], v: SlotVisual): void {
  targets.forEach((target, i) => {
    const { x, w } = slotRect(layout, i, targets.length);
    const y0 = layout.slotsTop - slotLift(v, i);
    const style = TARGETS[target];

    g.fillStyle = style.shade;
    g.beginPath();
    g.roundRect(x + 6, y0 - 9, Math.min(46, w * 0.42), 16, [6, 6, 0, 0]);
    g.fill();
    g.beginPath();
    g.roundRect(x, y0, w, layout.height - y0 + 10, [10, 10, 0, 0]);
    g.fill();

    if (target === 'buang') {
      g.fillStyle = '#111214';
      g.beginPath();
      g.roundRect(x + 8, y0 + 12, w - 16, 7, 3);
      g.fill();
      return;
    }

    g.fillStyle = '#efe5d1';
    g.beginPath();
    g.roundRect(x + 6, y0 + 7, w - 12, 40, 3);
    g.fill();
    g.fillStyle = '#fffaf0';
    g.beginPath();
    g.roundRect(x + 10, y0 + 12, w - 22, 40, 3);
    g.fill();
  });
}

export function drawSlotsFront(g: Ctx, layout: Layout, targets: TargetId[], v: SlotVisual): void {
  targets.forEach((target, i) => {
    const { x, w } = slotRect(layout, i, targets.length);
    const y0 = layout.slotsTop - slotLift(v, i);
    const fy = y0 + 24;
    const fh = layout.height - fy + 10;
    const style = TARGETS[target];
    const isBin = target === 'buang';

    g.fillStyle = style.color;
    g.globalAlpha = isBin ? 1 : 0.93;
    g.beginPath();
    g.roundRect(x, fy, w, fh, [8, 8, 0, 0]);
    g.fill();
    g.globalAlpha = 1;

    if (!isBin) {
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.beginPath();
      g.moveTo(x + w * 0.58, fy);
      g.lineTo(x + w * 0.8, fy);
      g.lineTo(x + w * 0.42, fy + fh);
      g.lineTo(x + w * 0.2, fy + fh);
      g.closePath();
      g.fill();
    }

    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + 7, fy + 1.5);
    g.lineTo(x + w - 7, fy + 1.5);
    g.stroke();

    const lw = Math.min(w - 12, 124);
    const lh = clamp(fh * 0.24, 26, 34);
    const lx = x + (w - lw) / 2;
    const ly = fy + 12;
    g.fillStyle = '#fffdf6';
    g.beginPath();
    g.roundRect(lx, ly, lw, lh, 6);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 1;
    g.stroke();

    let size = Math.round(lh * 0.86);
    g.font = `700 ${size}px ${HAND_FONT}`;
    while (size > 12 && g.measureText(style.label).width > lw - 10) {
      size -= 1;
      g.font = `700 ${size}px ${HAND_FONT}`;
    }
    g.fillStyle = INK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(style.label, lx + lw / 2, ly + lh / 2 + 1);
    g.textBaseline = 'alphabetic';

    if (isBin) {
      const sy = ly + lh + (v.showKeys ? 38 : 12);
      g.save();
      g.beginPath();
      g.rect(x + 8, sy, w - 16, 10);
      g.clip();
      g.fillStyle = '#f2c230';
      g.fillRect(x + 8, sy, w - 16, 10);
      g.fillStyle = '#1b1c1f';
      for (let sx = x - 10; sx < x + w; sx += 14) {
        g.beginPath();
        g.moveTo(sx, sy + 10);
        g.lineTo(sx + 7, sy);
        g.lineTo(sx + 14, sy);
        g.lineTo(sx + 7, sy + 10);
        g.fill();
      }
      g.restore();
    }

    if (v.showKeys) {
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.beginPath();
      g.arc(x + w - 14, ly + lh + 20, 10, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.font = `700 12px ${UI_FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(i + 1), x + w - 14, ly + lh + 20.5);
      g.textBaseline = 'alphabetic';
    }

    const flash = v.flash[i] ?? 0;
    if (flash > 0) {
      g.fillStyle = `rgba(200, 30, 30, ${flash * 0.5})`;
      g.beginPath();
      g.roundRect(x, y0, w, layout.height - y0 + 10, [10, 10, 0, 0]);
      g.fill();
    }
  });
}
