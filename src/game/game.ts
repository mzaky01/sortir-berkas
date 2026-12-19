import { DAY_LENGTH, PRACTICE_PLAN, PRAISE, SCOLD, TARGETS } from './config';
import type { DayPlan } from './config';
import { clamp, clockLabel, comboMultiplier, dayPlan, docSize, lerp, projectToY, slotIndexAt, velocity } from './rules';
import { closeDay, createScore, recordCorrect, recordWrong, startDay } from './score';
import type { Score } from './score';
import { createDoc, pick } from './spawner';
import type { Mistake } from './practice';
import type { Sample } from './rules';
import { INK, TRAY_H, docRotation, drawScene, paintDesk, slotRect } from './render';
import type { Floater, SlotVisual } from './render';
import type { Sfx } from './audio';
import type { Doc, FolderId, Layout } from './types';

const FILE_TIME = 0.22;
const MAX_ON_DESK = 6;
const FLICK_SPEED = 650;

export interface HudState {
  day: string;
  clock: string;
  score: number;
  strikes: number;
  multiplier: number;
}

export interface DaySummary {
  day: string;
  nextDay: string;
  filed: number;
  wrong: number;
  dayScore: number;
  bonus: number;
  restoredStrike: boolean;
}

export interface RunSummary {
  score: number;
  filed: number;
  wrong: number;
  day: string;
  daysCompleted: number;
}

export interface PracticeSummary {
  filed: number;
  wrong: number;
  score: number;
  mistakes: Mistake[];
}

export type GameMode = 'kerja' | 'latihan';

export interface GameEvents {
  hud(state: HudState): void;
  toast(text: string, tone: 'good' | 'bad'): void;
  dayEnd(summary: DaySummary): void;
  gameOver(summary: RunSummary): void;
  practiceEnd(summary: PracticeSummary): void;
}

export interface GameOptions {
  tutorial(): boolean;
  onTutorialDone(): void;
  reducedMotion(): boolean;
  showKeys(): boolean;
}

interface Grab {
  docId: number;
  offX: number;
  offY: number;
  x: number;
  y: number;
  samples: Sample[];
}

type Phase = 'idle' | 'playing' | 'over';

export class Game {
  private readonly ctx: CanvasRenderingContext2D;
  private layout: Layout = { width: 1, height: 1, dpr: 1, fieldX: 0, fieldW: 1, top: 0, slotsTop: 1, docW: 1 };
  private desk: HTMLCanvasElement | null = null;

  private docs: Doc[] = [];
  private floaters: Floater[] = [];
  private grabs = new Map<number, Grab>();
  private visual: SlotVisual = { bounce: [], flash: [], hover: new Set(), showKeys: false };
  private shake = 0;

  private phase: Phase = 'idle';
  private runMode: GameMode = 'kerja';
  private mistakes: Mistake[] = [];
  private paused = false;
  private plan: DayPlan = dayPlan(0);
  private dayIndex = 0;
  private dayTime = 0;
  private spawnTimer = 0;
  private overTimer = 0;
  private time = 0;
  private lastFrame = 0;
  private lastHud = '';

  private score: Score = createScore();

  private nextId = 1;
  private recentX: number[] = [];
  private tutorialDocId: number | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly sfx: Sfx,
    private readonly events: GameEvents,
    private readonly options: GameOptions,
  ) {
    this.ctx = canvas.getContext('2d')!;
  }

  /* ---------- Siklus ---------- */

  start(): void {
    const frame = (now: number) => {
      const dt = this.lastFrame ? Math.min(0.05, (now - this.lastFrame) / 1000) : 0;
      this.lastFrame = now;
      if (!this.paused) this.update(dt);
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  resize(width: number, height: number, hudBottom: number, safeBottom: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const fieldW = Math.min(width, 520);
    const slotsH = clamp(height * 0.19, 108, 160);
    this.layout = {
      width,
      height,
      dpr,
      fieldX: (width - fieldW) / 2,
      fieldW,
      top: hudBottom + TRAY_H,
      slotsTop: height - slotsH - safeBottom,
      docW: clamp(fieldW * 0.25, 82, 112),
    };
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.desk = paintDesk(this.layout);
    for (const doc of this.docs) doc.x = clamp(doc.x, this.minX(doc), this.maxX(doc));
  }

  /** Dipanggil ulang setelah font selesai dimuat agar teks di kanvas memakai font yang benar. */
  repaint(): void {
    this.desk = paintDesk(this.layout);
    for (const doc of this.docs) doc.spriteKey = '';
  }

  newRun(mode: GameMode = 'kerja'): void {
    this.runMode = mode;
    this.mistakes = [];
    this.score = createScore();
    this.dayIndex = 0;
    this.plan = mode === 'latihan' ? PRACTICE_PLAN : dayPlan(0);
    this.phase = 'idle';
    this.docs = [];
    this.floaters = [];
    this.grabs.clear();
    this.resetSlots();
    this.emitHud(true);
  }

  nextDay(): void {
    this.dayIndex += 1;
    this.plan = dayPlan(this.dayIndex);
    this.resetSlots();
    this.emitHud(true);
  }

  /** Hanya untuk pengembangan: lompat langsung ke hari tertentu. */
  jumpToDay(index: number): void {
    this.dayIndex = Math.max(0, index);
    this.plan = dayPlan(this.dayIndex);
    this.resetSlots();
    this.emitHud(true);
  }

  get mode(): GameMode {
    return this.runMode;
  }

  get currentPlan(): DayPlan {
    return this.plan;
  }

  startDay(): void {
    this.phase = 'playing';
    this.paused = false;
    this.dayTime = 0;
    this.spawnTimer = 0.7;
    startDay(this.score);
    this.docs = [];
    this.floaters = [];
    this.grabs.clear();
    this.recentX = [];
    if (this.runMode === 'kerja' && this.options.tutorial() && this.dayIndex === 0) {
      const doc = this.spawn(0, 'surat', true);
      doc.speed *= 0.6;
      this.tutorialDocId = doc.id;
    }
    this.emitHud(true);
  }

  setPaused(paused: boolean): void {
    if (this.phase !== 'playing') return;
    this.paused = paused;
    if (paused) {
      for (const grab of this.grabs.values()) {
        const doc = this.findDoc(grab.docId);
        if (doc?.state === 'held') doc.state = 'falling';
      }
      this.grabs.clear();
    }
    this.lastFrame = 0;
  }

  get isPlaying(): boolean {
    return this.phase === 'playing' && !this.paused;
  }

  /* ---------- Masukan ---------- */

  pointerDown(id: number, x: number, y: number, t: number): boolean {
    if (!this.isPlaying) return false;
    const doc = this.hitTest(x, y);
    if (!doc) return false;
    doc.state = 'held';
    this.docs.splice(this.docs.indexOf(doc), 1);
    this.docs.push(doc);
    this.grabs.set(id, { docId: doc.id, offX: doc.x - x, offY: doc.y - y, x, y, samples: [{ x, y, t }] });
    this.sfx.pick();
    return true;
  }

  pointerMove(id: number, x: number, y: number, t: number): void {
    const grab = this.grabs.get(id);
    if (!grab) return;
    const doc = this.findDoc(grab.docId);
    if (!doc || doc.state !== 'held') return;
    grab.x = x;
    grab.y = y;
    grab.samples.push({ x, y, t });
    while (grab.samples.length > 2 && t - grab.samples[0]!.t > 90) grab.samples.shift();
    const { h } = docSize(doc.kind, this.layout.docW);
    doc.x = clamp(x + grab.offX, this.minX(doc), this.maxX(doc));
    doc.y = clamp(y + grab.offY, this.layout.top - h * 0.3, this.layout.height);
  }

  pointerUp(id: number, x: number, y: number, t: number, cancelled = false): void {
    const grab = this.grabs.get(id);
    if (!grab) return;
    this.grabs.delete(id);
    const doc = this.findDoc(grab.docId);
    if (!doc || doc.state !== 'held') return;
    if (cancelled) {
      doc.state = 'falling';
      return;
    }

    grab.samples.push({ x, y, t });
    while (grab.samples.length > 2 && t - grab.samples[0]!.t > 90) grab.samples.shift();
    const { slotsTop } = this.layout;
    const { h } = docSize(doc.kind, this.layout.docW);

    if (y >= slotsTop - 12 || doc.y + h / 2 >= slotsTop + 24) {
      this.file(doc, this.slotAt(x));
      return;
    }

    const { vx, vy } = velocity(grab.samples);
    if (vy > FLICK_SPEED && vy > Math.abs(vx) * 0.5) {
      this.file(doc, this.slotAt(projectToY(doc.x, doc.y, vx, vy, slotsTop)));
      return;
    }
    doc.state = 'falling';
  }

  /** Papan ketik: kirim berkas yang paling dekat ke bawah ke map nomor `slot`. */
  fileByKey(slot: number): void {
    if (!this.isPlaying || slot >= this.plan.targets.length) return;
    let lowest: Doc | null = null;
    for (const doc of this.docs) {
      if (doc.state === 'falling' && doc.y > this.layout.top - 20 && (!lowest || doc.y > lowest.y)) lowest = doc;
    }
    if (lowest) this.file(lowest, slot);
  }

  /* ---------- Logika ---------- */

  private update(dt: number): void {
    this.time += dt;
    const blockedByTutorial = this.tutorialDocId !== null;

    if (this.phase === 'playing') {
      if (!blockedByTutorial) this.dayTime = Math.min(DAY_LENGTH, this.dayTime + dt);
      const progress = this.dayTime / DAY_LENGTH;
      if (this.dayTime < DAY_LENGTH) {
        this.spawnTimer -= dt;
        if (!blockedByTutorial && this.spawnTimer <= 0 && this.countActive() < MAX_ON_DESK) {
          this.spawn(progress);
          const [a, b] = this.plan.spawnEvery;
          this.spawnTimer = lerp(a, b, progress) * (0.85 + Math.random() * 0.3);
        }
      } else if (this.countActive() === 0) {
        this.finishDay();
      }
    }

    const { slotsTop } = this.layout;
    for (const doc of this.docs) {
      if (doc.state === 'falling' && this.phase === 'playing') {
        doc.age += dt;
        doc.y += doc.speed * dt;
        const { h } = docSize(doc.kind, this.layout.docW);
        if (doc.y + h / 2 >= slotsTop + 18) this.file(doc, this.slotAt(doc.x));
      } else if (doc.state === 'filing') {
        doc.fileT += dt / FILE_TIME;
      } else if (doc.state === 'held') {
        doc.age += dt;
      }
    }
    this.docs = this.docs.filter((d) => d.state !== 'filing' || d.fileT < 1);

    for (const f of this.floaters) f.t += dt / 1.1;
    this.floaters = this.floaters.filter((f) => f.t < 1);
    this.visual.bounce = this.visual.bounce.map((v) => Math.max(0, v - dt * 4));
    this.visual.flash = this.visual.flash.map((v) => Math.max(0, v - dt * 2.2));
    this.shake = Math.max(0, this.shake - dt * 3);

    if (this.phase === 'over' && this.overTimer > 0) {
      this.overTimer -= dt;
      if (this.overTimer <= 0) {
        this.sfx.over();
        this.events.gameOver({
          score: this.score.total,
          filed: this.score.totalFiled,
          wrong: this.score.totalWrong,
          day: this.plan.name,
          daysCompleted: this.score.daysCompleted,
        });
      }
    }

    this.emitHud();
  }

  private spawn(progress: number, forcedKind?: FolderId, centered = false): Doc {
    const doc = createDoc({
      id: this.nextId++,
      plan: this.plan,
      layout: this.layout,
      progress,
      recentX: this.recentX,
      forcedKind,
      centered,
    });
    this.recentX = [doc.x, ...this.recentX].slice(0, 2);
    this.docs.push(doc);
    return doc;
  }

  private file(doc: Doc, slot: number): void {
    const target = this.plan.targets[slot];
    if (!target) return;
    const correct = target === doc.target;

    doc.fromX = doc.x;
    doc.fromY = doc.y;
    doc.fromRot = docRotation(doc);
    doc.state = 'filing';
    doc.fileSlot = slot;
    doc.fileT = 0;

    const { x, w } = slotRect(this.layout, slot, this.plan.targets.length);
    const fx = x + w / 2;
    const fy = this.layout.slotsTop - 10;

    if (doc.id === this.tutorialDocId) {
      this.tutorialDocId = null;
      if (correct) this.options.onTutorialDone();
    }

    if (correct) {
      const points = recordCorrect(this.score);
      this.visual.bounce[slot] = 1;
      this.floaters.push({ x: fx, y: fy, text: `+${points}`, color: INK, t: 0, small: false });
      this.sfx.file(comboMultiplier(this.score.streak));
      if (this.score.streak % 10 === 0) this.events.toast(pick(PRAISE), 'good');
      return;
    }

    const outOfStrikes = recordWrong(this.score) && this.runMode === 'kerja';
    this.mistakes.push({ title: doc.title, placed: target, expected: doc.target });
    this.visual.flash[slot] = 1;
    if (!this.options.reducedMotion()) this.shake = 1;
    const hint = doc.target === 'buang' ? 'Harusnya dibuang' : `Harusnya ${TARGETS[doc.target].label}`;
    const hintX = clamp(fx, this.layout.fieldX + 70, this.layout.fieldX + this.layout.fieldW - 70);
    this.floaters.push({ x: hintX, y: fy - 8, text: hint, color: '#b3261e', t: 0, small: true });
    this.sfx.wrong();
    if ('vibrate' in navigator) navigator.vibrate(110);
    if (this.runMode === 'kerja') this.events.toast(pick(SCOLD), 'bad');

    if (outOfStrikes && this.phase === 'playing') {
      this.phase = 'over';
      this.overTimer = 0.9;
      for (const d of this.docs) if (d.state === 'held') d.state = 'falling';
      this.grabs.clear();
    }
  }

  private finishDay(): void {
    if (this.runMode === 'latihan') {
      this.phase = 'idle';
      this.sfx.bell();
      this.events.practiceEnd({
        filed: this.score.dayFiled,
        wrong: this.score.dayWrong,
        score: this.score.total,
        mistakes: this.mistakes,
      });
      return;
    }
    const { bonus, restoredStrike } = closeDay(this.score);
    this.phase = 'idle';
    this.sfx.bell();
    this.emitHud(true);
    this.events.dayEnd({
      day: this.plan.name,
      nextDay: dayPlan(this.dayIndex + 1).name,
      filed: this.score.dayFiled,
      wrong: this.score.dayWrong,
      dayScore: this.score.dayPoints,
      bonus,
      restoredStrike,
    });
  }

  /* ---------- Bantuan ---------- */

  private resetSlots(): void {
    const n = this.plan.targets.length;
    this.visual.bounce = new Array<number>(n).fill(0);
    this.visual.flash = new Array<number>(n).fill(0);
  }

  private countActive(): number {
    return this.docs.length;
  }

  private findDoc(id: number): Doc | undefined {
    return this.docs.find((d) => d.id === id);
  }

  private slotAt(x: number): number {
    return slotIndexAt(x, this.layout.fieldX, this.layout.fieldW, this.plan.targets.length);
  }

  private minX(doc: Doc): number {
    return this.layout.fieldX + docSize(doc.kind, this.layout.docW).w / 2 + 4;
  }

  private maxX(doc: Doc): number {
    return this.layout.fieldX + this.layout.fieldW - docSize(doc.kind, this.layout.docW).w / 2 - 4;
  }

  private hitTest(x: number, y: number): Doc | null {
    for (let i = this.docs.length - 1; i >= 0; i--) {
      const doc = this.docs[i]!;
      if (doc.state !== 'falling') continue;
      const { w, h } = docSize(doc.kind, this.layout.docW);
      if (Math.abs(x - doc.x) <= w / 2 + 14 && Math.abs(y - doc.y) <= h / 2 + 14) return doc;
    }
    return null;
  }

  private emitHud(force = false): void {
    const state: HudState = {
      day: this.plan.name,
      clock: clockLabel(this.dayTime / DAY_LENGTH),
      score: this.score.total,
      strikes: this.score.strikes,
      multiplier: comboMultiplier(this.score.streak),
    };
    const key = JSON.stringify(state);
    if (!force && key === this.lastHud) return;
    this.lastHud = key;
    this.events.hud(state);
  }

  /* ---------- Gambar ---------- */

  private render(): void {
    const l = this.layout;
    this.visual.showKeys = this.options.showKeys();
    this.visual.hover.clear();
    for (const grab of this.grabs.values()) {
      const doc = this.findDoc(grab.docId);
      if (!doc) continue;
      const overSlots = grab.y >= l.slotsTop - 12;
      const { h } = docSize(doc.kind, l.docW);
      if (overSlots || doc.y + h / 2 >= l.slotsTop - 10) this.visual.hover.add(this.slotAt(overSlots ? grab.x : doc.x));
    }

    drawScene(this.ctx, {
      layout: l,
      desk: this.desk,
      targets: this.plan.targets,
      docs: this.docs,
      visual: this.visual,
      floaters: this.floaters,
      shake: this.shake,
      time: this.time,
      tutorialDoc: this.tutorialDocId === null ? null : (this.findDoc(this.tutorialDocId) ?? null),
    });
  }
}
