import { TARGETS } from '../config';
import { docSize } from '../rules';
import type { Doc, Layout } from '../types';
import { CORNER, PAPER, PAPER_LINE, STAMP_RED, TYPE_FONT, UI_FONT, line, makeCanvas, wrapText } from './shared';
import type { Ctx } from './shared';

function spriteKey(layout: Layout): string {
  return `${layout.docW.toFixed(1)}@${layout.dpr}`;
}

export function makeDocSprite(doc: Doc, layout: Layout): HTMLCanvasElement {
  const { w, h } = docSize(doc.kind, layout.docW);
  const [canvas, g] = makeCanvas(w + 2, h + 2, layout.dpr);
  g.translate(1, 1);
  const corner = w * CORNER;
  const style = TARGETS[doc.kind];

  g.fillStyle = PAPER;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w - corner, 0);
  g.lineTo(w, corner);
  g.lineTo(w, h);
  g.lineTo(0, h);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(80, 56, 30, 0.25)';
  g.lineWidth = 1;
  g.stroke();

  g.fillStyle = doc.showTag ? style.color : '#ddd2bb';
  g.beginPath();
  g.moveTo(w - corner, 0);
  g.lineTo(w, corner);
  g.lineTo(w - corner, corner);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.beginPath();
  g.moveTo(w - corner, corner);
  g.lineTo(w, corner);
  g.lineTo(w - corner * 0.15, corner * 1.12);
  g.closePath();
  g.fill();

  const padX = w * 0.09;
  g.fillStyle = 'rgba(80, 64, 44, 0.75)';
  g.font = `400 ${Math.max(8, w * 0.068)}px ${TYPE_FONT}`;
  g.textBaseline = 'top';
  g.fillText(doc.code, padX, h * 0.06);

  const titleSize = Math.max(10, w * 0.112);
  g.font = `700 ${titleSize}px ${TYPE_FONT}`;
  g.fillStyle = '#2a2622';
  const titleTop = Math.max(corner * 0.9, h * 0.06 + w * 0.1);
  const lines = wrapText(g, doc.title.toUpperCase(), w - padX * 2);
  lines.forEach((line, i) => {
    g.fillText(line, padX, titleTop + i * titleSize * 1.08);
  });
  const bodyTop = titleTop + lines.length * titleSize * 1.08 + h * 0.04;

  drawDocBody(g, doc, w, h, padX, bodyTop);

  if (doc.cancelled) drawCancelStamp(g, w, h, doc.kind === 'kuitansi');
  g.textBaseline = 'alphabetic';
  return canvas;
}

function drawDocBody(g: Ctx, doc: Doc, w: number, h: number, padX: number, top: number): void {
  g.strokeStyle = PAPER_LINE;
  g.lineWidth = Math.max(1, w * 0.018);
  g.lineCap = 'round';
  const right = w - padX;
  const step = h * 0.075;

  switch (doc.kind) {
    case 'surat': {
      for (let i = 0; i < 4; i++) {
        const end = i === 3 ? padX + (right - padX) * 0.55 : right;
        line(g, padX, top + i * step, end);
      }
      // Paraf di pojok kanan bawah.
      g.strokeStyle = 'rgba(29, 43, 83, 0.7)';
      g.lineWidth = Math.max(1, w * 0.016);
      const sx = right - w * 0.32;
      const sy = h - h * 0.12;
      g.beginPath();
      g.moveTo(sx, sy);
      g.bezierCurveTo(sx + w * 0.08, sy - h * 0.08, sx + w * 0.1, sy + h * 0.02, sx + w * 0.16, sy - h * 0.04);
      g.bezierCurveTo(sx + w * 0.2, sy - h * 0.07, sx + w * 0.22, sy, sx + w * 0.3, sy - h * 0.02);
      g.stroke();
      break;
    }
    case 'kuitansi': {
      g.fillStyle = '#2a2622';
      g.font = `700 ${Math.max(9, w * 0.1)}px ${TYPE_FONT}`;
      g.textBaseline = 'alphabetic';
      const amountY = Math.min(h * 0.84, top + w * 0.1);
      g.fillText('Rp', padX, amountY);
      g.setLineDash([2, 3]);
      g.strokeStyle = 'rgba(80, 56, 30, 0.5)';
      g.lineWidth = 1;
      line(g, padX + w * 0.16, amountY, padX + w * 0.5);
      g.setLineDash([]);
      g.strokeStyle = 'rgba(29, 43, 83, 0.5)';
      g.lineWidth = Math.max(1, w * 0.016);
      g.beginPath();
      g.arc(right - w * 0.1, amountY - w * 0.04, w * 0.08, 0, Math.PI * 2);
      g.stroke();
      break;
    }
    case 'formulir': {
      const box = w * 0.07;
      for (let i = 0; i < 4; i++) {
        const y = top + i * step;
        g.strokeStyle = 'rgba(80, 56, 30, 0.45)';
        g.lineWidth = 1;
        g.strokeRect(padX, y - box * 0.8, box, box);
        if (i === 0 || i === 2) {
          g.strokeStyle = 'rgba(29, 43, 83, 0.8)';
          g.lineWidth = Math.max(1, w * 0.016);
          g.beginPath();
          g.moveTo(padX + box * 0.15, y - box * 0.35);
          g.lineTo(padX + box * 0.45, y);
          g.lineTo(padX + box * 1.1, y - box * 1.1);
          g.stroke();
        }
        g.strokeStyle = PAPER_LINE;
        g.lineWidth = Math.max(1, w * 0.018);
        line(g, padX + box * 1.8, y, right);
      }
      break;
    }
    case 'laporan': {
      const chartH = Math.min(h * 0.26, h - top - h * 0.2);
      const base = top + chartH;
      const values = [0.45, 0.7, 0.55, 0.9];
      const bw = (right - padX) / (values.length * 1.6);
      values.forEach((v, i) => {
        g.fillStyle = i === 3 ? 'rgba(214, 69, 61, 0.75)' : 'rgba(29, 43, 83, 0.45)';
        g.fillRect(padX + i * bw * 1.6, base - chartH * v, bw, chartH * v);
      });
      g.strokeStyle = 'rgba(80, 56, 30, 0.4)';
      g.lineWidth = 1;
      line(g, padX, base, right);
      g.strokeStyle = PAPER_LINE;
      g.lineWidth = Math.max(1, w * 0.018);
      line(g, padX, base + step, right);
      line(g, padX, base + step * 2, padX + (right - padX) * 0.6);
      break;
    }
  }
}

function drawCancelStamp(g: Ctx, w: number, h: number, compact: boolean): void {
  g.save();
  g.translate(w * (compact ? 0.6 : 0.5), h * (compact ? 0.74 : 0.62));
  g.rotate(-0.28);
  g.globalAlpha = 0.88;
  const size = w * (compact ? 0.15 : 0.2);
  g.font = `800 ${size}px ${UI_FONT}`;
  const tw = g.measureText('BATAL').width;
  g.strokeStyle = STAMP_RED;
  g.lineWidth = Math.max(2, w * 0.03);
  g.beginPath();
  g.roundRect(-tw / 2 - size * 0.3, -size * 0.75, tw + size * 0.6, size * 1.5, 4);
  g.stroke();
  g.fillStyle = STAMP_RED;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('BATAL', 0, size * 0.05);
  g.restore();
}

export function drawDoc(
  g: Ctx,
  sprite: HTMLCanvasElement,
  dpr: number,
  x: number,
  y: number,
  rot: number,
  scale: number,
  alpha: number,
  lifted: boolean,
): void {
  const sw = sprite.width / dpr;
  const sh = sprite.height / dpr;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(scale, scale);
  g.globalAlpha = alpha;
  g.fillStyle = lifted ? 'rgba(10, 6, 0, 0.3)' : 'rgba(10, 6, 0, 0.26)';
  const ox = lifted ? 6 : 2;
  const oy = lifted ? 14 : 4;
  const left = -sw / 2 + 1 + ox;
  const top = -sh / 2 + 1 + oy;
  const pw = sw - 2;
  const corner = pw * CORNER;
  g.beginPath();
  g.moveTo(left, top);
  g.lineTo(left + pw - corner, top);
  g.lineTo(left + pw, top + corner);
  g.lineTo(left + pw, top + sh - 2);
  g.lineTo(left, top + sh - 2);
  g.closePath();
  g.fill();
  g.drawImage(sprite, -sw / 2, -sh / 2, sw, sh);
  g.restore();
}

/** Kertas yang jatuh bergoyang pelan; yang sedang dipegang hampir lurus. */
export function docRotation(doc: Doc): number {
  if (doc.state === 'held') return doc.tilt * 0.3;
  return doc.tilt + Math.sin(doc.age * 1.7 + doc.phase) * 0.045;
}

/** Gambar kertas disimpan sekali dan dibuat ulang hanya saat ukuran layar berubah. */
export function docSprite(doc: Doc, layout: Layout): HTMLCanvasElement {
  const key = spriteKey(layout);
  if (!doc.sprite || doc.spriteKey !== key) {
    doc.sprite = makeDocSprite(doc, layout);
    doc.spriteKey = key;
  }
  return doc.sprite;
}
