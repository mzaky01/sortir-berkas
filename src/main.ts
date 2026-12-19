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
import type { DaySummary, GameMode, PracticeSummary, RunSummary } from './game/game';
import { describeMistake, groupMistakes } from './game/practice';
import { formatScore } from './game/rules';
import { accuracy } from './game/score';
import { handleShareClick, shareText, whatsappUrl } from './share';
import type { ShareResult } from './share';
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
    practiceEnd: (summary) => {
      showPracticeResult(summary);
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
  } else if (game.mode === 'latihan') {
    subject.textContent = 'Latihan ketelitian';
  } else {
    subject.textContent = plan.name.startsWith('Lembur') ? 'Lembur' : 'Tugas harian';
  }
  $('memo-text').textContent = plan.memo;
  hud.visible = true;
  hud.showStrikes = game.mode === 'kerja';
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
  setShare('btn-share-over', { mode: 'kerja', score: summary.score, day: summary.day });
  hud.clearToast();
  showScreen('over');
}

function showPracticeResult(summary: PracticeSummary): void {
  const percent = accuracy(summary.filed, summary.wrong);
  $('practice-title').textContent = `Ketelitian ${percent}%`;
  $('practice-filed').textContent = String(summary.filed);
  $('practice-wrong').textContent = String(summary.wrong);

  const groups = groupMistakes(summary.mistakes).slice(0, 5);
  $('practice-clean').hidden = summary.wrong > 0 || summary.filed === 0;
  $('practice-mistakes-box').hidden = groups.length === 0;
  $('practice-mistakes').replaceChildren(
    ...groups.map((group) => {
      const item = document.createElement('li');
      const text = document.createElement('span');
      text.textContent = describeMistake(group);
      const count = document.createElement('span');
      count.className = 'mistakes__count';
      count.textContent = `${group.count}x`;
      item.append(text, count);
      return item;
    }),
  );

  setShare('btn-share-practice', { mode: 'latihan', accuracy: percent, filed: summary.filed });
  hud.clearToast();
  showScreen('practice');
}

const shareTexts = new Map<string, string>();

function setShare(id: string, result: ShareResult): void {
  const text = shareText(result);
  shareTexts.set(id, text);
  $(id).setAttribute('href', whatsappUrl(text));
}

for (const id of ['btn-share-over', 'btn-share-practice']) {
  $(id).addEventListener('click', (event) => {
    const text = shareTexts.get(id);
    if (text) handleShareClick(event, text);
  });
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

function startRun(mode: GameMode): void {
  sfx.unlock();
  game.newRun(mode);
  showMemo();
}

$('btn-start').addEventListener('click', () => {
  sfx.unlock();
  game.newRun('kerja');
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
  startRun('kerja');
});
$('btn-practice').addEventListener('click', () => {
  startRun('latihan');
});
$('btn-practice-again').addEventListener('click', () => {
  startRun('latihan');
});
$('btn-practice-menu').addEventListener('click', showTitle);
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
