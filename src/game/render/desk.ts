import { INK, HAND_FONT, TRAY_H, UI_FONT, makeCanvas, seeded } from './shared';
import type { Ctx } from './shared';
import type { Layout } from '../types';

export function paintDesk(layout: Layout): HTMLCanvasElement {
  const { width, height, dpr, fieldX, fieldW, top, slotsTop } = layout;
  const [canvas, g] = makeCanvas(width, height, dpr);
  const rand = seeded(11);

  const wood = g.createLinearGradient(0, 0, width * 0.4, height);
  wood.addColorStop(0, '#a06b42');
  wood.addColorStop(1, '#7a4d2f');
  g.fillStyle = wood;
  g.fillRect(0, 0, width, height);

  g.lineWidth = 1;
  for (let y = -4; y < height + 6; y += 5 + rand() * 3) {
    const dark = rand() < 0.6;
    g.strokeStyle = dark ? `rgba(58, 30, 14, ${0.06 + rand() * 0.1})` : `rgba(214, 160, 104, ${0.05 + rand() * 0.08})`;
    const wobble = 1.5 + rand() * 2.5;
    const freq = 0.006 + rand() * 0.01;
    const off = rand() * 100;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= width + 20; x += 20) g.lineTo(x, y + Math.sin(x * freq + off) * wobble);
    g.stroke();
  }

  // Alas meja tempat berkas berjatuhan.
  const margin = width > fieldW + 40 ? 14 : -8;
  const padX = fieldX - margin;
  const padW = fieldW + margin * 2;
  const padY = top - 6;
  const padH = slotsTop - padY + 4;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.35)';
  g.shadowBlur = 14;
  g.shadowOffsetY = 4;
  g.fillStyle = '#2d4a42';
  g.beginPath();
  g.roundRect(padX, padY, padW, padH, 16);
  g.fill();
  g.restore();

  const felt = g.createRadialGradient(width / 2, (padY + slotsTop) / 2, 20, width / 2, (padY + slotsTop) / 2, padH);
  felt.addColorStop(0, 'rgba(255,255,255,0.06)');
  felt.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = felt;
  g.beginPath();
  g.roundRect(padX, padY, padW, padH, 16);
  g.fill();

  g.setLineDash([5, 5]);
  g.strokeStyle = 'rgba(255, 244, 220, 0.14)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.roundRect(padX + 7, padY + 7, padW - 14, padH - 14, 11);
  g.stroke();
  g.setLineDash([]);

  // Ruler marks along the pad's bottom edge, like a cutting mat.
  g.strokeStyle = 'rgba(255, 244, 220, 0.12)';
  for (let x = padX + 18, i = 0; x < padX + padW - 18; x += 12, i++) {
    const len = i % 5 === 0 ? 8 : 4;
    g.beginPath();
    g.moveTo(x, padY + padH - 8);
    g.lineTo(x, padY + padH - 8 - len);
    g.stroke();
  }

  const side = (width - fieldW) / 2;
  if (side > 150) paintDeskProps(g, layout, side);

  const vignette = g.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.3,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.75,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = vignette;
  g.fillRect(0, 0, width, height);

  return canvas;
}

function paintDeskProps(g: Ctx, layout: Layout, side: number): void {
  const { height, fieldX, fieldW } = layout;

  // Gelas kopi di kiri.
  const mx = fieldX - side * 0.5;
  const my = height * 0.42;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.35)';
  g.shadowBlur = 12;
  g.shadowOffsetY = 6;
  g.fillStyle = '#ece4d6';
  g.beginPath();
  g.arc(mx, my, 42, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.lineWidth = 12;
  g.strokeStyle = '#ece4d6';
  g.beginPath();
  g.arc(mx + 48, my + 4, 14, -Math.PI / 2, Math.PI / 2);
  g.stroke();
  g.fillStyle = '#4a2b17';
  g.beginPath();
  g.arc(mx, my, 33, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255, 220, 180, 0.25)';
  g.beginPath();
  g.ellipse(mx - 10, my - 12, 12, 6, -0.5, 0, Math.PI * 2);
  g.fill();

  // Pulpen.
  g.save();
  g.translate(mx + 6, my + 110);
  g.rotate(-0.5);
  g.fillStyle = '#1f3b73';
  g.beginPath();
  g.roundRect(-60, -5, 110, 10, 5);
  g.fill();
  g.fillStyle = '#d9d9de';
  g.beginPath();
  g.moveTo(50, -5);
  g.lineTo(66, 0);
  g.lineTo(50, 5);
  g.fill();
  g.fillStyle = '#c9ccd3';
  g.fillRect(-48, -7, 26, 3);
  g.restore();

  // Catatan tempel di kanan.
  const nx = fieldX + fieldW + side * 0.5;
  const ny = height * 0.36;
  g.save();
  g.translate(nx, ny);
  g.rotate(0.06);
  g.shadowColor = 'rgba(0,0,0,0.3)';
  g.shadowBlur = 8;
  g.shadowOffsetY = 4;
  g.fillStyle = '#ffe27a';
  g.fillRect(-58, -58, 116, 116);
  g.shadowColor = 'transparent';
  g.fillStyle = INK;
  g.font = `700 22px ${HAND_FONT}`;
  g.textAlign = 'center';
  g.fillText('Rapat', 0, -14);
  g.fillText('jam 2!', 0, 12);
  g.font = `600 17px ${HAND_FONT}`;
  g.fillText('jangan telat', 0, 38);
  g.restore();
}

export function drawTopBand(g: Ctx, layout: Layout): void {
  const { width, fieldX, fieldW, top } = layout;
  const shelfBottom = top - TRAY_H;

  g.fillStyle = '#2b1d13';
  g.fillRect(0, 0, width, shelfBottom);
  g.fillStyle = 'rgba(255, 220, 170, 0.07)';
  g.fillRect(0, shelfBottom - 2, width, 2);

  const shade = g.createLinearGradient(0, top, 0, top + 16);
  shade.addColorStop(0, 'rgba(0,0,0,0.35)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = shade;
  g.fillRect(fieldX, top, fieldW, 16);

  const tx = fieldX + 6;
  const tw = fieldW - 12;
  g.fillStyle = '#25272b';
  g.beginPath();
  g.roundRect(tx, shelfBottom - 4, tw, TRAY_H + 6, [0, 0, 6, 6]);
  g.fill();

  g.save();
  g.beginPath();
  g.roundRect(tx, shelfBottom - 4, tw, TRAY_H + 6, [0, 0, 6, 6]);
  g.clip();
  g.strokeStyle = 'rgba(255,255,255,0.07)';
  g.lineWidth = 1;
  for (let x = tx + 4; x < tx + tw; x += 6) {
    g.beginPath();
    g.moveTo(x, shelfBottom - 4);
    g.lineTo(x, top + 2);
    g.stroke();
  }
  g.restore();

  g.strokeStyle = 'rgba(255,255,255,0.22)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(tx + 6, top + 1);
  g.lineTo(tx + tw - 6, top + 1);
  g.stroke();

  g.fillStyle = 'rgba(255, 244, 220, 0.55)';
  g.font = `700 10px ${UI_FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('BERKAS MASUK', fieldX + fieldW / 2, shelfBottom + TRAY_H / 2);
  g.textBaseline = 'alphabetic';
}
