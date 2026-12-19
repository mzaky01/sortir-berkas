import { HAND_FONT, UI_FONT } from './shared';
import type { Ctx } from './shared';

export interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  t: number;
  small: boolean;
}

export function drawFloaters(g: Ctx, floaters: readonly Floater[]): void {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (const f of floaters) {
    const p = f.t;
    const y = f.y - p * 46;
    g.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    g.font = f.small ? `800 15px ${UI_FONT}` : `800 24px ${UI_FONT}`;
    g.lineWidth = f.small ? 4 : 5;
    g.strokeStyle = 'rgba(255, 252, 244, 0.95)';
    g.strokeText(f.text, f.x, y);
    g.fillStyle = f.color;
    g.fillText(f.text, f.x, y);
  }
  g.globalAlpha = 1;
  g.textBaseline = 'alphabetic';
}

export function drawHint(
  g: Ctx,
  from: { x: number; y: number },
  to: { x: number; y: number },
  time: number,
  label: string,
): void {
  const pulse = 0.55 + Math.sin(time * 5) * 0.25;
  const cx = (from.x + to.x) / 2 + (to.x < from.x ? -50 : 50);
  const cy = (from.y + to.y) / 2;
  g.save();
  g.strokeStyle = `rgba(255, 246, 225, ${pulse})`;
  g.lineWidth = 3;
  g.setLineDash([8, 8]);
  g.lineDashOffset = -time * 30;
  g.beginPath();
  g.moveTo(from.x, from.y);
  g.quadraticCurveTo(cx, cy, to.x, to.y);
  g.stroke();
  g.setLineDash([]);

  const lx = (from.x + 2 * cx + to.x) / 4;
  const ly = (from.y + 2 * cy + to.y) / 4;
  g.font = `700 26px ${HAND_FONT}`;
  g.textAlign = to.x < from.x ? 'left' : 'right';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffe27a';
  g.fillText(label, lx + (to.x < from.x ? 16 : -16), ly);
  g.textBaseline = 'alphabetic';

  const angle = Math.atan2(to.y - cy, to.x - cx);
  g.fillStyle = `rgba(255, 246, 225, ${pulse})`;
  g.translate(to.x, to.y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(4, 0);
  g.lineTo(-12, -9);
  g.lineTo(-12, 9);
  g.closePath();
  g.fill();
  g.restore();
}
