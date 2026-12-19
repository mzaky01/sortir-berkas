import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/caveat/latin-600.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/courier-prime/latin-400.css';
import '@fontsource/courier-prime/latin-700.css';
import './styles/main.css';

import { Sfx } from './game/audio';
import { TARGETS } from './game/config';
import { Game } from './game/game';
import type { DaySummary, RunSummary } from './game/game';
import { formatScore } from './game/rules';
import { accuracy } from './game/score';
import { storage } from './storage';
import { $, showScreen } from './ui/dom';
import { Hud } from './ui/hud';

const canvas = $('desk', HTMLCanvasElement);
const hud = new Hud();
const sfx = new Sfx(storage.muted);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

let pendingSummary: DaySummary | null = null;

const game = new Game(
  canvas,
  sfx,
  {
    hud: (state) => {
      hud.update(state);
    },
    toast: (text, tone) => {
      hud.toast(text, tone);
    },
    dayEnd: (summary) => {
      showRecap(summary);
    },
    gameOver: (summary) => {
      showGameOver(summary);
    },
  },
  {
    tutorial: () => !storage.tutorialDone,
    onTutorialDone: () => {
      storage.tutorialDone = true;
    },
    reducedMotion: () => reducedMotion.matches,
    showKeys: () => finePointer.matches,
  },
);

/* ---------- Ukuran layar ---------- */

function layout(): void {
  const hudEl = $('hud');
  const wasHidden = hudEl.hidden;
  hudEl.hidden = false;
  const hudBottom = hudEl.getBoundingClientRect().bottom;
  hudEl.hidden = wasHidden;
  const safeBottom = document.querySelector('.safe-probe')?.getBoundingClientRect().height ?? 0;
  game.resize(window.innerWidth, window.innerHeight, hudBottom, safeBottom);
}

window.addEventListener('resize', layout);
layout();
game.start();
void document.fonts.ready.then(() => {
  layout();
  game.repaint();
});

/* ---------- Alur layar ---------- */

function showTitle(): void {
  hud.visible = false;
  hud.clearToast();
  game.newRun();
  const best = storage.best;
  const record = $('title-best');
  record.hidden = best <= 0;
  record.innerHTML = `Rekor kamu: <strong>${formatScore(best)}</strong>`;
  showScreen('title');
}

function showMemo(): void {
  const plan = game.currentPlan;
  $('memo-day').textContent = plan.name;
  const subject = $('memo-subject');
  if (plan.newTarget) {
    const style = TARGETS[plan.newTarget];
    subject.innerHTML = `Map baru: <span class="chip" style="background:${style.color}">${style.label}</span>`;
  } else {
    subject.textContent = plan.name.startsWith('Lembur') ? 'Lembur' : 'Tugas harian';
  }
  $('memo-text').textContent = plan.memo;
  hud.visible = true;
  showScreen('memo');
}

function showRecap(summary: DaySummary): void {
  pendingSummary = summary;
  $('recap-title').textContent = `${summary.day} selesai`;
  $('recap-filed').textContent = String(summary.filed);
  $('recap-wrong').textContent = String(summary.wrong);
  $('recap-score').textContent = formatScore(summary.dayScore);
  $('recap-bonus-row').hidden = summary.bonus === 0;
  $('recap-bonus').textContent = `+${summary.bonus}`;
  const note = $('recap-note');
  note.hidden = summary.bonus === 0;
  note.textContent = summary.restoredStrike
    ? 'Kerja rapi tanpa salah. Satu teguran dihapus!'
    : 'Kerja rapi tanpa salah!';
  $('btn-next').textContent = `Lanjut ke ${summary.nextDay}`;
  showScreen('recap');
}

function showGameOver(summary: RunSummary): void {
  $('over-score').textContent = formatScore(summary.score);
  $('over-filed').textContent = String(summary.filed);
  $('over-accuracy').textContent = `${accuracy(summary.filed, summary.wrong)}%`;
  $('over-day').textContent = summary.day;

  const best = storage.best;
  const record = $('over-best');
  if (summary.score > best) {
    storage.best = summary.score;
    record.innerHTML = '<strong>Rekor baru!</strong> Atasan diam-diam terkesan.';
  } else {
    record.innerHTML = `Rekor kamu: <strong>${formatScore(best)}</strong>`;
  }
  hud.clearToast();
  showScreen('over');
}

function syncSoundLabels(): void {
  for (const id of ['btn-sound', 'btn-pause-sound']) {
    const button = $(id);
    button.textContent = sfx.muted ? 'Suara: mati' : 'Suara: nyala';
    button.setAttribute('aria-pressed', String(sfx.muted));
  }
}

function toggleSound(): void {
  sfx.muted = !sfx.muted;
  storage.muted = sfx.muted;
  sfx.unlock();
  syncSoundLabels();
}

function pause(): void {
  if (!game.isPlaying) return;
  game.setPaused(true);
  hud.clearToast();
  showScreen('pause');
}

function resume(): void {
  showScreen(null);
  game.setPaused(false);
}

$('btn-start').addEventListener('click', () => {
  sfx.unlock();
  game.newRun();
  if (import.meta.env.DEV) {
    const day = Number(new URLSearchParams(location.search).get('hari'));
    if (day > 1) game.jumpToDay(day - 1);
  }
  showMemo();
});
$('btn-memo').addEventListener('click', () => {
  sfx.unlock();
  showScreen(null);
  game.startDay();
});
$('btn-next').addEventListener('click', () => {
  if (!pendingSummary) return;
  pendingSummary = null;
  game.nextDay();
  showMemo();
});
$('btn-retry').addEventListener('click', () => {
  game.newRun();
  showMemo();
});
$('btn-over-menu').addEventListener('click', showTitle);
$('btn-pause').addEventListener('click', pause);
$('btn-resume').addEventListener('click', resume);
$('btn-pause-menu').addEventListener('click', () => {
  game.setPaused(false);
  showTitle();
});
$('btn-sound').addEventListener('click', toggleSound);
$('btn-pause-sound').addEventListener('click', toggleSound);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});

/* ---------- Sentuhan dan papan ketik ---------- */

function point(e: PointerEvent): [number, number] {
  const rect = canvas.getBoundingClientRect();
  return [e.clientX - rect.left, e.clientY - rect.top];
}

canvas.addEventListener('pointerdown', (e) => {
  const [x, y] = point(e);
  if (game.pointerDown(e.pointerId, x, y, e.timeStamp)) {
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
});
canvas.addEventListener('pointermove', (e) => {
  const coalesced = 'getCoalescedEvents' in e ? e.getCoalescedEvents() : [];
  for (const ev of coalesced.length ? coalesced : [e]) {
    const [x, y] = point(ev);
    game.pointerMove(e.pointerId, x, y, ev.timeStamp);
  }
});
canvas.addEventListener('pointerup', (e) => {
  const [x, y] = point(e);
  game.pointerUp(e.pointerId, x, y, e.timeStamp);
});
canvas.addEventListener('pointercancel', (e) => {
  const [x, y] = point(e);
  game.pointerUp(e.pointerId, x, y, e.timeStamp, true);
});
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === 'p') {
    if (game.isPlaying) pause();
    else if (!$('screen-pause').hidden) resume();
    return;
  }
  const n = Number(e.key);
  if (Number.isInteger(n) && n >= 1 && n <= 5) game.fileByKey(n - 1);
});

if (import.meta.env.DEV) Object.assign(window, { game });

syncSoundLabels();
showTitle();
