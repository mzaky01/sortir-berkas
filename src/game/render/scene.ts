import { TARGETS } from '../config';
import { docSize, lerp } from '../rules';
import type { Doc, Layout, TargetId } from '../types';
import { drawTopBand } from './desk';
import { drawFloaters, drawHint } from './effects';
import type { Floater } from './effects';
import { docRotation, docSprite, drawDoc } from './paper';
import { drawSlotsBack, drawSlotsFront, slotRect } from './slots';
import type { SlotVisual } from './slots';
import type { Ctx } from './shared';

export interface Scene {
  layout: Layout;
  desk: HTMLCanvasElement | null;
  targets: TargetId[];
  docs: readonly Doc[];
  visual: SlotVisual;
  floaters: readonly Floater[];
  shake: number;
  time: number;
  tutorialDoc: Doc | null;
}

/** Urutan gambar: meja, bagian belakang map, berkas yang sedang masuk, bagian depan map, berkas lain, baki. */
export function drawScene(g: Ctx, scene: Scene): void {
  const { layout: l, targets } = scene;
  g.setTransform(l.dpr, 0, 0, l.dpr, 0, 0);
  g.clearRect(0, 0, l.width, l.height);

  const shakeX = scene.shake > 0 ? Math.sin(scene.time * 70) * 7 * scene.shake : 0;
  g.save();
  g.translate(shakeX, 0);

  if (scene.desk) g.drawImage(scene.desk, 0, 0, l.width, l.height);

  drawSlotsBack(g, l, targets, scene.visual);

  for (const doc of scene.docs) {
    if (doc.state !== 'filing') continue;
    const { x, w } = slotRect(l, doc.fileSlot, targets.length);
    const ease = 1 - Math.pow(1 - Math.min(1, doc.fileT), 3);
    const px = lerp(doc.fromX, x + w / 2, ease);
    const py = lerp(doc.fromY, l.slotsTop + 30, ease);
    drawDoc(g, docSprite(doc, l), l.dpr, px, py, lerp(doc.fromRot, 0, ease), lerp(1, 0.55, ease), 1, false);
  }

  drawSlotsFront(g, l, targets, scene.visual);

  for (const doc of scene.docs) {
    if (doc.state === 'filing') continue;
    const held = doc.state === 'held';
    const sway = held ? 0 : Math.sin(doc.age * 1.3 + doc.phase) * 3;
    drawDoc(g, docSprite(doc, l), l.dpr, doc.x + sway, doc.y, docRotation(doc), held ? 1.08 : 1, 1, held);
  }

  drawTopBand(g, l);

  const tutorial = scene.tutorialDoc;
  if (tutorial?.state === 'falling' && tutorial.y > l.top) {
    const { x, w } = slotRect(l, targets.indexOf(tutorial.target), targets.length);
    const { h } = docSize(tutorial.kind, l.docW);
    drawHint(
      g,
      { x: tutorial.x, y: tutorial.y + h / 2 + 8 },
      { x: x + w / 2, y: l.slotsTop + 8 },
      scene.time,
      `Tarik ke map ${TARGETS[tutorial.target].label}`,
    );
  }

  drawFloaters(g, scene.floaters);
  g.restore();
}
